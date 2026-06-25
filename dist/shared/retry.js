"use strict";
/**
 * Shared Retry & Backoff Utilities
 *
 * Exponential backoff calculation used by FailureRecoveryBrain and StreamingProvider.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateBackoffMs = calculateBackoffMs;
exports.sleep = sleep;
const DEFAULT_BACKOFF = {
    baseDelayMs: 1000,
    multiplier: 2,
    maxDelayMs: 30000,
};
function calculateBackoffMs(attemptNumber, options = {}) {
    const { baseDelayMs, multiplier, maxDelayMs } = {
        ...DEFAULT_BACKOFF,
        ...options,
    };
    const delay = baseDelayMs * Math.pow(multiplier, attemptNumber - 1);
    return Math.min(delay, maxDelayMs);
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=retry.js.map