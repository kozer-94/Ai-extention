import { ProjectMap, ExecutionResult, ProviderConfig } from "../context/contextTypes";
export declare class ExecutionEngine {
    private providerConfig;
    constructor(providerConfig: ProviderConfig);
    /**
     * Execute single step with STREAMING support
     */
    runStep(state: ProjectMap, onChunk?: (chunk: string) => void): Promise<ExecutionResult>;
    /**
     * Run full plan
     */
    runFullPlan(state: ProjectMap): Promise<ExecutionResult[]>;
    /**
     * Surgical edit
     */
    runSurgicalEdit(state: ProjectMap, task: string): Promise<ExecutionResult>;
}
//# sourceMappingURL=executionEngine.d.ts.map