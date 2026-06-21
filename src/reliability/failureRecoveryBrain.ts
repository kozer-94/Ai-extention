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
import { StepSandbox } from "./stepSandbox";
import { ExecutionSnapshot } from "./executionSnapshot";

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
  confidence: number; // 0-100
  recommendation: string;
  retryAfterMs?: number;
}

/**
 * Error classification - what kind of failure
 */
export type ErrorCategory =
  | "transient"
  | "permanent"
  | "resource"
  | "timeout"
  | "unknown";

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
export class FailureRecoveryBrain {
  private failureHistory: Map<number, FailureRecord[]> = new Map();
  private successThreshold = 0.8; // 80% success rate expected
  private maxRetries = 3;
  private learningWindow = 100; // Track last 100 failures

  /**
   * ANALYZE FAILURE
   * 
   * Given a failure, decide how to recover
   */
  public analyzeFailure(
    job: ExecutionJob,
    error: Error,
    context: {
      attemptNumber: number;
      totalAttempts: number;
      successRate: number;
      avgExecutionTime: number;
      currentQueueLength: number;
    }
  ): RecoveryDecision {
    // Classify the error
    const category = this.classifyError(error);

    // Get failure history for this step
    const history = this.failureHistory.get(job.stepId as number) || [];

    // Analyze and decide
    const decision = this.makeRecoveryDecision(
      category,
      context,
      history,
      job
    );

    // Record this failure
    this.recordFailure(job.stepId as number, {
      error: error.message,
      category,
      decision: decision.strategy,
      timestamp: new Date(),
    });

    return decision;
  }

  /**
   * CLASSIFY ERROR
   * 
   * Is this transient, permanent, resource, timeout, or unknown?
   */
  private classifyError(error: Error): ErrorCategory {
    const message = error.message.toLowerCase();

    // Transient errors (likely to succeed on retry)
    if (
      message.includes("timeout") ||
      message.includes("econnrefused") ||
      message.includes("econnreset") ||
      message.includes("etimedout") ||
      message.includes("429") || // Rate limit
      message.includes("503") || // Service unavailable
      message.includes("502") // Bad gateway
    ) {
      return "transient";
    }

    // Resource errors
    if (
      message.includes("memory") ||
      message.includes("out of") ||
      message.includes("heap") ||
      message.includes("enomem")
    ) {
      return "resource";
    }

    // Timeout
    if (message.includes("timeout") || message.includes("exceeded")) {
      return "timeout";
    }

    // Permanent errors (unlikely to succeed on retry)
    if (
      message.includes("not found") ||
      message.includes("invalid") ||
      message.includes("unauthorized") ||
      message.includes("forbidden") ||
      message.includes("404") ||
      message.includes("401") ||
      message.includes("403")
    ) {
      return "permanent";
    }

    return "unknown";
  }

  /**
   * MAKE RECOVERY DECISION
   * 
   * Decide what to do based on error type and context
   */
  private makeRecoveryDecision(
    category: ErrorCategory,
    context: {
      attemptNumber: number;
      totalAttempts: number;
      successRate: number;
      avgExecutionTime: number;
      currentQueueLength: number;
    },
    history: FailureRecord[],
    job: ExecutionJob
  ): RecoveryDecision {
    // Strategy 1: Can we retry?
    if (context.attemptNumber < this.maxRetries) {
      if (category === "transient") {
        // Transient errors → always retry
        return {
          strategy: "retry",
          reason: "Transient error - likely to succeed on retry",
          confidence: 85,
          recommendation: `Retry after ${this.calculateBackoffMs(context.attemptNumber)}ms`,
          retryAfterMs: this.calculateBackoffMs(context.attemptNumber),
        };
      }

      if (category === "timeout") {
        // Timeout → retry with longer timeout
        return {
          strategy: "retry",
          reason: "Timeout - retrying with increased timeout",
          confidence: 70,
          recommendation: "Retry with 2x timeout",
          retryAfterMs: this.calculateBackoffMs(context.attemptNumber),
        };
      }

      if (category === "resource") {
        // Resource error → retry after cleanup
        if (context.currentQueueLength > 5) {
          // Queue is full, wait more
          return {
            strategy: "skip",
            reason: "Resource exhaustion - too many queued jobs",
            confidence: 75,
            recommendation: "Skip this step, process others, retry later",
          };
        }

        return {
          strategy: "retry",
          reason: "Resource error - will retry after waiting",
          confidence: 60,
          recommendation: "Retry after longer delay",
          retryAfterMs: this.calculateBackoffMs(context.attemptNumber) * 2,
        };
      }
    }

    // Strategy 2: Is this step critical?
    if (this.isStepCritical(job.stepId as number, history)) {
      // Critical steps: escalate on repeated failure
      if (history.length >= 2) {
        return {
          strategy: "escalate",
          reason: "Critical step failed multiple times",
          confidence: 90,
          recommendation: "Escalate to user - manual decision needed",
        };
      }
    }

    // Strategy 3: Skip and continue?
    if (category === "permanent") {
      return {
        strategy: "skip",
        reason: "Permanent error - cannot be fixed by retry",
        confidence: 95,
        recommendation: "Skip this step and continue with next step",
      };
    }

    // Strategy 4: Give up?
    if (context.attemptNumber >= this.maxRetries) {
      return {
        strategy: "stop",
        reason: `Max retries (${this.maxRetries}) exceeded`,
        confidence: 100,
        recommendation: "Stop execution and report failure",
      };
    }

    // Default: escalate
    return {
      strategy: "escalate",
      reason: "Unknown error - cannot determine recovery strategy",
      confidence: 50,
      recommendation: "Escalate to user for manual decision",
    };
  }

  /**
   * EXECUTE RECOVERY
   * 
   * Actually perform the recovery action
   */
  public async executeRecovery(
    decision: RecoveryDecision,
    onRetry?: (delayMs: number) => Promise<void>,
    onSkip?: () => Promise<void>,
    onRollback?: () => Promise<void>
  ): Promise<boolean> {
    switch (decision.strategy) {
      case "retry":
        if (onRetry && decision.retryAfterMs) {
          await new Promise((resolve) => setTimeout(resolve, decision.retryAfterMs));
          await onRetry(decision.retryAfterMs);
          return true;
        }
        return false;

      case "skip":
        if (onSkip) {
          await onSkip();
          return true;
        }
        return false;

      case "rollback":
        if (onRollback) {
          await onRollback();
          return true;
        }
        return false;

      case "escalate":
      case "stop":
        return false; // Require manual intervention
    }
  }

  /**
   * CALCULATE BACKOFF
   * 
   * Exponential backoff: 1s, 2s, 4s, 8s
   */
  private calculateBackoffMs(attemptNumber: number): number {
    return 1000 * Math.pow(2, attemptNumber - 1);
  }

  /**
   * IS STEP CRITICAL
   * 
   * Some steps are more important than others
   */
  private isStepCritical(stepId: number, history: FailureRecord[]): boolean {
    // If a step has failed many times, it's critical
    if (history.length >= 3) {
      return true;
    }

    // Steps with high token usage are critical
    // Steps early in project are more critical
    // (In real system, would use step metadata)

    return false;
  }

  /**
   * RECORD FAILURE
   * 
   * Learn from failures
   */
  private recordFailure(
    stepId: number,
    record: FailureRecord
  ): void {
    if (!this.failureHistory.has(stepId)) {
      this.failureHistory.set(stepId, []);
    }

    const history = this.failureHistory.get(stepId)!;
    history.push(record);

    // Keep only recent failures (learning window)
    if (history.length > this.learningWindow) {
      history.shift();
    }
  }

  /**
   * GET RECOVERY RECOMMENDATIONS
   * 
   * Suggestions for improving reliability
   */
  public getRecommendations(): string[] {
    const recommendations: string[] = [];

    // Analyze all failures
    for (const [stepId, history] of this.failureHistory.entries()) {
      if (history.length === 0) continue;

      const failureRate = history.length / (history.length + 10); // Estimate
      const transientCount = history.filter((f) => f.category === "transient").length;
      const permanentCount = history.filter((f) => f.category === "permanent").length;

      // High transient failures → system instability
      if (transientCount > history.length * 0.5) {
        recommendations.push(
          `Step ${stepId}: High transient failure rate (${transientCount}/${history.length}) - check network/API stability`
        );
      }

      // High permanent failures → bad logic
      if (permanentCount > 0) {
        recommendations.push(
          `Step ${stepId}: Permanent failures detected - check step logic or inputs`
        );
      }

      // Failing every time
      if (failureRate > 0.8) {
        recommendations.push(`Step ${stepId}: Failing most of the time - consider redesigning`);
      }
    }

    return recommendations;
  }

  /**
   * GET STATISTICS
   */
  public getStatistics(): {
    totalFailures: number;
    uniqueSteps: number;
    averageFailureRate: number;
  } {
    let totalFailures = 0;
    for (const history of this.failureHistory.values()) {
      totalFailures += history.length;
    }

    return {
      totalFailures,
      uniqueSteps: this.failureHistory.size,
      averageFailureRate: this.failureHistory.size > 0 ? totalFailures / this.failureHistory.size : 0,
    };
  }
}

/**
 * Failure record - history of what went wrong
 */
interface FailureRecord {
  error: string;
  category: ErrorCategory;
  decision: RecoveryStrategy;
  timestamp: Date;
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
