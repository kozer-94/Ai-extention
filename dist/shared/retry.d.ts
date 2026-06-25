/**
 * Shared Retry & Backoff Utilities
 *
 * Exponential backoff calculation used by FailureRecoveryBrain and StreamingProvider.
 */
export interface BackoffOptions {
    baseDelayMs?: number;
    multiplier?: number;
    maxDelayMs?: number;
}
export declare function calculateBackoffMs(attemptNumber: number, options?: BackoffOptions): number;
export declare function sleep(ms: number): Promise<void>;
//# sourceMappingURL=retry.d.ts.map