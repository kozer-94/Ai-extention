"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SandboxManager = exports.StepSandbox = void 0;
const shared_1 = require("../shared");
/**
 * StepSandbox - Execute steps in isolation
 */
class StepSandbox {
    constructor(sandboxId, projectState, step) {
        this.mutations = [];
        this.status = "created";
        this.error = null;
        this.sandboxId = sandboxId;
        this.initialState = (0, shared_1.deepCopy)(projectState);
        this.currentState = (0, shared_1.deepCopy)(projectState);
    }
    /**
     * START SANDBOX
     *
     * Begin isolated execution
     */
    start() {
        this.status = "running";
    }
    /**
     * APPLY STATE CHANGE (within sandbox)
     *
     * Track mutations for potential rollback
     */
    applyChange(type, path, oldValue, newValue) {
        if (this.status !== "running") {
            throw new Error("Sandbox not running");
        }
        // Record the mutation
        this.mutations.push({
            type,
            path,
            oldValue,
            newValue,
            timestamp: new Date(),
        });
        // Apply to current state
        this.applyMutationToState(path, newValue);
    }
    /**
     * COMPLETE SANDBOX
     *
     * Mark execution as successful, commit changes
     */
    complete() {
        this.status = "completed";
        return this.currentState;
    }
    /**
     * FAIL SANDBOX
     *
     * Mark as failed, prepare for rollback
     */
    fail(error) {
        this.status = "failed";
        this.error = error;
    }
    /**
     * ROLLBACK SANDBOX
     *
     * Undo all mutations, return to initial state
     *
     * This is critical for failure recovery:
     * - Step failed → rollback → project state unchanged
     * - Try again (or skip)
     */
    rollback() {
        this.status = "rolled-back";
        // Undo mutations in reverse order
        for (let i = this.mutations.length - 1; i >= 0; i--) {
            const mutation = this.mutations[i];
            this.applyMutationToState(mutation.path, mutation.oldValue);
        }
        return this.currentState;
    }
    /**
     * GET SANDBOX STATE
     *
     * Current state within sandbox
     */
    getState() {
        return (0, shared_1.deepCopy)(this.currentState);
    }
    /**
     * GET CHANGES
     *
     * What changed during this execution
     */
    getChanges() {
        return [...this.mutations];
    }
    /**
     * GET STATUS
     */
    getStatus() {
        return {
            sandboxId: this.sandboxId,
            status: this.status,
            mutationCount: this.mutations.length,
            error: this.error,
        };
    }
    /**
     * CAN COMMIT
     *
     * Is sandbox in committable state?
     */
    canCommit() {
        return this.status === "completed";
    }
    /**
     * CAN ROLLBACK
     *
     * Can still rollback?
     */
    canRollback() {
        return this.status === "failed" || this.status === "completed";
    }
    /**
     * APPLY MUTATION TO STATE (internal)
     */
    applyMutationToState(path, value) {
        const parts = path.split(".");
        let current = this.currentState;
        // Navigate to parent
        for (let i = 0; i < parts.length - 1; i++) {
            if (!(parts[i] in current)) {
                current[parts[i]] = {};
            }
            current = current[parts[i]];
        }
        // Apply mutation
        current[parts[parts.length - 1]] = value;
    }
}
exports.StepSandbox = StepSandbox;
/**
 * SandboxManager - Manage multiple sandboxes
 *
 * Ensures:
 * - Each step is isolated
 * - Failures don't corrupt global state
 * - Rollback is possible
 * - Audit trail per sandbox
 */
class SandboxManager {
    constructor() {
        this.sandboxes = new Map();
        this.sandboxHistory = [];
    }
    /**
     * CREATE SANDBOX
     *
     * Create isolated environment for step execution
     */
    createSandbox(sandboxId, projectState, step) {
        const sandbox = new StepSandbox(sandboxId, projectState, step);
        this.sandboxes.set(sandboxId, sandbox);
        return sandbox;
    }
    /**
     * GET SANDBOX
     */
    getSandbox(sandboxId) {
        return this.sandboxes.get(sandboxId) || null;
    }
    /**
     * COMMIT SANDBOX
     *
     * Accept all changes from sandbox
     */
    commitSandbox(sandboxId) {
        const sandbox = this.sandboxes.get(sandboxId);
        if (!sandbox || !sandbox.canCommit()) {
            return null;
        }
        const finalState = sandbox.complete();
        // Record in history
        this.sandboxHistory.push({
            sandboxId,
            stepId: "unknown",
            status: "committed",
            mutations: sandbox.getChanges().length,
        });
        return finalState;
    }
    /**
     * ROLLBACK SANDBOX
     *
     * Undo all changes, restore initial state
     */
    rollbackSandbox(sandboxId) {
        const sandbox = this.sandboxes.get(sandboxId);
        if (!sandbox || !sandbox.canRollback()) {
            return null;
        }
        const rolledBackState = sandbox.rollback();
        // Record in history
        this.sandboxHistory.push({
            sandboxId,
            stepId: "unknown",
            status: "rolled-back",
            mutations: 0,
        });
        return rolledBackState;
    }
    /**
     * CLEANUP SANDBOX
     *
     * Remove from memory after done
     */
    cleanupSandbox(sandboxId) {
        this.sandboxes.delete(sandboxId);
    }
    /**
     * GET SANDBOX HISTORY
     */
    getHistory() {
        return [...this.sandboxHistory];
    }
}
exports.SandboxManager = SandboxManager;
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
//# sourceMappingURL=stepSandbox.js.map