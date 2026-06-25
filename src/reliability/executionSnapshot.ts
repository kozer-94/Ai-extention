/**
 * EXECUTION SNAPSHOT - Deterministic Replay System
 * 
 * Problem: If you replay execution, you might get different results
 * Solution: Snapshot everything before each step, replay deterministically
 * 
 * This enables:
 * - Debug by replaying exact execution
 * - Enterprise audit trails
 * - Deterministic testing
 * - Recovery from known states
 */

import * as fs from "fs";
import * as path from "path";
import { ProjectMap, ProjectStep, ExecutionRecord } from "../core/context/contextTypes";

/**
 * Complete snapshot of system state before execution
 * 
 * Can be replayed to get exact same results
 */
export interface ExecutionSnapshot {
  // Metadata
  snapshotId: string;
  timestamp: Date;
  stepIndex: number;
  stepId: number;

  // The complete state at this moment
  projectState: ProjectMap;

  // Context used for this execution
  contextSnapshot: {
    prompt: string;
    protocol: string;
    selectedFiles: string[];
    history: ExecutionRecord[];
    constraints: string[];
  };

  // Model decision at this moment
  modelDecision: {
    taskType: string;
    selectedProvider: string;
    selectedModel: string;
    maxTokens: number;
    temperature: number;
  };

  // Environment at this moment
  environment: {
    timestamp: number;
    nodeVersion: string;
    extensionVersion: string;
    workspaceFolder: string;
  };

  // Result of execution
  result?: {
    success: boolean;
    output: string;
    tokensUsed: number;
    duration: number;
    error?: string;
  };

  // Hash for validation
  hash: string;
}

/**
 * SnapshotManager - Create and manage execution snapshots
 * 
 * This enables:
 * 1. Replay: Load snapshot → replay step → verify same output
 * 2. Debugging: "Show me what happened at step 3"
 * 3. Enterprise: Full audit trail of all decisions
 * 4. Recovery: "Go back to step 5 state"
 */
export class SnapshotManager {
  private snapshotDir: string;

  constructor(workspaceFolder: string = process.cwd()) {
    this.snapshotDir = path.join(workspaceFolder, ".ai-os-state", "snapshots");
    this.ensureSnapshotDir();
  }

  /**
   * CREATE SNAPSHOT
   * 
   * Called before each step execution
   * Captures complete state for deterministic replay
   */
  public createSnapshot(
    projectState: ProjectMap,
    stepIndexOrStep: number | ProjectStep,
    context: {
      prompt: string;
      protocol: string;
      selectedFiles: string[];
      history: ExecutionRecord[];
      constraints: string[];
    } = {
      prompt: "",
      protocol: "unknown",
      selectedFiles: [],
      history: projectState.history,
      constraints: [],
    },
    modelDecision: {
      taskType: string;
      selectedProvider: string;
      selectedModel: string;
      maxTokens: number;
      temperature: number;
    } = {
      taskType: "execution",
      selectedProvider: "unknown",
      selectedModel: "unknown",
      maxTokens: 0,
      temperature: 0.7,
    }
  ): ExecutionSnapshot {
    const stepIndex =
      typeof stepIndexOrStep === "number"
        ? stepIndexOrStep
        : projectState.steps.findIndex((step) => step.id === stepIndexOrStep.id);
    const step =
      typeof stepIndexOrStep === "number"
        ? projectState.steps[stepIndexOrStep]
        : stepIndexOrStep;

    if (!step) {
      throw new Error("Invalid step or step index for snapshot creation");
    }

    const now = new Date();

    const snapshot: ExecutionSnapshot = {
      snapshotId: this.generateSnapshotId(),
      timestamp: now,
      stepIndex,
      stepId: step.id,

      projectState: JSON.parse(JSON.stringify(projectState)), // Deep copy

      contextSnapshot: {
        prompt: context.prompt,
        protocol: context.protocol,
        selectedFiles: context.selectedFiles,
        history: context.history,
        constraints: context.constraints,
      },

      modelDecision,

      environment: {
        timestamp: now.getTime(),
        nodeVersion: process.version,
        extensionVersion: "2.0.0", // From package.json
        workspaceFolder: process.cwd(),
      },

      hash: "", // Will be calculated
    };

    // Calculate hash for validation
    snapshot.hash = this.calculateHash(snapshot);

    return snapshot;
  }

  /**
   * SAVE SNAPSHOT
   * 
   * Persist snapshot to disk for later replay
   */
  public saveSnapshot(snapshot: ExecutionSnapshot): string {
    const filename = `${snapshot.snapshotId}.json`;
    const filepath = path.join(this.snapshotDir, filename);

    fs.writeFileSync(filepath, JSON.stringify(snapshot, null, 2));

    return filepath;
  }

  /**
   * LOAD SNAPSHOT
   * 
   * Load a previous snapshot for replay or debugging
   * @returns The snapshot, or null if the file does not exist
   * @throws {Error} When the file exists but cannot be parsed or is corrupted
   */
  public loadSnapshot(snapshotId: string): ExecutionSnapshot | null {
    const filepath = path.join(this.snapshotDir, `${snapshotId}.json`);

    if (!fs.existsSync(filepath)) {
      return null;
    }

    const data = fs.readFileSync(filepath, "utf-8");
    let snapshot: ExecutionSnapshot;

    try {
      snapshot = JSON.parse(data) as ExecutionSnapshot;
    } catch (parseError) {
      throw new Error(
        `Snapshot ${snapshotId} contains invalid JSON: ${
          parseError instanceof Error ? parseError.message : String(parseError)
        }`
      );
    }

    // Validate hash
    const originalHash = snapshot.hash;
    snapshot.hash = ""; // Temporarily clear for recalculation
    const calculatedHash = this.calculateHash(snapshot);

    if (originalHash !== calculatedHash) {
      throw new Error(
        `Snapshot ${snapshotId} hash mismatch - data may be corrupted (expected: ${originalHash}, got: ${calculatedHash})`
      );
    }

    snapshot.hash = originalHash; // Restore
    snapshot.timestamp = new Date(snapshot.timestamp);

    return snapshot;
  }

  /**
   * LIST ALL SNAPSHOTS
   * 
   * Get all saved snapshots for this project.
   * Skips individual files that fail to parse (logs warning), but throws
   * if the snapshot directory itself cannot be read.
   */
  public listSnapshots(): ExecutionSnapshot[] {
    if (!fs.existsSync(this.snapshotDir)) {
      return [];
    }

    const files = fs.readdirSync(this.snapshotDir).filter((f) => f.endsWith(".json"));
    const snapshots: ExecutionSnapshot[] = [];

    for (const file of files) {
      try {
        const data = fs.readFileSync(path.join(this.snapshotDir, file), "utf-8");
        const snapshot = JSON.parse(data) as ExecutionSnapshot;
        snapshot.timestamp = new Date(snapshot.timestamp);
        snapshots.push(snapshot);
      } catch (error) {
        console.warn(
          `[SnapshotManager] Skipping unreadable snapshot file ${file}: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    }

    return snapshots.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * REPLAY SNAPSHOT
   * 
   * Load a snapshot and prepare for deterministic replay
   * 
   * This allows:
   * - Debug: "Run step 3 again with same context"
   * - Testing: "Verify step 3 produces same output"
   * - Recovery: "Go back to step 2 state"
   */
  public async replaySnapshot(
    snapshotId: string,
    executor: (snapshot: ExecutionSnapshot) => Promise<any>
  ): Promise<{ success: boolean; output: any; deviation?: string }> {
    const snapshot = this.loadSnapshot(snapshotId);

    if (!snapshot) {
      return { success: false, output: null, deviation: "Snapshot not found" };
    }

    try {
      // Execute with exact same context
      const result = await executor(snapshot);

      // Check if result matches original
      if (snapshot.result && result.output !== snapshot.result.output) {
        return {
          success: true,
          output: result,
          deviation: `Output differs from original. Original: ${snapshot.result.output?.substring(0, 100)}... New: ${result.output?.substring(0, 100)}...`,
        };
      }

      return { success: true, output: result };
    } catch (error) {
      return { success: false, output: null, deviation: `Replay error: ${String(error)}` };
    }
  }

  /**
   * UPDATE SNAPSHOT WITH RESULT
   * 
   * After execution completes, update snapshot with result
   */
  public updateSnapshot(
    snapshot: ExecutionSnapshot,
    result: {
      success: boolean;
      output: string;
      tokensUsed: number;
      duration: number;
      error?: string;
    }
  ): ExecutionSnapshot {
    snapshot.result = result;
    snapshot.hash = this.calculateHash(snapshot);
    return snapshot;
  }

  /**
   * DELETE OLD SNAPSHOTS
   * 
   * Keep disk usage reasonable.
   * Keep only last N snapshots per project.
   * @returns Number of snapshots deleted
   * @throws {Error} When the snapshot directory cannot be read
   */
  public cleanupOldSnapshots(keepCount: number = 50): number {
    const snapshots = this.listSnapshots();

    if (snapshots.length <= keepCount) {
      return 0;
    }

    const toDelete = snapshots.slice(keepCount);
    let deleted = 0;
    const errors: string[] = [];

    for (const snapshot of toDelete) {
      const filepath = path.join(this.snapshotDir, `${snapshot.snapshotId}.json`);
      try {
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
          deleted++;
        }
      } catch (error) {
        errors.push(
          `${snapshot.snapshotId}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    if (errors.length > 0) {
      console.warn(
        `[SnapshotManager] Failed to delete ${errors.length} snapshot(s): ${errors.join("; ")}`
      );
    }

    return deleted;
  }

  /**
   * GENERATE SNAPSHOT ID
   * 
   * Format: snap-<timestamp>-<random>
   */
  private generateSnapshotId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `snap-${timestamp}-${random}`;
  }

  /**
   * CALCULATE HASH
   * 
   * For validation - ensure snapshot wasn't modified
   */
  private calculateHash(snapshot: ExecutionSnapshot): string {
    const crypto = require("crypto");

    // Create hashable content (exclude hash itself)
    const content = JSON.stringify({
      snapshotId: snapshot.snapshotId,
      stepId: snapshot.stepId,
      projectState: snapshot.projectState,
      contextSnapshot: snapshot.contextSnapshot,
      modelDecision: snapshot.modelDecision,
      result: snapshot.result,
    });

    return crypto.createHash("sha256").update(content).digest("hex").substring(0, 16);
  }

  /**
   * ENSURE SNAPSHOT DIRECTORY EXISTS
   */
  private ensureSnapshotDir(): void {
    if (!fs.existsSync(this.snapshotDir)) {
      fs.mkdirSync(this.snapshotDir, { recursive: true });
    }
  }
}

/**
 * USAGE EXAMPLE
 * 
 * // Before execution
 * const snapshot = snapshotManager.createSnapshot(
 *   projectState,
 *   stepIndex,
 *   context,
 *   modelDecision
 * );
 * const filepath = snapshotManager.saveSnapshot(snapshot);
 * 
 * // Execute step
 * const result = await executeStep(snapshot);
 * 
 * // Update snapshot with result
 * snapshot = snapshotManager.updateSnapshot(snapshot, result);
 * snapshotManager.saveSnapshot(snapshot);
 * 
 * // Later: Replay for debugging
 * const replayResult = await snapshotManager.replaySnapshot(
 *   snapshotId,
 *   (snap) => executeStep(snap)
 * );
 */
