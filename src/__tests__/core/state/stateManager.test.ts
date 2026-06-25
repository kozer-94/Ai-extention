import * as fs from "fs";
import * as path from "path";
import { StateManager } from "../../../core/state/stateManager";
import { ProjectMap } from "../../../core/context/contextTypes";

const STATE_DIR = path.join(process.cwd(), ".ai-os-state");
const PROJECT_MAP_FILE = path.join(STATE_DIR, "PROJECT_MAP.json");

function makeState(overrides: Partial<ProjectMap> = {}): ProjectMap {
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

describe("StateManager", () => {
  beforeEach(() => {
    StateManager.reset();
  });

  afterAll(() => {
    StateManager.reset();
  });

  describe("initialize", () => {
    it("creates the state directory if it does not exist", () => {
      if (fs.existsSync(STATE_DIR)) {
        fs.rmSync(STATE_DIR, { recursive: true });
      }
      StateManager.initialize();
      expect(fs.existsSync(STATE_DIR)).toBe(true);
    });
  });

  describe("save and load", () => {
    it("persists and retrieves project state", () => {
      const state = makeState();
      StateManager.save(state);

      const loaded = StateManager.load();
      expect(loaded.id).toBe("test-project");
      expect(loaded.name).toBe("Test");
      expect(loaded.steps).toHaveLength(2);
    });

    it("returns empty state when no file exists", () => {
      StateManager.reset();
      const loaded = StateManager.load();
      expect(loaded.steps).toEqual([]);
      expect(loaded.history).toEqual([]);
      expect(loaded.name).toBe("Untitled Project");
    });
  });

  describe("updateStepStatus", () => {
    it("updates the status of a specific step", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.updateStepStatus(0, "running", state);
      expect(state.steps[0].status).toBe("running");
    });

    it("sets completedAt when status is done", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.updateStepStatus(0, "done", state);
      expect(state.steps[0].completedAt).toBeDefined();
      expect(state.steps[0].status).toBe("done");
    });

    it("does not set completedAt for non-done statuses", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.updateStepStatus(0, "running", state);
      expect(state.steps[0].completedAt).toBeUndefined();
    });

    it("updates the metadata timestamp", () => {
      const state = makeState();
      const originalUpdatedAt = state.metadata.updatedAt;

      // Introduce a small delay to ensure timestamp changes
      StateManager.updateStepStatus(0, "running", state);
      expect(state.metadata.updatedAt).toBeGreaterThanOrEqual(originalUpdatedAt);
    });

    it("persists changes to disk", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.updateStepStatus(0, "done", state);

      const loaded = StateManager.load();
      expect(loaded.steps[0].status).toBe("done");
    });
  });

  describe("recordExecution", () => {
    it("adds an execution record to history", () => {
      const state = makeState();
      StateManager.save(state);

      const record = {
        stepId: 0,
        mode: "execution" as const,
        timestamp: Date.now(),
        result: "Completed successfully",
        modelUsed: "test-model",
        tokensUsed: 150,
      };

      StateManager.recordExecution(record, state);
      expect(state.history).toHaveLength(1);
      expect(state.history[0].result).toBe("Completed successfully");
    });

    it("persists the record to disk", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.recordExecution(
        {
          stepId: 0,
          mode: "execution",
          timestamp: Date.now(),
          result: "ok",
          modelUsed: "m",
        },
        state
      );

      const loaded = StateManager.load();
      expect(loaded.history).toHaveLength(1);
    });
  });

  describe("nextStep", () => {
    it("advances currentStep by 1", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.nextStep(state);
      expect(state.currentStep).toBe(1);
    });

    it("does not advance beyond the last step", () => {
      const state = makeState({ currentStep: 1 });
      StateManager.save(state);

      StateManager.nextStep(state);
      expect(state.currentStep).toBe(1); // stays at last
    });

    it("persists the change", () => {
      const state = makeState();
      StateManager.save(state);

      StateManager.nextStep(state);
      const loaded = StateManager.load();
      expect(loaded.currentStep).toBe(1);
    });
  });

  describe("reset", () => {
    it("deletes the project map file", () => {
      const state = makeState();
      StateManager.save(state);
      expect(fs.existsSync(PROJECT_MAP_FILE)).toBe(true);

      StateManager.reset();
      expect(fs.existsSync(PROJECT_MAP_FILE)).toBe(false);
    });

    it("is safe to call when file does not exist", () => {
      StateManager.reset();
      expect(() => StateManager.reset()).not.toThrow();
    });
  });
});
