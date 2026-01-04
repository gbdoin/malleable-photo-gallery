/**
 * Change Planner
 *
 * Maps IntentV1 → ChangePlan with config operations.
 * This is deterministic - no AI involved.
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
  ChangePlan,
  ChangeOperation,
} from "../types.js";
import { BRAND_PRESETS } from "../config-types.js";

/**
 * Plans changes based on extracted intent.
 *
 * @param intent - The extracted intent
 * @returns ChangePlan with operations, or null if UNMET
 */
export function planChanges(intent: IntentV1): ChangePlan | null {
  // Cannot plan changes for UNMET intents
  if (intent.expressibility === "UNMET") {
    return null;
  }

  const operations: ChangeOperation[] = [];
  const descriptions: string[] = [];

  // Handle brand preset (applies multiple changes)
  if (intent.parameters.brandPreset) {
    const preset = BRAND_PRESETS[intent.parameters.brandPreset];
    if (preset) {
      operations.push({
        type: "brand.applyPreset",
        payload: {
          preset: intent.parameters.brandPreset,
          config: preset,
        },
      });
      descriptions.push(`Apply ${intent.parameters.brandPreset} styling`);
    }
  }

  // Build config update from parameters
  const configUpdate = buildConfigUpdate(intent);
  if (Object.keys(configUpdate).length > 0) {
    operations.push({
      type: "portal.updateLayoutConfig",
      payload: configUpdate,
    });

    // Generate descriptions for each change
    const changeDescriptions = describeConfigChanges(intent);
    descriptions.push(...changeDescriptions);
  }

  // No operations to apply
  if (operations.length === 0) {
    return null;
  }

  return {
    id: randomUUID(),
    intentId: intent.id,
    operations,
    description: descriptions.join("; "),
    createdAt: new Date().toISOString(),
  };
}

/**
 * Builds a partial config update from intent parameters.
 */
function buildConfigUpdate(
  intent: IntentV1
): Record<string, unknown> {
  const update: Record<string, unknown> = {};
  const { parameters } = intent;

  // Layout changes
  if (parameters.layoutType !== undefined || parameters.columns !== undefined) {
    update.layout = {
      ...(parameters.layoutType && { type: parameters.layoutType }),
      ...(parameters.columns && { columns: parameters.columns }),
    };
  }

  // Grouping changes
  if (parameters.groupingKey !== undefined) {
    update.grouping = {
      key: parameters.groupingKey,
      ...(parameters.groupingOrder && { order: parameters.groupingOrder }),
    };
  }

  // Sorting changes
  if (
    parameters.sortKey !== undefined ||
    parameters.sortDirection !== undefined
  ) {
    update.sort = {
      ...(parameters.sortKey && { key: parameters.sortKey }),
      ...(parameters.sortDirection && { direction: parameters.sortDirection }),
    };
  }

  // Header changes
  if (
    parameters.showCover !== undefined ||
    parameters.showSubtitle !== undefined
  ) {
    update.header = {
      ...(parameters.showCover !== undefined && {
        showCover: parameters.showCover,
      }),
      ...(parameters.showSubtitle !== undefined && {
        showSubtitle: parameters.showSubtitle,
      }),
    };
  }

  // Download CTA changes
  if (parameters.downloadPosition !== undefined) {
    update.downloadCTA = {
      position: parameters.downloadPosition,
    };
  }

  // Selection UI changes
  if (parameters.selectionStyle !== undefined) {
    update.selectionUI = {
      style: parameters.selectionStyle,
    };
  }

  return update;
}

/**
 * Generates human-readable descriptions of changes.
 */
function describeConfigChanges(intent: IntentV1): string[] {
  const descriptions: string[] = [];
  const { parameters } = intent;

  if (parameters.layoutType) {
    descriptions.push(`Change layout to ${parameters.layoutType}`);
  }

  if (parameters.columns) {
    descriptions.push(
      `Set columns to ${parameters.columns === "auto" ? "auto" : parameters.columns}`
    );
  }

  if (parameters.groupingKey) {
    descriptions.push(`Group photos by ${parameters.groupingKey}`);
  }

  if (parameters.sortKey || parameters.sortDirection) {
    const key = parameters.sortKey || "time";
    const dir = parameters.sortDirection || "asc";
    descriptions.push(
      `Sort ${dir === "desc" ? "newest" : "oldest"} first`
    );
  }

  if (parameters.showCover !== undefined) {
    descriptions.push(
      parameters.showCover ? "Show cover photo" : "Hide cover photo"
    );
  }

  if (parameters.showSubtitle !== undefined) {
    descriptions.push(
      parameters.showSubtitle ? "Show subtitle" : "Hide subtitle"
    );
  }

  if (parameters.downloadPosition) {
    if (parameters.downloadPosition === "hidden") {
      descriptions.push("Hide download button");
    } else {
      descriptions.push(`Move download button to ${parameters.downloadPosition}`);
    }
  }

  if (parameters.selectionStyle) {
    descriptions.push(`Use ${parameters.selectionStyle} icons for selection`);
  }

  return descriptions;
}

/**
 * Validates that a change plan is safe to apply.
 */
export function validateChangePlan(plan: ChangePlan): string[] {
  const errors: string[] = [];

  if (!plan.id) {
    errors.push("Missing plan ID");
  }

  if (!plan.intentId) {
    errors.push("Missing intent ID");
  }

  if (!plan.operations || plan.operations.length === 0) {
    errors.push("No operations in plan");
  }

  for (const op of plan.operations) {
    if (!op.type) {
      errors.push("Operation missing type");
    }

    if (!op.payload) {
      errors.push("Operation missing payload");
    }

    // Validate operation types
    const validTypes = ["portal.updateLayoutConfig", "brand.applyPreset"];
    if (!validTypes.includes(op.type)) {
      errors.push(`Unknown operation type: ${op.type}`);
    }
  }

  return errors;
}
