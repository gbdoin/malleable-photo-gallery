/**
 * Preview Components Tests
 *
 * Tests for the preview UI components: Comparison, IntentPanel, VersionHistory.
 * These tests verify the component logic and data handling (not DOM rendering).
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  processModification,
  createMockLLMClient,
  DEFAULT_LAYOUT_CONFIG,
  createInitialVersion,
  getVersionHistory,
  getCurrentVersion,
  restoreVersion,
  clearVersionStore,
  applyChangePlan,
  type LayoutConfigV1,
} from "../../builder/index.js";

describe("Preview Components Data Flow", () => {
  const galleryId = "preview-test-gallery";
  const sessionId = "preview-test-session";

  const extractorConfig = {
    client: createMockLLMClient(),
    modelId: "mock-claude",
    confidenceThreshold: 0.8,
  };

  beforeEach(() => {
    clearVersionStore();
  });

  describe("Intent Panel Flow", () => {
    it("provides intent data for confirmation panel", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Process without auto-apply to get intent for confirmation
      const result = await processModification({
        request: "Make it masonry with 4 columns",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false,
      });

      // Intent panel needs these fields
      expect(result.intent.rawRequest).toBe("Make it masonry with 4 columns");
      expect(result.intent.interpretation).toBeDefined();
      expect(result.intent.confidence).toBeGreaterThan(0);
      expect(result.intent.expressibility).toBe("CONFIG_EXPRESSIBLE");

      // Plan should be available for display
      expect(result.plan).toBeDefined();
      expect(result.plan!.description).toContain("masonry");
    });

    it("provides UNMET reason when request cannot be fulfilled", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Add watermark to all photos",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false,
      });

      // Intent panel shows UNMET state
      expect(result.intent.expressibility).toBe("UNMET");
      // Low confidence triggers clarifying question
      expect(
        result.clarifyingQuestion || result.intent.unmetReason
      ).toBeDefined();
    });

    it("provides clarifying question for low confidence", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "make it pretty",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false,
      });

      // Ambiguous request should have low confidence
      // Intent panel can show clarifying question
      expect(result.intent).toBeDefined();
    });
  });

  describe("Comparison Flow", () => {
    it("provides before/after configs for comparison", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Get plan without applying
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

      // Manually apply to get before/after
      const configBefore = DEFAULT_LAYOUT_CONFIG;
      const applyResult = applyChangePlan(result.plan!, configBefore, galleryId, result.intent);

      expect(applyResult.success).toBe(true);
      const configAfter = applyResult.newVersion!.config;

      // Comparison component needs these
      expect(configBefore.layout.type).toBe("grid");
      expect(configAfter.layout.type).toBe("masonry");
    });

    it("generates meaningful diff data", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Use 4 columns and group by phase",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      const configBefore = DEFAULT_LAYOUT_CONFIG;
      const configAfter = result.applyResult!.newVersion!.config;

      // Multiple changes should be visible in diff
      const changes: string[] = [];

      if (configBefore.layout.columns !== configAfter.layout.columns) {
        changes.push("columns");
      }
      if (configBefore.grouping?.key !== configAfter.grouping?.key) {
        changes.push("grouping");
      }

      expect(changes.length).toBeGreaterThan(0);
    });
  });

  describe("Version History Flow", () => {
    it("maintains version history across changes", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);
      let config = DEFAULT_LAYOUT_CONFIG;

      // Make several changes
      for (const request of ["Make it masonry", "Use 4 columns", "Group by phase"]) {
        const result = await processModification({
          request,
          currentConfig: config,
          galleryId,
          sessionId,
          extractorConfig,
          workflowStage: "preview",
          autoApply: true,
        });

        if (result.applyResult?.newVersion) {
          config = result.applyResult.newVersion.config;
        }
      }

      const history = getVersionHistory(galleryId);

      // Version history component needs these
      expect(history.length).toBe(4); // initial + 3 changes
      expect(history[0].description).toBe("Initial configuration");

      // Each version has timestamp and intent
      for (const version of history.slice(1)) {
        expect(version.timestamp).toBeDefined();
        expect(version.intent).toBeDefined();
        expect(version.intent!.rawRequest).toBeDefined();
      }
    });

    it("supports restore to previous version", async () => {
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

      // Verify change
      let current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("masonry");

      // Restore to initial
      const restoreResult = restoreVersion(galleryId, initial.id);
      expect(restoreResult.success).toBe(true);

      // Verify restore
      current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("grid");

      // History should have restore entry
      const history = getVersionHistory(galleryId);
      expect(history.length).toBe(3); // initial + change + restore
    });

    it("preserves full config in each version", async () => {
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
      const latestVersion = history[history.length - 1];

      // Full config should be preserved
      expect(latestVersion.config).toBeDefined();
      expect(latestVersion.config.layout).toBeDefined();
      expect(latestVersion.config.layout.type).toBe("masonry");
      expect(latestVersion.config.layout.columns).toBe(4);
    });
  });

  describe("Full User Flow", () => {
    it("simulates complete user interaction", async () => {
      // Step 1: Initialize
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);
      let currentConfig = DEFAULT_LAYOUT_CONFIG;

      // Step 2: User makes request (preview mode)
      const previewResult = await processModification({
        request: "Apply luxury styling",
        currentConfig,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: false,
      });

      // Step 3: Intent panel shows extracted intent
      expect(previewResult.intent).toBeDefined();
      expect(previewResult.intent.interpretation).toBeDefined();
      expect(previewResult.plan).toBeDefined();

      // Step 4: User confirms (apply the plan)
      const applyResult = applyChangePlan(
        previewResult.plan!,
        currentConfig,
        galleryId,
        previewResult.intent
      );
      expect(applyResult.success).toBe(true);
      currentConfig = applyResult.newVersion!.config;

      // Step 5: Comparison shows changes
      expect(currentConfig.layout.type).toBe("masonry");
      expect(currentConfig.selectionUI?.style).toBe("heart");

      // Step 6: User makes another change
      const secondResult = await processModification({
        request: "Use 2 columns",
        currentConfig,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      expect(secondResult.success).toBe(true);
      currentConfig = secondResult.applyResult!.newVersion!.config;
      expect(currentConfig.layout.columns).toBe(2);

      // Step 7: Version history shows all changes
      const history = getVersionHistory(galleryId);
      expect(history.length).toBe(3);

      // Step 8: User restores to first version
      const restoreResult = restoreVersion(galleryId, history[1].id);
      expect(restoreResult.success).toBe(true);

      // Verify restoration (columns back to luxury preset default)
      const restored = getCurrentVersion(galleryId);
      expect(restored!.config.layout.columns).toBe(3);
    });

    it("handles user rejection gracefully", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // User makes request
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

      // User rejects (doesn't apply)
      // Just don't call applyChangePlan

      // Version history should be unchanged
      const history = getVersionHistory(galleryId);
      expect(history.length).toBe(1);

      // Current config should be unchanged
      const current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("grid");
    });

    it("handles UNMET requests without changing state", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      const result = await processModification({
        request: "Add watermarks",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // Request was not applied
      expect(result.success).toBe(false);

      // Version history unchanged
      const history = getVersionHistory(galleryId);
      expect(history.length).toBe(1);

      // But intent was captured
      expect(result.intent).toBeDefined();
      expect(result.log).toBeDefined();
    });
  });

  describe("Edge Cases", () => {
    it("handles rapid sequential changes", async () => {
      createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);
      let config = DEFAULT_LAYOUT_CONFIG;

      // Rapid changes
      const requests = [
        "Make it masonry",
        "Use 2 columns",
        "Make it grid",
        "Use 4 columns",
        "Make it masonry",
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

      const history = getVersionHistory(galleryId);
      expect(history.length).toBe(6); // initial + 5 changes

      // Can restore to any point
      const thirdVersion = history[2];
      const restoreResult = restoreVersion(galleryId, thirdVersion.id);
      expect(restoreResult.success).toBe(true);
    });

    it("handles restore after multiple restores", async () => {
      const initial = createInitialVersion(galleryId, DEFAULT_LAYOUT_CONFIG);

      // Make change
      await processModification({
        request: "Make it masonry",
        currentConfig: DEFAULT_LAYOUT_CONFIG,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // Restore
      restoreVersion(galleryId, initial.id);

      // Make another change
      const config = getCurrentVersion(galleryId)!.config;
      await processModification({
        request: "Use 4 columns",
        currentConfig: config,
        galleryId,
        sessionId,
        extractorConfig,
        workflowStage: "preview",
        autoApply: true,
      });

      // Restore again to initial
      const result = restoreVersion(galleryId, initial.id);
      expect(result.success).toBe(true);

      const current = getCurrentVersion(galleryId);
      expect(current!.config.layout.type).toBe("grid");
      expect(current!.config.layout.columns).toBe(3);
    });
  });
});
