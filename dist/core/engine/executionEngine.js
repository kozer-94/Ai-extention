"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExecutionEngine = void 0;
const stateManager_1 = require("../state/stateManager");
const contextCompiler_1 = require("../context/contextCompiler");
const modelRouter_1 = require("../router/modelRouter");
const providerAbstraction_1 = require("../../providers/providerAbstraction");
const shared_1 = require("../../shared");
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
            return (0, shared_1.createFailedResult)(-1, "No more steps to execute", "none");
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
            return (0, shared_1.createSuccessResult)(step.id, aiResponse.content || fullOutput, aiResponse.model, aiResponse.tokensUsed);
        }
        catch (error) {
            stateManager_1.StateManager.updateStepStatus(step.id, "failed", state);
            return (0, shared_1.createFailedResult)(step.id, `Execution failed: ${error}`);
        }
    }
    /**
     * Run full plan
     */
    async runFullPlan(state) {
        const results = [];
        const maxSteps = state.steps.length;
        while (state.currentStep < maxSteps) {
            const currentIndex = state.currentStep;
            const result = await this.runStep(state);
            results.push(result);
            // ❌ stop immediately on failure
            if (!result.success)
                break;
            // ✅ safety: prevent infinite loop / duplicate execution
            if (state.currentStep === currentIndex) {
                console.warn("⚠️ Step did not advance — forcing next step");
                state.currentStep++;
            }
            // ✅ hard stop if stuck
            if (results.length > maxSteps + 2) {
                throw new Error("Execution loop detected");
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
            return (0, shared_1.createSuccessResult)(-1, aiResponse.content || fullOutput, aiResponse.model, aiResponse.tokensUsed);
        }
        catch (error) {
            return (0, shared_1.createFailedResult)(-1, `Surgical edit failed: ${error}`);
        }
    }
}
exports.ExecutionEngine = ExecutionEngine;
//# sourceMappingURL=executionEngine.js.map