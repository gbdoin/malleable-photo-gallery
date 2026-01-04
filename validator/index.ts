/**
 * NcUI Tree Validator
 *
 * Combines schema validation (JSON Schema) and semantic validation
 * (structural rules, photo ID validation, budgets).
 */

import { validateTree, assertValidTree, ValidationResult, ValidationError } from "./schema-validator.js";
import {
  validateSemantics,
  assertValidSemantics,
  SemanticValidationResult,
  SemanticError,
  SemanticValidationContext,
} from "./semantic-validator.js";

export {
  ValidationResult,
  ValidationError,
  SemanticValidationResult,
  SemanticError,
  SemanticValidationContext,
};

export interface FullValidationResult {
  valid: boolean;
  schemaErrors: ValidationError[];
  semanticErrors: SemanticError[];
}

/**
 * Performs full validation: schema + semantic.
 *
 * @param tree - The NcUI tree to validate
 * @param context - Validation context (valid photo IDs, etc.)
 * @returns FullValidationResult with all errors
 */
export function validateNcuiTree(
  tree: unknown,
  context: SemanticValidationContext
): FullValidationResult {
  // First, validate schema
  const schemaResult = validateTree(tree);

  // If schema is invalid, don't bother with semantic validation
  if (!schemaResult.valid) {
    return {
      valid: false,
      schemaErrors: schemaResult.errors,
      semanticErrors: [],
    };
  }

  // Schema is valid, now check semantic rules
  const semanticResult = validateSemantics(tree, context);

  return {
    valid: semanticResult.valid,
    schemaErrors: [],
    semanticErrors: semanticResult.errors,
  };
}

/**
 * Validates and throws if invalid.
 * Includes both schema and semantic errors in the exception.
 */
export function assertValidNcuiTree(
  tree: unknown,
  context: SemanticValidationContext
): void {
  const result = validateNcuiTree(tree, context);

  if (!result.valid) {
    const schemaMessages = result.schemaErrors
      .map((e) => `[SCHEMA] ${e.path}: ${e.message}`)
      .join("\n");

    const semanticMessages = result.semanticErrors
      .map((e) => `[${e.code}] ${e.path}: ${e.message}`)
      .join("\n");

    const allMessages = [schemaMessages, semanticMessages]
      .filter((m) => m.length > 0)
      .join("\n");

    throw new Error(`NcUI tree validation failed:\n${allMessages}`);
  }
}

// Re-export individual validators for advanced use cases
export { validateTree, validateTreeAsync, assertValidTree, initValidator } from "./schema-validator.js";
export { validateSemantics, assertValidSemantics } from "./semantic-validator.js";
