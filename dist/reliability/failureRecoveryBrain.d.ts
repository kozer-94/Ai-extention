/**
 * FAILURE RECOVERY BRAIN - Auto-Healing Execution
 *
 * Problem: System fails → manual intervention needed
 * Solution: Smart recovery that decides:
 *   - Retry this step?
 *   - Skip and continue?
 *   - Rollback to checkpoint?
 *   - Stop and report?
 *
 * This is the intelligence layer above Sandbox + Queue + Snapshot
 */
import { ExecutionJob } from "./executionQueue";
/**
 * Recovery strategy - how to handle a failure
 */
export type RecoveryStrategy = "retry" | "skip" | "rollback" | "escalate" | "stop";
/**
 * Recovery decision - what happened and what to do
 */
export interface RecoveryDecision {
    strategy: RecoveryStrategy;
    reason: string;
    confidence: number;
    recommendation: string;
    retryAfterMs?: number;
}
/**
 * Error classification - re-exported from shared utilities
 */
export type { ErrorCategory } from "../shared";
/**
 * FailureRecoveryBrain - Smart failure handling
 *
 * This is the "thinking" part that:
 * 1. Classifies the error
 * 2. Looks at history
 * 3. Checks resources
 * 4. Decides recovery strategy
 * 5. Executes recovery
 */
export declare class FailureRecoveryBrain {
    private failureHistory;
    private successThreshold;
    private maxRetries;
    private learningWindow;
    /**
     * ANALYZE FAILURE
     *
     * Given a failure, decide how to recover
     */
    analyzeFailure(job: ExecutionJob, error: Error, context: {
        attemptNumber: number;
        totalAttempts: number;
        successRate: number;
        avgExecutionTime: number;
        currentQueueLength: number;
    }): RecoveryDecision;
    /**
     * CLASSIFY ERROR - delegates to shared utility
     */
    private classifyError;
    /**
     * MAKE RECOVERY DECISION
     *
     * Decide what to do based on error type and context
     */
    private makeRecoveryDecision;
    /**
     * EXECUTE RECOVERY
     *
     * Actually perform the recovery action
     */
    executeRecovery(decision: RecoveryDecision, onRetry?: (delayMs: number) => Promise<void>, onSkip?: () => Promise<void>, onRollback?: () => Promise<void>): Promise<boolean>;
    /**
     * CALCULATE BACKOFF - delegates to shared utility
     */
    private calculateBackoffMs;
    /**
     * IS STEP CRITICAL
     *
     * Some steps are more important than others
     */
    private isStepCritical;
    /**
     * RECORD FAILURE
     *
     * Learn from failures
     */
    private recordFailure;
    /**
     * GET RECOVERY RECOMMENDATIONS
     *
     * Suggestions for improving reliability
     */
    getRecommendations(): string[];
    /**
     * GET STATISTICS
     */
    getStatistics(): {
        totalFailures: number;
        uniqueSteps: number;
        averageFailureRate: number;
    };
}
/**
 * USAGE EXAMPLE
 *
 * const brain = new FailureRecoveryBrain();
 *
 * try {
 *   // Execute step
 *   const result = await executeStep(job);
 *
 * } catch (error) {
 *   // Analyze failure
 *   const decision = brain.analyzeFailure(job, error, {
 *     attemptNumber: 1,
 *     totalAttempts: 3,
 *     successRate: 0.95,
 *     avgExecutionTime: 2500,
 *     currentQueueLength: 2,
 *   });
 *
 *   // Execute recovery
 *   const recovered = await brain.executeRecovery(
 *     decision,
 *     async (delayMs) => {
 *       // Do retry
 *     },
 *     async () => {
 *       // Do skip
 *     },
 *     async () => {
 *       // Do rollback
 *     }
 *   );
 *
 *   if (!recovered) {
 *     // Escalate to user
 *     console.log(decision.recommendation);
 *   }
 * }
 */
//# sourceMappingURL=failureRecoveryBrain.d.ts.map