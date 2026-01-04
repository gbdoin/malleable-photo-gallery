/**
 * Logger Module
 *
 * Captures modification events for analytics and ML training.
 */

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
} from "./logger.js";
