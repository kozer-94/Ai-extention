import { StepSandbox, SandboxManager } from "../../reliability/stepSandbox";
import { ProjectMap, ProjectStep } from "../../core/context/contextTypes";

function makeState(): ProjectMap {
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
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
    ],
    history: [],
    metadata: { createdAt: now, updatedAt: now, version: "1.0.0" },
  };
}

function makeStep(): ProjectStep {
  return {
    id: 0,
    title: "Step 0",
    files: ["a.ts"],
    status: "pending",
    mode: "execution",
    createdAt: Date.now(),
  };
}

describe("StepSandbox", () => {
  let sandbox: StepSandbox;

  beforeEach(() => {
    sandbox = new StepSandbox("sb-1", makeState(), makeStep());
  });

  describe("start", () => {
    it("sets status to running", () => {
      sandbox.start();
      expect(sandbox.getStatus().status).toBe("running");
    });
  });

  describe("applyChange", () => {
    it("records a mutation", () => {
      sandbox.start();
      sandbox.applyChange("state-updated", "name", "Test", "New Name");

      expect(sandbox.getChanges()).toHaveLength(1);
      expect(sandbox.getChanges()[0].type).toBe("state-updated");
    });

    it("throws if sandbox is not running", () => {
      expect(() =>
        sandbox.applyChange("state-updated", "name", "a", "b")
      ).toThrow("Sandbox not running");
    });

    it("applies mutation to internal state", () => {
      sandbox.start();
      sandbox.applyChange("state-updated", "name", "Test", "Updated");

      const state = sandbox.getState();
      expect(state.name).toBe("Updated");
    });

    it("handles nested paths", () => {
      sandbox.start();
      sandbox.applyChange("state-updated", "metadata.version", "1.0.0", "2.0.0");

      const state = sandbox.getState();
      expect(state.metadata.version).toBe("2.0.0");
    });
  });

  describe("complete", () => {
    it("sets status to completed and returns current state", () => {
      sandbox.start();
      sandbox.applyChange("state-updated", "name", "Test", "Done");
      const state = sandbox.complete();

      expect(sandbox.getStatus().status).toBe("completed");
      expect(state.name).toBe("Done");
    });
  });

  describe("fail", () => {
    it("sets status to failed with error", () => {
      sandbox.start();
      sandbox.fail("Something broke");

      const status = sandbox.getStatus();
      expect(status.status).toBe("failed");
      expect(status.error).toBe("Something broke");
    });
  });

  describe("rollback", () => {
    it("reverts all mutations to initial state", () => {
      sandbox.start();
      sandbox.applyChange("state-updated", "name", "Test", "Changed1");
      sandbox.applyChange("state-updated", "name", "Changed1", "Changed2");
      sandbox.complete();

      const rolledBack = sandbox.rollback();
      expect(rolledBack.name).toBe("Test");
      expect(sandbox.getStatus().status).toBe("rolled-back");
    });
  });

  describe("getState", () => {
    it("returns a deep copy", () => {
      sandbox.start();
      const state1 = sandbox.getState();
      state1.name = "Mutated externally";

      const state2 = sandbox.getState();
      expect(state2.name).not.toBe("Mutated externally");
    });
  });

  describe("canCommit", () => {
    it("returns true only when completed", () => {
      expect(sandbox.canCommit()).toBe(false);
      sandbox.start();
      expect(sandbox.canCommit()).toBe(false);
      sandbox.complete();
      expect(sandbox.canCommit()).toBe(true);
    });
  });

  describe("canRollback", () => {
    it("returns true when failed or completed", () => {
      expect(sandbox.canRollback()).toBe(false);
      sandbox.start();
      expect(sandbox.canRollback()).toBe(false);
      sandbox.fail("err");
      expect(sandbox.canRollback()).toBe(true);
    });

    it("returns true for completed sandbox", () => {
      sandbox.start();
      sandbox.complete();
      expect(sandbox.canRollback()).toBe(true);
    });
  });

  describe("getStatus", () => {
    it("returns sandboxId, status, mutationCount, and error", () => {
      const status = sandbox.getStatus();
      expect(status.sandboxId).toBe("sb-1");
      expect(status.status).toBe("created");
      expect(status.mutationCount).toBe(0);
      expect(status.error).toBeNull();
    });
  });
});

describe("SandboxManager", () => {
  let manager: SandboxManager;

  beforeEach(() => {
    manager = new SandboxManager();
  });

  describe("createSandbox", () => {
    it("creates and stores a sandbox", () => {
      const sb = manager.createSandbox("sb-1", makeState(), makeStep());
      expect(sb).toBeDefined();
      expect(manager.getSandbox("sb-1")).toBe(sb);
    });
  });

  describe("getSandbox", () => {
    it("returns null for unknown sandbox", () => {
      expect(manager.getSandbox("nonexistent")).toBeNull();
    });
  });

  describe("commitSandbox", () => {
    it("commits a completed sandbox", () => {
      const sb = manager.createSandbox("sb-1", makeState(), makeStep());
      sb.start();
      sb.applyChange("state-updated", "name", "Test", "Committed");
      sb.complete();

      const state = manager.commitSandbox("sb-1");
      expect(state).not.toBeNull();
      expect(state!.name).toBe("Committed");
    });

    it("returns null for non-committable sandbox", () => {
      manager.createSandbox("sb-1", makeState(), makeStep());
      expect(manager.commitSandbox("sb-1")).toBeNull();
    });

    it("returns null for unknown sandbox", () => {
      expect(manager.commitSandbox("nonexistent")).toBeNull();
    });

    it("records commit in history", () => {
      const sb = manager.createSandbox("sb-1", makeState(), makeStep());
      sb.start();
      sb.complete();
      manager.commitSandbox("sb-1");

      const history = manager.getHistory();
      expect(history).toHaveLength(1);
      expect(history[0].status).toBe("committed");
    });
  });

  describe("rollbackSandbox", () => {
    it("rolls back a failed sandbox", () => {
      const sb = manager.createSandbox("sb-1", makeState(), makeStep());
      sb.start();
      sb.applyChange("state-updated", "name", "Test", "Changed");
      sb.fail("error");

      const state = manager.rollbackSandbox("sb-1");
      expect(state).not.toBeNull();
      expect(state!.name).toBe("Test");
    });

    it("returns null for non-rollbackable sandbox", () => {
      manager.createSandbox("sb-1", makeState(), makeStep());
      expect(manager.rollbackSandbox("sb-1")).toBeNull();
    });

    it("records rollback in history", () => {
      const sb = manager.createSandbox("sb-1", makeState(), makeStep());
      sb.start();
      sb.fail("err");
      manager.rollbackSandbox("sb-1");

      const history = manager.getHistory();
      expect(history).toHaveLength(1);
      expect(history[0].status).toBe("rolled-back");
    });
  });

  describe("cleanupSandbox", () => {
    it("removes sandbox from manager", () => {
      manager.createSandbox("sb-1", makeState(), makeStep());
      manager.cleanupSandbox("sb-1");
      expect(manager.getSandbox("sb-1")).toBeNull();
    });
  });
});
