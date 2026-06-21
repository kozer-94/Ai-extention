"use strict";
/**
 * Phase 3 Reliability Layer - Usage Examples & Tests
 *
 * Demonstrates how ExecutionSnapshot, StepSandbox, ExecutionQueue,
 * and FailureRecoveryBrain work together
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.exampleSnapshotReplay = exampleSnapshotReplay;
exports.exampleSandboxIsolation = exampleSandboxIsolation;
exports.exampleQueueBackpressure = exampleQueueBackpressure;
exports.exampleFailureRecovery = exampleFailureRecovery;
exports.exampleFullIntegration = exampleFullIntegration;
exports.runAllExamples = runAllExamples;
const executionSnapshot_1 = require("./executionSnapshot");
const stepSandbox_1 = require("./stepSandbox");
const executionQueue_1 = require("./executionQueue");
const failureRecoveryBrain_1 = require("./failureRecoveryBrain");
/**
 * EXAMPLE 1: Deterministic Replay with Snapshots
 *
 * Problem: Debugging a step that failed inconsistently
 * Solution: Snapshot captures exact state, can replay exactly
 */
async function exampleSnapshotReplay() {
    const snapshotManager = new executionSnapshot_1.SnapshotManager();
    const projectState = {
        id: "project-1",
        steps: [
            { id: "step-1", name: "Setup", status: "pending" },
            { id: "step-2", name: "Main", status: "pending" },
        ],
    };
    const step = {
        id: "step-1",
        name: "Setup",
        status: "pending",
    };
    // 1. Create snapshot BEFORE execution
    const snapshot = snapshotManager.createSnapshot(projectState, step);
    console.log(`Created snapshot: ${snapshot.snapshotId}`);
    // 2. Save snapshot to disk
    snapshotManager.saveSnapshot(snapshot);
    // 3. Later: Something went wrong, need to debug
    // Load snapshot and replay execution with exact same state
    const loadedSnapshot = snapshotManager.loadSnapshot(snapshot.snapshotId);
    if (loadedSnapshot) {
        const result = await snapshotManager.replaySnapshot(loadedSnapshot.snapshotId, async (snapshot) => {
            // Simulated replay executor for this example
            return {
                output: snapshot.result?.output || "",
            };
        });
        console.log(`Replayed snapshot, result:`, result);
    }
}
/**
 * EXAMPLE 2: Failure Isolation with Sandbox
 *
 * Problem: One step fails and corrupts global state
 * Solution: Execute in sandbox, rollback on failure
 */
async function exampleSandboxIsolation() {
    const sandboxManager = new stepSandbox_1.SandboxManager();
    const projectState = {
        id: "project-1",
        steps: [{ id: "step-1", name: "Setup", status: "pending" }],
    };
    const step = {
        id: "step-1",
        name: "Setup",
        status: "pending",
    };
    // 1. Create isolated sandbox
    const sandboxId = "sandbox-1";
    const sandbox = sandboxManager.createSandbox(sandboxId, projectState, step);
    sandbox.start();
    try {
        // 2. Simulate state changes WITHIN sandbox
        sandbox.applyChange("state-updated", "steps.0.status", "pending", "running");
        console.log(`Sandbox status: running`, sandbox.getStatus());
        // 3. Simulate failure
        throw new Error("API call failed");
    }
    catch (error) {
        // 4. On failure: rollback
        sandbox.fail(error instanceof Error ? error.message : "Unknown error");
        const rolledBackState = sandboxManager.rollbackSandbox("sandbox-1");
        console.log(`Rolled back state:`, rolledBackState);
        console.log(`Global state unchanged - safe to retry!`);
    }
}
/**
 * EXAMPLE 3: Fair Scheduling with Queue
 *
 * Problem: 100 steps queued, AI API rate limited, memory exhausted
 * Solution: Queue with backpressure - execute fairly, respect limits
 */
async function exampleQueueBackpressure() {
    const queue = new executionQueue_1.ExecutionQueue({
        maxConcurrentJobs: 2, // Max 2 parallel steps
        maxTokensPerSecond: 50000,
    });
    // 1. Enqueue 5 steps
    const jobIds = [];
    for (let i = 0; i < 5; i++) {
        const jobId = queue.enqueue(i, "project-1", 1000, { priority: i % 3 } // Varying priorities
        );
        jobIds.push(jobId);
    }
    console.log(`Queued 5 steps, metrics:`, queue.getMetrics());
    // Output: { queueLength: 5, runningJobs: 0, completedJobs: 0, ... }
    // 2. Dequeue as capacity available
    for (let i = 0; i < 4; i++) {
        const job = queue.dequeue();
        if (job) {
            console.log(`\nDequeued job: ${job.jobId}`);
            // Simulate execution
            await new Promise((resolve) => setTimeout(resolve, 100));
            // Mark complete
            queue.complete(job.jobId, {
                output: `Result of ${job.stepId}`,
                tokensUsed: 950,
            });
            console.log(`Completed: ${job.jobId}, metrics:`, queue.getMetrics());
        }
    }
    // 3. Backpressure: Next dequeue returns null (at concurrency limit)
    const shouldBeNull = queue.dequeue();
    console.log(`\nNext dequeue (at limit): ${shouldBeNull}`);
}
/**
 * EXAMPLE 4: Smart Failure Recovery
 *
 * Problem: Step fails, how to handle?
 * Solution: Analyze error, decide recovery strategy
 */
async function exampleFailureRecovery() {
    const recoveryBrain = new failureRecoveryBrain_1.FailureRecoveryBrain();
    // 1. Simulate a transient error (network timeout)
    const transientError = new Error("ETIMEDOUT: connection timeout");
    const decision1 = recoveryBrain.analyzeFailure({
        jobId: "job-1",
        stepId: "step-1",
        projectId: "project-1",
        priority: 5,
        estimatedTokens: 1000,
        status: "running",
        createdAt: new Date(),
    }, transientError, {
        attemptNumber: 1,
        totalAttempts: 3,
        successRate: 0.95,
        avgExecutionTime: 2500,
        currentQueueLength: 2,
    });
    console.log(`Transient error decision:`, {
        strategy: decision1.strategy, // "retry"
        reason: decision1.reason,
        retryAfterMs: decision1.retryAfterMs, // 1000ms
    });
    // 2. Simulate a permanent error (invalid input)
    const permanentError = new Error("Invalid step configuration");
    const decision2 = recoveryBrain.analyzeFailure({
        jobId: "job-2",
        stepId: "step-2",
        projectId: "project-1",
        priority: 5,
        estimatedTokens: 1000,
        status: "running",
        createdAt: new Date(),
    }, permanentError, {
        attemptNumber: 2,
        totalAttempts: 3,
        successRate: 0.95,
        avgExecutionTime: 2500,
        currentQueueLength: 2,
    });
    console.log(`Permanent error decision:`, {
        strategy: decision2.strategy, // "skip"
        reason: decision2.reason,
    });
    // 3. Get recommendations
    const recommendations = recoveryBrain.getRecommendations();
    const stats = recoveryBrain.getStatistics();
    console.log(`\nRecovery statistics:`, stats);
    console.log(`Recommendations:`, recommendations);
}
/**
 * EXAMPLE 5: Full Integration - Complete Execution Flow
 *
 * How all 4 components work together in RuntimeLoop
 */
async function exampleFullIntegration() {
    console.log("=== FULL INTEGRATION EXAMPLE ===\n");
    const snapshotManager = new executionSnapshot_1.SnapshotManager();
    const sandboxManager = new stepSandbox_1.SandboxManager();
    const queue = new executionQueue_1.ExecutionQueue({ maxConcurrentJobs: 1 });
    const recoveryBrain = new failureRecoveryBrain_1.FailureRecoveryBrain();
    const projectState = {
        id: "project-1",
        steps: [
            { id: "step-1", name: "Analyze", status: "pending" },
            { id: "step-2", name: "Execute", status: "pending" },
        ],
    };
    // FLOW: Multiple steps in sequence
    for (const step of projectState.steps) {
        console.log(`\n--- Processing ${step.name} ---`);
        // 1. SNAPSHOT: Capture pre-execution state
        const snapshot = snapshotManager.createSnapshot(projectState, step);
        console.log(`1. Snapshot created: ${snapshot.snapshotId}`);
        const sandboxId = `sandbox-${step.id}`;
        // 2. SANDBOX: Create isolated environment
        const sandbox = sandboxManager.createSandbox(sandboxId, projectState, step);
        sandbox.start();
        console.log(`2. Sandbox created for step`);
        // 3. QUEUE: Enqueue job
        const jobId = queue.enqueue(step.id, projectState.id, 1000, { priority: 5 });
        console.log(`3. Queued job: ${jobId}`);
        // 4. DEQUEUE: Get job when ready
        const job = queue.dequeue();
        if (!job) {
            console.log(`   (Backpressure - waiting)`);
            continue;
        }
        // 5. EXECUTE: Simulate step execution
        try {
            console.log(`4. Executing step...`);
            // Random success/failure for demo
            if (Math.random() > 0.7) {
                throw new Error("Simulated failure");
            }
            // Success: Update sandbox
            sandbox.applyChange("state-updated", `steps.0.status`, "pending", "done");
            // Commit sandbox
            const committed = sandboxManager.commitSandbox(sandboxId);
            console.log(`5. Sandbox committed (step completed)`);
            // Record in snapshot
            snapshot.result = {
                success: true,
                output: "Step successful",
                tokensUsed: 950,
                duration: 2500,
            };
            snapshotManager.saveSnapshot(snapshot);
            // Complete job
            queue.complete(jobId, {
                output: "Success",
                tokensUsed: 950,
            });
            console.log(`6. Job completed, queue metrics:`, queue.getMetrics());
        }
        catch (error) {
            console.log(`5. Execution failed: ${error}`);
            // Recovery flow
            const decision = recoveryBrain.analyzeFailure(job, error, {
                attemptNumber: 1,
                totalAttempts: 3,
                successRate: 0.90,
                avgExecutionTime: 2500,
                currentQueueLength: 1,
            });
            console.log(`6. Recovery decision: ${decision.strategy}`);
            console.log(`   Reason: ${decision.reason}`);
            // Rollback sandbox
            sandboxManager.rollbackSandbox(sandboxId);
            console.log(`7. Sandbox rolled back (state unchanged)`);
            // Record failure
            snapshot.result = {
                success: false,
                output: error instanceof Error ? error.message : "Unknown error",
                tokensUsed: 0,
                duration: 500,
            };
            snapshotManager.saveSnapshot(snapshot);
            if (decision.strategy === "retry") {
                queue.requeue(jobId);
                console.log(`8. Job requeued for retry`);
            }
            else if (decision.strategy === "skip") {
                queue.complete(jobId, {
                    output: `Skipped: ${decision.reason}`,
                    tokensUsed: 0,
                });
                console.log(`8. Job skipped`);
            }
        }
    }
    console.log("\n=== FINAL METRICS ===");
    console.log(`Queue:`, queue.getMetrics());
    console.log(`Recovery:`, recoveryBrain.getStatistics());
}
/**
 * RUN ALL EXAMPLES
 */
async function runAllExamples() {
    try {
        console.log("EXAMPLE 1: Snapshot Replay");
        console.log("==========================");
        await exampleSnapshotReplay();
        console.log("\n\nEXAMPLE 2: Sandbox Isolation");
        console.log("============================");
        await exampleSandboxIsolation();
        console.log("\n\nEXAMPLE 3: Queue Backpressure");
        console.log("=============================");
        await exampleQueueBackpressure();
        console.log("\n\nEXAMPLE 4: Failure Recovery");
        console.log("===========================");
        await exampleFailureRecovery();
        console.log("\n\nEXAMPLE 5: Full Integration");
        console.log("===========================");
        await exampleFullIntegration();
    }
    catch (error) {
        console.error("Error running examples:", error);
    }
}
// If run directly: npx ts-node src/reliability/examples.ts
if (require.main === module) {
    runAllExamples();
}
//# sourceMappingURL=examples.js.map