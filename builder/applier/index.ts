/**
 * Applier Module
 *
 * Applies change plans and manages config versions.
 */

export {
  applyChangePlan,
  getVersionHistory,
  getVersion,
  getCurrentVersion,
  restoreVersion,
  createInitialVersion,
  clearVersionStore,
} from "./applier.js";
