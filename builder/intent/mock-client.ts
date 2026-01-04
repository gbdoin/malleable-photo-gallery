/**
 * Mock LLM Client
 *
 * Simulates Claude's responses for testing intent extraction.
 * Uses pattern matching to generate appropriate responses.
 */

import type { LLMClient } from "./extractor.js";

/**
 * Mock responses for common patterns.
 */
const MOCK_RESPONSES: Array<{
  pattern: RegExp;
  response: Record<string, unknown>;
}> = [
  // Layout: masonry
  {
    pattern: /masonry/i,
    response: {
      interpretation: "Change the layout to masonry style",
      category: "layout",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {
        layoutType: "masonry",
      },
    },
  },
  // Layout: grid
  {
    pattern: /\bgrid\b/i,
    response: {
      interpretation: "Change the layout to grid style",
      category: "layout",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {
        layoutType: "grid",
      },
    },
  },
  // Columns: specific number
  {
    pattern: /(\d)\s*columns?/i,
    response: {
      interpretation: "Change the number of columns",
      category: "layout",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {},
    },
  },
  // Grouping by event phase
  {
    pattern: /group.*by.*(ceremony|reception|event|phase)/i,
    response: {
      interpretation: "Group photos by event phase",
      category: "grouping",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.9,
      parameters: {
        groupingKey: "event_phase",
      },
    },
  },
  // Grouping by location
  {
    pattern: /group.*by.*location/i,
    response: {
      interpretation: "Group photos by location",
      category: "grouping",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.9,
      parameters: {
        groupingKey: "location",
      },
    },
  },
  // Sort newest first
  {
    pattern: /newest.*first|recent.*first/i,
    response: {
      interpretation: "Sort photos with newest first",
      category: "sorting",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {
        sortKey: "takenAt",
        sortDirection: "desc",
      },
    },
  },
  // Sort oldest first
  {
    pattern: /oldest\s*first|chronological/i,
    response: {
      interpretation: "Sort photos chronologically (oldest first)",
      category: "sorting",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {
        sortKey: "takenAt",
        sortDirection: "asc",
      },
    },
  },
  // Hide download button
  {
    pattern: /hide.*download|remove.*download/i,
    response: {
      interpretation: "Hide the download button",
      category: "download",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.95,
      parameters: {
        downloadPosition: "hidden",
      },
    },
  },
  // Show download at top
  {
    pattern: /download.*(top|above)/i,
    response: {
      interpretation: "Move download button to the top",
      category: "download",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.9,
      parameters: {
        downloadPosition: "top",
      },
    },
  },
  // Heart favorites
  {
    pattern: /heart|love/i,
    response: {
      interpretation: "Use heart icons for favorites",
      category: "selection",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.85,
      parameters: {
        selectionStyle: "heart",
      },
    },
  },
  // Star favorites
  {
    pattern: /star/i,
    response: {
      interpretation: "Use star icons for favorites",
      category: "selection",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.85,
      parameters: {
        selectionStyle: "star",
      },
    },
  },
  // Brand presets
  {
    pattern: /luxury|minimal|elegant/i,
    response: {
      interpretation: "Apply the luxury minimal brand preset",
      category: "brand",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.85,
      parameters: {
        brandPreset: "luxury_minimal",
      },
    },
  },
  {
    pattern: /editorial|bold/i,
    response: {
      interpretation: "Apply the editorial bold brand preset",
      category: "brand",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.85,
      parameters: {
        brandPreset: "editorial_bold",
      },
    },
  },
  {
    pattern: /classic|traditional/i,
    response: {
      interpretation: "Apply the classic brand preset",
      category: "brand",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.85,
      parameters: {
        brandPreset: "classic",
      },
    },
  },
  // Hide cover
  {
    pattern: /hide.*cover|remove.*cover/i,
    response: {
      interpretation: "Hide the cover photo",
      category: "header",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.9,
      parameters: {
        showCover: false,
      },
    },
  },
  // Show cover
  {
    pattern: /show.*cover|add.*cover/i,
    response: {
      interpretation: "Show the cover photo",
      category: "header",
      expressibility: "CONFIG_EXPRESSIBLE",
      confidence: 0.9,
      parameters: {
        showCover: true,
      },
    },
  },
];

/**
 * Creates a mock LLM client for testing.
 */
export function createMockLLMClient(): LLMClient {
  return {
    async complete(prompt: string): Promise<string> {
      // Check for column number in prompt
      const columnMatch = prompt.match(/(\d)\s*columns?/i);
      if (columnMatch) {
        const num = parseInt(columnMatch[1], 10);
        const columns = [2, 3, 4].includes(num) ? num : 3;

        // Check if also asking for masonry/grid
        const layoutType = prompt.toLowerCase().includes("masonry")
          ? "masonry"
          : prompt.toLowerCase().includes("grid")
            ? "grid"
            : undefined;

        const response = {
          interpretation: layoutType
            ? `Change to ${layoutType} layout with ${columns} columns`
            : `Change to ${columns} columns`,
          category: "layout",
          expressibility: "CONFIG_EXPRESSIBLE",
          confidence: 0.95,
          parameters: {
            columns,
            ...(layoutType && { layoutType }),
          },
        };

        return JSON.stringify(response);
      }

      // Try pattern matching
      for (const { pattern, response } of MOCK_RESPONSES) {
        if (pattern.test(prompt)) {
          return JSON.stringify(response);
        }
      }

      // Unrecognized request - check if it might be expressible
      if (prompt.length < 10 || /^(hi|hello|test)/i.test(prompt)) {
        return JSON.stringify({
          interpretation: "Request unclear or not a modification request",
          category: "unknown",
          expressibility: "UNMET",
          unmetReason: "Could not understand the request as a gallery modification",
          confidence: 0.3,
          parameters: {},
          clarifyingQuestion: "Could you describe what you'd like to change about your gallery? For example: layout, photo grouping, or styling.",
        });
      }

      // Potentially valid but complex request
      return JSON.stringify({
        interpretation: prompt,
        category: "unknown",
        expressibility: "UNMET",
        unmetReason: "This type of modification is not yet supported",
        confidence: 0.5,
        parameters: {},
        clarifyingQuestion: "This modification isn't currently supported. Could you try a different approach?",
      });
    },
  };
}
