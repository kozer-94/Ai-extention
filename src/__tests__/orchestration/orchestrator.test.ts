import { Orchestrator } from "../../orchestration/orchestrator";
import { StateManager } from "../../core/state/stateManager";
import { ProjectMap } from "../../core/context/contextTypes";

// Mock StateManager for isolation
jest.mock("../../core/state/stateManager");

// Mock ExecutionEngine to avoid real API calls
jest.mock("../../core/engine/executionEngine", () => {
  return {
    ExecutionEngine: jest.fn().mockImplementation(() => ({
      runStep: jest.fn().mockResolvedValue({
        success: true,
        output: "mocked output",
        stepId: 0,
        modelUsed: "test-model",
        tokensUsed: 100,
        timestamp: Date.now(),
      }),
      runFullPlan: jest.fn().mockResolvedValue([
        {
          success: true,
          output: "step 1 done",
          stepId: 0,
          modelUsed: "test-model",
          tokensUsed: 100,
          timestamp: Date.now(),
        },
      ]),
      runSurgicalEdit: jest.fn().mockResolvedValue({
        success: true,
        output: "surgical result",
        stepId: -1,
        modelUsed: "test-model",
        tokensUsed: 50,
        timestamp: Date.now(),
      }),
    })),
  };
});

const mockedStateManager = StateManager as jest.Mocked<typeof StateManager>;

function makeMockState(overrides: Partial<ProjectMap> = {}): ProjectMap {
  const now = Date.now();
  return {
    id: "test-project",
    name: "Test",
    currentStep: 0,
    steps: [
      {
        id: 0,
        title: "Step 0",
        files: ["a.ts"],
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
      {
        id: 1,
        title: "Step 1",
        files: ["b.ts"],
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

describe("Orchestrator", () => {
  let orchestrator: Orchestrator;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedStateManager.load.mockReturnValue(makeMockState());
    mockedStateManager.initialize.mockReturnValue(undefined);
    mockedStateManager.save.mockReturnValue(undefined);
    mockedStateManager.updateStepStatus.mockReturnValue(undefined);
    mockedStateManager.reset.mockReturnValue(undefined);

    orchestrator = new Orchestrator({ provider: "opencode", apiKey: "test" });
  });

  describe("constructor", () => {
    it("initializes StateManager and loads state", () => {
      expect(mockedStateManager.initialize).toHaveBeenCalled();
      expect(mockedStateManager.load).toHaveBeenCalled();
    });
  });

  describe("initializeProject", () => {
    it("creates a project with the given name and steps", () => {
      const state = orchestrator.initializeProject("My Project", [
        { title: "Step A", files: ["x.ts"], mode: "execution" },
        { title: "Step B", files: ["y.ts"], mode: "planning" },
      ]);

      expect(state.name).toBe("My Project");
      expect(state.steps).toHaveLength(2);
      expect(state.steps[0].id).toBe(0);
      expect(state.steps[0].status).toBe("pending");
      expect(state.steps[1].id).toBe(1);
      expect(state.currentStep).toBe(0);
    });

    it("saves the state after initialization", () => {
      orchestrator.initializeProject("Test", [
        { title: "Step", files: [], mode: "execution" },
      ]);

      expect(mockedStateManager.save).toHaveBeenCalled();
    });
  });

  describe("getState", () => {
    it("loads and returns the current state", () => {
      const state = orchestrator.getState();
      expect(state).toBeDefined();
      expect(state.name).toBe("Test");
    });
  });

  describe("setState", () => {
    it("saves the provided state", () => {
      const newState = makeMockState({ name: "Updated" });
      orchestrator.setState(newState);

      expect(mockedStateManager.save).toHaveBeenCalledWith(newState);
    });
  });

  describe("executeStep", () => {
    it("executes the current step and returns result", async () => {
      const result = await orchestrator.executeStep();

      expect(result.success).toBe(true);
      expect(result.output).toBe("mocked output");
    });
  });

  describe("executePlan", () => {
    it("runs the full plan", async () => {
      const results = await orchestrator.executePlan();

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true);
    });
  });

  describe("surgicalEdit", () => {
    it("performs a surgical edit", async () => {
      const result = await orchestrator.surgicalEdit("Fix the bug");

      expect(result.success).toBe(true);
      expect(result.output).toBe("surgical result");
    });
  });

  describe("getCurrentStep", () => {
    it("returns step info and progress", () => {
      const info = orchestrator.getCurrentStep();

      expect(info.step).toBeDefined();
      expect(info.progress.currentStep).toBe(1);
      expect(info.progress.totalSteps).toBe(2);
      expect(info.progress.percentComplete).toBe(50);
    });
  });

  describe("getHistory", () => {
    it("returns history limited by parameter", () => {
      const history = orchestrator.getHistory(5);
      expect(history).toEqual([]);
    });
  });

  describe("reset", () => {
    it("resets state", () => {
      orchestrator.reset();
      expect(mockedStateManager.reset).toHaveBeenCalled();
    });
  });

  describe("skipToStep", () => {
    it("updates currentStep when valid", () => {
      const state = orchestrator.skipToStep(1);
      expect(mockedStateManager.save).toHaveBeenCalled();
    });

    it("does nothing for out-of-range index", () => {
      const callCountBefore = mockedStateManager.save.mock.calls.length;
      orchestrator.skipToStep(99);
      // save should not be called again for out-of-range
      expect(mockedStateManager.save.mock.calls.length).toBe(callCountBefore);
    });
  });

  describe("markStepDone", () => {
    it("marks a step as done", () => {
      orchestrator.markStepDone(0);
      expect(mockedStateManager.updateStepStatus).toHaveBeenCalledWith(
        0,
        "done",
        expect.any(Object)
      );
    });

    it("does nothing for out-of-range index", () => {
      orchestrator.markStepDone(99);
      expect(mockedStateManager.updateStepStatus).not.toHaveBeenCalled();
    });
  });
});
