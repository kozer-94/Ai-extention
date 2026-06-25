import { StateManager } from "../state/stateManager";
import { ContextCompiler } from "../context/contextCompiler";
import { RoutingEngine } from "../router/modelRouter";
import { ProviderFactory } from "../../providers/providerAbstraction";
import {
  ProjectMap,
  ExecutionResult,
  ProviderConfig,
  ExecutionMode,
} from "../context/contextTypes";

export class ExecutionEngine {
  private providerConfig: ProviderConfig;

  constructor(providerConfig: ProviderConfig) {
    this.providerConfig = providerConfig;
  }

  /**
   * Execute single step with STREAMING support
   */
  async runStep(
    state: ProjectMap,
    onChunk?: (chunk: string) => void
  ): Promise<ExecutionResult> {
    const step =
      state.currentStep >= 0 && state.currentStep < state.steps.length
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
      StateManager.updateStepStatus(step.id, "running", state);

      const prompt = ContextCompiler.compile(state, step.mode);
      const route = RoutingEngine.resolve(prompt);

      const provider = ProviderFactory.create(
        route.provider,
        this.providerConfig
      );

      let fullOutput = "";

      const aiResponse = await provider.call({
        model: route.model,
        prompt,
        maxTokens: route.maxTokens,
        temperature: step.mode === "reasoning" ? 0.5 : 0.7,
        stream: true,
        onChunk: (chunk: string) => {
          fullOutput += chunk;
          if (onChunk) onChunk(chunk);
        },
      });

      const record = {
        stepId: step.id,
        mode: step.mode as ExecutionMode,
        timestamp: Date.now(),
        result: aiResponse.content || fullOutput,
        modelUsed: aiResponse.model,
        tokensUsed: aiResponse.tokensUsed,
      };

      StateManager.recordExecution(record, state);
      StateManager.updateStepStatus(step.id, "done", state);
      StateManager.nextStep(state);

      return {
        success: true,
        output: aiResponse.content || fullOutput,
        stepId: step.id,
        modelUsed: aiResponse.model,
        tokensUsed: aiResponse.tokensUsed,
        timestamp: Date.now(),
      };
    } catch (error) {
      StateManager.updateStepStatus(step.id, "failed", state);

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
  async runFullPlan(state: ProjectMap): Promise<ExecutionResult[]> {
    const results: ExecutionResult[] = [];
    const maxSteps = state.steps.length;

    if (maxSteps === 0) {
      return results;
    }

    while (state.currentStep < maxSteps) {
      const currentIndex = state.currentStep;

      const result = await this.runStep(state);
      results.push(result);

      // Stop immediately on failure
      if (!result.success) break;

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
  async runSurgicalEdit(state: ProjectMap, task: string): Promise<ExecutionResult> {
    try {
      const prompt = `SURGICAL EDIT MODE\n\nTASK:\n${task}`;

      const route = RoutingEngine.resolve(prompt);
      const provider = ProviderFactory.create(
        route.provider,
        this.providerConfig
      );

      let fullOutput = "";

      const aiResponse = await provider.call({
        model: route.model,
        prompt,
        maxTokens: route.maxTokens,
        stream: true,
        onChunk: (chunk: string) => {
          fullOutput += chunk;
        },
      });

      const record = {
        stepId: -1,
        mode: "surgical" as ExecutionMode,
        timestamp: Date.now(),
        result: aiResponse.content || fullOutput,
        modelUsed: aiResponse.model,
        tokensUsed: aiResponse.tokensUsed,
      };

      StateManager.recordExecution(record, state);

      return {
        success: true,
        output: aiResponse.content || fullOutput,
        stepId: -1,
        modelUsed: aiResponse.model,
        tokensUsed: aiResponse.tokensUsed,
        timestamp: Date.now(),
      };
    } catch (error) {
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