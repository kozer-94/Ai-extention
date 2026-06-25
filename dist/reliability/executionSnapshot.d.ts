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
import { ProjectMap, ProjectStep, ExecutionRecord } from "../core/context/contextTypes";
/**
 * Complete snapshot of system state before execution
 *
 * Can be replayed to get exact same results
 */
export interface ExecutionSnapshot {
    snapshotId: string;
    timestamp: Date;
    stepIndex: number;
    stepId: number;
    projectState: ProjectMap;
    contextSnapshot: {
        prompt: string;
        protocol: string;
        selectedFiles: string[];
        history: ExecutionRecord[];
        constraints: string[];
    };
    modelDecision: {
        taskType: string;
        selectedProvider: string;
        selectedModel: string;
        maxTokens: number;
        temperature: number;
    };
    environment: {
        timestamp: number;
        nodeVersion: string;
        extensionVersion: string;
        workspaceFolder: string;
    };
    result?: {
        success: boolean;
        output: string;
        tokensUsed: number;
        duration: number;
        error?: string;
    };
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
export declare class SnapshotManager {
    private snapshotDir;
    constructor(workspaceFolder?: string);
    /**
     * CREATE SNAPSHOT
     *
     * Called before each step execution
     * Captures complete state for deterministic replay
     */
    createSnapshot(projectState: ProjectMap, stepIndexOrStep: number | ProjectStep, context?: {
        prompt: string;
        protocol: string;
        selectedFiles: string[];
        history: ExecutionRecord[];
        constraints: string[];
    }, modelDecision?: {
        taskType: string;
        selectedProvider: string;
        selectedModel: string;
        maxTokens: number;
        temperature: number;
    }): ExecutionSnapshot;
    /**
     * SAVE SNAPSHOT
     *
     * Persist snapshot to disk for later replay
     */
    saveSnapshot(snapshot: ExecutionSnapshot): string;
    /**
     * LOAD SNAPSHOT
     *
     * Load a previous snapshot for replay or debugging
     * @returns The snapshot, or null if the file does not exist
     * @throws {Error} When the file exists but cannot be parsed or is corrupted
     */
    loadSnapshot(snapshotId: string): ExecutionSnapshot | null;
    /**
     * LIST ALL SNAPSHOTS
     *
     * Get all saved snapshots for this project.
     * Skips individual files that fail to parse (logs warning), but throws
     * if the snapshot directory itself cannot be read.
     */
    listSnapshots(): ExecutionSnapshot[];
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
    replaySnapshot(snapshotId: string, executor: (snapshot: ExecutionSnapshot) => Promise<any>): Promise<{
        success: boolean;
        output: any;
        deviation?: string;
    }>;
    /**
     * UPDATE SNAPSHOT WITH RESULT
     *
     * After execution completes, update snapshot with result
     */
    updateSnapshot(snapshot: ExecutionSnapshot, result: {
        success: boolean;
        output: string;
        tokensUsed: number;
        duration: number;
        error?: string;
    }): ExecutionSnapshot;
    /**
     * DELETE OLD SNAPSHOTS
     *
     * Keep disk usage reasonable.
     * Keep only last N snapshots per project.
     * @returns Number of snapshots deleted
     * @throws {Error} When the snapshot directory cannot be read
     */
    cleanupOldSnapshots(keepCount?: number): number;
    /**
     * GENERATE SNAPSHOT ID
     *
     * Format: snap-<timestamp>-<random>
     */
    private generateSnapshotId;
    /**
     * CALCULATE HASH
     *
     * For validation - ensure snapshot wasn't modified
     */
    private calculateHash;
    /**
     * ENSURE SNAPSHOT DIRECTORY EXISTS
     */
    private ensureSnapshotDir;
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
//# sourceMappingURL=executionSnapshot.d.ts.map