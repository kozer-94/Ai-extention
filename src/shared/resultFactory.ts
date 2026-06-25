/**
 * Shared ExecutionResult Factory
 *
 * Eliminates duplicated error/success result construction across
 * ExecutionEngine and StreamingProvider.
 */

import { ExecutionResult } from "../core/context/contextTypes";

export function createFailedResult(
  stepId: number,
  errorMessage: string,
  modelUsed: string = "error"
): ExecutionResult {
  return {
    success: false,
    output: errorMessage,
    stepId,
    modelUsed,
    tokensUsed: 0,
    timestamp: Date.now(),
  };
}

export function createSuccessResult(
  stepId: number,
  output: string,
  modelUsed: string,
  tokensUsed: number,
  metadata?: Record<string, unknown>
): ExecutionResult {
  return {
    success: true,
    output,
    stepId,
    modelUsed,
    tokensUsed,
    timestamp: Date.now(),
    metadata,
  };
}
