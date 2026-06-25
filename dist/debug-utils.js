"use strict";
/**
 * Debugging & Monitoring Utilities
 * For development and production monitoring
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEBUG = exports.Analytics = exports.PerformanceMonitor = exports.SystemLogger = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * System Logger
 */
class SystemLogger {
    static log(level, message, data) {
        const timestamp = new Date().toISOString();
        const entry = `[${timestamp}] [${level}] ${message}`;
        const fullEntry = data ? `${entry}\n${JSON.stringify(data, null, 2)}` : entry;
        console.log(fullEntry);
        try {
            if (fs.existsSync(path.dirname(this.logFile))) {
                fs.appendFileSync(this.logFile, fullEntry + "\n");
            }
        }
        catch {
            // File logging is best-effort; never crash the caller
        }
    }
    static info(msg, data) {
        this.log("INFO", msg, data);
    }
    static warn(msg, data) {
        this.log("WARN", msg, data);
    }
    static error(msg, data) {
        this.log("ERROR", msg, data);
    }
    static debug(msg, data) {
        if (process.env.DEBUG) {
            this.log("DEBUG", msg, data);
        }
    }
}
exports.SystemLogger = SystemLogger;
SystemLogger.logFile = path.join(process.cwd(), ".ai-os-state", "debug.log");
/**
 * Performance Monitor
 */
class PerformanceMonitor {
    constructor() {
        this.metrics = {};
    }
    start(label) {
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
        const report = {};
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
    print() {
        console.table(this.getReport());
    }
}
exports.PerformanceMonitor = PerformanceMonitor;
/**
 * Analytics - Track system health
 */
class Analytics {
    static analyze(state) {
        const stats = {
            totalSteps: state.steps.length,
            completedSteps: state.steps.filter((s) => s.status === "done").length,
            failedSteps: state.steps.filter((s) => s.status === "failed").length,
            totalTokensUsed: state.history.reduce((sum, h) => sum + (h.tokensUsed || 0), 0),
            averageTokensPerStep: state.history.length > 0
                ? state.history.reduce((sum, h) => sum + (h.tokensUsed || 0), 0) /
                    state.history.length
                : 0,
            successRate: state.history.length > 0
                ? ((state.history.length - state.steps.filter((s) => s.status === "failed").length) /
                    state.history.length) *
                    100
                : 0,
            mostUsedModel: this.getMostUsedModel(state.history),
            executionTimeSpan: state.history.length > 0
                ? state.history[state.history.length - 1].timestamp - state.history[0].timestamp
                : 0,
        };
        return stats;
    }
    static getMostUsedModel(history) {
        const counts = {};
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
    static print(state) {
        const stats = this.analyze(state);
        console.log("\n📊 System Analytics");
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━");
        console.table(stats);
    }
}
exports.Analytics = Analytics;
/**
 * Export utilities
 */
exports.DEBUG = {
    logger: SystemLogger,
    perf: new PerformanceMonitor(),
    analytics: Analytics,
};
//# sourceMappingURL=debug-utils.js.map