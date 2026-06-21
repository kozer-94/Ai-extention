"use strict";
/**
 * Context Selector: Intelligence Layer
 * Determines what context to pass to AI based on current state
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextSelector = void 0;
class ContextSelector {
    /**
     * Build optimized context for current step
     * Returns ONLY relevant information - no bloat
     */
    static build(state) {
        const step = state.steps[state.currentStep];
        if (!step) {
            return {
                goal: "Project complete",
                files: [],
                history: [],
                constraints: [],
                currentMode: "execution",
                stepScope: {
                    stepId: -1,
                    title: "Complete",
                    fileRestrictions: [],
                },
            };
        }
        // Get last 5 execution records for context
        const relevantHistory = state.history.slice(-5);
        return {
            goal: step.title,
            files: step.files,
            history: relevantHistory,
            constraints: [
                "No feature creep - scope locked to step",
                "Modify ONLY explicitly listed files",
                "Follow step execution strictly",
                "No cross-module changes without approval",
                "Preserve existing behavior unless instructed",
            ],
            currentMode: step.mode,
            stepScope: {
                stepId: step.id,
                title: step.title,
                fileRestrictions: step.files,
            },
        };
    }
    /**
     * Get minimal history for token efficiency
     */
    static getCompactHistory(state) {
        return state.history
            .slice(-3)
            .map((r) => `Step ${r.stepId}: ${r.result.substring(0, 50)}...`)
            .join("\n");
    }
}
exports.ContextSelector = ContextSelector;
//# sourceMappingURL=contextSelector.js.map