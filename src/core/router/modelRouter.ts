/**
 * Model Router: Smart AI Model Selection
 * Routes tasks to optimal models based on type, cost, speed
 */

import { TaskType, ModelRoute } from "../context/contextTypes";

/**
 * Model Registry - Maps task types to available models
 * Lower priority = higher preference
 */
const MODEL_REGISTRY: Record<TaskType, ModelRoute[]> = {
  planning: [
    {
      provider: "opencode",
      model: "deepseek/deepseek-r1",
      priority: 1,
      maxTokens: 8000,
    },
    {
      provider: "openrouter",
      model: "qwen/qwen-max",
      priority: 2,
      maxTokens: 8000,
    },
  ],

  execution: [
    {
      provider: "opencode",
      model: "qwen/qwen-coder-32b-v1",
      priority: 1,
      maxTokens: 4096,
    },
  ],

  surgical: [
    {
      provider: "opencode",
      model: "qwen/qwen-coder-32b-v1",
      priority: 1,
      maxTokens: 2048,
    },
  ],

  reasoning: [
    {
      provider: "opencode",
      model: "deepseek/deepseek-r1",
      priority: 1,
      maxTokens: 8000,
    },
  ],

  coding: [
    {
      provider: "opencode",
      model: "qwen/qwen-coder-32b-v1",
      priority: 1,
      maxTokens: 4096,
    },
  ],

  chat: [
    {
      provider: "opencode",
      model: "qwen/qwen-max",
      priority: 1,
      maxTokens: 2048,
    },
  ],

  long_context: [
    {
      provider: "opencode",
      model: "qwen/qwen-long",
      priority: 1,
      maxTokens: 200000,
    },
  ],
};

export class ModelRouter {
  /**
   * Route task to best available model
   */
  static route(taskType: TaskType): ModelRoute {
    const candidates = MODEL_REGISTRY[taskType];

    if (!candidates || candidates.length === 0) {
      return {
        provider: "opencode",
        model: "qwen/qwen-max",
        priority: 999,
        maxTokens: 2048,
      };
    }

    // Sort by priority and return top choice
    const sorted = [...candidates].sort((a, b) => a.priority - b.priority);
    return sorted[0];
  }

  /**
   * Get all alternatives for a task
   */
  static getAlternatives(taskType: TaskType): ModelRoute[] {
    const candidates = MODEL_REGISTRY[taskType] || [];
    return candidates.sort((a, b) => a.priority - b.priority);
  }
}

/**
 * Task Classifier: Automatically detect task type from prompt
 */
export class TaskClassifier {
  static classify(prompt: string): TaskType {
    const lower = prompt.toLowerCase();

    // Planning detection
    if (
      lower.includes("plan") ||
      lower.includes("architecture") ||
      lower.includes("design") ||
      lower.includes("roadmap")
    ) {
      return "planning";
    }

    // Surgical detection (precise edits)
    if (
      lower.includes("fix") ||
      lower.includes("change line") ||
      lower.includes("modify") ||
      lower.includes("patch") ||
      lower.includes("surgical")
    ) {
      return "surgical";
    }

    // Reasoning detection
    if (
      lower.includes("why") ||
      lower.includes("explain") ||
      lower.includes("reason") ||
      lower.includes("tradeoff")
    ) {
      return "reasoning";
    }

    // Long context
    if (prompt.length > 5000) {
      return "long_context";
    }

    // Coding/Execution detection
    if (
      lower.includes("code") ||
      lower.includes("build") ||
      lower.includes("implement") ||
      lower.includes("create")
    ) {
      return "execution";
    }

    // Chat as fallback
    return "chat";
  }
}

/**
 * Routing Engine: Single entry point for routing decisions
 */
export class RoutingEngine {
  static resolve(prompt: string) {
    const taskType = TaskClassifier.classify(prompt);
    const route = ModelRouter.route(taskType);

    return {
      taskType,
      provider: route.provider,
      model: route.model,
      maxTokens: route.maxTokens,
    };
  }
}
