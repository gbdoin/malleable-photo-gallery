/**
 * Modification Logger
 *
 * Captures modification events for analytics and ML training.
 * V1: In-memory store. Production would use a database.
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
  ModificationLog,
  IntentV1,
  ChangePlan,
  WorkflowStage,
} from "../types.js";
import type { LayoutConfigV1 } from "../config-types.js";

/**
 * In-memory log store for V1.
 * Production would use a database with proper indexing.
 */
const logStore: ModificationLog[] = [];

/**
 * Options for logging a modification.
 */
export interface LogModificationOptions {
  /** Session identifier */
  sessionId: string;
  /** Tenant identifier */
  tenantId?: string;
  /** Gallery identifier */
  galleryId?: string;
  /** Raw user input */
  rawInput: string;
  /** Extracted intent */
  parsedIntent: IntentV1;
  /** Config before modification */
  configBefore: LayoutConfigV1;
  /** Config after modification (if applied) */
  configAfter?: LayoutConfigV1;
  /** Change plan that was generated */
  changePlan?: ChangePlan;
  /** Whether the change was applied */
  wasApplied: boolean;
  /** If not applied, why? */
  rejectionReason?: "user_declined" | "unmet" | "error";
  /** Workflow stage */
  workflowStage: WorkflowStage;
  /** Trigger context */
  triggerContext?: "user_initiated" | "suggestion" | "error_recovery";
  /** Processing time in ms */
  processingTimeMs?: number;
}

/**
 * Logs a modification event.
 *
 * @param options - Modification details
 * @returns The created log entry
 */
export function logModification(options: LogModificationOptions): ModificationLog {
  const log: ModificationLog = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    sessionId: options.sessionId,
    tenantId: options.tenantId,
    galleryId: options.galleryId,
    rawInput: options.rawInput,
    parsedIntent: options.parsedIntent,
    confidenceScore: options.parsedIntent.confidence,
    configBefore: options.configBefore,
    configAfter: options.configAfter,
    changePlan: options.changePlan,
    wasApplied: options.wasApplied,
    rejectionReason: options.rejectionReason,
    workflowStage: options.workflowStage,
    triggerContext: options.triggerContext ?? "user_initiated",
    processingTimeMs: options.processingTimeMs,
    modelUsed: options.parsedIntent.modelUsed,
  };

  logStore.push(log);
  return log;
}

/**
 * Marks a modification as reverted.
 */
export function markReverted(modificationId: string): boolean {
  const log = logStore.find((l) => l.id === modificationId);
  if (log) {
    log.wasReverted = true;
    return true;
  }
  return false;
}

/**
 * Gets all modification logs.
 */
export function getAllLogs(): ModificationLog[] {
  return [...logStore];
}

/**
 * Gets logs for a specific session.
 */
export function getSessionLogs(sessionId: string): ModificationLog[] {
  return logStore.filter((l) => l.sessionId === sessionId);
}

/**
 * Gets logs for a specific gallery.
 */
export function getGalleryLogs(galleryId: string): ModificationLog[] {
  return logStore.filter((l) => l.galleryId === galleryId);
}

/**
 * Gets logs with UNMET intents (for expressiveness tracking).
 */
export function getUnmetLogs(): ModificationLog[] {
  return logStore.filter(
    (l) => l.parsedIntent.expressibility === "UNMET"
  );
}

/**
 * Gets logs that were reverted (failure signal).
 */
export function getRevertedLogs(): ModificationLog[] {
  return logStore.filter((l) => l.wasReverted === true);
}

/**
 * Gets logs within a time range.
 */
export function getLogsByTimeRange(
  startTime: string,
  endTime: string
): ModificationLog[] {
  return logStore.filter(
    (l) => l.timestamp >= startTime && l.timestamp <= endTime
  );
}

/**
 * Gets aggregate stats for the logs.
 */
export function getStats(): ModificationStats {
  const total = logStore.length;
  const applied = logStore.filter((l) => l.wasApplied).length;
  const reverted = logStore.filter((l) => l.wasReverted).length;
  const unmet = logStore.filter(
    (l) => l.parsedIntent.expressibility === "UNMET"
  ).length;

  const avgConfidence =
    total > 0
      ? logStore.reduce((sum, l) => sum + l.confidenceScore, 0) / total
      : 0;

  const avgProcessingTime =
    total > 0
      ? logStore
          .filter((l) => l.processingTimeMs !== undefined)
          .reduce((sum, l) => sum + l.processingTimeMs!, 0) /
        logStore.filter((l) => l.processingTimeMs !== undefined).length
      : 0;

  // Category breakdown
  const byCategory: Record<string, number> = {};
  for (const log of logStore) {
    const cat = log.parsedIntent.category;
    byCategory[cat] = (byCategory[cat] || 0) + 1;
  }

  return {
    total,
    applied,
    reverted,
    unmet,
    applicationRate: total > 0 ? applied / total : 0,
    revertRate: applied > 0 ? reverted / applied : 0,
    unmetRate: total > 0 ? unmet / total : 0,
    avgConfidence,
    avgProcessingTimeMs: avgProcessingTime,
    byCategory,
  };
}

export interface ModificationStats {
  total: number;
  applied: number;
  reverted: number;
  unmet: number;
  applicationRate: number;
  revertRate: number;
  unmetRate: number;
  avgConfidence: number;
  avgProcessingTimeMs: number;
  byCategory: Record<string, number>;
}

/**
 * Exports logs for ML training.
 * Formats data for intent classification training.
 */
export function exportForTraining(): TrainingData[] {
  return logStore
    .filter((l) => l.wasApplied && !l.wasReverted) // Only successful, kept modifications
    .map((l) => ({
      input: l.rawInput,
      category: l.parsedIntent.category,
      parameters: { ...l.parsedIntent.parameters } as Record<string, unknown>,
      confidence: l.confidenceScore,
      outcomePositive: true as const,
    }));
}

export interface TrainingData {
  input: string;
  category: string;
  parameters: Record<string, unknown>;
  confidence: number;
  outcomePositive: boolean;
}

/**
 * Clears all logs (for testing).
 */
export function clearLogs(): void {
  logStore.length = 0;
}
