/**
 * Model Router: Smart AI Model Selection
 * Routes tasks to optimal models based on type, cost, speed
 */
import { TaskType, ModelRoute } from "../context/contextTypes";
export declare class ModelRouter {
    /**
     * Route task to best available model
     */
    static route(taskType: TaskType): ModelRoute;
    /**
     * Get all alternatives for a task
     */
    static getAlternatives(taskType: TaskType): ModelRoute[];
}
/**
 * Task Classifier: Automatically detect task type from prompt
 */
export declare class TaskClassifier {
    static classify(prompt: string): TaskType;
}
/**
 * Routing Engine: Single entry point for routing decisions
 */
export declare class RoutingEngine {
    static resolve(prompt: string): {
        taskType: TaskType;
        provider: "openrouter" | "opencode";
        model: string;
        maxTokens: number | undefined;
    };
}
//# sourceMappingURL=modelRouter.d.ts.map