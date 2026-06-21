/**
 * Context Selector: Intelligence Layer
 * Determines what context to pass to AI based on current state
 */
import { ProjectMap, ContextSnapshot } from "../context/contextTypes";
export declare class ContextSelector {
    /**
     * Build optimized context for current step
     * Returns ONLY relevant information - no bloat
     */
    static build(state: ProjectMap): ContextSnapshot;
    /**
     * Get minimal history for token efficiency
     */
    static getCompactHistory(state: ProjectMap): string;
}
//# sourceMappingURL=contextSelector.d.ts.map