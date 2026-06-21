/**
 * Core Type System for AI OS Context Engine
 * Foundation for state, routing, and execution
 */
export type ExecutionMode = "planning" | "execution" | "surgical" | "reasoning";
export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export interface ProjectStep {
    id: number;
    title: string;
    name?: string;
    description?: string;
    files: string[];
    status: StepStatus;
    mode: ExecutionMode;
    estimatedTokens?: number;
    createdAt: number;
    completedAt?: number;
}
export interface ProjectMap {
    id: string;
    name: string;
    currentStep: number;
    steps: ProjectStep[];
    history: ExecutionRecord[];
    metadata: {
        createdAt: number;
        updatedAt: number;
        version: string;
    };
}
export interface ExecutionRecord {
    stepId: number;
    mode: ExecutionMode;
    timestamp: number;
    result: string;
    modelUsed: string;
    tokensUsed?: number;
}
export interface ContextSnapshot {
    goal: string;
    files: string[];
    history: ExecutionRecord[];
    constraints: string[];
    currentMode: ExecutionMode;
    stepScope: {
        stepId: number;
        title: string;
        fileRestrictions: string[];
    };
}
export interface ExecutionResult {
    success: boolean;
    output: string;
    stepId: number;
    modelUsed: string;
    tokensUsed: number;
    timestamp: number;
    error?: string;
    metadata?: Record<string, unknown>;
}
export type TaskType = "planning" | "execution" | "surgical" | "reasoning" | "coding" | "chat" | "long_context";
export interface ModelRoute {
    provider: "openrouter" | "opencode";
    model: string;
    priority: number;
    maxTokens?: number;
    costPer1kTokens?: number;
}
export interface ProviderConfig {
    provider: "openrouter" | "opencode";
    apiKey?: string;
    baseURL?: string;
    timeout?: number;
}
//# sourceMappingURL=contextTypes.d.ts.map