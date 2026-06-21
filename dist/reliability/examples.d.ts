/**
 * Phase 3 Reliability Layer - Usage Examples & Tests
 *
 * Demonstrates how ExecutionSnapshot, StepSandbox, ExecutionQueue,
 * and FailureRecoveryBrain work together
 */
/**
 * EXAMPLE 1: Deterministic Replay with Snapshots
 *
 * Problem: Debugging a step that failed inconsistently
 * Solution: Snapshot captures exact state, can replay exactly
 */
export declare function exampleSnapshotReplay(): Promise<void>;
/**
 * EXAMPLE 2: Failure Isolation with Sandbox
 *
 * Problem: One step fails and corrupts global state
 * Solution: Execute in sandbox, rollback on failure
 */
export declare function exampleSandboxIsolation(): Promise<void>;
/**
 * EXAMPLE 3: Fair Scheduling with Queue
 *
 * Problem: 100 steps queued, AI API rate limited, memory exhausted
 * Solution: Queue with backpressure - execute fairly, respect limits
 */
export declare function exampleQueueBackpressure(): Promise<void>;
/**
 * EXAMPLE 4: Smart Failure Recovery
 *
 * Problem: Step fails, how to handle?
 * Solution: Analyze error, decide recovery strategy
 */
export declare function exampleFailureRecovery(): Promise<void>;
/**
 * EXAMPLE 5: Full Integration - Complete Execution Flow
 *
 * How all 4 components work together in RuntimeLoop
 */
export declare function exampleFullIntegration(): Promise<void>;
/**
 * RUN ALL EXAMPLES
 */
export declare function runAllExamples(): Promise<void>;
//# sourceMappingURL=examples.d.ts.map