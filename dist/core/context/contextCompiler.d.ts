/**
 * Context Compiler: Real Context Engineering
 * Builds final prompt with proper scoping and constraints
 */
import { ProjectMap, ExecutionMode } from "../context/contextTypes";
export declare class ContextCompiler {
    /**
     * Compile complete execution prompt with protocol + context
     */
    static compile(state: ProjectMap, mode: ExecutionMode): string;
    /**
     * Get protocol based on mode
     */
    private static getProtocol;
    /**
     * Estimate token usage (rough)
     */
    static estimateTokens(text: string): number;
}
//# sourceMappingURL=contextCompiler.d.ts.map