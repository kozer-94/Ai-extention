/**
 * Shared ExecutionResult Factory
 *
 * Eliminates duplicated error/success result construction across
 * ExecutionEngine and StreamingProvider.
 */
import { ExecutionResult } from "../core/context/contextTypes";
export declare function createFailedResult(stepId: number, errorMessage: string, modelUsed?: string): ExecutionResult;
export declare function createSuccessResult(stepId: number, output: string, modelUsed: string, tokensUsed: number, metadata?: Record<string, unknown>): ExecutionResult;
//# sourceMappingURL=resultFactory.d.ts.map