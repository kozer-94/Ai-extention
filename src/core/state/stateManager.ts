/**
 * State Manager: Long-term memory of the AI OS
 * Persistent storage and state mutations
 */

import * as fs from "fs";
import * as path from "path";
import { ProjectMap, ProjectStep, StepStatus, ExecutionRecord } from "../context/contextTypes";

export class StateManager {
  private static readonly STATE_DIR = path.join(process.cwd(), ".ai-os-state");
  private static readonly PROJECT_MAP_FILE = "PROJECT_MAP.json";

  /**
   * Initialize state directory
   */
  static initialize(): void {
    if (!fs.existsSync(this.STATE_DIR)) {
      fs.mkdirSync(this.STATE_DIR, { recursive: true });
    }
  }

  /**
   * Load entire project state
   * @throws {StateLoadError} When state file exists but cannot be parsed (corruption)
   */
  static load(): ProjectMap {
    this.initialize();
    const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);

    if (!fs.existsSync(filePath)) {
      return this.createEmpty();
    }

    try {
      const data = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(data);
    } catch (error) {
      const wrappedError = new Error(
        `Failed to load state from ${filePath}: ${
          error instanceof Error ? error.message : String(error)
        }. The state file may be corrupted.`
      );
      (wrappedError as any).code = "STATE_LOAD_ERROR";
      (wrappedError as any).filePath = filePath;
      throw wrappedError;
    }
  }

  /**
   * Save state to disk
   * @throws {Error} When state cannot be written (permissions, disk full)
   */
  static save(state: ProjectMap): void {
    this.initialize();
    const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);

    try {
      fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
    } catch (error) {
      throw new Error(
        `Failed to save state to ${filePath}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  /**
   * Update step status
   */
  static updateStepStatus(
    stepId: number,
    status: StepStatus,
    state: ProjectMap
  ): void {
    state.steps = state.steps.map((s) =>
      s.id === stepId
        ? {
            ...s,
            status,
            completedAt: status === "done" ? Date.now() : s.completedAt,
          }
        : s
    );
    state.metadata.updatedAt = Date.now();
    this.save(state);
  }

  /**
   * Add execution record
   */
  static recordExecution(
    record: ExecutionRecord,
    state: ProjectMap
  ): void {
    state.history.push(record);
    state.metadata.updatedAt = Date.now();
    this.save(state);
  }

  /**
   * Advance to next step
   */
  static nextStep(state: ProjectMap): void {
    if (state.currentStep < state.steps.length - 1) {
      state.currentStep++;
    }
    state.metadata.updatedAt = Date.now();
    this.save(state);
  }

  /**
   * Create empty project map
   */
  private static createEmpty(): ProjectMap {
    const now = Date.now();
    return {
      id: `ai-os-${now}`,
      name: "Untitled Project",
      currentStep: 0,
      steps: [],
      history: [],
      metadata: {
        createdAt: now,
        updatedAt: now,
        version: "1.0.0",
      },
    };
  }

  /**
   * Clear all state (be careful!)
   */
  static reset(): void {
    const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
