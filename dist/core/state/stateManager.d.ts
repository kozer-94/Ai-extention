/**
 * State Manager: Long-term memory of the AI OS
 * Persistent storage and state mutations
 */
import { ProjectMap, StepStatus, ExecutionRecord } from "../context/contextTypes";
export declare class StateManager {
    private static readonly STATE_DIR;
    private static readonly PROJECT_MAP_FILE;
    /**
     * Initialize state directory
     */
    static initialize(): void;
    /**
     * Load entire project state
     * @throws {StateLoadError} When state file exists but cannot be parsed (corruption)
     */
    static load(): ProjectMap;
    /**
     * Save state to disk
     * @throws {Error} When state cannot be written (permissions, disk full)
     */
    static save(state: ProjectMap): void;
    /**
     * Update step status
     */
    static updateStepStatus(stepId: number, status: StepStatus, state: ProjectMap): void;
    /**
     * Add execution record
     */
    static recordExecution(record: ExecutionRecord, state: ProjectMap): void;
    /**
     * Advance to next step
     */
    static nextStep(state: ProjectMap): void;
    /**
     * Create empty project map
     */
    private static createEmpty;
    /**
     * Clear all state (be careful!)
     */
    static reset(): void;
}
//# sourceMappingURL=stateManager.d.ts.map