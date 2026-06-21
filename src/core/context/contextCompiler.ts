/**
 * Context Compiler: Real Context Engineering
 * Builds final prompt with proper scoping and constraints
 */

import { ProjectMap, ExecutionMode, ContextSnapshot } from "../context/contextTypes";
import { ContextSelector } from "./contextSelector";
import * as protocols from "../prompts/protocolRegistry";

export class ContextCompiler {
  /**
   * Compile complete execution prompt with protocol + context
   */
  static compile(state: ProjectMap, mode: ExecutionMode): string {
    const ctx = ContextSelector.build(state);
    const protocol = this.getProtocol(mode);
    const compactHistory = ContextSelector.getCompactHistory(state);

    return `${protocol}

[CURRENT GOAL]
${ctx.goal}

[SCOPE FILES]
${ctx.files.join("\n") || "No files specified"}

[RECENT HISTORY]
${compactHistory || "No history yet"}

[CONSTRAINTS]
${ctx.constraints.join("\n")}

[EXECUTION MODE]
${mode.toUpperCase()}

[STRICT RULES]
- Work ONLY within specified files
- Do NOT analyze full project
- Do NOT modify unlisted files
- Do NOT add features outside scope
- Return ONLY the modified code + brief explanation
`;
  }

  /**
   * Get protocol based on mode
   */
  private static getProtocol(mode: ExecutionMode): string {
    const protocolMap: Record<ExecutionMode, string> = {
      planning: protocols.PLANNING_PROTOCOL,
      execution: protocols.EXECUTION_PROTOCOL,
      surgical: protocols.SURGICAL_PROTOCOL,
      reasoning: protocols.REASONING_PROTOCOL,
    };

    return protocolMap[mode] || protocols.EXECUTION_PROTOCOL;
  }

  /**
   * Estimate token usage (rough)
   */
  static estimateTokens(text: string): number {
    // Rough approximation: 1 token ≈ 4 chars
    return Math.ceil(text.length / 4);
  }
}
