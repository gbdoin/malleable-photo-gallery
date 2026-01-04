/**
 * Builder Module
 *
 * AI-powered configuration modification system.
 * Converts natural language requests into config changes.
 */

// Types
export type {
  IntentV1,
  IntentCategory,
  IntentExpressibility,
  IntentParameters,
  IntentExtractionResult,
  ChangePlan,
  ChangeOperation,
  ChangeOperationType,
  ModificationLog,
  WorkflowStage,
  ConfigVersion,
  ApplyResult,
} from "./types.js";

export {
  type LayoutConfigV1,
  DEFAULT_LAYOUT_CONFIG,
  BRAND_PRESETS,
  mergeConfigs,
} from "./config-types.js";

// Intent Extraction
export {
  extractIntent,
  validateIntent,
  type LLMClient,
  type ExtractorConfig,
} from "./intent/index.js";

export { createMockLLMClient } from "./intent/mock-client.js";

// Change Planning
export { planChanges, validateChangePlan } from "./planner/index.js";

// Change Application
export {
  applyChangePlan,
  getVersionHistory,
  getVersion,
  getCurrentVersion,
  restoreVersion,
  createInitialVersion,
  clearVersionStore,
} from "./applier/index.js";

// Modification Logging
export {
  logModification,
  markReverted,
  getAllLogs,
  getSessionLogs,
  getGalleryLogs,
  getUnmetLogs,
  getRevertedLogs,
  getLogsByTimeRange,
  getStats,
  exportForTraining,
  clearLogs,
  type LogModificationOptions,
  type ModificationStats,
  type TrainingData,
} from "./logger/index.js";

// =============================================================================
// High-Level API
// =============================================================================

import { extractIntent, type ExtractorConfig } from "./intent/index.js";
import { planChanges } from "./planner/index.js";
import { applyChangePlan } from "./applier/index.js";
import { logModification, type LogModificationOptions } from "./logger/index.js";
import type { LayoutConfigV1 } from "./config-types.js";
import type { ApplyResult, IntentV1, ChangePlan, ModificationLog } from "./types.js";

/**
 * Result of processing a modification request.
 */
export interface ModificationResult {
  /** Whether the modification was successfully applied */
  success: boolean;
  /** The extracted intent */
  intent: IntentV1;
  /** The change plan (if expressible) */
  plan?: ChangePlan;
  /** The apply result (if plan was applied) */
  applyResult?: ApplyResult;
  /** The modification log entry */
  log: ModificationLog;
  /** Error message if failed */
  error?: string;
  /** If confidence is low, question to ask user */
  clarifyingQuestion?: string;
}

/**
 * Options for processing a modification.
 */
export interface ProcessModificationOptions {
  /** The natural language request */
  request: string;
  /** Current layout config */
  currentConfig: LayoutConfigV1;
  /** Gallery ID */
  galleryId: string;
  /** Session ID */
  sessionId: string;
  /** Tenant ID */
  tenantId?: string;
  /** LLM configuration */
  extractorConfig: ExtractorConfig;
  /** Workflow stage */
  workflowStage: "preview" | "live";
  /** Auto-apply if expressible (default: false for preview) */
  autoApply?: boolean;
  /** Minimum confidence to auto-apply */
  confidenceThreshold?: number;
}

/**
 * High-level API: Process a natural language modification request.
 *
 * This is the main entry point for the AI builder.
 * It handles the full pipeline: extract → plan → apply → log.
 *
 * @param options - Processing options
 * @returns ModificationResult with all details
 */
export async function processModification(
  options: ProcessModificationOptions
): Promise<ModificationResult> {
  const startTime = performance.now();
  const confidenceThreshold = options.confidenceThreshold ?? 0.8;
  const autoApply = options.autoApply ?? false;

  // 1. Extract intent from natural language
  const extractionResult = await extractIntent(
    options.request,
    options.extractorConfig
  );

  if (!extractionResult.success || !extractionResult.intent) {
    const errorLog = logModification({
      sessionId: options.sessionId,
      tenantId: options.tenantId,
      galleryId: options.galleryId,
      rawInput: options.request,
      parsedIntent: {
        id: "error",
        rawRequest: options.request,
        interpretation: "Failed to extract intent",
        category: "unknown",
        expressibility: "UNMET",
        unmetReason: extractionResult.error,
        confidence: 0,
        parameters: {},
        extractedAt: new Date().toISOString(),
        modelUsed: options.extractorConfig.modelId,
      },
      configBefore: options.currentConfig,
      wasApplied: false,
      rejectionReason: "error",
      workflowStage: options.workflowStage,
      processingTimeMs: performance.now() - startTime,
    });

    return {
      success: false,
      intent: errorLog.parsedIntent,
      log: errorLog,
      error: extractionResult.error,
    };
  }

  const intent = extractionResult.intent;

  // 2. Check if we need clarification
  if (intent.confidence < confidenceThreshold && intent.clarifyingQuestion) {
    const log = logModification({
      sessionId: options.sessionId,
      tenantId: options.tenantId,
      galleryId: options.galleryId,
      rawInput: options.request,
      parsedIntent: intent,
      configBefore: options.currentConfig,
      wasApplied: false,
      workflowStage: options.workflowStage,
      processingTimeMs: performance.now() - startTime,
    });

    return {
      success: false,
      intent,
      log,
      clarifyingQuestion: intent.clarifyingQuestion,
    };
  }

  // 3. Check if UNMET
  if (intent.expressibility === "UNMET") {
    const log = logModification({
      sessionId: options.sessionId,
      tenantId: options.tenantId,
      galleryId: options.galleryId,
      rawInput: options.request,
      parsedIntent: intent,
      configBefore: options.currentConfig,
      wasApplied: false,
      rejectionReason: "unmet",
      workflowStage: options.workflowStage,
      processingTimeMs: performance.now() - startTime,
    });

    return {
      success: false,
      intent,
      log,
      error: intent.unmetReason ?? "This modification is not supported",
    };
  }

  // 4. Plan changes
  const plan = planChanges(intent);

  if (!plan) {
    const log = logModification({
      sessionId: options.sessionId,
      tenantId: options.tenantId,
      galleryId: options.galleryId,
      rawInput: options.request,
      parsedIntent: intent,
      configBefore: options.currentConfig,
      wasApplied: false,
      rejectionReason: "error",
      workflowStage: options.workflowStage,
      processingTimeMs: performance.now() - startTime,
    });

    return {
      success: false,
      intent,
      log,
      error: "Could not create a change plan",
    };
  }

  // 5. Apply if auto-apply is enabled
  if (autoApply) {
    const applyResult = applyChangePlan(
      plan,
      options.currentConfig,
      options.galleryId,
      intent
    );

    const log = logModification({
      sessionId: options.sessionId,
      tenantId: options.tenantId,
      galleryId: options.galleryId,
      rawInput: options.request,
      parsedIntent: intent,
      configBefore: options.currentConfig,
      configAfter: applyResult.newVersion?.config,
      changePlan: plan,
      wasApplied: applyResult.success,
      rejectionReason: applyResult.success ? undefined : "error",
      workflowStage: options.workflowStage,
      processingTimeMs: performance.now() - startTime,
    });

    return {
      success: applyResult.success,
      intent,
      plan,
      applyResult,
      log,
      error: applyResult.error,
    };
  }

  // 6. Return plan for user confirmation (preview mode)
  const log = logModification({
    sessionId: options.sessionId,
    tenantId: options.tenantId,
    galleryId: options.galleryId,
    rawInput: options.request,
    parsedIntent: intent,
    configBefore: options.currentConfig,
    changePlan: plan,
    wasApplied: false,
    workflowStage: options.workflowStage,
    processingTimeMs: performance.now() - startTime,
  });

  return {
    success: true,
    intent,
    plan,
    log,
  };
}
