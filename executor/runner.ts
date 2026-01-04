/**
 * Simple Executor
 *
 * Executes code pack with timeout.
 * V1: No isolation (code pack is platform-authored, not arbitrary tenant code).
 *
 * Deferred to V2: Full isolated-vm sandbox, memory limits, circuit breaker.
 */

/**
 * Result from code pack execution.
 */
export interface ExecutionResult<T> {
  success: boolean;
  output?: T;
  error?: ExecutionError;
  durationMs: number;
}

export interface ExecutionError {
  code: "TIMEOUT" | "RUNTIME_ERROR" | "INVALID_OUTPUT";
  message: string;
  stack?: string;
}

/**
 * Options for execution.
 */
export interface ExecutionOptions {
  /** Timeout in milliseconds (default: 500ms) */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 500;

/**
 * Executes a code pack function with timeout.
 *
 * @param fn - The code pack entrypoint function
 * @param input - The input to pass to the function
 * @param options - Execution options (timeout, etc.)
 * @returns ExecutionResult with output or error
 */
export async function execute<TInput, TOutput>(
  fn: (input: TInput) => Promise<TOutput> | TOutput,
  input: TInput,
  options: ExecutionOptions = {}
): Promise<ExecutionResult<TOutput>> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const startTime = performance.now();

  try {
    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new TimeoutError(`Execution timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    // Race between execution and timeout
    const result = await Promise.race([
      Promise.resolve(fn(input)),
      timeoutPromise,
    ]);

    const durationMs = performance.now() - startTime;

    return {
      success: true,
      output: result,
      durationMs,
    };
  } catch (error) {
    const durationMs = performance.now() - startTime;

    if (error instanceof TimeoutError) {
      return {
        success: false,
        error: {
          code: "TIMEOUT",
          message: error.message,
        },
        durationMs,
      };
    }

    // Runtime error
    const err = error as Error;
    return {
      success: false,
      error: {
        code: "RUNTIME_ERROR",
        message: err.message || "Unknown error",
        stack: err.stack,
      },
      durationMs,
    };
  }
}

/**
 * Custom timeout error for identification.
 */
class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeoutError";
  }
}

/**
 * Convenience function for executing the portal gallery component.
 *
 * This is the main entry point for running the code pack.
 */
export async function executeCodePack<TInput, TOutput>(
  entrypoint: (input: TInput) => Promise<TOutput> | TOutput,
  input: TInput,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<ExecutionResult<TOutput>> {
  return execute(entrypoint, input, { timeoutMs });
}
