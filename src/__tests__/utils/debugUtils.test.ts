import * as fs from "fs";
import * as path from "path";
import {
  SystemLogger,
  PerformanceMonitor,
  Analytics,
} from "../../debug-utils";
import { ProjectMap } from "../../core/context/contextTypes";

function makeState(overrides: Partial<ProjectMap> = {}): ProjectMap {
  const now = Date.now();
  return {
    id: "test",
    name: "Test",
    currentStep: 0,
    steps: [
      {
        id: 0,
        title: "Step 0",
        files: ["a.ts"],
        status: "done",
        mode: "execution",
        createdAt: now,
        completedAt: now + 1000,
      },
      {
        id: 1,
        title: "Step 1",
        files: ["b.ts"],
        status: "failed",
        mode: "planning",
        createdAt: now,
      },
      {
        id: 2,
        title: "Step 2",
        files: ["c.ts"],
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
    ],
    history: [
      {
        stepId: 0,
        mode: "execution",
        timestamp: now,
        result: "ok",
        modelUsed: "model-a",
        tokensUsed: 100,
      },
      {
        stepId: 1,
        mode: "planning",
        timestamp: now + 1000,
        result: "fail",
        modelUsed: "model-a",
        tokensUsed: 200,
      },
    ],
    metadata: { createdAt: now, updatedAt: now, version: "1.0.0" },
    ...overrides,
  };
}

describe("SystemLogger", () => {
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("logs info messages", () => {
    SystemLogger.info("test info");
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("[INFO] test info")
    );
  });

  it("logs warn messages", () => {
    SystemLogger.warn("test warn");
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("[WARN] test warn")
    );
  });

  it("logs error messages", () => {
    SystemLogger.error("test error");
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("[ERROR] test error")
    );
  });

  it("logs with additional data", () => {
    SystemLogger.info("with data", { key: "value" });
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('"key": "value"')
    );
  });

  it("debug logs only when DEBUG env is set", () => {
    SystemLogger.debug("should not appear");
    expect(console.log).not.toHaveBeenCalled();

    process.env.DEBUG = "1";
    SystemLogger.debug("should appear");
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("[DEBUG] should appear")
    );
    delete process.env.DEBUG;
  });
});

describe("PerformanceMonitor", () => {
  it("tracks and reports performance metrics", () => {
    const monitor = new PerformanceMonitor();

    const end = monitor.start("test-op");
    end();

    const report = monitor.getReport();
    expect(report["test-op"]).toBeDefined();
    expect(report["test-op"].count).toBe(1);
    expect(report["test-op"].min).toBeGreaterThanOrEqual(0);
    expect(report["test-op"].max).toBeGreaterThanOrEqual(0);
  });

  it("accumulates multiple measurements", () => {
    const monitor = new PerformanceMonitor();

    for (let i = 0; i < 3; i++) {
      const end = monitor.start("multi");
      end();
    }

    const report = monitor.getReport();
    expect(report["multi"].count).toBe(3);
  });

  it("print does not throw", () => {
    const monitor = new PerformanceMonitor();
    const end = monitor.start("print-test");
    end();

    jest.spyOn(console, "table").mockImplementation();
    expect(() => monitor.print()).not.toThrow();
    jest.restoreAllMocks();
  });
});

describe("Analytics", () => {
  describe("analyze", () => {
    it("returns correct statistics", () => {
      const state = makeState();
      const stats = Analytics.analyze(state);

      expect(stats.totalSteps).toBe(3);
      expect(stats.completedSteps).toBe(1);
      expect(stats.failedSteps).toBe(1);
      expect(stats.totalTokensUsed).toBe(300);
      expect(stats.averageTokensPerStep).toBe(150);
      expect(stats.mostUsedModel).toBe("model-a");
    });

    it("handles empty state", () => {
      const state = makeState({ steps: [], history: [] });
      const stats = Analytics.analyze(state);

      expect(stats.totalSteps).toBe(0);
      expect(stats.completedSteps).toBe(0);
      expect(stats.successRate).toBe(0);
      expect(stats.averageTokensPerStep).toBe(0);
      expect(stats.mostUsedModel).toBe("unknown");
    });

    it("calculates success rate", () => {
      const state = makeState();
      const stats = Analytics.analyze(state);

      // 2 history entries, 1 failed step: (2-1)/2 * 100 = 50
      expect(stats.successRate).toBe(50);
    });

    it("calculates execution time span", () => {
      const state = makeState();
      const stats = Analytics.analyze(state);

      expect(stats.executionTimeSpan).toBe(1000);
    });
  });

  describe("print", () => {
    it("does not throw", () => {
      jest.spyOn(console, "log").mockImplementation();
      jest.spyOn(console, "table").mockImplementation();

      expect(() => Analytics.print(makeState())).not.toThrow();

      jest.restoreAllMocks();
    });
  });
});
