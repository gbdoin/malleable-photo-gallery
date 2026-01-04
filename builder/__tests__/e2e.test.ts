/**
 * End-to-End Builder Tests
 *
 * Tests the full modification pipeline:
 * Natural language → Intent → Plan → Apply → Log
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  processModification,
  createMockLLMClient,
  DEFAULT_LAYOUT_CONFIG,
  clearVersionStore,
  clearLogs,
  getVersionHistory,
  getCurrentVersion,
  getAllLogs,
  getStats,
  restoreVersion,
  createInitialVersion,
  applyChangePlan,
} from "../index.js";

describe("End-to-End Builder", () => {
  const galleryId = "test-gallery";
  const sessionId = "test-session";

  const extractorConfig = {
    client: createMockLLMClient(),
    modelId: "mock-claude",
    confidenceThreshold: 0.8,
  };

  beforeEach(() => {
    clearVersionStore();
    clearLogs();
  });

  describe("'Make it masonry with 4 columns'", () => {
    it("processes the full modification pipeline", async () => {
      // Initialize gallery with default config
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Process the request
      const result = await processModification({
        request: "Make it masonry with 4 columns",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // Should succeed
      expect(result.success).toBe(true);

      // Intent should be extracted correctly
      expect(result.intent.category).toBe("layout");
      expect(result.intent.expressibility).toBe("CONFIG_EXPRESSIBLE");
      expect(result.intent.parameters.layoutType).toBe("masonry");
      expect(result.intent.parameters.columns).toBe(4);
      expect(result.intent.confidence).toBeGreaterThan(0.8);

      // Plan should be created
      expect(result.plan).toBeDefined();
      expect(result.plan!.operations).toHaveLength(1);
      expect(result.plan!.description).toContain("masonry");
      expect(result.plan!.description).toContain("4");

      // Should be applied
      expect(result.applyResult).toBeDefined();
      expect(result.applyResult!.success).toBe(true);

      // New config should be correct
      const newConfig = result.applyResult!.newVersion!.config;
      expect(newConfig.layout.type).toBe("masonry");
      expect(newConfig.layout.columns).toBe(4);

      // Log should be created
      expect(result.log).toBeDefined();
      expect(result.log.wasApplied).toBe(true);
      expect(result.log.rawInput).toBe("Make it masonry with 4 columns");
    });

    it("creates version history", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      await processModification({
        request: "Make it masonry with 4 columns",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(2);
      expect(history[0].description).toBe("Initial configuration");
      expect(history[1].config.layout.type).toBe("masonry");
    });

    it("logs the modification", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      await processModification({
        request: "Make it masonry with 4 columns",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      const logs = getAllLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].wasApplied).toBe(true);
      expect(logs[0].configAfter?.layout.type).toBe("masonry");
    });
  });

  describe("Multi-step conversation", () => {
    it("applies sequential modifications", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);
      let currentConfig = DEFAULT_LAYOUT_CONFIG;

      // Step 1: Change to masonry
      const result1 = await processModification({
        request: "Make it masonry",
        currentConfig,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result1.success).toBe(true);
      currentConfig = result1.applyResult!.newVersion!.config;
      expect(currentConfig.layout.type).toBe("masonry");

      // Step 2: Change columns
      const result2 = await processModification({
        request: "Use 4 columns",
        currentConfig,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result2.success).toBe(true);
      currentConfig = result2.applyResult!.newVersion!.config;
      expect(currentConfig.layout.columns).toBe(4);

      // Step 3: Group by event phase
      const result3 = await processModification({
        request: "Group by ceremony and reception",
        currentConfig,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result3.success).toBe(true);
      currentConfig = result3.applyResult!.newVersion!.config;
      expect(currentConfig.grouping?.key).toBe("event_phase");

      // Verify version history
      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(4); // initial + 3 changes

      // Verify logs
      const logs = getAllLogs();
      expect(logs).toHaveLength(3);
      expect(logs.every((l) => l.wasApplied)).toBe(true);
    });

    it("allows restoring to previous version", async () => {
      const initial = createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Make a change
      await processModification({
        request: "Make it masonry with 4 columns",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // Verify change was applied
      let current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("masonry");

      // Restore to initial
      const restoreResult = restoreVersion(galleryId, initial.id);
      expect(restoreResult.success).toBe(true);

      // Verify restoration
      current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("grid");
      expect(current!.config.layout.columns).toBe(3);

      // History should have 3 entries now
      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(3);
    });
  });

  describe("Preview mode (no auto-apply)", () => {
    it("returns plan without applying", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Make it masonry",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false, // Preview mode
      });

      expect(result.success).toBe(true);
      expect(result.intent).toBeDefined();
      expect(result.plan).toBeDefined();
      expect(result.applyResult).toBeUndefined();

      // Config should not be changed
      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(1);

      // Log should show not applied
      expect(result.log.wasApplied).toBe(false);
    });

    it("allows manual application of returned plan", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Get plan in preview mode
      const result = await processModification({
        request: "Make it masonry",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false,
      });

      expect(result.plan).toBeDefined();

      // Manually apply the plan
      const applyResult = applyChangePlan(
        result.plan!,
        DEFAULT_LAYOUT_CONFIG,
        galleryId
      );

      expect(applyResult.success).toBe(true);
      expect(applyResult.newVersion!.config.layout.type).toBe("masonry");
    });
  });

  describe("UNMET requests", () => {
    it("handles unsupported modifications gracefully", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Add a custom watermark to all photos",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result.success).toBe(false);
      expect(result.intent.expressibility).toBe("UNMET");

      // Low confidence (0.5) triggers clarifying question path
      // Since confidence < threshold, clarifyingQuestion is returned
      expect(result.clarifyingQuestion).toBeDefined();

      // Config should not change
      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(1);

      // Log should capture the request
      expect(result.log.wasApplied).toBe(false);
    });

    it("tracks UNMET requests in stats", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Successful modification
      await processModification({
        request: "Make it masonry",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // UNMET modification
      await processModification({
        request: "Add watermark",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      const stats = getStats();
      expect(stats.total).toBe(2);
      expect(stats.applied).toBe(1);
      expect(stats.unmet).toBe(1);
      expect(stats.unmetRate).toBe(0.5);
    });
  });

  describe("Brand presets", () => {
    it("applies luxury minimal preset", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Apply luxury styling",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result.success).toBe(true);
      const config = result.applyResult!.newVersion!.config;

      // Luxury minimal preset settings
      expect(config.layout.type).toBe("masonry");
      expect(config.layout.columns).toBe(3);
      expect(config.selectionUI?.style).toBe("heart");
    });

    it("applies editorial bold preset", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Make it bold and editorial",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(result.success).toBe(true);
      const config = result.applyResult!.newVersion!.config;

      // Editorial bold preset settings
      expect(config.layout.type).toBe("masonry");
      expect(config.layout.columns).toBe(2);
      expect(config.selectionUI?.style).toBe("star");
    });
  });

  describe("Statistics and analytics", () => {
    it("tracks comprehensive modification stats", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);
      let config = DEFAULT_LAYOUT_CONFIG;

      // Multiple modifications of different types
      const requests = [
        "Make it masonry",
        "Use 4 columns",
        "Group by ceremony and reception",
        "Hide the download button",
        "Add watermark", // UNMET
      ];

      for (const request of requests) {
        const result = await processModification({
          request,
          currentConfig: config,
          galleryId,
          sessionId,
          extractorConfig,
          workflowStage: "preview",
          autoApply: true,
        });

        if (result.success && result.applyResult?.newVersion) {
          config = result.applyResult.newVersion.config;
        }
      }

      const stats = getStats();

      expect(stats.total).toBe(5);
      expect(stats.applied).toBe(4);
      expect(stats.unmet).toBe(1);
      expect(stats.byCategory.layout).toBe(2);
      expect(stats.byCategory.grouping).toBe(1);
      expect(stats.byCategory.download).toBe(1);
      expect(stats.avgConfidence).toBeGreaterThan(0);
    });
  });
});
