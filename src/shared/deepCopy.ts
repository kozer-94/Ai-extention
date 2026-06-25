/**
 * Shared Deep Copy Utility
 *
 * Type-safe deep clone via structured serialization, used by
 * StepSandbox and SnapshotManager for state isolation.
 */

export function deepCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
