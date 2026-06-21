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

import { ProjectMap, ProjectStep, ExecutionResult } from "../core/context/contextTypes";

/**
 * Sandbox state - isolated execution environment
 */
export interface SandboxEnvironment {
  // Unique identifier for this sandbox
  sandboxId: string;

  // The step being executed
  step: ProjectStep;

  // State at sandbox creation
  initialProjectState: ProjectMap;

  // State mutations during execution
  mutations: StateChange[];

  // Resources allocated to this sandbox
  resources: {
    maxMemoryMb: number;
    maxExecutionTimeMs: number;
    maxTokens: number;
  };

  // Execution metadata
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
export class StepSandbox {
  private sandboxId: string;
  private initialState: ProjectMap;
  private currentState: ProjectMap;
  private mutations: StateChange[] = [];
  private status: "created" | "running" | "completed" | "failed" | "rolled-back" = "created";
  private error: string | null = null;

  constructor(sandboxId: string, projectState: ProjectMap, step: ProjectStep) {
    this.sandboxId = sandboxId;
    this.initialState = JSON.parse(JSON.stringify(projectState)); // Deep copy
    this.currentState = JSON.parse(JSON.stringify(projectState)); // Deep copy
  }

  /**
   * START SANDBOX
   * 
   * Begin isolated execution
   */
  public start(): void {
    this.status = "running";
  }

  /**
   * APPLY STATE CHANGE (within sandbox)
   * 
   * Track mutations for potential rollback
   */
  public applyChange(
    type: StateChange["type"],
    path: string,
    oldValue: any,
    newValue: any
  ): void {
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
  public complete(): ProjectMap {
    this.status = "completed";
    return this.currentState;
  }

  /**
   * FAIL SANDBOX
   * 
   * Mark as failed, prepare for rollback
   */
  public fail(error: string): void {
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
  public rollback(): ProjectMap {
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
  public getState(): ProjectMap {
    return JSON.parse(JSON.stringify(this.currentState));
  }

  /**
   * GET CHANGES
   * 
   * What changed during this execution
   */
  public getChanges(): StateChange[] {
    return [...this.mutations];
  }

  /**
   * GET STATUS
   */
  public getStatus(): {
    sandboxId: string;
    status: string;
    mutationCount: number;
    error: string | null;
  } {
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
  public canCommit(): boolean {
    return this.status === "completed";
  }

  /**
   * CAN ROLLBACK
   * 
   * Can still rollback?
   */
  public canRollback(): boolean {
    return this.status === "failed" || this.status === "completed";
  }

  /**
   * APPLY MUTATION TO STATE (internal)
   */
  private applyMutationToState(path: string, value: any): void {
    const parts = path.split(".");
    let current = this.currentState as any;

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

/**
 * SandboxManager - Manage multiple sandboxes
 * 
 * Ensures:
 * - Each step is isolated
 * - Failures don't corrupt global state
 * - Rollback is possible
 * - Audit trail per sandbox
 */
export class SandboxManager {
  private sandboxes = new Map<string, StepSandbox>();
  private sandboxHistory: Array<{
    sandboxId: string;
    stepId: string;
    status: string;
    mutations: number;
  }> = [];

  /**
   * CREATE SANDBOX
   * 
   * Create isolated environment for step execution
   */
  public createSandbox(sandboxId: string, projectState: ProjectMap, step: ProjectStep): StepSandbox {
    const sandbox = new StepSandbox(sandboxId, projectState, step);
    this.sandboxes.set(sandboxId, sandbox);
    return sandbox;
  }

  /**
   * GET SANDBOX
   */
  public getSandbox(sandboxId: string): StepSandbox | null {
    return this.sandboxes.get(sandboxId) || null;
  }

  /**
   * COMMIT SANDBOX
   * 
   * Accept all changes from sandbox
   */
  public commitSandbox(sandboxId: string): ProjectMap | null {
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
  public rollbackSandbox(sandboxId: string): ProjectMap | null {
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
  public cleanupSandbox(sandboxId: string): void {
    this.sandboxes.delete(sandboxId);
  }

  /**
   * GET SANDBOX HISTORY
   */
  public getHistory(): Array<{
    sandboxId: string;
    stepId: string;
    status: string;
    mutations: number;
  }> {
    return [...this.sandboxHistory];
  }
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
