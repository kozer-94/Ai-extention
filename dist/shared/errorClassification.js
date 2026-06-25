"use strict";
/**
 * Shared Error Classification
 *
 * Unified error categorization used by FailureRecoveryBrain and StreamingProvider.
 * Classifies errors as transient (retryable), permanent, resource-related,
 * timeout, or unknown.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyError = classifyError;
exports.isRetryableError = isRetryableError;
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
function matchesAny(message, patterns) {
    return patterns.some((p) => message.includes(p));
}
function classifyError(error) {
    const message = typeof error === "string" ? error.toLowerCase() : error.message.toLowerCase();
    if (matchesAny(message, TRANSIENT_PATTERNS))
        return "transient";
    if (matchesAny(message, RESOURCE_PATTERNS))
        return "resource";
    if (matchesAny(message, TIMEOUT_PATTERNS))
        return "timeout";
    if (matchesAny(message, PERMANENT_PATTERNS))
        return "permanent";
    return "unknown";
}
function isRetryableError(error) {
    const category = classifyError(error);
    return category === "transient" || category === "timeout";
}
//# sourceMappingURL=errorClassification.js.map