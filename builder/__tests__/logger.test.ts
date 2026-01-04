/**
 * Modification Logger Tests
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  logModification,
  markReverted,
  getAllLogs,
  getSessionLogs,
  getGalleryLogs,
  getUnmetLogs,
  getRevertedLogs,
  getStats,
  exportForTraining,
  clearLogs,
} from "../logger/index.js";
import { DEFAULT_LAYOUT_CONFIG } from "../config-types.js";
import type { IntentV1, ChangePlan } from "../types.js";

describe("Modification Logger", () => {
  const mockIntent: IntentV1 = {
    id: "intent-1",
    rawRequest: "Make it masonry",
    interpretation: "Change to masonry layout",
    category: "layout",
    expressibility: "CONFIG_EXPRESSIBLE",
    confidence: 0.95,
    parameters: { layoutType: "masonry" },
    extractedAt: new Date().toISOString(),
    modelUsed: "test-model",
  };

  const mockPlan: ChangePlan = {
    id: "plan-1",
    intentId: "intent-1",
    operations: [
      {
        type: "portal.updateLayoutConfig",
        payload: { layout: { type: "masonry" } },
      },
    ],
    description: "Change to masonry",
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    clearLogs();
  });

  describe("logModification", () => {
    it("logs a successful modification", () => {
      const log = logModification({
        sessionId: "session-1",
        galleryId: "gallery-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        configAfter: { ...DEFAULT_LAYOUT_CONFIG, layout: { type: "masonry", columns: 3 } },
        changePlan: mockPlan,
        wasApplied: true,
        workflowStage: "preview",
        processingTimeMs: 100,
      });

      expect(log.id).toBeDefined();
      expect(log.timestamp).toBeDefined();
      expect(log.sessionId).toBe("session-1");
      expect(log.wasApplied).toBe(true);
      expect(log.confidenceScore).toBe(0.95);
    });

    it("logs a declined modification", () => {
      const log = logModification({
        sessionId: "session-1",
        rawInput: "Do something weird",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        rejectionReason: "user_declined",
        workflowStage: "preview",
      });

      expect(log.wasApplied).toBe(false);
      expect(log.rejectionReason).toBe("user_declined");
    });

    it("logs an UNMET modification", () => {
      const unmetIntent: IntentV1 = {
        ...mockIntent,
        expressibility: "UNMET",
        unmetReason: "Not supported",
      };

      const log = logModification({
        sessionId: "session-1",
        rawInput: "Add watermark",
        parsedIntent: unmetIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        rejectionReason: "unmet",
        workflowStage: "preview",
      });

      expect(log.wasApplied).toBe(false);
      expect(log.rejectionReason).toBe("unmet");
    });

    it("stores all relevant metadata", () => {
      const log = logModification({
        sessionId: "session-1",
        tenantId: "tenant-1",
        galleryId: "gallery-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        configAfter: { ...DEFAULT_LAYOUT_CONFIG, layout: { type: "masonry", columns: 3 } },
        changePlan: mockPlan,
        wasApplied: true,
        workflowStage: "live",
        triggerContext: "user_initiated",
        processingTimeMs: 150,
      });

      expect(log.tenantId).toBe("tenant-1");
      expect(log.workflowStage).toBe("live");
      expect(log.triggerContext).toBe("user_initiated");
      expect(log.processingTimeMs).toBe(150);
      expect(log.modelUsed).toBe("test-model");
    });
  });

  describe("markReverted", () => {
    it("marks modification as reverted", () => {
      const log = logModification({
        sessionId: "session-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      expect(log.wasReverted).toBeUndefined();

      const success = markReverted(log.id);

      expect(success).toBe(true);

      const logs = getAllLogs();
      expect(logs[0].wasReverted).toBe(true);
    });

    it("returns false for nonexistent modification", () => {
      const success = markReverted("nonexistent");
      expect(success).toBe(false);
    });
  });

  describe("Query Functions", () => {
    beforeEach(() => {
      // Create several logs
      logModification({
        sessionId: "session-1",
        galleryId: "gallery-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      logModification({
        sessionId: "session-1",
        galleryId: "gallery-2",
        rawInput: "Use grid",
        parsedIntent: { ...mockIntent, id: "intent-2" },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      logModification({
        sessionId: "session-2",
        galleryId: "gallery-1",
        rawInput: "4 columns",
        parsedIntent: { ...mockIntent, id: "intent-3" },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "live",
      });
    });

    it("getAllLogs returns all logs", () => {
      const logs = getAllLogs();
      expect(logs).toHaveLength(3);
    });

    it("getSessionLogs filters by session", () => {
      const logs = getSessionLogs("session-1");
      expect(logs).toHaveLength(2);
      expect(logs.every((l) => l.sessionId === "session-1")).toBe(true);
    });

    it("getGalleryLogs filters by gallery", () => {
      const logs = getGalleryLogs("gallery-1");
      expect(logs).toHaveLength(2);
      expect(logs.every((l) => l.galleryId === "gallery-1")).toBe(true);
    });
  });

  describe("UNMET Tracking", () => {
    it("getUnmetLogs returns only UNMET modifications", () => {
      // Add an expressible modification
      logModification({
        sessionId: "session-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      // Add an UNMET modification
      const unmetIntent: IntentV1 = {
        ...mockIntent,
        id: "intent-unmet",
        expressibility: "UNMET",
        unmetReason: "Not supported",
      };

      logModification({
        sessionId: "session-1",
        rawInput: "Add watermark",
        parsedIntent: unmetIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        workflowStage: "preview",
      });

      const unmetLogs = getUnmetLogs();
      expect(unmetLogs).toHaveLength(1);
      expect(unmetLogs[0].rawInput).toBe("Add watermark");
    });
  });

  describe("Reverted Tracking", () => {
    it("getRevertedLogs returns only reverted modifications", () => {
      const log1 = logModification({
        sessionId: "session-1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      logModification({
        sessionId: "session-1",
        rawInput: "Use grid",
        parsedIntent: { ...mockIntent, id: "intent-2" },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      markReverted(log1.id);

      const revertedLogs = getRevertedLogs();
      expect(revertedLogs).toHaveLength(1);
      expect(revertedLogs[0].rawInput).toBe("Make it masonry");
    });
  });

  describe("Statistics", () => {
    beforeEach(() => {
      // Add various types of modifications
      logModification({
        sessionId: "s1",
        rawInput: "Make it masonry",
        parsedIntent: { ...mockIntent, category: "layout", confidence: 0.9 },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
        processingTimeMs: 100,
      });

      logModification({
        sessionId: "s1",
        rawInput: "Use grid",
        parsedIntent: { ...mockIntent, category: "layout", confidence: 0.95 },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
        processingTimeMs: 150,
      });

      logModification({
        sessionId: "s1",
        rawInput: "Group by phase",
        parsedIntent: { ...mockIntent, category: "grouping", confidence: 0.85 },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        rejectionReason: "user_declined",
        workflowStage: "preview",
        processingTimeMs: 120,
      });

      const unmetIntent: IntentV1 = {
        ...mockIntent,
        category: "unknown",
        expressibility: "UNMET",
        confidence: 0.3,
      };
      logModification({
        sessionId: "s1",
        rawInput: "Add watermark",
        parsedIntent: unmetIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        rejectionReason: "unmet",
        workflowStage: "preview",
      });
    });

    it("calculates total count", () => {
      const stats = getStats();
      expect(stats.total).toBe(4);
    });

    it("calculates applied count", () => {
      const stats = getStats();
      expect(stats.applied).toBe(2);
    });

    it("calculates application rate", () => {
      const stats = getStats();
      expect(stats.applicationRate).toBe(0.5); // 2/4
    });

    it("calculates unmet count and rate", () => {
      const stats = getStats();
      expect(stats.unmet).toBe(1);
      expect(stats.unmetRate).toBe(0.25); // 1/4
    });

    it("calculates average confidence", () => {
      const stats = getStats();
      // (0.9 + 0.95 + 0.85 + 0.3) / 4 = 0.75
      expect(stats.avgConfidence).toBe(0.75);
    });

    it("calculates average processing time", () => {
      const stats = getStats();
      // (100 + 150 + 120) / 3 = 123.33
      expect(stats.avgProcessingTimeMs).toBeCloseTo(123.33, 1);
    });

    it("breaks down by category", () => {
      const stats = getStats();
      expect(stats.byCategory.layout).toBe(2);
      expect(stats.byCategory.grouping).toBe(1);
      expect(stats.byCategory.unknown).toBe(1);
    });

    it("tracks revert rate", () => {
      const logs = getAllLogs();
      markReverted(logs[0].id);

      const stats = getStats();
      expect(stats.reverted).toBe(1);
      expect(stats.revertRate).toBe(0.5); // 1/2 applied
    });
  });

  describe("ML Training Export", () => {
    it("exports successful modifications for training", () => {
      logModification({
        sessionId: "s1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      logModification({
        sessionId: "s1",
        rawInput: "Use grid",
        parsedIntent: { ...mockIntent, id: "i2", rawRequest: "Use grid" },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: false,
        workflowStage: "preview",
      });

      const trainingData = exportForTraining();

      expect(trainingData).toHaveLength(1);
      expect(trainingData[0].input).toBe("Make it masonry");
      expect(trainingData[0].category).toBe("layout");
      expect(trainingData[0].outcomePositive).toBe(true);
    });

    it("excludes reverted modifications from training", () => {
      const log = logModification({
        sessionId: "s1",
        rawInput: "Make it masonry",
        parsedIntent: mockIntent,
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      markReverted(log.id);

      const trainingData = exportForTraining();
      expect(trainingData).toHaveLength(0);
    });

    it("includes parameters in training data", () => {
      logModification({
        sessionId: "s1",
        rawInput: "Make it masonry with 4 columns",
        parsedIntent: {
          ...mockIntent,
          parameters: { layoutType: "masonry", columns: 4 },
        },
        configBefore: DEFAULT_LAYOUT_CONFIG,
        wasApplied: true,
        workflowStage: "preview",
      });

      const trainingData = exportForTraining();

      expect(trainingData[0].parameters).toEqual({
        layoutType: "masonry",
        columns: 4,
      });
    });
  });
});
