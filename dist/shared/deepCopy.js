"use strict";
/**
 * Shared Deep Copy Utility
 *
 * Type-safe deep clone via structured serialization, used by
 * StepSandbox and SnapshotManager for state isolation.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.deepCopy = deepCopy;
function deepCopy(value) {
    return JSON.parse(JSON.stringify(value));
}
//# sourceMappingURL=deepCopy.js.map