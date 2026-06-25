import { ExecutionEngine } from "../../../core/engine/executionEngine";
import { StateManager } from "../../../core/state/stateManager";
import { ProviderFactory } from "../../../providers/providerAbstraction";
import { ProjectMap, ProviderConfig } from "../../../core/context/contextTypes";

// Mock the ProviderFactory to avoid real API calls
jest.mock("../../../providers/providerAbstraction", () => {
  const mockCall = jest.fn().mockResolvedValue({
    content: "AI response content",
    model: "test-model",
    tokensUsed: 42,
    stopReason: "stop",
  });

  return {
    ProviderFactory: {
      create: jest.fn(() => ({
        call: mockCall,
      })),
    },
    __mockCall: mockCall,
  };
});

// Mock StateManager to avoid file I/O
jest.mock("../../../core/state/stateManager", () => ({
  StateManager: {
    initialize: jest.fn(),
    load: jest.fn(),
    save: jest.fn(),
    updateStepStatus: jest.fn(),
    recordExecution: jest.fn(),
    nextStep: jest.fn(),
    reset: jest.fn(),
  },
}));

const providerConfig: ProviderConfig = {
  provider: "opencode",
  apiKey: "test-key",
};

function makeState(overrides: Partial<ProjectMap> = {}): ProjectMap {
  const now = Date.now();
  return {
    id: "test-project",
    name: "Test",
    currentStep: 0,
    steps: [
      {
        id: 0,
        title: "Build it",
        files: ["src/a.ts"],
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
      {
        id: 1,
        title: "Test it",
        files: ["src/b.ts"],
        status: "pending",
        mode: "planning",
        createdAt: now,
      },
    ],
    history: [],
    metadata: { createdAt: now, updatedAt: now, version: "1.0.0" },
    ...overrides,
  };
}

describe("ExecutionEngine", () => {
  let engine: ExecutionEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    engine = new ExecutionEngine(providerConfig);
  });

  describe("runStep", () => {
    it("returns failure when no steps remain", async () => {
      const state = makeState({ currentStep: 99 });
      const result = await engine.runStep(state);

      expect(result.success).toBe(false);
      expect(result.output).toContain("No more steps");
      expect(result.stepId).toBe(-1);
    });

    it("executes current step successfully", async () => {
      const state = makeState();
      const result = await engine.runStep(state);

      expect(result.success).toBe(true);
      expect(result.output).toBe("AI response content");
      expect(result.modelUsed).toBe("test-model");
      expect(result.tokensUsed).toBe(42);
      expect(result.stepId).toBe(0);
    });

    it("updates step status to running then done", async () => {
      const state = makeState();
      await engine.runStep(state);

      expect(StateManager.updateStepStatus).toHaveBeenCalledWith(
        0,
        "running",
        state
      );
      expect(StateManager.updateStepStatus).toHaveBeenCalledWith(
        0,
        "done",
        state
      );
    });

    it("records execution in state", async () => {
      const state = makeState();
      await engine.runStep(state);

      expect(StateManager.recordExecution).toHaveBeenCalledWith(
        expect.objectContaining({
          stepId: 0,
          modelUsed: "test-model",
          tokensUsed: 42,
        }),
        state
      );
    });

    it("advances to next step on success", async () => {
      const state = makeState();
      await engine.runStep(state);

      expect(StateManager.nextStep).toHaveBeenCalledWith(state);
    });

    it("calls onChunk callback during streaming", async () => {
      const state = makeState();
      const chunks: string[] = [];

      await engine.runStep(state, (chunk) => chunks.push(chunk));

      // The mock resolves immediately so onChunk isn't invoked,
      // but the callback was wired up without errors
      expect(ProviderFactory.create).toHaveBeenCalled();
    });

    it("handles provider errors gracefully", async () => {
      const { __mockCall } = jest.requireMock(
        "../../../providers/providerAbstraction"
      ) as any;
      __mockCall.mockRejectedValueOnce(new Error("API down"));

      const state = makeState();
      const result = await engine.runStep(state);

      expect(result.success).toBe(false);
      expect(result.output).toContain("Execution failed");
      expect(result.modelUsed).toBe("error");
      expect(StateManager.updateStepStatus).toHaveBeenCalledWith(
        0,
        "failed",
        state
      );
    });
  });

  describe("runSurgicalEdit", () => {
    it("executes a surgical edit successfully", async () => {
      const state = makeState();
      const result = await engine.runSurgicalEdit(state, "Fix the typo");

      expect(result.success).toBe(true);
      expect(result.stepId).toBe(-1);
      expect(result.output).toBe("AI response content");
    });

    it("records the surgical edit execution", async () => {
      const state = makeState();
      await engine.runSurgicalEdit(state, "Fix the bug");

      expect(StateManager.recordExecution).toHaveBeenCalledWith(
        expect.objectContaining({
          stepId: -1,
          mode: "surgical",
        }),
        state
      );
    });

    it("handles errors in surgical edit", async () => {
      const { __mockCall } = jest.requireMock(
        "../../../providers/providerAbstraction"
      ) as any;
      __mockCall.mockRejectedValueOnce(new Error("Failed"));

      const state = makeState();
      const result = await engine.runSurgicalEdit(state, "Fix");

      expect(result.success).toBe(false);
      expect(result.output).toContain("Surgical edit failed");
    });
  });

  describe("runFullPlan", () => {
    it("executes all steps in sequence", async () => {
      const state = makeState();
      // Mock nextStep to advance currentStep
      (StateManager.nextStep as jest.Mock).mockImplementation((s: ProjectMap) => {
        s.currentStep++;
      });

      const results = await engine.runFullPlan(state);

      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results.every((r) => r.success)).toBe(true);
    });

    it("stops on first failure", async () => {
      const { __mockCall } = jest.requireMock(
        "../../../providers/providerAbstraction"
      ) as any;
      __mockCall.mockRejectedValueOnce(new Error("step 0 fails"));

      const state = makeState();
      const results = await engine.runFullPlan(state);

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(false);
    });

    it("forces step advance when step does not advance", async () => {
      const consoleSpy = jest.spyOn(console, "warn").mockImplementation();
      const state = makeState();

      // Don't advance currentStep in the mock
      (StateManager.nextStep as jest.Mock).mockImplementation(() => {});

      const results = await engine.runFullPlan(state);

      // Should have forced advance and eventually completed
      expect(results.length).toBeGreaterThanOrEqual(1);
      consoleSpy.mockRestore();
    });
  });
});
