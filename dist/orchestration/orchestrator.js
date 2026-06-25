"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Orchestrator = void 0;
const stateManager_1 = require("../core/state/stateManager");
const executionEngine_1 = require("../core/engine/executionEngine");
class Orchestrator {
    constructor(providerConfig) {
        this.executionEngine = new executionEngine_1.ExecutionEngine(providerConfig);
        stateManager_1.StateManager.initialize();
        this.state = stateManager_1.StateManager.load();
    }
    initializeProject(projectName, steps) {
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
        stateManager_1.StateManager.save(this.state);
        return this.state;
    }
    getState() {
        this.state = stateManager_1.StateManager.load();
        return this.state;
    }
    setState(newState) {
        this.state = newState;
        stateManager_1.StateManager.save(this.state);
    }
    async executeStep(onChunk) {
        this.state = stateManager_1.StateManager.load();
        const result = await this.executionEngine.runStep(this.state, onChunk);
        this.state = stateManager_1.StateManager.load();
        return result;
    }
    async executePlan() {
        this.state = stateManager_1.StateManager.load();
        const results = await this.executionEngine.runFullPlan(this.state);
        this.state = stateManager_1.StateManager.load();
        return results;
    }
    async surgicalEdit(task) {
        this.state = stateManager_1.StateManager.load();
        const result = await this.executionEngine.runSurgicalEdit(this.state, task);
        this.state = stateManager_1.StateManager.load();
        return result;
    }
    getCurrentStep() {
        this.state = stateManager_1.StateManager.load();
        const step = this.state.steps[this.state.currentStep];
        return {
            step,
            progress: {
                currentStep: this.state.currentStep + 1,
                totalSteps: this.state.steps.length,
                percentComplete: Math.round(((this.state.currentStep + 1) / this.state.steps.length) * 100),
            },
        };
    }
    getHistory(limit = 10) {
        this.state = stateManager_1.StateManager.load();
        return this.state.history.slice(-limit);
    }
    reset() {
        stateManager_1.StateManager.reset();
        this.state = stateManager_1.StateManager.load();
        return this.state;
    }
    skipToStep(stepIndex) {
        this.state = stateManager_1.StateManager.load();
        if (stepIndex < 0 || stepIndex >= this.state.steps.length) {
            throw new Error(`Cannot skip to step ${stepIndex}: index out of bounds (valid range: 0-${this.state.steps.length - 1})`);
        }
        this.state.currentStep = stepIndex;
        stateManager_1.StateManager.save(this.state);
        return this.state;
    }
    markStepDone(stepIndex) {
        this.state = stateManager_1.StateManager.load();
        if (stepIndex < 0 || stepIndex >= this.state.steps.length) {
            throw new Error(`Cannot mark step ${stepIndex} as done: index out of bounds (valid range: 0-${this.state.steps.length - 1})`);
        }
        stateManager_1.StateManager.updateStepStatus(this.state.steps[stepIndex].id, "done", this.state);
        this.state = stateManager_1.StateManager.load();
        return this.state;
    }
}
exports.Orchestrator = Orchestrator;
//# sourceMappingURL=orchestrator.js.map