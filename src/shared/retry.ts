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

const DEFAULT_BACKOFF: Required<BackoffOptions> = {
  baseDelayMs: 1000,
  multiplier: 2,
  maxDelayMs: 30000,
};

export function calculateBackoffMs(
  attemptNumber: number,
  options: BackoffOptions = {}
): number {
  const { baseDelayMs, multiplier, maxDelayMs } = {
    ...DEFAULT_BACKOFF,
    ...options,
  };

  const delay = baseDelayMs * Math.pow(multiplier, attemptNumber - 1);
  return Math.min(delay, maxDelayMs);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
