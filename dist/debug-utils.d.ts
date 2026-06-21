/**
 * Debugging & Monitoring Utilities
 * For development and production monitoring
 */
import { ProjectMap } from "./core/context/contextTypes";
/**
 * System Logger
 */
export declare class SystemLogger {
    private static logFile;
    static log(level: string, message: string, data?: any): void;
    static info(msg: string, data?: any): void;
    static warn(msg: string, data?: any): void;
    static error(msg: string, data?: any): void;
    static debug(msg: string, data?: any): void;
}
/**
 * Performance Monitor
 */
export declare class PerformanceMonitor {
    private metrics;
    start(label: string): () => void;
    getReport(): any;
    print(): void;
}
/**
 * Analytics - Track system health
 */
export declare class Analytics {
    static analyze(state: ProjectMap): {
        totalSteps: number;
        completedSteps: number;
        failedSteps: number;
        totalTokensUsed: number;
        averageTokensPerStep: number;
        successRate: number;
        mostUsedModel: string;
        executionTimeSpan: number;
    };
    private static getMostUsedModel;
    static print(state: ProjectMap): void;
}
/**
 * Export utilities
 */
export declare const DEBUG: {
    logger: typeof SystemLogger;
    perf: PerformanceMonitor;
    analytics: typeof Analytics;
};
//# sourceMappingURL=debug-utils.d.ts.map