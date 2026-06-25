"use strict";
/**
 * Shared ID Generator
 *
 * Unique ID generation used by ExecutionQueue, SnapshotManager, and others.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateId = generateId;
function generateId(prefix) {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${prefix}-${timestamp}-${random}`;
}
//# sourceMappingURL=idGenerator.js.map