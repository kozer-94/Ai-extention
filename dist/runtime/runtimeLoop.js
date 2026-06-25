"use strict";
/**
 * RUNTIME LOOP - The Heartbeat of AI OS
 *
 * This is what makes the system LIVE (not just callable)
 *
 * 🧠 PHASE 3: KERNEL SCHEDULER
 *
 * NOT just execution, but ORCHESTRATED execution:
 *   Queue → Sandbox → Snapshot → Execution → Recovery
 *
 * Pattern:
 *   User Action → RuntimeLoop.start() → [CONTINUOUS EXECUTION]
 *   ↓ Heartbeat (500ms)
 *   ↓ Queue: schedule step
 *   ↓ Sandbox: isolate execution
 *   ↓ Snapshot: capture pre-state
 *   ↓ Execute: run with streaming
 *   ↓ Recovery: intelligent error handling
 *   Until project complete or user stops
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeLoop = void 0;
const events_1 = require("events");
const streamingProvider_1 = require("./streamingProvider");
const debug_utils_1 = require("../debug-utils");
// Phase 3: Reliability Layer Imports
const reliability_1 = require("../reliability");
/**
 * RuntimeLoop - The living system
 *
 * This is where the magic happens:
 * - Continuously monitors and executes
 * - Streams output in real-time
 * - Handles retries intelligently
 * - Updates UI live
 * - Knows when to pause/resume/stop
 */
class RuntimeLoop extends events_1.EventEmitter {
    constructor(orchestrator, config = {}) {
        super();
        this.state = "idle";
        this.currentProjectState = null;
        this.executionHistory = [];
        this.pausedAt = null;
        this.startedAt = null;
        this.retryCount = new Map();
        this.loopHandle = null;
        this.activeSnapshots = new Map(); // stepId → snapshot
        this.activeSandboxes = new Map(); // stepId → sandboxId
        this.orchestrator = orchestrator;
        this.streamingProvider = new streamingProvider_1.StreamingProvider();
        this.config = {
            maxRetries: 3,
            retryDelayMs: 1000,
            maxConcurrentSteps: 1, // Sequential for now
            autoResumeOnFailure: true,
            streamingEnabled: true,
            heartbeatIntervalMs: 500,
            timeoutMs: 300000, // 5 minutes per step
            ...config,
        };
        // Phase 3: Initialize Reliability Layer
        this.snapshotManager = new reliability_1.SnapshotManager();
        this.sandboxManager = new reliability_1.SandboxManager();
        this.executionQueue = new reliability_1.ExecutionQueue({
            maxConcurrentJobs: this.config.maxConcurrentSteps,
            maxTokensPerSecond: 50000,
        });
        this.failureRecoveryBrain = new reliability_1.FailureRecoveryBrain();
        debug_utils_1.SystemLogger.info("🧠 RuntimeLoop initialized with Phase 3 reliability layer");
    }
    /**
     * START THE HEARTBEAT
     *
     * Entry point: System becomes alive here
     */
    async start() {
        if (this.state !== "idle") {
            this.emit("error", {
                type: "error",
                message: `Cannot start: system is ${this.state}`,
                severity: "warning",
            });
            return;
        }
        try {
            debug_utils_1.SystemLogger.info("🫀 RuntimeLoop starting - Heartbeat activated");
            this.state = "running";
            this.startedAt = new Date();
            // Load current project state
            this.currentProjectState = this.orchestrator.getState();
            if (!this.currentProjectState) {
                this.emit("error", {
                    type: "error",
                    message: "No project state found - initialize project first",
                    severity: "error",
                });
                this.state = "error";
                return;
            }
            this.emit("started", {
                type: "started",
                projectName: this.currentProjectState.name,
                totalSteps: this.currentProjectState.steps.length,
            });
            // Start the continuous loop (catch unhandled rejections from async heartbeat)
            this.loopHandle = setInterval(() => {
                this.heartbeat().catch((err) => {
                    this.state = "error";
                    this.emit("error", {
                        type: "error",
                        message: `Unhandled heartbeat error: ${err instanceof Error ? err.message : String(err)}`,
                        severity: "error",
                    });
                    debug_utils_1.SystemLogger.error(`💥 Unhandled heartbeat error: ${err instanceof Error ? err.message : String(err)}`);
                });
            }, this.config.heartbeatIntervalMs);
            debug_utils_1.SystemLogger.info("✅ RuntimeLoop active - executing steps continuously");
        }
        catch (error) {
            this.state = "error";
            this.emit("error", {
                type: "error",
                message: `Failed to start runtime: ${String(error)}`,
                severity: "error",
            });
        }
    }
    /**
     * THE HEARTBEAT - Runs on interval
     *
     * This is what keeps the system alive:
     * 1. Check state
     * 2. Find next pending step
     * 3. Execute it with streaming
     * 4. Update state
     * 5. Emit progress
     */
    async heartbeat() {
        if (this.state !== "running" || !this.currentProjectState) {
            return;
        }
        // Check if project is done
        const allDone = this.currentProjectState.steps.every((step) => step.status === "done" || step.status === "failed");
        if (allDone) {
            await this.finish();
            return;
        }
        // Find next pending step
        const currentStep = this.currentProjectState.steps[this.currentProjectState.currentStep];
        if (!currentStep) {
            await this.finish();
            return;
        }
        // Skip if already running/done
        if (currentStep.status === "running" || currentStep.status === "done") {
            return;
        }
        // If failed before, check retry count
        if (currentStep.status === "failed") {
            const retries = this.retryCount.get(currentStep.id) || 0;
            if (retries >= this.config.maxRetries) {
                if (this.config.autoResumeOnFailure) {
                    // Skip this step and move to next
                    await this.orchestrator.skipToStep(this.currentProjectState.currentStep + 1);
                    this.currentProjectState = this.orchestrator.getState();
                }
                else {
                    this.pause("Max retries reached");
                }
                return;
            }
        }
        // Execute the step with streaming
        await this.executeStepWithStreaming(currentStep);
    }
    /**
     * EXECUTE STEP WITH STREAMING (Phase 3: Kernel Scheduler)
     *
     * CRITICAL: Enforced execution order:
     * 1. QUEUE: Schedule step (check backpressure)
     * 2. SANDBOX: Create isolated environment
     * 3. SNAPSHOT: Capture pre-execution state
     * 4. EXECUTE: Run step with streaming
     * 5. RECOVERY: Intelligent error handling
     */
    async executeStepWithStreaming(step) {
        try {
            const stepIndex = this.currentProjectState.currentStep;
            const projectState = this.currentProjectState;
            const startTime = Date.now();
            this.emit("step-starting", {
                type: "step-starting",
                stepId: step.id,
                title: step.title,
            });
            debug_utils_1.SystemLogger.info(`⚡ Kernel: Executing ${step.title}`);
            // ========== PHASE 3: KERNEL SCHEDULER PIPELINE ==========
            // 1️⃣ QUEUE: Enqueue job (respects backpressure & concurrency)
            const jobId = this.executionQueue.enqueue(step.id, projectState.id, step.estimatedTokens || 2000, { priority: 5 });
            this.emit("job-queued", {
                type: "job-queued",
                jobId,
                stepId: step.id,
            });
            debug_utils_1.SystemLogger.debug(`  📋 Queue: Job ${jobId} enqueued`);
            // Check backpressure
            const job = this.executionQueue.dequeue();
            if (!job) {
                // Backpressure: too many concurrent jobs
                this.emit("backpressure", {
                    type: "backpressure",
                    reason: "Concurrency limit reached",
                    queueLength: this.executionQueue.getMetrics().queueLength,
                });
                debug_utils_1.SystemLogger.debug(`  ⚠️  Backpressure: Waiting for capacity (queue: ${this.executionQueue.getMetrics().queueLength})`);
                return; // Will retry on next heartbeat
            }
            // 2️⃣ SANDBOX: Create isolated execution environment
            const sandboxId = `sandbox-${step.id}-${Date.now()}`;
            const sandbox = this.sandboxManager.createSandbox(sandboxId, projectState, step);
            sandbox.start();
            // Make sandbox committable in current sandbox manager implementation
            sandbox.complete();
            this.activeSandboxes.set(step.id, sandboxId);
            this.emit("sandbox-created", {
                type: "sandbox-created",
                sandboxId,
                stepId: step.id,
            });
            debug_utils_1.SystemLogger.debug(`  🏝️  Sandbox: ${sandboxId} created (isolated)`);
            // 3️⃣ SNAPSHOT: Capture pre-execution state
            const snapshot = this.snapshotManager.createSnapshot(projectState, step);
            this.activeSnapshots.set(step.id, snapshot);
            this.emit("snapshot-created", {
                type: "snapshot-created",
                snapshotId: snapshot.snapshotId,
                stepId: step.id,
            });
            debug_utils_1.SystemLogger.debug(`  📸 Snapshot: ${snapshot.snapshotId} captured`);
            // 4️⃣ EXECUTE: Run step with streaming (changes applied to sandbox, not global state)
            let executionResult = null;
            try {
                executionResult = await this.streamingProvider.executeWithStreaming(this.orchestrator, step, (chunk) => {
                    // Stream each chunk to UI
                    this.emit("step-executing", {
                        type: "step-executing",
                        stepId: step.id,
                        chunk,
                    });
                });
                const duration = Date.now() - startTime;
                // ✅ SUCCESS: Commit sandbox + save snapshot
                if (executionResult.success) {
                    debug_utils_1.SystemLogger.debug(`  ✅ Execution: SUCCESS (${duration}ms, ${executionResult.tokensUsed} tokens)`);
                    // Commit sandbox (apply all mutations to global state)
                    const committedState = this.sandboxManager.commitSandbox(sandboxId);
                    if (committedState) {
                        this.currentProjectState = committedState;
                        // Force update orchestrator state
                        this.orchestrator.setState(committedState);
                    }
                    // Record success in snapshot
                    snapshot.result = {
                        success: true,
                        output: executionResult.output || "",
                        tokensUsed: executionResult.tokensUsed || 0,
                        duration,
                    };
                    this.snapshotManager.saveSnapshot(snapshot);
                    // Mark job complete
                    this.executionQueue.complete(jobId, {
                        output: executionResult.output || "",
                        tokensUsed: executionResult.tokensUsed || 0,
                    });
                    this.emit("step-completed", {
                        type: "step-completed",
                        stepId: step.id,
                        duration,
                        tokensUsed: executionResult.tokensUsed || 0,
                    });
                    // Advance to next step
                    await this.orchestrator.markStepDone(stepIndex);
                    this.currentProjectState = this.orchestrator.getState();
                    this.retryCount.delete(step.id);
                    // Cleanup
                    this.activeSandboxes.delete(step.id);
                    this.activeSnapshots.delete(step.id);
                    debug_utils_1.SystemLogger.info(`✅ Step completed: ${step.title}`);
                }
                else {
                    // Treat as failure for recovery
                    throw new Error(executionResult.error || "Execution failed");
                }
            }
            catch (executionError) {
                const duration = Date.now() - startTime;
                // ❌ FAILURE: Enter recovery pipeline
                const attemptNumber = (this.retryCount.get(step.id) || 0) + 1;
                const metrics = this.executionQueue.getMetrics();
                debug_utils_1.SystemLogger.debug(`  ❌ Execution: FAILED (${executionError instanceof Error ? executionError.message : String(executionError)})`);
                // 5️⃣ RECOVERY: Intelligent error handling
                const decision = this.failureRecoveryBrain.analyzeFailure(job, executionError instanceof Error ? executionError : new Error(String(executionError)), {
                    attemptNumber,
                    totalAttempts: this.config.maxRetries,
                    successRate: this.calculateSuccessRate(),
                    avgExecutionTime: this.getAverageExecutionTime(),
                    currentQueueLength: metrics.queueLength,
                });
                debug_utils_1.SystemLogger.debug(`  🧠 Recovery: Decision = ${decision.strategy} (confidence: ${decision.confidence}%)`);
                this.emit("recovery-decision", {
                    type: "recovery-decision",
                    stepId: step.id,
                    strategy: decision.strategy,
                    confidence: decision.confidence,
                });
                // Execute recovery action
                let recovered = false;
                if (decision.strategy === "retry") {
                    // Rollback sandbox (undo mutations)
                    this.sandboxManager.rollbackSandbox(sandboxId);
                    debug_utils_1.SystemLogger.debug(`  🔄 Recovery: Rolling back sandbox, will retry`);
                    // Requeue job
                    this.retryCount.set(step.id, attemptNumber);
                    this.executionQueue.requeue(jobId);
                    this.emit("step-retry", {
                        type: "step-retry",
                        stepId: step.id,
                        attemptNumber,
                        delayMs: decision.retryAfterMs || 1000,
                    });
                    recovered = true;
                }
                else if (decision.strategy === "skip") {
                    // Rollback sandbox (undo mutations)
                    this.sandboxManager.rollbackSandbox(sandboxId);
                    debug_utils_1.SystemLogger.debug(`  ⏭️  Recovery: Skipping step (reason: ${decision.reason})`);
                    // Mark as skipped + move to next
                    this.executionQueue.complete(jobId, {
                        output: `Skipped: ${decision.reason}`,
                        tokensUsed: 0,
                    });
                    this.emit("step-skipped", {
                        type: "step-skipped",
                        stepId: step.id,
                        reason: decision.reason,
                    });
                    // Advance to next step
                    await this.orchestrator.skipToStep(stepIndex + 1);
                    this.currentProjectState = this.orchestrator.getState();
                    this.retryCount.delete(step.id);
                    recovered = true;
                }
                else if (decision.strategy === "rollback") {
                    // Already rolled back
                    this.sandboxManager.rollbackSandbox(sandboxId);
                    debug_utils_1.SystemLogger.debug(`  ↩️  Recovery: Rolled back to pre-execution state`);
                    this.executionQueue.fail(jobId, executionError instanceof Error ? executionError.message : String(executionError));
                    recovered = false;
                }
                else if (decision.strategy === "escalate" || decision.strategy === "stop") {
                    // Rollback sandbox
                    this.sandboxManager.rollbackSandbox(sandboxId);
                    debug_utils_1.SystemLogger.debug(`  🆘 Recovery: Escalating to user (${decision.reason})`);
                    this.executionQueue.fail(jobId, executionError instanceof Error ? executionError.message : String(executionError));
                    recovered = false;
                }
                // Record in snapshot regardless
                snapshot.result = {
                    success: false,
                    output: executionError instanceof Error ? executionError.message : String(executionError),
                    tokensUsed: 0,
                    duration,
                };
                this.snapshotManager.saveSnapshot(snapshot);
                // Emit failure event
                this.emit("step-failed", {
                    type: "step-failed",
                    stepId: step.id,
                    error: executionError instanceof Error ? executionError.message : String(executionError),
                    willRetry: decision.strategy === "retry",
                });
                if (!recovered) {
                    this.pause(`Step failed: ${decision.reason}`);
                }
                // Cleanup
                this.activeSandboxes.delete(step.id);
                this.activeSnapshots.delete(step.id);
                debug_utils_1.SystemLogger.warn(`⚠️  Step failed: ${step.title} (attempt ${attemptNumber}/${this.config.maxRetries}) - Recovery: ${decision.strategy}`);
            }
        }
        catch (error) {
            this.emit("error", {
                type: "error",
                message: `Kernel error in ${step.title}: ${String(error)}`,
                severity: "error",
            });
            debug_utils_1.SystemLogger.error(`💥 Kernel panic in step ${step.id}: ${String(error)}`);
        }
    }
    /**
     * PAUSE THE LOOP
     *
     * Stop execution but keep state
     */
    pause(reason = "User requested") {
        if (this.state === "running") {
            this.state = "paused";
            this.pausedAt = new Date();
            this.emit("paused", {
                type: "paused",
                reason,
            });
            debug_utils_1.SystemLogger.info(`⏸️ RuntimeLoop paused: ${reason}`);
        }
    }
    /**
     * RESUME THE LOOP
     *
     * Continue from where we paused
     */
    resume(reason = "User requested") {
        if (this.state === "paused") {
            this.state = "running";
            this.emit("resumed", {
                type: "resumed",
                reason,
            });
            debug_utils_1.SystemLogger.info(`▶️ RuntimeLoop resumed: ${reason}`);
        }
    }
    /**
     * STOP THE LOOP
     *
     * End execution, clean up
     */
    async stop() {
        this.state = "stopped";
        if (this.loopHandle) {
            clearInterval(this.loopHandle);
            this.loopHandle = null;
        }
        debug_utils_1.SystemLogger.info("🛑 RuntimeLoop stopped");
    }
    /**
     * SKIP TO STEP
     *
     * Jump to specific step (for control plane)
     */
    async skipToStep(stepIndex) {
        if (!this.currentProjectState) {
            this.emit("error", {
                type: "error",
                message: "Cannot skip step: no active project state",
                severity: "warning",
            });
            return;
        }
        try {
            await this.orchestrator.skipToStep(stepIndex);
            this.currentProjectState = this.orchestrator.getState();
            this.emit("status-update", {
                type: "status-update",
                message: `Jumped to step ${stepIndex + 1}`,
                progress: ((stepIndex + 1) / this.currentProjectState.steps.length) * 100,
            });
            debug_utils_1.SystemLogger.info(`⏩ Skipped to step ${stepIndex + 1}`);
        }
        catch (error) {
            this.emit("error", {
                type: "error",
                message: `Failed to skip to step ${stepIndex + 1}: ${error instanceof Error ? error.message : String(error)}`,
                severity: "error",
            });
        }
    }
    /**
     * RETRY STEP
     *
     * Manually retry failed step
     */
    async retryStep() {
        if (!this.currentProjectState) {
            this.emit("error", {
                type: "error",
                message: "Cannot retry step: no active project state",
                severity: "warning",
            });
            return;
        }
        const currentStep = this.currentProjectState.steps[this.currentProjectState.currentStep];
        if (!currentStep) {
            this.emit("error", {
                type: "error",
                message: "Cannot retry: no current step found",
                severity: "warning",
            });
            return;
        }
        this.retryCount.set(currentStep.id, 0);
        debug_utils_1.SystemLogger.info(`🔄 Retrying step: ${currentStep.title}`);
    }
    /**
     * FINISH - Called when all steps done
     */
    async finish() {
        const totalTime = this.startedAt ? Date.now() - this.startedAt.getTime() : 0;
        const total = this.currentProjectState?.steps.length || 0;
        const succeeded = this.currentProjectState?.steps.filter((s) => s.status === "done")
            .length || 0;
        const successRate = total > 0 ? (succeeded / total) * 100 : 0;
        this.emit("project-completed", {
            type: "project-completed",
            totalTime,
            successRate,
        });
        await this.stop();
        debug_utils_1.SystemLogger.info(`🎉 Project completed in ${totalTime}ms - Success rate: ${successRate}%`);
    }
    /**
     * GET STATUS
     *
     * For UI to display current state
     */
    getStatus() {
        if (!this.currentProjectState) {
            return {
                state: this.state,
                progress: 0,
                currentStep: null,
                executionTime: 0,
                successRate: 0,
            };
        }
        const total = this.currentProjectState.steps.length;
        const current = this.currentProjectState.currentStep;
        const succeeded = this.currentProjectState.steps.filter((s) => s.status === "done").length;
        return {
            state: this.state,
            progress: (current / total) * 100,
            currentStep: this.currentProjectState.steps[current]?.title || null,
            executionTime: this.startedAt ? Date.now() - this.startedAt.getTime() : 0,
            successRate: (succeeded / total) * 100,
        };
    }
    /**
     * GET EVENTS STREAM (for monitoring)
     */
    on(event, listener) {
        return super.on(event, listener);
    }
    /**
     * HELPER: Calculate success rate
     */
    calculateSuccessRate() {
        if (!this.currentProjectState || this.currentProjectState.steps.length === 0) {
            return 1.0; // Assume success if no history
        }
        const succeeded = this.currentProjectState.steps.filter((s) => s.status === "done").length;
        return succeeded / this.currentProjectState.steps.length;
    }
    /**
     * HELPER: Get average execution time
     */
    getAverageExecutionTime() {
        if (this.executionHistory.length === 0) {
            return 2500; // Default 2.5 seconds
        }
        const totalTime = this.executionHistory.reduce((sum, record) => sum + (record.duration || 0), 0);
        return Math.round(totalTime / this.executionHistory.length);
    }
    /**
     * GET RELIABILITY METRICS
     *
     * For monitoring/debugging
     */
    getReliabilityMetrics() {
        return {
            snapshots: {
                active: this.activeSnapshots.size,
                total: this.snapshotManager.listSnapshots().length,
            },
            sandboxes: {
                active: this.activeSandboxes.size,
                history: this.sandboxManager.getHistory(),
            },
            queue: this.executionQueue.getMetrics(),
            recovery: {
                recommendations: this.failureRecoveryBrain.getRecommendations(),
                statistics: this.failureRecoveryBrain.getStatistics(),
            },
        };
    }
}
exports.RuntimeLoop = RuntimeLoop;
/**
 * EXAMPLE USAGE - How the heartbeat works
 *
 * const runtime = new RuntimeLoop(orchestrator);
 *
 * // Listen to everything happening
 * runtime.on("step-executing", (event) => {
 *   console.log(`[${event.stepId}] ${event.chunk}`);
 * });
 *
 * // Start the heartbeat
 * await runtime.start();
 *
 * // System runs continuously, UI updates in real-time
 * // User can pause/resume/skip anytime
 *
 * runtime.pause("User clicked pause");
 * runtime.resume("User clicked resume");
 * runtime.skipToStep(3);
 */
//# sourceMappingURL=runtimeLoop.js.map