/**
 * NcUI Tree Semantic Validator
 *
 * Validates structural rules that go beyond JSON Schema:
 * - PhotoGroup must contain exactly one PhotoCollection
 * - PhotoCollection.photoIds must reference valid photo IDs
 * - Tree depth must not exceed 12
 * - Total node count must not exceed 2000
 * - String lengths must not exceed 1000 chars
 */

export interface SemanticError {
  path: string;
  message: string;
  code: SemanticErrorCode;
}

export type SemanticErrorCode =
  | "MAX_DEPTH_EXCEEDED"
  | "MAX_NODES_EXCEEDED"
  | "MAX_STRING_LENGTH_EXCEEDED"
  | "INVALID_PHOTO_ID"
  | "PHOTO_GROUP_MISSING_COLLECTION"
  | "PHOTO_GROUP_MULTIPLE_COLLECTIONS"
  | "INVALID_STRUCTURE";

export interface SemanticValidationResult {
  valid: boolean;
  errors: SemanticError[];
}

export interface SemanticValidationContext {
  validPhotoIds: Set<string>;
}

// V1 Budgets (from spec)
const MAX_DEPTH = 12;
const MAX_NODES = 2000;
const MAX_STRING_LENGTH = 1000;

interface NcNode {
  type: string;
  props?: Record<string, unknown>;
  children?: NcNode[];
}

/**
 * Validates semantic rules on an NcUI tree.
 *
 * @param tree - The NcUI tree (already schema-validated)
 * @param context - Validation context with valid photo IDs
 * @returns SemanticValidationResult with valid flag and any errors
 */
export function validateSemantics(
  tree: unknown,
  context: SemanticValidationContext
): SemanticValidationResult {
  const errors: SemanticError[] = [];
  let nodeCount = 0;

  function traverse(node: unknown, path: string, depth: number): void {
    if (!node || typeof node !== "object") {
      return;
    }

    const ncNode = node as NcNode;
    nodeCount++;

    // Check depth
    if (depth > MAX_DEPTH) {
      errors.push({
        path,
        message: `Tree depth ${depth} exceeds maximum of ${MAX_DEPTH}`,
        code: "MAX_DEPTH_EXCEEDED",
      });
    }

    // Check node count (early exit if already exceeded)
    if (nodeCount > MAX_NODES) {
      errors.push({
        path,
        message: `Node count ${nodeCount} exceeds maximum of ${MAX_NODES}`,
        code: "MAX_NODES_EXCEEDED",
      });
      return; // Stop traversing
    }

    // Check string lengths in props
    if (ncNode.props) {
      checkStringLengths(ncNode.props, path, errors);
    }

    // Type-specific validation
    if (ncNode.type === "PhotoGroup") {
      validatePhotoGroup(ncNode, path, errors);
    }

    if (ncNode.type === "PhotoCollection") {
      validatePhotoCollection(ncNode, path, context, errors);
    }

    // Traverse children
    if (ncNode.children && Array.isArray(ncNode.children)) {
      ncNode.children.forEach((child, i) => {
        traverse(child, `${path}/children/${i}`, depth + 1);
      });
    }
  }

  traverse(tree, "", 0);

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Checks all string values in an object for length limits.
 */
function checkStringLengths(
  obj: Record<string, unknown>,
  basePath: string,
  errors: SemanticError[]
): void {
  for (const [key, value] of Object.entries(obj)) {
    const path = `${basePath}/props/${key}`;

    if (typeof value === "string" && value.length > MAX_STRING_LENGTH) {
      errors.push({
        path,
        message: `String length ${value.length} exceeds maximum of ${MAX_STRING_LENGTH}`,
        code: "MAX_STRING_LENGTH_EXCEEDED",
      });
    }

    // Recurse into nested objects (but not arrays - photoIds checked separately)
    if (value && typeof value === "object" && !Array.isArray(value)) {
      checkStringLengths(value as Record<string, unknown>, path, errors);
    }
  }
}

/**
 * Validates PhotoGroup structure:
 * - Must have exactly one PhotoCollection as direct child
 */
function validatePhotoGroup(
  node: NcNode,
  path: string,
  errors: SemanticError[]
): void {
  const children = node.children || [];
  const collections = children.filter((c) => c.type === "PhotoCollection");

  if (collections.length === 0) {
    errors.push({
      path,
      message: "PhotoGroup must contain exactly one PhotoCollection",
      code: "PHOTO_GROUP_MISSING_COLLECTION",
    });
  } else if (collections.length > 1) {
    errors.push({
      path,
      message: `PhotoGroup has ${collections.length} PhotoCollections, must have exactly one`,
      code: "PHOTO_GROUP_MULTIPLE_COLLECTIONS",
    });
  }
}

/**
 * Validates PhotoCollection:
 * - All photoIds must reference valid photos from context
 */
function validatePhotoCollection(
  node: NcNode,
  path: string,
  context: SemanticValidationContext,
  errors: SemanticError[]
): void {
  const props = node.props as { photoIds?: string[] } | undefined;
  const photoIds = props?.photoIds || [];

  for (let i = 0; i < photoIds.length; i++) {
    const photoId = photoIds[i];
    if (!context.validPhotoIds.has(photoId)) {
      errors.push({
        path: `${path}/props/photoIds/${i}`,
        message: `Invalid photo ID: "${photoId}" not found in available photos`,
        code: "INVALID_PHOTO_ID",
      });
    }
  }
}

/**
 * Validates and throws if invalid.
 * Useful for fail-fast scenarios.
 */
export function assertValidSemantics(
  tree: unknown,
  context: SemanticValidationContext
): void {
  const result = validateSemantics(tree, context);
  if (!result.valid) {
    const errorMessages = result.errors
      .map((e) => `[${e.code}] ${e.path}: ${e.message}`)
      .join("\n");
    throw new Error(`Semantic validation failed:\n${errorMessages}`);
  }
}
