/**
 * Change Applier
 *
 * Applies change plans to layout configs and manages versions.
 */

// Use browser-compatible crypto
const randomUUID = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older environments
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
import type {
  ChangePlan,
  ChangeOperation,
  ConfigVersion,
  ApplyResult,
  IntentV1,
} from "../types.js";
import {
  type LayoutConfigV1,
  BRAND_PRESETS,
  mergeConfigs,
} from "../config-types.js";

/**
 * In-memory version store for V1.
 * Production would use a database.
 */
const versionStore: Map<string, ConfigVersion[]> = new Map();

/**
 * Applies a change plan to a config.
 *
 * @param plan - The change plan to apply
 * @param currentConfig - The current config state
 * @param galleryId - Gallery identifier for versioning
 * @param intent - Optional intent for version history display
 * @returns ApplyResult with new version or error
 */
export function applyChangePlan(
  plan: ChangePlan,
  currentConfig: LayoutConfigV1,
  galleryId: string,
  intent?: IntentV1
): ApplyResult {
  try {
    // Apply each operation in sequence
    let config = { ...currentConfig };

    for (const operation of plan.operations) {
      config = applyOperation(operation, config);
    }

    // Create new version
    const currentVersions = versionStore.get(galleryId) || [];
    const parentId =
      currentVersions.length > 0
        ? currentVersions[currentVersions.length - 1].id
        : undefined;

    const newVersion: ConfigVersion = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      config,
      intentId: plan.intentId,
      intent,
      parentId,
      description: plan.description,
    };

    // Store version
    currentVersions.push(newVersion);
    versionStore.set(galleryId, currentVersions);

    return {
      success: true,
      newVersion,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Applies a single operation to a config.
 */
function applyOperation(
  operation: ChangeOperation,
  config: LayoutConfigV1
): LayoutConfigV1 {
  switch (operation.type) {
    case "portal.updateLayoutConfig":
      return applyConfigUpdate(config, operation.payload);

    case "brand.applyPreset":
      return applyBrandPreset(config, operation.payload);

    default:
      throw new Error(`Unknown operation type: ${operation.type}`);
  }
}

/**
 * Applies a config update by merging.
 */
function applyConfigUpdate(
  config: LayoutConfigV1,
  payload: Record<string, unknown>
): LayoutConfigV1 {
  // Deep merge the update into the config
  const update: Partial<LayoutConfigV1> = {};

  if (payload.layout) {
    const layoutUpdate = payload.layout as Record<string, unknown>;
    update.layout = {
      type: (layoutUpdate.type as "grid" | "masonry") ?? config.layout.type,
      columns:
        (layoutUpdate.columns as 2 | 3 | 4 | "auto") ?? config.layout.columns,
    };
  }

  if (payload.grouping !== undefined) {
    update.grouping = payload.grouping as LayoutConfigV1["grouping"];
  }

  if (payload.sort !== undefined) {
    const sortUpdate = payload.sort as Record<string, unknown>;
    update.sort = {
      key: (sortUpdate.key as "takenAt" | "id") ?? config.sort?.key ?? "takenAt",
      direction:
        (sortUpdate.direction as "asc" | "desc") ??
        config.sort?.direction ??
        "asc",
    };
  }

  if (payload.header !== undefined) {
    update.header = {
      ...config.header,
      ...(payload.header as Record<string, unknown>),
    };
  }

  if (payload.downloadCTA !== undefined) {
    update.downloadCTA = {
      ...config.downloadCTA,
      ...(payload.downloadCTA as Record<string, unknown>),
    };
  }

  if (payload.selectionUI !== undefined) {
    update.selectionUI = {
      ...config.selectionUI,
      ...(payload.selectionUI as Record<string, unknown>),
    };
  }

  return mergeConfigs(config, update);
}

/**
 * Applies a brand preset to a config.
 */
function applyBrandPreset(
  config: LayoutConfigV1,
  payload: Record<string, unknown>
): LayoutConfigV1 {
  const presetName = payload.preset as string;
  const preset = BRAND_PRESETS[presetName];

  if (!preset) {
    throw new Error(`Unknown brand preset: ${presetName}`);
  }

  return mergeConfigs(config, preset);
}

/**
 * Gets version history for a gallery.
 */
export function getVersionHistory(galleryId: string): ConfigVersion[] {
  return versionStore.get(galleryId) || [];
}

/**
 * Gets a specific version.
 */
export function getVersion(
  galleryId: string,
  versionId: string
): ConfigVersion | undefined {
  const versions = versionStore.get(galleryId) || [];
  return versions.find((v) => v.id === versionId);
}

/**
 * Gets the current (latest) version.
 */
export function getCurrentVersion(
  galleryId: string
): ConfigVersion | undefined {
  const versions = versionStore.get(galleryId) || [];
  return versions.length > 0 ? versions[versions.length - 1] : undefined;
}

/**
 * Restores a gallery to a previous version.
 *
 * @param galleryId - Gallery to restore
 * @param versionId - Version to restore to
 * @returns ApplyResult with new version (copy of restored)
 */
export function restoreVersion(
  galleryId: string,
  versionId: string
): ApplyResult {
  const versions = versionStore.get(galleryId) || [];
  const targetVersion = versions.find((v) => v.id === versionId);

  if (!targetVersion) {
    return {
      success: false,
      error: `Version not found: ${versionId}`,
    };
  }

  // Create a new version that restores the old config
  const currentId = versions[versions.length - 1]?.id;

  const newVersion: ConfigVersion = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    config: { ...targetVersion.config },
    parentId: currentId,
    description: `Restored to version from ${targetVersion.timestamp}`,
  };

  versions.push(newVersion);
  versionStore.set(galleryId, versions);

  return {
    success: true,
    newVersion,
  };
}

/**
 * Creates an initial version for a gallery.
 */
export function createInitialVersion(
  galleryId: string,
  config: LayoutConfigV1
): ConfigVersion {
  const version: ConfigVersion = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    config,
    description: "Initial configuration",
  };

  versionStore.set(galleryId, [version]);
  return version;
}

/**
 * Clears all versions (for testing).
 */
export function clearVersionStore(): void {
  versionStore.clear();
}
