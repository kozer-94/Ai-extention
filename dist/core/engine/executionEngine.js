"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExecutionEngine = void 0;
const stateManager_1 = require("../state/stateManager");
const contextCompiler_1 = require("../context/contextCompiler");
const modelRouter_1 = require("../router/modelRouter");
const providerAbstraction_1 = require("../../providers/providerAbstraction");
class ExecutionEngine {
    constructor(providerConfig) {
        this.providerConfig = providerConfig;
    }
    /**
     * Execute single step with STREAMING support
     */
    async runStep(state, onChunk) {
        const step = state.currentStep >= 0 && state.currentStep < state.steps.length
            ? state.steps[state.currentStep]
            : undefined;
        if (!step) {
            return {
                success: false,
                output: "No more steps to execute",
                stepId: -1,
                modelUsed: "none",
                tokensUsed: 0,
                timestamp: Date.now(),
            };
        }
        try {
            stateManager_1.StateManager.updateStepStatus(step.id, "running", state);
            const prompt = contextCompiler_1.ContextCompiler.compile(state, step.mode);
            const route = modelRouter_1.RoutingEngine.resolve(prompt);
            const provider = providerAbstraction_1.ProviderFactory.create(route.provider, this.providerConfig);
            let fullOutput = "";
            const aiResponse = await provider.call({
                model: route.model,
                prompt,
                maxTokens: route.maxTokens,
                temperature: step.mode === "reasoning" ? 0.5 : 0.7,
                stream: true,
                onChunk: (chunk) => {
                    fullOutput += chunk;
                    if (onChunk)
                        onChunk(chunk);
                },
            });
            const record = {
                stepId: step.id,
                mode: step.mode,
                timestamp: Date.now(),
                result: aiResponse.content || fullOutput,
                modelUsed: aiResponse.model,
                tokensUsed: aiResponse.tokensUsed,
            };
            stateManager_1.StateManager.recordExecution(record, state);
            stateManager_1.StateManager.updateStepStatus(step.id, "done", state);
            stateManager_1.StateManager.nextStep(state);
            return {
                success: true,
                output: aiResponse.content || fullOutput,
                stepId: step.id,
                modelUsed: aiResponse.model,
                tokensUsed: aiResponse.tokensUsed,
                timestamp: Date.now(),
            };
        }
        catch (error) {
            stateManager_1.StateManager.updateStepStatus(step.id, "failed", state);
            return {
                success: false,
                output: `Execution failed: ${error}`,
                stepId: step.id,
                modelUsed: "error",
                tokensUsed: 0,
                timestamp: Date.now(),
            };
        }
    }
    /**
     * Run full plan
     */
    async runFullPlan(state) {
        const results = [];
        const maxSteps = state.steps.length;
        if (maxSteps === 0) {
            return results;
        }
        while (state.currentStep < maxSteps) {
            const currentIndex = state.currentStep;
            const result = await this.runStep(state);
            results.push(result);
            // Stop immediately on failure
            if (!result.success)
                break;
            // Safety: prevent infinite loop / duplicate execution
            if (state.currentStep === currentIndex) {
                state.currentStep++;
            }
            // Hard stop if stuck in unexpected loop
            if (results.length > maxSteps + 2) {
                results.push({
                    success: false,
                    output: `Execution loop detected after ${results.length} iterations (expected max ${maxSteps} steps)`,
                    stepId: state.currentStep,
                    modelUsed: "error",
                    tokensUsed: 0,
                    timestamp: Date.now(),
                });
                break;
            }
            await new Promise((r) => setTimeout(r, 100));
        }
        return results;
    }
    /**
     * Surgical edit
     */
    async runSurgicalEdit(state, task) {
        try {
            const prompt = `SURGICAL EDIT MODE\n\nTASK:\n${task}`;
            const route = modelRouter_1.RoutingEngine.resolve(prompt);
            const provider = providerAbstraction_1.ProviderFactory.create(route.provider, this.providerConfig);
            let fullOutput = "";
            const aiResponse = await provider.call({
                model: route.model,
                prompt,
                maxTokens: route.maxTokens,
                stream: true,
                onChunk: (chunk) => {
                    fullOutput += chunk;
                },
            });
            const record = {
                stepId: -1,
                mode: "surgical",
                timestamp: Date.now(),
                result: aiResponse.content || fullOutput,
                modelUsed: aiResponse.model,
                tokensUsed: aiResponse.tokensUsed,
            };
            stateManager_1.StateManager.recordExecution(record, state);
            return {
                success: true,
                output: aiResponse.content || fullOutput,
                stepId: -1,
                modelUsed: aiResponse.model,
                tokensUsed: aiResponse.tokensUsed,
                timestamp: Date.now(),
            };
        }
        catch (error) {
            return {
                success: false,
                output: `Surgical edit failed: ${error}`,
                stepId: -1,
                modelUsed: "error",
                tokensUsed: 0,
                timestamp: Date.now(),
            };
        }
    }
}
exports.ExecutionEngine = ExecutionEngine;
//# sourceMappingURL=executionEngine.js.map