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
import { EventEmitter } from "events";
import { Orchestrator } from "../orchestration/orchestrator";
/**
 * RuntimeLoop Events (what the UI listens to)
 */
export type RuntimeEvent = {
    type: "started";
    projectName: string;
    totalSteps: number;
} | {
    type: "step-starting";
    stepId: number | string;
    title: string;
} | {
    type: "step-executing";
    stepId: number | string;
    chunk: string;
} | {
    type: "step-completed";
    stepId: number | string;
    duration: number;
    tokensUsed: number;
} | {
    type: "step-failed";
    stepId: number | string;
    error: string;
    willRetry: boolean;
} | {
    type: "project-completed";
    totalTime: number;
    successRate: number;
} | {
    type: "paused";
    reason: string;
} | {
    type: "resumed";
    reason: string;
} | {
    type: "error";
    message: string;
    severity: "warning" | "error";
} | {
    type: "status-update";
    message: string;
    progress: number;
} | {
    type: "snapshot-created";
    snapshotId: string;
    stepId: number | string;
} | {
    type: "sandbox-created";
    sandboxId: string;
    stepId: number | string;
} | {
    type: "job-queued";
    jobId: string;
    stepId: number | string;
} | {
    type: "step-retry";
    stepId: number | string;
    attemptNumber: number;
    delayMs: number;
} | {
    type: "step-skipped";
    stepId: number | string;
    reason: string;
} | {
    type: "backpressure";
    reason: string;
    queueLength: number;
} | {
    type: "recovery-decision";
    stepId: number | string;
    strategy: string;
    confidence: number;
};
/**
 * RuntimeLoop State Machine
 */
export type RuntimeState = "idle" | "running" | "paused" | "stopped" | "error";
/**
 * Configuration for runtime behavior
 */
export interface RuntimeConfig {
    maxRetries: number;
    retryDelayMs: number;
    maxConcurrentSteps: number;
    autoResumeOnFailure: boolean;
    streamingEnabled: boolean;
    heartbeatIntervalMs: number;
    timeoutMs: number;
}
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
export declare class RuntimeLoop extends EventEmitter {
    private orchestrator;
    private streamingProvider;
    private state;
    private config;
    private currentProjectState;
    private executionHistory;
    private pausedAt;
    private startedAt;
    private retryCount;
    private loopHandle;
    private snapshotManager;
    private sandboxManager;
    private executionQueue;
    private failureRecoveryBrain;
    private activeSnapshots;
    private activeSandboxes;
    constructor(orchestrator: Orchestrator, config?: Partial<RuntimeConfig>);
    /**
     * START THE HEARTBEAT
     *
     * Entry point: System becomes alive here
     */
    start(): Promise<void>;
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
    private heartbeat;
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
    private executeStepWithStreaming;
    /**
     * PAUSE THE LOOP
     *
     * Stop execution but keep state
     */
    pause(reason?: string): void;
    /**
     * RESUME THE LOOP
     *
     * Continue from where we paused
     */
    resume(reason?: string): void;
    /**
     * STOP THE LOOP
     *
     * End execution, clean up
     */
    stop(): Promise<void>;
    /**
     * SKIP TO STEP
     *
     * Jump to specific step (for control plane)
     */
    skipToStep(stepIndex: number): Promise<void>;
    /**
     * RETRY STEP
     *
     * Manually retry failed step
     */
    retryStep(): Promise<void>;
    /**
     * FINISH - Called when all steps done
     */
    private finish;
    /**
     * GET STATUS
     *
     * For UI to display current state
     */
    getStatus(): {
        state: RuntimeState;
        progress: number;
        currentStep: string | null;
        executionTime: number;
        successRate: number;
    };
    /**
     * GET EVENTS STREAM (for monitoring)
     */
    on(event: RuntimeEvent["type"], listener: (data: any) => void): this;
    /**
     * HELPER: Calculate success rate
     */
    private calculateSuccessRate;
    /**
     * HELPER: Get average execution time
     */
    private getAverageExecutionTime;
    /**
     * GET RELIABILITY METRICS
     *
     * For monitoring/debugging
     */
    getReliabilityMetrics(): {
        snapshots: {
            active: number;
            total: number;
        };
        sandboxes: {
            active: number;
            history: {
                sandboxId: string;
                stepId: string;
                status: string;
                mutations: number;
            }[];
        };
        queue: import("../reliability").QueueMetrics;
        recovery: {
            recommendations: string[];
            statistics: {
                totalFailures: number;
                uniqueSteps: number;
                averageFailureRate: number;
            };
        };
    };
}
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
//# sourceMappingURL=runtimeLoop.d.ts.map