/**
 * NcUI Tree Schema Validator
 *
 * Validates NcUI trees against the JSON Schema definition.
 * Uses Ajv for JSON Schema draft 2020-12 support.
 */

import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to schema file (relative to this file in platform/validator/)
// Goes up to malleable-v1-scaffold root, then into nested malleable-v1-scaffold/schemas/
const SCHEMA_PATH = join(
  __dirname,
  "../../malleable-v1-scaffold/schemas/ncui-tree/1.0.0.json"
);

export interface ValidationError {
  path: string;
  message: string;
  keyword: string;
  params: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// Ajv types - we use 'any' to work around ESM import issues
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ValidateFunction = (data: unknown) => boolean & { errors?: any[] };

/**
 * Loads and compiles the NcUI tree schema.
 * Caches the compiled validator for reuse.
 */
let cachedValidator: ValidateFunction | null = null;

async function getValidator(): Promise<ValidateFunction> {
  if (cachedValidator) {
    return cachedValidator;
  }

  // Dynamic import with type assertions to handle ESM/CJS interop issues
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ajvModule = (await import("ajv/dist/2020.js")) as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ajvFormatsModule = (await import("ajv-formats")) as any;

  const Ajv = ajvModule.default || ajvModule;
  const addFormats = ajvFormatsModule.default || ajvFormatsModule;

  // Create Ajv instance with draft 2020-12 support
  const ajv = new Ajv({
    strict: false, // Schema uses some patterns that strict mode doesn't like
    allErrors: true, // Collect all errors, not just first
    verbose: true,
  });
  addFormats(ajv);

  // Load schema
  const schemaText = readFileSync(SCHEMA_PATH, "utf-8");
  const schema = JSON.parse(schemaText);

  // Compile and cache
  cachedValidator = ajv.compile(schema) as ValidateFunction;
  return cachedValidator;
}

/**
 * Converts Ajv errors to our ValidationError format.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatErrors(ajvErrors: any[] | null | undefined): ValidationError[] {
  if (!ajvErrors) {
    return [];
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ajvErrors.map((err: any) => ({
    path: err.instancePath || "/",
    message: err.message || "Unknown validation error",
    keyword: err.keyword,
    params: err.params as Record<string, unknown>,
  }));
}

/**
 * Validates an NcUI tree against the schema.
 *
 * @param tree - The NcUI tree to validate (should be a Page node at root)
 * @returns ValidationResult with valid flag and any errors
 */
export async function validateTreeAsync(tree: unknown): Promise<ValidationResult> {
  const validate = await getValidator();
  const valid = validate(tree);

  return {
    valid: valid === true,
    errors: formatErrors((validate as { errors?: unknown[] }).errors as unknown[]),
  };
}

/**
 * Synchronous validation (uses cached validator, throws if not initialized).
 */
export function validateTree(tree: unknown): ValidationResult {
  if (!cachedValidator) {
    throw new Error("Validator not initialized. Call initValidator() first or use validateTreeAsync().");
  }

  const valid = cachedValidator(tree);
  return {
    valid: valid === true,
    errors: formatErrors((cachedValidator as { errors?: unknown[] }).errors as unknown[]),
  };
}

/**
 * Initialize the validator (call this at startup).
 */
export async function initValidator(): Promise<void> {
  await getValidator();
}

/**
 * Validates and throws if invalid.
 * Useful for fail-fast scenarios.
 */
export async function assertValidTree(tree: unknown): Promise<void> {
  const result = await validateTreeAsync(tree);
  if (!result.valid) {
    const errorMessages = result.errors
      .map((e) => `${e.path}: ${e.message}`)
      .join("\n");
    throw new Error(`Invalid NcUI tree:\n${errorMessages}`);
  }
}
