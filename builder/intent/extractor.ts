/**
 * Intent Extractor
 *
 * Uses Claude to interpret natural language requests
 * and extract structured IntentV1 objects.
 */

// Use browser-compatible crypto
const randomUUID = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
import type {
  IntentV1,
  IntentCategory,
  IntentExpressibility,
  IntentParameters,
  IntentExtractionResult,
} from "../types.js";

/**
 * System prompt for intent extraction.
 */
const SYSTEM_PROMPT = `You are an intent extraction system for a photo gallery customization tool.

Your job is to interpret natural language requests about gallery layout/styling and extract structured intents.

The gallery system supports these modifications:
- Layout: grid or masonry, with 2, 3, 4, or auto columns
- Grouping: group photos by metadata fields (e.g., "event_phase", "location")
- Sorting: sort by takenAt or id, ascending or descending
- Header: show/hide cover photo, show/hide subtitle
- Download CTA: position at top, bottom, or hidden
- Selection UI: heart, star, or check style for favorites
- Brand presets: luxury_minimal, editorial_bold, classic

IMPORTANT RULES:
1. If the request is clear, extract parameters with high confidence (0.8-1.0)
2. If the request is ambiguous, set confidence lower (0.5-0.8) and include a clarifying question
3. If the request cannot be fulfilled with current capabilities, set expressibility to "UNMET" and explain why
4. Always include the exact user request in your interpretation

Respond ONLY with valid JSON matching this schema:
{
  "interpretation": "string - what you understood the user wants",
  "category": "layout" | "grouping" | "sorting" | "header" | "download" | "selection" | "brand" | "unknown",
  "expressibility": "CONFIG_EXPRESSIBLE" | "UNMET",
  "unmetReason": "string - only if UNMET",
  "confidence": number 0-1,
  "parameters": {
    "layoutType": "grid" | "masonry" - only if changing layout type,
    "columns": 2 | 3 | 4 | "auto" - only if changing columns,
    "groupingKey": "string" - only if changing grouping,
    "groupingOrder": ["string"] - only if specifying group order,
    "sortKey": "takenAt" | "id" - only if changing sort,
    "sortDirection": "asc" | "desc" - only if changing sort direction,
    "showCover": boolean - only if changing cover visibility,
    "showSubtitle": boolean - only if changing subtitle visibility,
    "downloadPosition": "top" | "bottom" | "hidden" - only if changing download CTA,
    "selectionStyle": "heart" | "star" | "check" - only if changing selection style,
    "brandPreset": "luxury_minimal" | "editorial_bold" | "classic" - only if applying preset
  },
  "clarifyingQuestion": "string - only if confidence < 0.8"
}`;

/**
 * Interface for LLM client (allows mocking for tests).
 */
export interface LLMClient {
  complete(prompt: string, systemPrompt: string): Promise<string>;
}

/**
 * Configuration for the extractor.
 */
export interface ExtractorConfig {
  /** LLM client to use */
  client: LLMClient;
  /** Model identifier for logging */
  modelId: string;
  /** Minimum confidence to avoid clarification */
  confidenceThreshold?: number;
}

/**
 * Extracts intent from natural language request.
 */
export async function extractIntent(
  request: string,
  config: ExtractorConfig
): Promise<IntentExtractionResult> {
  const startTime = performance.now();
  const confidenceThreshold = config.confidenceThreshold ?? 0.8;

  try {
    // Call LLM
    const response = await config.client.complete(request, SYSTEM_PROMPT);

    // Parse response
    const parsed = parseExtractorResponse(response);
    if (!parsed) {
      return {
        success: false,
        error: "Failed to parse LLM response as valid JSON",
        processingTimeMs: performance.now() - startTime,
      };
    }

    // Build intent
    const intent: IntentV1 = {
      id: randomUUID(),
      rawRequest: request,
      interpretation: parsed.interpretation,
      category: parsed.category as IntentCategory,
      expressibility: parsed.expressibility as IntentExpressibility,
      unmetReason: parsed.unmetReason,
      confidence: parsed.confidence,
      parameters: parsed.parameters as IntentParameters,
      clarifyingQuestion:
        parsed.confidence < confidenceThreshold
          ? parsed.clarifyingQuestion
          : undefined,
      extractedAt: new Date().toISOString(),
      modelUsed: config.modelId,
    };

    return {
      success: true,
      intent,
      processingTimeMs: performance.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      processingTimeMs: performance.now() - startTime,
    };
  }
}

/**
 * Expected shape of LLM response.
 */
interface ExtractorResponse {
  interpretation: string;
  category: string;
  expressibility: string;
  unmetReason?: string;
  confidence: number;
  parameters: Record<string, unknown>;
  clarifyingQuestion?: string;
}

/**
 * Parses the LLM response JSON.
 */
function parseExtractorResponse(
  response: string
): ExtractorResponse | null {
  try {
    // Extract JSON from response (handle markdown code blocks)
    let jsonStr = response.trim();

    // Remove markdown code fences if present
    if (jsonStr.startsWith("```json")) {
      jsonStr = jsonStr.slice(7);
    } else if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith("```")) {
      jsonStr = jsonStr.slice(0, -3);
    }

    return JSON.parse(jsonStr.trim());
  } catch {
    return null;
  }
}

/**
 * Validates that extracted parameters are consistent.
 */
export function validateIntent(intent: IntentV1): string[] {
  const errors: string[] = [];

  // Check required fields
  if (!intent.rawRequest) {
    errors.push("Missing rawRequest");
  }
  if (!intent.interpretation) {
    errors.push("Missing interpretation");
  }
  if (intent.confidence < 0 || intent.confidence > 1) {
    errors.push("Confidence must be between 0 and 1");
  }

  // Check parameter consistency
  const { parameters } = intent;

  if (parameters.columns !== undefined) {
    const validColumns = [2, 3, 4, "auto"];
    if (!validColumns.includes(parameters.columns)) {
      errors.push(`Invalid columns value: ${parameters.columns}`);
    }
  }

  if (parameters.layoutType !== undefined) {
    if (!["grid", "masonry"].includes(parameters.layoutType)) {
      errors.push(`Invalid layoutType: ${parameters.layoutType}`);
    }
  }

  if (parameters.sortKey !== undefined) {
    if (!["takenAt", "id"].includes(parameters.sortKey)) {
      errors.push(`Invalid sortKey: ${parameters.sortKey}`);
    }
  }

  if (parameters.sortDirection !== undefined) {
    if (!["asc", "desc"].includes(parameters.sortDirection)) {
      errors.push(`Invalid sortDirection: ${parameters.sortDirection}`);
    }
  }

  if (parameters.selectionStyle !== undefined) {
    if (!["heart", "star", "check"].includes(parameters.selectionStyle)) {
      errors.push(`Invalid selectionStyle: ${parameters.selectionStyle}`);
    }
  }

  if (parameters.downloadPosition !== undefined) {
    if (!["top", "bottom", "hidden"].includes(parameters.downloadPosition)) {
      errors.push(`Invalid downloadPosition: ${parameters.downloadPosition}`);
    }
  }

  if (parameters.brandPreset !== undefined) {
    const validPresets = ["luxury_minimal", "editorial_bold", "classic"];
    if (!validPresets.includes(parameters.brandPreset)) {
      errors.push(`Invalid brandPreset: ${parameters.brandPreset}`);
    }
  }

  return errors;
}
