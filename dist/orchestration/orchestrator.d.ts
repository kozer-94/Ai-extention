import { ProjectMap, ProjectStep, ProviderConfig } from "../core/context/contextTypes";
export declare class Orchestrator {
    private executionEngine;
    private state;
    constructor(providerConfig: ProviderConfig);
    initializeProject(projectName: string, steps: Omit<ProjectStep, "id" | "status" | "createdAt" | "completedAt">[]): ProjectMap;
    getState(): ProjectMap;
    setState(newState: ProjectMap): void;
    executeStep(onChunk?: (chunk: string) => void): Promise<import("../core/context/contextTypes").ExecutionResult>;
    executePlan(): Promise<import("../core/context/contextTypes").ExecutionResult[]>;
    surgicalEdit(task: string): Promise<import("../core/context/contextTypes").ExecutionResult>;
    getCurrentStep(): {
        step: ProjectStep;
        progress: {
            currentStep: number;
            totalSteps: number;
            percentComplete: number;
        };
    };
    getHistory(limit?: number): import("../core/context/contextTypes").ExecutionRecord[];
    reset(): ProjectMap;
    skipToStep(stepIndex: number): ProjectMap;
    markStepDone(stepIndex: number): ProjectMap;
}
//# sourceMappingURL=orchestrator.d.ts.map