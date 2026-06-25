import {
  ModelRouter,
  TaskClassifier,
  RoutingEngine,
} from "../../../core/router/modelRouter";

describe("ModelRouter", () => {
  describe("route", () => {
    it("returns a model for planning tasks", () => {
      const route = ModelRouter.route("planning");
      expect(route.provider).toBeDefined();
      expect(route.model).toBeDefined();
      expect(route.priority).toBe(1);
    });

    it("returns a model for execution tasks", () => {
      const route = ModelRouter.route("execution");
      expect(route.provider).toBe("opencode");
      expect(route.model).toContain("qwen");
    });

    it("returns a model for surgical tasks", () => {
      const route = ModelRouter.route("surgical");
      expect(route.provider).toBe("opencode");
    });

    it("returns a model for reasoning tasks", () => {
      const route = ModelRouter.route("reasoning");
      expect(route.model).toContain("deepseek");
    });

    it("returns a model for coding tasks", () => {
      const route = ModelRouter.route("coding");
      expect(route.provider).toBe("opencode");
    });

    it("returns a model for chat tasks", () => {
      const route = ModelRouter.route("chat");
      expect(route.provider).toBe("opencode");
    });

    it("returns a model for long_context tasks", () => {
      const route = ModelRouter.route("long_context");
      expect(route.maxTokens).toBe(200000);
    });

    it("returns a fallback model for unknown task types", () => {
      const route = ModelRouter.route("nonexistent" as any);
      expect(route.priority).toBe(999);
      expect(route.model).toBe("qwen/qwen-max");
    });
  });

  describe("getAlternatives", () => {
    it("returns sorted alternatives for planning", () => {
      const alternatives = ModelRouter.getAlternatives("planning");
      expect(alternatives.length).toBeGreaterThanOrEqual(1);
      for (let i = 1; i < alternatives.length; i++) {
        expect(alternatives[i].priority).toBeGreaterThanOrEqual(
          alternatives[i - 1].priority
        );
      }
    });

    it("returns empty array for unknown task types", () => {
      const alternatives = ModelRouter.getAlternatives("nonexistent" as any);
      expect(alternatives).toEqual([]);
    });
  });
});

describe("TaskClassifier", () => {
  describe("classify", () => {
    it("classifies planning prompts", () => {
      expect(TaskClassifier.classify("Plan the architecture")).toBe("planning");
      expect(TaskClassifier.classify("Design a roadmap")).toBe("planning");
    });

    it("classifies surgical prompts", () => {
      expect(TaskClassifier.classify("Fix the bug in line 42")).toBe("surgical");
      expect(TaskClassifier.classify("Modify the function")).toBe("surgical");
      expect(TaskClassifier.classify("Patch the issue")).toBe("surgical");
    });

    it("classifies reasoning prompts", () => {
      expect(TaskClassifier.classify("Why does this fail?")).toBe("reasoning");
      expect(TaskClassifier.classify("Explain the tradeoff")).toBe("reasoning");
    });

    it("classifies long context prompts", () => {
      const longPrompt = "a".repeat(5001);
      expect(TaskClassifier.classify(longPrompt)).toBe("long_context");
    });

    it("classifies execution/coding prompts", () => {
      expect(TaskClassifier.classify("Build the component")).toBe("execution");
      expect(TaskClassifier.classify("Implement the feature")).toBe("execution");
      expect(TaskClassifier.classify("Create a new module")).toBe("execution");
    });

    it("defaults to chat for unrecognized prompts", () => {
      expect(TaskClassifier.classify("hello there")).toBe("chat");
      expect(TaskClassifier.classify("thanks")).toBe("chat");
    });

    it("is case insensitive", () => {
      expect(TaskClassifier.classify("PLAN the system")).toBe("planning");
      expect(TaskClassifier.classify("FIX the bug")).toBe("surgical");
    });
  });
});

describe("RoutingEngine", () => {
  describe("resolve", () => {
    it("returns taskType, provider, model, and maxTokens", () => {
      const result = RoutingEngine.resolve("Plan the architecture");

      expect(result.taskType).toBe("planning");
      expect(result.provider).toBeDefined();
      expect(result.model).toBeDefined();
      expect(result.maxTokens).toBeDefined();
    });

    it("classifies and routes chat prompts correctly", () => {
      const result = RoutingEngine.resolve("hello");

      expect(result.taskType).toBe("chat");
      expect(result.provider).toBe("opencode");
    });

    it("classifies and routes surgical prompts correctly", () => {
      const result = RoutingEngine.resolve("fix the bug");

      expect(result.taskType).toBe("surgical");
    });
  });
});
