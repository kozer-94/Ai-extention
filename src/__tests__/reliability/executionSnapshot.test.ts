import * as fs from "fs";
import * as path from "path";
import { SnapshotManager } from "../../reliability/executionSnapshot";
import { ProjectMap, ProjectStep } from "../../core/context/contextTypes";

const SNAPSHOT_DIR = path.join(process.cwd(), ".ai-os-state", "snapshots");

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
  };
}

describe("SnapshotManager", () => {
  let manager: SnapshotManager;

  beforeEach(() => {
    manager = new SnapshotManager();
    // Clean up old snapshots
    if (fs.existsSync(SNAPSHOT_DIR)) {
      const files = fs.readdirSync(SNAPSHOT_DIR);
      for (const file of files) {
        fs.unlinkSync(path.join(SNAPSHOT_DIR, file));
      }
    }
  });

  afterAll(() => {
    if (fs.existsSync(SNAPSHOT_DIR)) {
      const files = fs.readdirSync(SNAPSHOT_DIR);
      for (const file of files) {
        fs.unlinkSync(path.join(SNAPSHOT_DIR, file));
      }
    }
  });

  describe("createSnapshot", () => {
    it("creates a snapshot with correct metadata", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);

      expect(snapshot.snapshotId).toMatch(/^snap-/);
      expect(snapshot.stepIndex).toBe(0);
      expect(snapshot.stepId).toBe(0);
      expect(snapshot.hash).toBeTruthy();
      expect(snapshot.timestamp).toBeInstanceOf(Date);
    });

    it("accepts a ProjectStep instead of step index", () => {
      const state = makeState();
      const step = state.steps[1];
      const snapshot = manager.createSnapshot(state, step);

      expect(snapshot.stepIndex).toBe(1);
      expect(snapshot.stepId).toBe(1);
    });

    it("deep copies project state", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);

      state.name = "Mutated";
      expect(snapshot.projectState.name).toBe("Test");
    });

    it("throws for invalid step index", () => {
      const state = makeState();
      expect(() => manager.createSnapshot(state, 99)).toThrow(
        "Invalid step or step index"
      );
    });

    it("includes environment info", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);

      expect(snapshot.environment.nodeVersion).toBe(process.version);
      expect(snapshot.environment.workspaceFolder).toBe(process.cwd());
    });

    it("includes context and model decision defaults", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);

      expect(snapshot.contextSnapshot.protocol).toBe("unknown");
      expect(snapshot.modelDecision.taskType).toBe("execution");
    });
  });

  describe("saveSnapshot and loadSnapshot", () => {
    it("persists and retrieves a snapshot", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      manager.saveSnapshot(snapshot);

      const loaded = manager.loadSnapshot(snapshot.snapshotId);
      expect(loaded).not.toBeNull();
      expect(loaded!.snapshotId).toBe(snapshot.snapshotId);
      expect(loaded!.stepId).toBe(0);
    });

    it("returns null for non-existent snapshot", () => {
      expect(manager.loadSnapshot("nonexistent")).toBeNull();
    });

    it("validates hash on load", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      const filepath = manager.saveSnapshot(snapshot);

      // Tamper with the file
      const data = JSON.parse(fs.readFileSync(filepath, "utf-8"));
      data.stepId = 999;
      fs.writeFileSync(filepath, JSON.stringify(data));

      const loaded = manager.loadSnapshot(snapshot.snapshotId);
      expect(loaded).toBeNull(); // hash mismatch
    });
  });

  describe("listSnapshots", () => {
    it("returns empty array when no snapshots", () => {
      expect(manager.listSnapshots()).toEqual([]);
    });

    it("returns all saved snapshots sorted by timestamp desc", () => {
      const state = makeState();
      const snap1 = manager.createSnapshot(state, 0);
      manager.saveSnapshot(snap1);

      const snap2 = manager.createSnapshot(state, 1);
      manager.saveSnapshot(snap2);

      const list = manager.listSnapshots();
      expect(list).toHaveLength(2);
      expect(list[0].timestamp.getTime()).toBeGreaterThanOrEqual(
        list[1].timestamp.getTime()
      );
    });
  });

  describe("updateSnapshot", () => {
    it("adds result to snapshot and updates hash", () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      const oldHash = snapshot.hash;

      const updated = manager.updateSnapshot(snapshot, {
        success: true,
        output: "done",
        tokensUsed: 100,
        duration: 500,
      });

      expect(updated.result).toBeDefined();
      expect(updated.result!.success).toBe(true);
      expect(updated.hash).not.toBe(oldHash);
    });
  });

  describe("replaySnapshot", () => {
    it("replays a saved snapshot with executor", async () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      manager.saveSnapshot(snapshot);

      const result = await manager.replaySnapshot(
        snapshot.snapshotId,
        async (snap) => ({ output: "replayed", success: true })
      );

      expect(result.success).toBe(true);
      expect(result.output.output).toBe("replayed");
    });

    it("detects deviation from original result", async () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      manager.updateSnapshot(snapshot, {
        success: true,
        output: "original output",
        tokensUsed: 100,
        duration: 500,
      });
      manager.saveSnapshot(snapshot);

      const result = await manager.replaySnapshot(
        snapshot.snapshotId,
        async () => ({ output: "different output", success: true })
      );

      expect(result.success).toBe(true);
      expect(result.deviation).toBeDefined();
      expect(result.deviation).toContain("differs");
    });

    it("returns failure for non-existent snapshot", async () => {
      const result = await manager.replaySnapshot(
        "nonexistent",
        async () => ({})
      );

      expect(result.success).toBe(false);
      expect(result.deviation).toContain("not found");
    });

    it("handles executor errors", async () => {
      const state = makeState();
      const snapshot = manager.createSnapshot(state, 0);
      manager.saveSnapshot(snapshot);

      const result = await manager.replaySnapshot(
        snapshot.snapshotId,
        async () => {
          throw new Error("boom");
        }
      );

      expect(result.success).toBe(false);
      expect(result.deviation).toContain("Replay error");
    });
  });

  describe("cleanupOldSnapshots", () => {
    it("deletes snapshots beyond keepCount", () => {
      const state = makeState();

      for (let i = 0; i < 5; i++) {
        const snap = manager.createSnapshot(state, 0);
        manager.saveSnapshot(snap);
      }

      const deleted = manager.cleanupOldSnapshots(2);
      expect(deleted).toBe(3);
      expect(manager.listSnapshots()).toHaveLength(2);
    });

    it("returns 0 when nothing to clean", () => {
      expect(manager.cleanupOldSnapshots(10)).toBe(0);
    });
  });
});
