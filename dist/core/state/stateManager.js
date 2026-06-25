"use strict";
/**
 * State Manager: Long-term memory of the AI OS
 * Persistent storage and state mutations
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
exports.StateManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class StateManager {
    /**
     * Initialize state directory
     */
    static initialize() {
        if (!fs.existsSync(this.STATE_DIR)) {
            fs.mkdirSync(this.STATE_DIR, { recursive: true });
        }
    }
    /**
     * Load entire project state
     * @throws {StateLoadError} When state file exists but cannot be parsed (corruption)
     */
    static load() {
        this.initialize();
        const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);
        if (!fs.existsSync(filePath)) {
            return this.createEmpty();
        }
        try {
            const data = fs.readFileSync(filePath, "utf-8");
            return JSON.parse(data);
        }
        catch (error) {
            const wrappedError = new Error(`Failed to load state from ${filePath}: ${error instanceof Error ? error.message : String(error)}. The state file may be corrupted.`);
            wrappedError.code = "STATE_LOAD_ERROR";
            wrappedError.filePath = filePath;
            throw wrappedError;
        }
    }
    /**
     * Save state to disk
     * @throws {Error} When state cannot be written (permissions, disk full)
     */
    static save(state) {
        this.initialize();
        const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);
        try {
            fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
        }
        catch (error) {
            throw new Error(`Failed to save state to ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Update step status
     */
    static updateStepStatus(stepId, status, state) {
        state.steps = state.steps.map((s) => s.id === stepId
            ? {
                ...s,
                status,
                completedAt: status === "done" ? Date.now() : s.completedAt,
            }
            : s);
        state.metadata.updatedAt = Date.now();
        this.save(state);
    }
    /**
     * Add execution record
     */
    static recordExecution(record, state) {
        state.history.push(record);
        state.metadata.updatedAt = Date.now();
        this.save(state);
    }
    /**
     * Advance to next step
     */
    static nextStep(state) {
        if (state.currentStep < state.steps.length - 1) {
            state.currentStep++;
        }
        state.metadata.updatedAt = Date.now();
        this.save(state);
    }
    /**
     * Create empty project map
     */
    static createEmpty() {
        const now = Date.now();
        return {
            id: `ai-os-${now}`,
            name: "Untitled Project",
            currentStep: 0,
            steps: [],
            history: [],
            metadata: {
                createdAt: now,
                updatedAt: now,
                version: "1.0.0",
            },
        };
    }
    /**
     * Clear all state (be careful!)
     */
    static reset() {
        const filePath = path.join(this.STATE_DIR, this.PROJECT_MAP_FILE);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }
}
exports.StateManager = StateManager;
StateManager.STATE_DIR = path.join(process.cwd(), ".ai-os-state");
StateManager.PROJECT_MAP_FILE = "PROJECT_MAP.json";
//# sourceMappingURL=stateManager.js.map