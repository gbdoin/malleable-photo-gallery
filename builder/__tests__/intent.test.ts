/**
 * Intent Extractor Tests
 */

import { describe, it, expect } from "vitest";
import { extractIntent, validateIntent } from "../intent/index.js";
import { createMockLLMClient } from "../intent/mock-client.js";
import type { IntentV1 } from "../types.js";

describe("Intent Extractor", () => {
  const mockClient = createMockLLMClient();
  const config = {
    client: mockClient,
    modelId: "mock-claude",
    confidenceThreshold: 0.8,
  };

  describe("Layout modifications", () => {
    it("extracts masonry layout intent", async () => {
      const result = await extractIntent("Make it masonry", config);

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("layout");
      expect(result.intent?.expressibility).toBe("CONFIG_EXPRESSIBLE");
      expect(result.intent?.parameters.layoutType).toBe("masonry");
      expect(result.intent?.confidence).toBeGreaterThan(0.8);
    });

    it("extracts grid layout intent", async () => {
      const result = await extractIntent("Switch to grid view", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.layoutType).toBe("grid");
    });

    it("extracts column count", async () => {
      const result = await extractIntent("Use 4 columns", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.columns).toBe(4);
    });

    it("extracts combined layout and columns", async () => {
      const result = await extractIntent(
        "Make it masonry with 4 columns",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.layoutType).toBe("masonry");
      expect(result.intent?.parameters.columns).toBe(4);
    });
  });

  describe("Grouping modifications", () => {
    it("extracts grouping by event phase", async () => {
      const result = await extractIntent(
        "Group photos by ceremony and reception",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("grouping");
      expect(result.intent?.parameters.groupingKey).toBe("event_phase");
    });

    it("extracts grouping by location", async () => {
      const result = await extractIntent("Group by location", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.groupingKey).toBe("location");
    });
  });

  describe("Sorting modifications", () => {
    it("extracts newest first sorting", async () => {
      const result = await extractIntent("Show newest photos first", config);

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("sorting");
      expect(result.intent?.parameters.sortKey).toBe("takenAt");
      expect(result.intent?.parameters.sortDirection).toBe("desc");
    });

    it("extracts chronological sorting", async () => {
      const result = await extractIntent(
        "Sort chronologically oldest first",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.sortDirection).toBe("asc");
    });
  });

  describe("Download CTA modifications", () => {
    it("extracts hide download intent", async () => {
      const result = await extractIntent("Hide the download button", config);

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("download");
      expect(result.intent?.parameters.downloadPosition).toBe("hidden");
    });

    it("extracts download at top intent", async () => {
      const result = await extractIntent(
        "Put download button at the top",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.downloadPosition).toBe("top");
    });
  });

  describe("Selection UI modifications", () => {
    it("extracts heart selection style", async () => {
      const result = await extractIntent(
        "Use hearts for favorites",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("selection");
      expect(result.intent?.parameters.selectionStyle).toBe("heart");
    });

    it("extracts star selection style", async () => {
      const result = await extractIntent("Use star icons", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.selectionStyle).toBe("star");
    });
  });

  describe("Brand presets", () => {
    it("extracts luxury minimal preset", async () => {
      const result = await extractIntent("Apply luxury styling", config);

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("brand");
      expect(result.intent?.parameters.brandPreset).toBe("luxury_minimal");
    });

    it("extracts editorial bold preset", async () => {
      const result = await extractIntent("Make it bold and editorial", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.brandPreset).toBe("editorial_bold");
    });

    it("extracts classic preset", async () => {
      const result = await extractIntent("Go for a classic look", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.brandPreset).toBe("classic");
    });
  });

  describe("Header modifications", () => {
    it("extracts hide cover intent", async () => {
      const result = await extractIntent("Hide the cover photo", config);

      expect(result.success).toBe(true);
      expect(result.intent?.category).toBe("header");
      expect(result.intent?.parameters.showCover).toBe(false);
    });

    it("extracts show cover intent", async () => {
      const result = await extractIntent("Show the cover image", config);

      expect(result.success).toBe(true);
      expect(result.intent?.parameters.showCover).toBe(true);
    });
  });

  describe("UNMET requests", () => {
    it("returns UNMET for unclear requests", async () => {
      const result = await extractIntent("hi", config);

      expect(result.success).toBe(true);
      expect(result.intent?.expressibility).toBe("UNMET");
      expect(result.intent?.category).toBe("unknown");
      expect(result.intent?.clarifyingQuestion).toBeDefined();
    });

    it("returns UNMET for unsupported modifications", async () => {
      const result = await extractIntent(
        "Add a custom watermark to all photos with my logo",
        config
      );

      expect(result.success).toBe(true);
      expect(result.intent?.expressibility).toBe("UNMET");
      expect(result.intent?.unmetReason).toBeDefined();
    });
  });

  describe("Metadata", () => {
    it("includes raw request in intent", async () => {
      const request = "Make it masonry with 3 columns";
      const result = await extractIntent(request, config);

      expect(result.intent?.rawRequest).toBe(request);
    });

    it("includes timestamp", async () => {
      const result = await extractIntent("Use grid layout", config);

      expect(result.intent?.extractedAt).toBeDefined();
      expect(new Date(result.intent!.extractedAt).getTime()).toBeLessThanOrEqual(
        Date.now()
      );
    });

    it("includes model ID", async () => {
      const result = await extractIntent("Use masonry", config);

      expect(result.intent?.modelUsed).toBe("mock-claude");
    });

    it("measures processing time", async () => {
      const result = await extractIntent("4 columns", config);

      expect(result.processingTimeMs).toBeGreaterThanOrEqual(0);
    });
  });
});

describe("Intent Validation", () => {
  const validIntent: IntentV1 = {
    id: "test-id",
    rawRequest: "Make it masonry",
    interpretation: "Change to masonry layout",
    category: "layout",
    expressibility: "CONFIG_EXPRESSIBLE",
    confidence: 0.95,
    parameters: { layoutType: "masonry" },
    extractedAt: new Date().toISOString(),
    modelUsed: "test-model",
  };

  it("validates a correct intent", () => {
    const errors = validateIntent(validIntent);
    expect(errors).toHaveLength(0);
  });

  it("rejects invalid columns", () => {
    const intent = {
      ...validIntent,
      parameters: { columns: 5 as unknown as 2 | 3 | 4 | "auto" },
    };
    const errors = validateIntent(intent);
    expect(errors).toContain("Invalid columns value: 5");
  });

  it("rejects invalid layoutType", () => {
    const intent = {
      ...validIntent,
      parameters: { layoutType: "fancy" as unknown as "grid" | "masonry" },
    };
    const errors = validateIntent(intent);
    expect(errors).toContain("Invalid layoutType: fancy");
  });

  it("rejects confidence out of range", () => {
    const intent = { ...validIntent, confidence: 1.5 };
    const errors = validateIntent(intent);
    expect(errors).toContain("Confidence must be between 0 and 1");
  });

  it("rejects missing rawRequest", () => {
    const intent = { ...validIntent, rawRequest: "" };
    const errors = validateIntent(intent);
    expect(errors).toContain("Missing rawRequest");
  });
});
