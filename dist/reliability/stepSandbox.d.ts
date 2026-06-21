/**
 * STEP SANDBOX - Failure Isolation
 *
 * Problem: If one step fails, it might corrupt global state
 * Solution: Execute each step in isolated sandbox, no cross-contamination
 *
 * This enables:
 * - Failure doesn't affect other steps
 * - Rollback capability
 * - Safe retries
 * - Enterprise audit trails per step
 */
import { ProjectMap, ProjectStep } from "../core/context/contextTypes";
/**
 * Sandbox state - isolated execution environment
 */
export interface SandboxEnvironment {
    sandboxId: string;
    step: ProjectStep;
    initialProjectState: ProjectMap;
    mutations: StateChange[];
    resources: {
        maxMemoryMb: number;
        maxExecutionTimeMs: number;
        maxTokens: number;
    };
    metadata: {
        createdAt: Date;
        startedAt?: Date;
        completedAt?: Date;
        status: "created" | "running" | "completed" | "failed" | "rolled-back";
        error?: string;
    };
}
/**
 * State change record - what changed during execution
 */
export interface StateChange {
    type: "file-modified" | "state-updated" | "config-changed";
    path: string;
    oldValue: any;
    newValue: any;
    timestamp: Date;
}
/**
 * StepSandbox - Execute steps in isolation
 */
export declare class StepSandbox {
    private sandboxId;
    private initialState;
    private currentState;
    private mutations;
    private status;
    private error;
    constructor(sandboxId: string, projectState: ProjectMap, step: ProjectStep);
    /**
     * START SANDBOX
     *
     * Begin isolated execution
     */
    start(): void;
    /**
     * APPLY STATE CHANGE (within sandbox)
     *
     * Track mutations for potential rollback
     */
    applyChange(type: StateChange["type"], path: string, oldValue: any, newValue: any): void;
    /**
     * COMPLETE SANDBOX
     *
     * Mark execution as successful, commit changes
     */
    complete(): ProjectMap;
    /**
     * FAIL SANDBOX
     *
     * Mark as failed, prepare for rollback
     */
    fail(error: string): void;
    /**
     * ROLLBACK SANDBOX
     *
     * Undo all mutations, return to initial state
     *
     * This is critical for failure recovery:
     * - Step failed → rollback → project state unchanged
     * - Try again (or skip)
     */
    rollback(): ProjectMap;
    /**
     * GET SANDBOX STATE
     *
     * Current state within sandbox
     */
    getState(): ProjectMap;
    /**
     * GET CHANGES
     *
     * What changed during this execution
     */
    getChanges(): StateChange[];
    /**
     * GET STATUS
     */
    getStatus(): {
        sandboxId: string;
        status: string;
        mutationCount: number;
        error: string | null;
    };
    /**
     * CAN COMMIT
     *
     * Is sandbox in committable state?
     */
    canCommit(): boolean;
    /**
     * CAN ROLLBACK
     *
     * Can still rollback?
     */
    canRollback(): boolean;
    /**
     * APPLY MUTATION TO STATE (internal)
     */
    private applyMutationToState;
}
/**
 * SandboxManager - Manage multiple sandboxes
 *
 * Ensures:
 * - Each step is isolated
 * - Failures don't corrupt global state
 * - Rollback is possible
 * - Audit trail per sandbox
 */
export declare class SandboxManager {
    private sandboxes;
    private sandboxHistory;
    /**
     * CREATE SANDBOX
     *
     * Create isolated environment for step execution
     */
    createSandbox(sandboxId: string, projectState: ProjectMap, step: ProjectStep): StepSandbox;
    /**
     * GET SANDBOX
     */
    getSandbox(sandboxId: string): StepSandbox | null;
    /**
     * COMMIT SANDBOX
     *
     * Accept all changes from sandbox
     */
    commitSandbox(sandboxId: string): ProjectMap | null;
    /**
     * ROLLBACK SANDBOX
     *
     * Undo all changes, restore initial state
     */
    rollbackSandbox(sandboxId: string): ProjectMap | null;
    /**
     * CLEANUP SANDBOX
     *
     * Remove from memory after done
     */
    cleanupSandbox(sandboxId: string): void;
    /**
     * GET SANDBOX HISTORY
     */
    getHistory(): Array<{
        sandboxId: string;
        stepId: string;
        status: string;
        mutations: number;
    }>;
}
/**
 * USAGE EXAMPLE
 *
 * // Create sandbox for step
 * const sandbox = sandboxManager.createSandbox(
 *   `sandbox-${stepId}`,
 *   projectState,
 *   step
 * );
 *
 * sandbox.start();
 *
 * try {
 *   // Execute step within sandbox
 *   const result = await executeStep(step);
 *
 *   // If successful, apply state changes
 *   sandbox.applyChange(
 *     "state-updated",
 *     "steps.0.status",
 *     "running",
 *     "done"
 *   );
 *
 *   // Commit changes to global state
 *   const newProjectState = sandboxManager.commitSandbox(sandbox.id);
 *
 * } catch (error) {
 *   // On failure, rollback everything
 *   sandbox.fail(error.message);
 *   const rolledBackState = sandboxManager.rollbackSandbox(sandbox.id);
 *
 *   // Project state unchanged - safe to retry
 * }
 */
//# sourceMappingURL=stepSandbox.d.ts.map