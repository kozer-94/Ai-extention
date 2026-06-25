/**
 * Shared Error Classification
 *
 * Unified error categorization used by FailureRecoveryBrain and StreamingProvider.
 * Classifies errors as transient (retryable), permanent, resource-related,
 * timeout, or unknown.
 */
export type ErrorCategory = "transient" | "permanent" | "resource" | "timeout" | "unknown";
export declare function classifyError(error: Error | string): ErrorCategory;
export declare function isRetryableError(error: Error | string): boolean;
//# sourceMappingURL=errorClassification.d.ts.map