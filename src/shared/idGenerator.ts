/**
 * Shared ID Generator
 *
 * Unique ID generation used by ExecutionQueue, SnapshotManager, and others.
 */

export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}-${timestamp}-${random}`;
}
