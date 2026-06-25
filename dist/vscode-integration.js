"use strict";
/**
 * VS Code Extension Integration
 * How to wire the AI OS Engine into VS Code commands and UI
 *
 * UPDATED: Now includes RuntimeLoop + ControlPlane (The Heartbeat)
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
exports.AIExtensionController = void 0;
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const orchestrator_1 = require("./orchestration/orchestrator");
const runtime_1 = require("./runtime");
/**
 * Extension controller - manages VS Code commands and state
 *
 * This now includes the Heartbeat:
 * - RuntimeLoop: continuous execution
 * - ControlPlane: live UI for monitoring & control
 */
class AIExtensionController {
    constructor(context) {
        this.runtime = null;
        this.controlPlane = null;
        this.outputChannel = vscode.window.createOutputChannel("AI OS Engine");
        this.statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBar.text = "$(robot) AI OS: Ready";
        this.statusBar.show();
        // Initialize orchestrator with config from workspace settings
        const config = this.loadConfig();
        this.orchestrator = new orchestrator_1.Orchestrator(config);
        this.registerCommands(context);
    }
    /**
     * Register all VS Code commands
     */
    registerCommands(context) {
        // Initialize project
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.initializeProject", () => this.handleInitializeProject()));
        // Execute current step
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.executeStep", () => this.handleExecuteStep()));
        // Execute full plan with RuntimeLoop (THE HEARTBEAT)
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.executePlan", () => this.handleExecutePlanWithRuntime()));
        // Open Control Plane (live UI)
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.openControlPlane", () => this.handleOpenControlPlane()));
        // Surgical edit
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.surgicalEdit", () => this.handleSurgicalEdit()));
        // Show status
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.showStatus", () => this.handleShowStatus()));
        // Reset project
        context.subscriptions.push(vscode.commands.registerCommand("ai-os.reset", () => this.handleReset()));
    }
    /**
     * Command: Initialize project
     */
    async handleInitializeProject() {
        const projectName = await vscode.window.showInputBox({
            prompt: "Project name",
            placeHolder: "My AI Project",
        });
        if (!projectName)
            return;
        try {
            const state = this.orchestrator.initializeProject(projectName, [
                {
                    title: "Step 1: Planning",
                    files: [],
                    mode: "planning",
                },
            ]);
            this.log(`✅ Project initialized: ${state.name}`);
            this.updateStatusBar(`Ready: ${projectName} (${state.steps.length} steps)`);
        }
        catch (error) {
            this.error(`Failed to initialize project: ${error}`);
        }
    }
    /**
     * Command: Execute single step
     */
    async handleExecuteStep() {
        const info = this.orchestrator.getCurrentStep();
        if (!info.step) {
            vscode.window.showInformationMessage("All steps completed!");
            return;
        }
        try {
            this.updateStatusBar("⏳ Executing...");
            this.log(`Executing: ${info.step.title}`);
            const result = await this.orchestrator.executeStep();
            if (result.success) {
                this.log(`✅ Step ${result.stepId} completed`);
                this.log(`Model: ${result.modelUsed} | Tokens: ${result.tokensUsed}`);
                this.updateStatusBar(`Done: ${info.progress.currentStep}/${info.progress.totalSteps}`);
            }
            else {
                this.error(`Step ${result.stepId} failed: ${result.output}`);
            }
        }
        catch (error) {
            this.error(`Execution error: ${error}`);
        }
    }
    /**
     * Command: Execute full plan with RuntimeLoop (THE HEARTBEAT)
     *
     * This is where the system comes ALIVE:
     * - Creates RuntimeLoop (continuous execution)
     * - Opens ControlPlane (live UI)
     * - Starts the heartbeat
     * - System runs continuously with real-time updates
     */
    async handleExecutePlanWithRuntime() {
        const info = this.orchestrator.getCurrentStep();
        const confirm = await vscode.window.showWarningMessage(`Execute all remaining ${info.progress.totalSteps - info.progress.currentStep + 1} steps with live monitoring?`, "Yes", "No");
        if (confirm !== "Yes")
            return;
        try {
            // Create RuntimeLoop (the heartbeat)
            this.runtime = new runtime_1.RuntimeLoop(this.orchestrator, {
                maxRetries: 3,
                streamingEnabled: true,
                autoResumeOnFailure: true,
            });
            // Create ControlPlane UI
            const context = vscode.window; // Get VS Code context
            this.controlPlane = new runtime_1.ControlPlane(context, this.runtime);
            // Open the live control panel
            await this.controlPlane.open();
            // START THE HEARTBEAT
            await this.runtime.start();
            this.updateStatusBar("🫀 Heartbeat active...");
            this.log("🫀 RuntimeLoop started - System is ALIVE");
        }
        catch (error) {
            this.error(`Runtime execution failed: ${error}`);
        }
    }
    /**
     * Command: Open Control Plane (live monitoring)
     *
     * Opens the UI if runtime is active, or starts new runtime
     */
    async handleOpenControlPlane() {
        if (!this.runtime) {
            await this.handleExecutePlanWithRuntime();
            return;
        }
        if (this.controlPlane) {
            await this.controlPlane.open();
        }
    }
    /**
     * Command: Surgical edit
     */
    async handleSurgicalEdit() {
        const task = await vscode.window.showInputBox({
            prompt: "What do you want to edit?",
            placeHolder: "Fix the onClick handler in Button.tsx",
        });
        if (!task)
            return;
        try {
            this.updateStatusBar("🔪 Surgical edit...");
            const result = await this.orchestrator.surgicalEdit(task);
            if (result.success) {
                this.log("✅ Surgical edit applied:");
                this.log(result.output);
                this.updateStatusBar("Ready");
            }
            else {
                this.error(`Surgical edit failed: ${result.output}`);
            }
        }
        catch (error) {
            this.error(`Surgical edit error: ${error}`);
        }
    }
    /**
     * Command: Show status
     */
    async handleShowStatus() {
        const info = this.orchestrator.getCurrentStep();
        const state = this.orchestrator.getState();
        const message = `
📊 AI OS Status
━━━━━━━━━━━━━━━━━━━━━━━━
Project: ${state.name}
Progress: ${info.progress.currentStep}/${info.progress.totalSteps} (${info.progress.percentComplete}%)
Current Step: ${info.step?.title || "Complete"}
Total Executions: ${state.history.length}
    `.trim();
        this.log(message);
        vscode.window.showInformationMessage(message);
    }
    /**
     * Command: Reset
     */
    async handleReset() {
        const confirm = await vscode.window.showWarningMessage("Reset all progress? This cannot be undone.", "Yes", "No");
        if (confirm !== "Yes")
            return;
        this.orchestrator.reset();
        this.log("✅ Project reset");
        this.updateStatusBar("Ready");
    }
    /**
     * Load VS Code settings
     */
    loadConfig() {
        const config = vscode.workspace.getConfiguration("ai-os");
        const providerConfig = {
            provider: config.get("provider") || "openrouter",
            apiKey: config.get("apiKey") ||
                process.env.OPENROUTER_API_KEY ||
                process.env.GITHUB_TOKEN,
        };
        if (!providerConfig.apiKey) {
            vscode.window.showWarningMessage("AI OS: No API key configured. Set ai-os.apiKey in settings or OPENROUTER_API_KEY environment variable.");
        }
        return providerConfig;
    }
    /**
     * Update status bar
     */
    updateStatusBar(text) {
        this.statusBar.text = `$(robot) ${text}`;
    }
    /**
     * Log to output channel
     */
    log(message) {
        this.outputChannel.appendLine(`[${new Date().toLocaleTimeString()}] ${message}`);
    }
    /**
     * Log error
     */
    error(message) {
        this.outputChannel.appendLine(`[ERROR] ${message}`);
        vscode.window.showErrorMessage(message);
    }
    /**
     * Dispose resources
     */
    dispose() {
        this.statusBar.dispose();
        this.outputChannel.dispose();
    }
}
exports.AIExtensionController = AIExtensionController;
/**
 * Activation function - called when extension starts
 */
function activate(context) {
    try {
        console.log("AI OS Engine activating...");
        const controller = new AIExtensionController(context);
        context.subscriptions.push(controller);
        console.log("AI OS Engine active!");
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`AI OS Engine activation failed: ${message}`);
        vscode.window.showErrorMessage(`AI OS Engine failed to activate: ${message}`);
    }
}
/**
 * Deactivation function - called when extension stops
 */
function deactivate() {
    console.log("AI OS Engine deactivated");
}
//# sourceMappingURL=vscode-integration.js.map