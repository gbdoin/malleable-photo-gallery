/**
 * Change Planner Tests
 */

import { describe, it, expect } from "vitest";
import { planChanges, validateChangePlan } from "../planner/index.js";
import type { IntentV1 } from "../types.js";

describe("Change Planner", () => {
  const baseIntent: IntentV1 = {
    id: "intent-123",
    rawRequest: "test request",
    interpretation: "test interpretation",
    category: "layout",
    expressibility: "CONFIG_EXPRESSIBLE",
    confidence: 0.95,
    parameters: {},
    extractedAt: new Date().toISOString(),
    modelUsed: "test-model",
  };

  describe("Layout changes", () => {
    it("plans masonry layout change", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: { layoutType: "masonry" },
      };

      const plan = planChanges(intent);

      expect(plan).not.toBeNull();
      expect(plan!.operations).toHaveLength(1);
      expect(plan!.operations[0].type).toBe("portal.updateLayoutConfig");
      expect(plan!.operations[0].payload).toEqual({
        layout: { type: "masonry" },
      });
      expect(plan!.description).toContain("masonry");
    });

    it("plans column change", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: { columns: 4 },
      };

      const plan = planChanges(intent);

      expect(plan).not.toBeNull();
      expect(plan!.operations[0].payload).toEqual({
        layout: { columns: 4 },
      });
    });

    it("plans combined layout and column change", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: { layoutType: "masonry", columns: 4 },
      };

      const plan = planChanges(intent);

      expect(plan).not.toBeNull();
      expect(plan!.operations[0].payload).toEqual({
        layout: { type: "masonry", columns: 4 },
      });
      expect(plan!.description).toContain("masonry");
      expect(plan!.description).toContain("4");
    });
  });

  describe("Grouping changes", () => {
    it("plans grouping by key", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "grouping",
        parameters: { groupingKey: "event_phase" },
      };

      const plan = planChanges(intent);

      expect(plan).not.toBeNull();
      expect(plan!.operations[0].payload).toEqual({
        grouping: { key: "event_phase" },
      });
    });

    it("plans grouping with order", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "grouping",
        parameters: {
          groupingKey: "event_phase",
          groupingOrder: ["ceremony", "reception"],
        },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        grouping: {
          key: "event_phase",
          order: ["ceremony", "reception"],
        },
      });
    });
  });

  describe("Sorting changes", () => {
    it("plans sort by takenAt descending", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "sorting",
        parameters: { sortKey: "takenAt", sortDirection: "desc" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        sort: { key: "takenAt", direction: "desc" },
      });
      expect(plan!.description).toContain("newest");
    });

    it("plans sort ascending", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "sorting",
        parameters: { sortDirection: "asc" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        sort: { direction: "asc" },
      });
      expect(plan!.description).toContain("oldest");
    });
  });

  describe("Header changes", () => {
    it("plans hide cover", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "header",
        parameters: { showCover: false },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        header: { showCover: false },
      });
      expect(plan!.description).toContain("Hide cover");
    });

    it("plans show subtitle", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "header",
        parameters: { showSubtitle: true },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        header: { showSubtitle: true },
      });
    });
  });

  describe("Download CTA changes", () => {
    it("plans hide download", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "download",
        parameters: { downloadPosition: "hidden" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        downloadCTA: { position: "hidden" },
      });
      expect(plan!.description).toContain("Hide download");
    });

    it("plans move download to top", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "download",
        parameters: { downloadPosition: "top" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        downloadCTA: { position: "top" },
      });
      expect(plan!.description).toContain("top");
    });
  });

  describe("Selection UI changes", () => {
    it("plans heart selection style", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "selection",
        parameters: { selectionStyle: "heart" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toEqual({
        selectionUI: { style: "heart" },
      });
      expect(plan!.description).toContain("heart");
    });
  });

  describe("Brand presets", () => {
    it("plans luxury minimal preset", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "brand",
        parameters: { brandPreset: "luxury_minimal" },
      };

      const plan = planChanges(intent);

      expect(plan).not.toBeNull();
      expect(plan!.operations).toHaveLength(1);
      expect(plan!.operations[0].type).toBe("brand.applyPreset");
      expect(plan!.operations[0].payload).toHaveProperty("preset", "luxury_minimal");
      expect(plan!.description).toContain("luxury_minimal");
    });

    it("plans editorial bold preset", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        category: "brand",
        parameters: { brandPreset: "editorial_bold" },
      };

      const plan = planChanges(intent);

      expect(plan!.operations[0].payload).toHaveProperty("preset", "editorial_bold");
    });
  });

  describe("UNMET intents", () => {
    it("returns null for UNMET intents", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        expressibility: "UNMET",
        unmetReason: "Not supported",
      };

      const plan = planChanges(intent);

      expect(plan).toBeNull();
    });
  });

  describe("Empty parameters", () => {
    it("returns null when no changes to make", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: {},
      };

      const plan = planChanges(intent);

      expect(plan).toBeNull();
    });
  });

  describe("Plan metadata", () => {
    it("includes intent ID", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        id: "my-intent-id",
        parameters: { layoutType: "grid" },
      };

      const plan = planChanges(intent);

      expect(plan!.intentId).toBe("my-intent-id");
    });

    it("includes timestamp", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: { columns: 3 },
      };

      const before = new Date().toISOString();
      const plan = planChanges(intent);
      const after = new Date().toISOString();

      expect(plan!.createdAt).toBeDefined();
      expect(plan!.createdAt >= before).toBe(true);
      expect(plan!.createdAt <= after).toBe(true);
    });

    it("generates unique plan ID", () => {
      const intent: IntentV1 = {
        ...baseIntent,
        parameters: { layoutType: "masonry" },
      };

      const plan1 = planChanges(intent);
      const plan2 = planChanges(intent);

      expect(plan1!.id).not.toBe(plan2!.id);
    });
  });
});

describe("Plan Validation", () => {
  it("validates a correct plan", () => {
    const plan = {
      id: "plan-123",
      intentId: "intent-456",
      operations: [
        {
          type: "portal.updateLayoutConfig" as const,
          payload: { layout: { type: "masonry" } },
        },
      ],
      description: "Change to masonry",
      createdAt: new Date().toISOString(),
    };

    const errors = validateChangePlan(plan);
    expect(errors).toHaveLength(0);
  });

  it("rejects plan without ID", () => {
    const plan = {
      id: "",
      intentId: "intent-456",
      operations: [{ type: "portal.updateLayoutConfig" as const, payload: {} }],
      description: "test",
      createdAt: new Date().toISOString(),
    };

    const errors = validateChangePlan(plan);
    expect(errors).toContain("Missing plan ID");
  });

  it("rejects plan without operations", () => {
    const plan = {
      id: "plan-123",
      intentId: "intent-456",
      operations: [],
      description: "test",
      createdAt: new Date().toISOString(),
    };

    const errors = validateChangePlan(plan);
    expect(errors).toContain("No operations in plan");
  });

  it("rejects unknown operation type", () => {
    const plan = {
      id: "plan-123",
      intentId: "intent-456",
      operations: [
        { type: "unknown.operation" as "portal.updateLayoutConfig", payload: {} },
      ],
      description: "test",
      createdAt: new Date().toISOString(),
    };

    const errors = validateChangePlan(plan);
    expect(errors).toContain("Unknown operation type: unknown.operation");
  });
});
