/**
 * Change Applier Tests
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  applyChangePlan,
  getVersionHistory,
  getVersion,
  getCurrentVersion,
  restoreVersion,
  createInitialVersion,
  clearVersionStore,
} from "../applier/index.js";
import { DEFAULT_LAYOUT_CONFIG, type LayoutConfigV1 } from "../config-types.js";
import type { ChangePlan } from "../types.js";

describe("Change Applier", () => {
  const galleryId = "test-gallery";
  const baseConfig: LayoutConfigV1 = { ...DEFAULT_LAYOUT_CONFIG };

  beforeEach(() => {
    clearVersionStore();
  });

  describe("applyChangePlan", () => {
    it("applies layout type change", () => {
      const plan: ChangePlan = {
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

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion).toBeDefined();
      expect(result.newVersion!.config.layout.type).toBe("masonry");
      // Columns should be preserved from base
      expect(result.newVersion!.config.layout.columns).toBe(
        baseConfig.layout.columns
      );
    });

    it("applies column change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { columns: 4 } },
          },
        ],
        description: "Set 4 columns",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.layout.columns).toBe(4);
      expect(result.newVersion!.config.layout.type).toBe("grid");
    });

    it("applies combined layout and column change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry", columns: 4 } },
          },
        ],
        description: "Masonry with 4 columns",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.layout.type).toBe("masonry");
      expect(result.newVersion!.config.layout.columns).toBe(4);
    });

    it("applies grouping change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { grouping: { key: "event_phase" } },
          },
        ],
        description: "Group by event phase",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.grouping).toEqual({
        key: "event_phase",
      });
    });

    it("applies sort change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { sort: { key: "takenAt", direction: "desc" } },
          },
        ],
        description: "Sort newest first",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.sort).toEqual({
        key: "takenAt",
        direction: "desc",
      });
    });

    it("applies header change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { header: { showCover: false } },
          },
        ],
        description: "Hide cover",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.header?.showCover).toBe(false);
      // Other header props preserved
      expect(result.newVersion!.config.header?.showSubtitle).toBe(true);
    });

    it("applies download CTA change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { downloadCTA: { position: "hidden" } },
          },
        ],
        description: "Hide download",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.downloadCTA?.position).toBe("hidden");
    });

    it("applies selection UI change", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { selectionUI: { style: "heart" } },
          },
        ],
        description: "Use hearts",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.selectionUI?.style).toBe("heart");
    });

    it("applies brand preset", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "brand.applyPreset",
            payload: { preset: "luxury_minimal" },
          },
        ],
        description: "Apply luxury styling",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      // Luxury minimal uses masonry with 3 columns and heart selection
      expect(result.newVersion!.config.layout.type).toBe("masonry");
      expect(result.newVersion!.config.layout.columns).toBe(3);
      expect(result.newVersion!.config.selectionUI?.style).toBe("heart");
    });

    it("applies multiple operations in sequence", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { columns: 4 } },
          },
        ],
        description: "Masonry then 4 columns",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config.layout.type).toBe("masonry");
      expect(result.newVersion!.config.layout.columns).toBe(4);
    });

    it("returns error for unknown operation", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "unknown.operation" as "portal.updateLayoutConfig",
            payload: {},
          },
        ],
        description: "Unknown",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown operation type");
    });

    it("returns error for unknown brand preset", () => {
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "brand.applyPreset",
            payload: { preset: "unknown_preset" },
          },
        ],
        description: "Unknown preset",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown brand preset");
    });
  });

  describe("Version Management", () => {
    it("creates initial version", () => {
      const version = createInitialVersion(galleryId, baseConfig);

      expect(version.id).toBeDefined();
      expect(version.config).toEqual(baseConfig);
      expect(version.description).toBe("Initial configuration");
    });

    it("tracks version history", () => {
      createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "Change 1",
        createdAt: new Date().toISOString(),
      };

      applyChangePlan(plan, baseConfig, galleryId);

      const history = getVersionHistory(galleryId);
      expect(history).toHaveLength(2);
      expect(history[0].description).toBe("Initial configuration");
      expect(history[1].description).toBe("Change 1");
    });

    it("links versions with parentId", () => {
      const initial = createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "Change",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.newVersion!.parentId).toBe(initial.id);
    });

    it("gets current version", () => {
      createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "Latest",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);
      const current = getCurrentVersion(galleryId);

      expect(current!.id).toBe(result.newVersion!.id);
    });

    it("gets specific version", () => {
      const initial = createInitialVersion(galleryId, baseConfig);

      const retrieved = getVersion(galleryId, initial.id);

      expect(retrieved).toEqual(initial);
    });

    it("returns undefined for nonexistent version", () => {
      const version = getVersion(galleryId, "nonexistent");
      expect(version).toBeUndefined();
    });

    it("returns undefined for nonexistent gallery", () => {
      const current = getCurrentVersion("nonexistent-gallery");
      expect(current).toBeUndefined();
    });
  });

  describe("Version Restore", () => {
    it("restores to previous version", () => {
      const initial = createInitialVersion(galleryId, baseConfig);

      // Make some changes
      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry", columns: 4 } },
          },
        ],
        description: "Changed",
        createdAt: new Date().toISOString(),
      };

      applyChangePlan(plan, baseConfig, galleryId);

      // Restore to initial
      const result = restoreVersion(galleryId, initial.id);

      expect(result.success).toBe(true);
      expect(result.newVersion!.config).toEqual(baseConfig);
      expect(result.newVersion!.description).toContain("Restored");
    });

    it("creates new version when restoring (not delete)", () => {
      createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "Changed",
        createdAt: new Date().toISOString(),
      };

      applyChangePlan(plan, baseConfig, galleryId);

      const historyBefore = getVersionHistory(galleryId);
      expect(historyBefore).toHaveLength(2);

      restoreVersion(galleryId, historyBefore[0].id);

      const historyAfter = getVersionHistory(galleryId);
      expect(historyAfter).toHaveLength(3);
    });

    it("returns error for nonexistent version", () => {
      createInitialVersion(galleryId, baseConfig);

      const result = restoreVersion(galleryId, "nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  describe("Version Metadata", () => {
    it("stores intent ID in version", () => {
      createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "my-intent-id",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "Change",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.newVersion!.intentId).toBe("my-intent-id");
    });

    it("stores description in version", () => {
      createInitialVersion(galleryId, baseConfig);

      const plan: ChangePlan = {
        id: "plan-1",
        intentId: "intent-1",
        operations: [
          {
            type: "portal.updateLayoutConfig",
            payload: { layout: { type: "masonry" } },
          },
        ],
        description: "My custom description",
        createdAt: new Date().toISOString(),
      };

      const result = applyChangePlan(plan, baseConfig, galleryId);

      expect(result.newVersion!.description).toBe("My custom description");
    });
  });
});
