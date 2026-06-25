import { ContextSelector } from "../../../core/context/contextSelector";
import { ProjectMap } from "../../../core/context/contextTypes";

function makeProjectMap(overrides: Partial<ProjectMap> = {}): ProjectMap {
  const now = Date.now();
  return {
    id: "test-project",
    name: "Test Project",
    currentStep: 0,
    steps: [
      {
        id: 0,
        title: "Step one",
        files: ["src/a.ts", "src/b.ts"],
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
      {
        id: 1,
        title: "Step two",
        files: ["src/c.ts"],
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

describe("ContextSelector", () => {
  describe("build", () => {
    it("returns context for the current step", () => {
      const state = makeProjectMap();
      const ctx = ContextSelector.build(state);

      expect(ctx.goal).toBe("Step one");
      expect(ctx.files).toEqual(["src/a.ts", "src/b.ts"]);
      expect(ctx.currentMode).toBe("execution");
      expect(ctx.stepScope.stepId).toBe(0);
      expect(ctx.stepScope.title).toBe("Step one");
      expect(ctx.stepScope.fileRestrictions).toEqual(["src/a.ts", "src/b.ts"]);
    });

    it("returns correct context for a different currentStep", () => {
      const state = makeProjectMap({ currentStep: 1 });
      const ctx = ContextSelector.build(state);

      expect(ctx.goal).toBe("Step two");
      expect(ctx.files).toEqual(["src/c.ts"]);
      expect(ctx.currentMode).toBe("planning");
    });

    it("returns completion context when currentStep is out of bounds", () => {
      const state = makeProjectMap({ currentStep: 99 });
      const ctx = ContextSelector.build(state);

      expect(ctx.goal).toBe("Project complete");
      expect(ctx.files).toEqual([]);
      expect(ctx.history).toEqual([]);
      expect(ctx.constraints).toEqual([]);
      expect(ctx.stepScope.stepId).toBe(-1);
    });

    it("includes the last 5 history entries", () => {
      const history = Array.from({ length: 8 }, (_, i) => ({
        stepId: i,
        mode: "execution" as const,
        timestamp: Date.now(),
        result: `Result ${i}`,
        modelUsed: "test-model",
        tokensUsed: 100,
      }));
      const state = makeProjectMap({ history });
      const ctx = ContextSelector.build(state);

      expect(ctx.history).toHaveLength(5);
      expect(ctx.history[0].stepId).toBe(3);
      expect(ctx.history[4].stepId).toBe(7);
    });

    it("includes standard constraints", () => {
      const state = makeProjectMap();
      const ctx = ContextSelector.build(state);

      expect(ctx.constraints).toContain("No feature creep - scope locked to step");
      expect(ctx.constraints).toContain("Modify ONLY explicitly listed files");
      expect(ctx.constraints.length).toBe(5);
    });
  });

  describe("getCompactHistory", () => {
    it("returns empty string for no history", () => {
      const state = makeProjectMap();
      expect(ContextSelector.getCompactHistory(state)).toBe("");
    });

    it("formats the last 3 entries", () => {
      const history = Array.from({ length: 5 }, (_, i) => ({
        stepId: i,
        mode: "execution" as const,
        timestamp: Date.now(),
        result: `Result for step ${i} with some additional text that is longer`,
        modelUsed: "model",
      }));
      const state = makeProjectMap({ history });
      const compact = ContextSelector.getCompactHistory(state);

      const lines = compact.split("\n");
      expect(lines).toHaveLength(3);
      expect(lines[0]).toContain("Step 2:");
      expect(lines[2]).toContain("Step 4:");
    });

    it("truncates long results to 50 chars", () => {
      const longResult = "A".repeat(100);
      const state = makeProjectMap({
        history: [
          {
            stepId: 0,
            mode: "execution",
            timestamp: Date.now(),
            result: longResult,
            modelUsed: "model",
          },
        ],
      });
      const compact = ContextSelector.getCompactHistory(state);
      // The result portion should be at most 50 chars + "..."
      expect(compact).toContain("...");
    });
  });
});
