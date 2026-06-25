import { StateManager } from "../core/state/stateManager";
import { ExecutionEngine } from "../core/engine/executionEngine";
import {
  ProjectMap,
  ProjectStep,
  ProviderConfig,
} from "../core/context/contextTypes";

export class Orchestrator {
  private executionEngine: ExecutionEngine;
  private state: ProjectMap;

  constructor(providerConfig: ProviderConfig) {
    this.executionEngine = new ExecutionEngine(providerConfig);
    StateManager.initialize();
    this.state = StateManager.load();
  }

  initializeProject(
    projectName: string,
    steps: Omit<ProjectStep, "id" | "status" | "createdAt" | "completedAt">[]
  ): ProjectMap {
    const now = Date.now();

    this.state = {
      id: `project-${now}`,
      name: projectName,
      currentStep: 0,
      steps: steps.map((step, idx) => ({
        ...step,
        id: idx,
        status: "pending",
        createdAt: now,
      })),
      history: [],
      metadata: {
        createdAt: now,
        updatedAt: now,
        version: "1.0.0",
      },
    };

    StateManager.save(this.state);
    return this.state;
  }

  getState(): ProjectMap {
    this.state = StateManager.load();
    return this.state;
  }

  setState(newState: ProjectMap): void {
    this.state = newState;
    StateManager.save(this.state);
  }

  async executeStep(onChunk?: (chunk: string) => void) {
    this.state = StateManager.load();

    const result = await this.executionEngine.runStep(
      this.state,
      onChunk
    );

    this.state = StateManager.load();
    return result;
  }

  async executePlan() {
    this.state = StateManager.load();
    const results = await this.executionEngine.runFullPlan(this.state);
    this.state = StateManager.load();
    return results;
  }

  async surgicalEdit(task: string) {
    this.state = StateManager.load();
    const result = await this.executionEngine.runSurgicalEdit(
      this.state,
      task
    );
    this.state = StateManager.load();
    return result;
  }

  getCurrentStep() {
    this.state = StateManager.load();

    const step = this.state.steps[this.state.currentStep];

    return {
      step,
      progress: {
        currentStep: this.state.currentStep + 1,
        totalSteps: this.state.steps.length,
        percentComplete: Math.round(
          ((this.state.currentStep + 1) / this.state.steps.length) * 100
        ),
      },
    };
  }

  getHistory(limit: number = 10) {
    this.state = StateManager.load();
    return this.state.history.slice(-limit);
  }

  reset() {
    StateManager.reset();
    this.state = StateManager.load();
    return this.state;
  }

  skipToStep(stepIndex: number) {
    this.state = StateManager.load();

    if (stepIndex < 0 || stepIndex >= this.state.steps.length) {
      throw new Error(
        `Cannot skip to step ${stepIndex}: index out of bounds (valid range: 0-${this.state.steps.length - 1})`
      );
    }

    this.state.currentStep = stepIndex;
    StateManager.save(this.state);
    return this.state;
  }

  markStepDone(stepIndex: number) {
    this.state = StateManager.load();

    if (stepIndex < 0 || stepIndex >= this.state.steps.length) {
      throw new Error(
        `Cannot mark step ${stepIndex} as done: index out of bounds (valid range: 0-${this.state.steps.length - 1})`
      );
    }

    StateManager.updateStepStatus(
      this.state.steps[stepIndex].id,
      "done",
      this.state
    );
    this.state = StateManager.load();
    return this.state;
  }
}