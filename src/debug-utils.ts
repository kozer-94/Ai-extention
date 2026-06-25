/**
 * Debugging & Monitoring Utilities
 * For development and production monitoring
 */

import { ProjectMap, ExecutionRecord } from "./core/context/contextTypes";
import * as fs from "fs";
import * as path from "path";

/**
 * System Logger
 */
export class SystemLogger {
  private static logFile = path.join(process.cwd(), ".ai-os-state", "debug.log");

  static log(level: string, message: string, data?: any): void {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] [${level}] ${message}`;
    const fullEntry = data ? `${entry}\n${JSON.stringify(data, null, 2)}` : entry;

    console.log(fullEntry);

    try {
      if (fs.existsSync(path.dirname(this.logFile))) {
        fs.appendFileSync(this.logFile, fullEntry + "\n");
      }
    } catch {
      // File logging is best-effort; never crash the caller
    }
  }

  static info(msg: string, data?: any) {
    this.log("INFO", msg, data);
  }

  static warn(msg: string, data?: any) {
    this.log("WARN", msg, data);
  }

  static error(msg: string, data?: any) {
    this.log("ERROR", msg, data);
  }

  static debug(msg: string, data?: any) {
    if (process.env.DEBUG) {
      this.log("DEBUG", msg, data);
    }
  }
}

/**
 * Performance Monitor
 */
export class PerformanceMonitor {
  private metrics: {
    [key: string]: { duration: number; timestamp: number }[];
  } = {};

  start(label: string): () => void {
    const startTime = Date.now();
    return () => {
      const duration = Date.now() - startTime;
      if (!this.metrics[label]) {
        this.metrics[label] = [];
      }
      this.metrics[label].push({ duration, timestamp: Date.now() });
      SystemLogger.debug(`[PERF] ${label}: ${duration}ms`);
    };
  }

  getReport() {
    const report: any = {};
    for (const [label, measurements] of Object.entries(this.metrics)) {
      const durations = measurements.map((m) => m.duration);
      report[label] = {
        count: durations.length,
        min: Math.min(...durations),
        max: Math.max(...durations),
        avg: durations.reduce((a, b) => a + b, 0) / durations.length,
        total: durations.reduce((a, b) => a + b, 0),
      };
    }
    return report;
  }

  print(): void {
    console.table(this.getReport());
  }
}

/**
 * Analytics - Track system health
 */
export class Analytics {
  static analyze(state: ProjectMap) {
    const stats = {
      totalSteps: state.steps.length,
      completedSteps: state.steps.filter((s) => s.status === "done").length,
      failedSteps: state.steps.filter((s) => s.status === "failed").length,
      totalTokensUsed: state.history.reduce((sum, h) => sum + (h.tokensUsed || 0), 0),
      averageTokensPerStep:
        state.history.length > 0
          ? state.history.reduce((sum, h) => sum + (h.tokensUsed || 0), 0) /
            state.history.length
          : 0,
      successRate:
        state.history.length > 0
          ? ((state.history.length - state.steps.filter((s) => s.status === "failed").length) /
              state.history.length) *
            100
          : 0,
      mostUsedModel: this.getMostUsedModel(state.history),
      executionTimeSpan:
        state.history.length > 0
          ? state.history[state.history.length - 1].timestamp - state.history[0].timestamp
          : 0,
    };

    return stats;
  }

  private static getMostUsedModel(history: ExecutionRecord[]): string {
    const counts: { [key: string]: number } = {};
    history.forEach((h) => {
      counts[h.modelUsed] = (counts[h.modelUsed] || 0) + 1;
    });

    let maxModel = "unknown";
    let maxCount = 0;
    for (const [model, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxModel = model;
        maxCount = count;
      }
    }

    return maxModel;
  }

  static print(state: ProjectMap): void {
    const stats = this.analyze(state);
    console.log("\n📊 System Analytics");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━");
    console.table(stats);
  }
}

/**
 * Export utilities
 */
export const DEBUG = {
  logger: SystemLogger,
  perf: new PerformanceMonitor(),
  analytics: Analytics,
};
