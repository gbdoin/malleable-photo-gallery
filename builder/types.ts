/**
 * Builder Types
 *
 * Core types for the AI builder system: intent extraction,
 * change planning, and modification logging.
 */

import type { LayoutConfigV1 } from "./config-types.js";

// =============================================================================
// Intent Types
// =============================================================================

/**
 * Classification of what the user wants to change.
 */
export type IntentCategory =
  | "layout"           // Grid/masonry, columns
  | "grouping"         // Photo grouping
  | "sorting"          // Photo order
  | "header"           // Title, subtitle, cover
  | "download"         // Download CTA visibility/position
  | "selection"        // Selection UI style
  | "brand"            // Brand preset application
  | "unknown";         // Could not classify

/**
 * Whether the intent can be fulfilled with current capabilities.
 */
export type IntentExpressibility =
  | "CONFIG_EXPRESSIBLE"  // Can be done with LayoutConfigV1
  | "UNMET";              // Cannot be expressed in current config

/**
 * Structured representation of user intent.
 */
export interface IntentV1 {
  /** Unique identifier */
  id: string;

  /** Original user request (verbatim) */
  rawRequest: string;

  /** AI's interpretation summary */
  interpretation: string;

  /** Primary category of change */
  category: IntentCategory;

  /** Whether this can be fulfilled */
  expressibility: IntentExpressibility;

  /** If UNMET, why? */
  unmetReason?: string;

  /** AI confidence in interpretation (0-1) */
  confidence: number;

  /** Extracted parameters for the change */
  parameters: IntentParameters;

  /** If confidence < threshold, clarifying question to ask */
  clarifyingQuestion?: string;

  /** Timestamp of extraction */
  extractedAt: string;

  /** Model used for extraction */
  modelUsed: string;
}

/**
 * Parameters extracted from the intent.
 * These map to LayoutConfigV1 fields.
 */
export interface IntentParameters {
  // Layout changes
  layoutType?: "grid" | "masonry";
  columns?: 2 | 3 | 4 | "auto";

  // Grouping changes
  groupingKey?: string;
  groupingOrder?: string[];

  // Sorting changes
  sortKey?: "takenAt" | "id";
  sortDirection?: "asc" | "desc";

  // Header changes
  showCover?: boolean;
  showSubtitle?: boolean;

  // Download CTA changes
  downloadPosition?: "top" | "bottom" | "hidden";

  // Selection UI changes
  selectionStyle?: "heart" | "star" | "check";

  // Brand preset
  brandPreset?: "luxury_minimal" | "editorial_bold" | "classic";
}

// =============================================================================
// Change Plan Types
// =============================================================================

/**
 * Types of operations that can be applied.
 */
export type ChangeOperationType =
  | "portal.updateLayoutConfig"
  | "brand.applyPreset";

/**
 * A single change operation.
 */
export interface ChangeOperation {
  type: ChangeOperationType;
  payload: Record<string, unknown>;
}

/**
 * A plan of changes to apply.
 */
export interface ChangePlan {
  /** Unique identifier */
  id: string;

  /** The intent this plan fulfills */
  intentId: string;

  /** Operations to apply (in order) */
  operations: ChangeOperation[];

  /** Human-readable description of what will change */
  description: string;

  /** Timestamp of plan creation */
  createdAt: string;
}

// =============================================================================
// Modification Log Types
// =============================================================================

/**
 * Workflow stage where modification occurred.
 */
export type WorkflowStage = "preview" | "live";

/**
 * A logged modification event.
 * Captures everything needed for future ML training.
 */
export interface ModificationLog {
  /** Unique identifier */
  id: string;

  /** When the modification was made */
  timestamp: string;

  /** Session identifier for grouping related modifications */
  sessionId: string;

  /** Tenant/gallery context */
  tenantId?: string;
  galleryId?: string;

  // ----- Request -----

  /** Raw user input (verbatim) */
  rawInput: string;

  /** Structured intent extracted from input */
  parsedIntent: IntentV1;

  /** AI confidence in interpretation */
  confidenceScore: number;

  // ----- Change -----

  /** Config state before modification */
  configBefore: LayoutConfigV1;

  /** Config state after modification (if applied) */
  configAfter?: LayoutConfigV1;

  /** The change plan that was generated */
  changePlan?: ChangePlan;

  /** Whether the change was applied */
  wasApplied: boolean;

  /** If applied, was it later reverted? */
  wasReverted?: boolean;

  /** If not applied, why? */
  rejectionReason?: "user_declined" | "unmet" | "error";

  // ----- Context -----

  /** Where in the workflow this happened */
  workflowStage: WorkflowStage;

  /** What triggered the modification request */
  triggerContext?: "user_initiated" | "suggestion" | "error_recovery";

  // ----- Processing Metadata -----

  /** Time taken to process (ms) */
  processingTimeMs?: number;

  /** Model used for intent extraction */
  modelUsed?: string;
}

// =============================================================================
// Config Version Types
// =============================================================================

/**
 * A versioned config snapshot.
 */
export interface ConfigVersion {
  /** Unique version identifier */
  id: string;

  /** Timestamp of creation */
  timestamp: string;

  /** The config at this version */
  config: LayoutConfigV1;

  /** The intent that led to this version (if any) */
  intentId?: string;

  /** The full intent object (for display in version history) */
  intent?: IntentV1;

  /** Parent version (for history chain) */
  parentId?: string;

  /** Human-readable description */
  description?: string;
}

// =============================================================================
// Result Types
// =============================================================================

/**
 * Result of intent extraction.
 */
export interface IntentExtractionResult {
  success: boolean;
  intent?: IntentV1;
  error?: string;
  processingTimeMs: number;
}

/**
 * Result of applying a change plan.
 */
export interface ApplyResult {
  success: boolean;
  newVersion?: ConfigVersion;
  error?: string;
}
