import { describe, it, expect } from "vitest";
import { execute, executeCodePack } from "../index.js";

describe("Executor", () => {
  describe("execute", () => {
    it("executes synchronous function successfully", async () => {
      const fn = (input: { x: number }) => ({ result: input.x * 2 });

      const result = await execute(fn, { x: 5 });

      expect(result.success).toBe(true);
      expect(result.output).toEqual({ result: 10 });
      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    });

    it("executes async function successfully", async () => {
      const fn = async (input: { x: number }) => {
        await new Promise((r) => setTimeout(r, 10));
        return { result: input.x * 2 };
      };

      const result = await execute(fn, { x: 5 });

      expect(result.success).toBe(true);
      expect(result.output).toEqual({ result: 10 });
    });

    it("times out when function takes too long", async () => {
      const fn = async () => {
        await new Promise((r) => setTimeout(r, 500));
        return { done: true };
      };

      const result = await execute(fn, {}, { timeoutMs: 50 });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("TIMEOUT");
      expect(result.error?.message).toContain("timed out");
    });

    it("catches runtime errors", async () => {
      const fn = () => {
        throw new Error("Something went wrong");
      };

      const result = await execute(fn, {});

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("RUNTIME_ERROR");
      expect(result.error?.message).toBe("Something went wrong");
    });

    it("catches async runtime errors", async () => {
      const fn = async () => {
        await new Promise((r) => setTimeout(r, 5));
        throw new Error("Async error");
      };

      const result = await execute(fn, {});

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("RUNTIME_ERROR");
      expect(result.error?.message).toBe("Async error");
    });

    it("measures execution duration", async () => {
      const fn = async () => {
        await new Promise((r) => setTimeout(r, 50));
        return { done: true };
      };

      const result = await execute(fn, {});

      expect(result.success).toBe(true);
      expect(result.durationMs).toBeGreaterThanOrEqual(40);
      expect(result.durationMs).toBeLessThan(200);
    });

    it("uses default timeout of 500ms", async () => {
      const fn = async () => {
        await new Promise((r) => setTimeout(r, 200));
        return { done: true };
      };

      const result = await execute(fn, {});

      // 200ms < 500ms, should succeed
      expect(result.success).toBe(true);
    });
  });

  describe("executeCodePack", () => {
    it("is a convenience wrapper for execute", async () => {
      const entrypoint = (input: { value: string }) => ({
        tree: { type: "Page", value: input.value },
      });

      const result = await executeCodePack(entrypoint, { value: "test" });

      expect(result.success).toBe(true);
      expect(result.output).toEqual({
        tree: { type: "Page", value: "test" },
      });
    });

    it("accepts custom timeout", async () => {
      const entrypoint = async () => {
        await new Promise((r) => setTimeout(r, 100));
        return { tree: {} };
      };

      const result = await executeCodePack(entrypoint, {}, 50);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe("TIMEOUT");
    });
  });
});
