/**
 * Shared Error Classification
 *
 * Unified error categorization used by FailureRecoveryBrain and StreamingProvider.
 * Classifies errors as transient (retryable), permanent, resource-related,
 * timeout, or unknown.
 */

export type ErrorCategory =
  | "transient"
  | "permanent"
  | "resource"
  | "timeout"
  | "unknown";

const TRANSIENT_PATTERNS = [
  "econnrefused",
  "econnreset",
  "etimedout",
  "enotfound",
  "429",
  "too many requests",
  "502",
  "503",
  "500",
];

const RESOURCE_PATTERNS = ["memory", "out of", "heap", "enomem"];

const TIMEOUT_PATTERNS = ["timeout", "exceeded"];

const PERMANENT_PATTERNS = [
  "not found",
  "invalid",
  "unauthorized",
  "forbidden",
  "404",
  "401",
  "403",
];

function matchesAny(message: string, patterns: string[]): boolean {
  return patterns.some((p) => message.includes(p));
}

export function classifyError(error: Error | string): ErrorCategory {
  const message =
    typeof error === "string" ? error.toLowerCase() : error.message.toLowerCase();

  if (matchesAny(message, TRANSIENT_PATTERNS)) return "transient";
  if (matchesAny(message, RESOURCE_PATTERNS)) return "resource";
  if (matchesAny(message, TIMEOUT_PATTERNS)) return "timeout";
  if (matchesAny(message, PERMANENT_PATTERNS)) return "permanent";

  return "unknown";
}

export function isRetryableError(error: Error | string): boolean {
  const category = classifyError(error);
  return category === "transient" || category === "timeout";
}
