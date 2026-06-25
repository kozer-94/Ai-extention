import { FailureRecoveryBrain } from "../../reliability/failureRecoveryBrain";
import { ExecutionJob } from "../../reliability/executionQueue";

function makeJob(overrides: Partial<ExecutionJob> = {}): ExecutionJob {
  return {
    jobId: "job-1",
    stepId: 1,
    projectId: "proj-1",
    priority: 5,
    estimatedTokens: 1000,
    status: "running",
    createdAt: new Date(),
    ...overrides,
  };
}

function makeContext(overrides: Partial<{
  attemptNumber: number;
  totalAttempts: number;
  successRate: number;
  avgExecutionTime: number;
  currentQueueLength: number;
}> = {}) {
  return {
    attemptNumber: 1,
    totalAttempts: 3,
    successRate: 0.9,
    avgExecutionTime: 2000,
    currentQueueLength: 2,
    ...overrides,
  };
}

describe("FailureRecoveryBrain", () => {
  let brain: FailureRecoveryBrain;

  beforeEach(() => {
    brain = new FailureRecoveryBrain();
  });

  describe("analyzeFailure", () => {
    it("retries on transient errors (timeout)", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Connection timeout"),
        makeContext()
      );

      expect(decision.strategy).toBe("retry");
      expect(decision.confidence).toBeGreaterThan(0);
      expect(decision.retryAfterMs).toBeDefined();
    });

    it("retries on 429 rate limiting", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("HTTP 429 Too Many Requests"),
        makeContext()
      );

      expect(decision.strategy).toBe("retry");
    });

    it("retries on 503 service unavailable", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Service unavailable 503"),
        makeContext()
      );

      expect(decision.strategy).toBe("retry");
    });

    it("retries on ECONNREFUSED", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("connect ECONNREFUSED 127.0.0.1:8080"),
        makeContext()
      );

      expect(decision.strategy).toBe("retry");
    });

    it("skips on permanent errors (404 not found)", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Resource not found (404)"),
        makeContext({ attemptNumber: 3 })
      );

      expect(decision.strategy).toBe("skip");
    });

    it("skips on unauthorized error when max retries reached", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Unauthorized 401"),
        makeContext({ attemptNumber: 3 })
      );

      expect(decision.strategy).toBe("skip");
    });

    it("stops when max retries exceeded for unknown errors", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("something unknown happened"),
        makeContext({ attemptNumber: 3 })
      );

      expect(decision.strategy).toBe("stop");
    });

    it("retries resource errors with room in queue", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Out of memory"),
        makeContext({ currentQueueLength: 2 })
      );

      expect(decision.strategy).toBe("retry");
    });

    it("skips resource errors when queue is full", () => {
      const decision = brain.analyzeFailure(
        makeJob(),
        new Error("Out of memory"),
        makeContext({ currentQueueLength: 10 })
      );

      expect(decision.strategy).toBe("skip");
    });

    it("escalates for critical steps with repeated failures", () => {
      const job = makeJob();

      // Record multiple failures to make step critical
      brain.analyzeFailure(job, new Error("fail 1"), makeContext({ attemptNumber: 3 }));
      brain.analyzeFailure(job, new Error("fail 2"), makeContext({ attemptNumber: 3 }));
      brain.analyzeFailure(job, new Error("fail 3"), makeContext({ attemptNumber: 3 }));

      // Now the step has history >= 3, it should escalate
      const decision = brain.analyzeFailure(
        job,
        new Error("something weird"),
        makeContext({ attemptNumber: 3 })
      );

      expect(decision.strategy).toBe("escalate");
    });
  });

  describe("executeRecovery", () => {
    it("executes retry callback with delay", async () => {
      const retryFn = jest.fn();
      const decision = {
        strategy: "retry" as const,
        reason: "test",
        confidence: 80,
        recommendation: "retry",
        retryAfterMs: 10, // short for tests
      };

      const result = await brain.executeRecovery(decision, retryFn);
      expect(result).toBe(true);
      expect(retryFn).toHaveBeenCalledWith(10);
    });

    it("executes skip callback", async () => {
      const skipFn = jest.fn();
      const decision = {
        strategy: "skip" as const,
        reason: "test",
        confidence: 80,
        recommendation: "skip",
      };

      const result = await brain.executeRecovery(decision, undefined, skipFn);
      expect(result).toBe(true);
      expect(skipFn).toHaveBeenCalled();
    });

    it("executes rollback callback", async () => {
      const rollbackFn = jest.fn();
      const decision = {
        strategy: "rollback" as const,
        reason: "test",
        confidence: 80,
        recommendation: "rollback",
      };

      const result = await brain.executeRecovery(
        decision,
        undefined,
        undefined,
        rollbackFn
      );
      expect(result).toBe(true);
      expect(rollbackFn).toHaveBeenCalled();
    });

    it("returns false for escalate strategy", async () => {
      const decision = {
        strategy: "escalate" as const,
        reason: "test",
        confidence: 80,
        recommendation: "escalate",
      };

      const result = await brain.executeRecovery(decision);
      expect(result).toBe(false);
    });

    it("returns false for stop strategy", async () => {
      const decision = {
        strategy: "stop" as const,
        reason: "test",
        confidence: 80,
        recommendation: "stop",
      };

      const result = await brain.executeRecovery(decision);
      expect(result).toBe(false);
    });

    it("returns false for retry without callback", async () => {
      const decision = {
        strategy: "retry" as const,
        reason: "test",
        confidence: 80,
        recommendation: "retry",
        retryAfterMs: 10,
      };

      const result = await brain.executeRecovery(decision);
      expect(result).toBe(false);
    });
  });

  describe("getRecommendations", () => {
    it("returns empty array when no failures recorded", () => {
      expect(brain.getRecommendations()).toEqual([]);
    });

    it("recommends checking network for transient failures", () => {
      const job = makeJob();

      // Record multiple transient failures
      for (let i = 0; i < 5; i++) {
        brain.analyzeFailure(
          job,
          new Error("Connection timeout"),
          makeContext({ attemptNumber: 1 })
        );
      }

      const recs = brain.getRecommendations();
      expect(recs.length).toBeGreaterThan(0);
      expect(recs.some((r) => r.includes("transient"))).toBe(true);
    });

    it("flags permanent failures", () => {
      const job = makeJob();

      brain.analyzeFailure(
        job,
        new Error("Resource not found (404)"),
        makeContext({ attemptNumber: 3 })
      );

      const recs = brain.getRecommendations();
      expect(recs.some((r) => r.includes("Permanent") || r.includes("permanent"))).toBe(true);
    });
  });

  describe("getStatistics", () => {
    it("returns zeroes for fresh brain", () => {
      const stats = brain.getStatistics();
      expect(stats.totalFailures).toBe(0);
      expect(stats.uniqueSteps).toBe(0);
      expect(stats.averageFailureRate).toBe(0);
    });

    it("tracks failures", () => {
      brain.analyzeFailure(
        makeJob(),
        new Error("fail"),
        makeContext({ attemptNumber: 3 })
      );

      const stats = brain.getStatistics();
      expect(stats.totalFailures).toBe(1);
      expect(stats.uniqueSteps).toBe(1);
    });
  });
});
