/**
 * VS Code Extension Integration
 * How to wire the AI OS Engine into VS Code commands and UI
 *
 * UPDATED: Now includes RuntimeLoop + ControlPlane (The Heartbeat)
 */
import * as vscode from "vscode";
/**
 * Extension controller - manages VS Code commands and state
 *
 * This now includes the Heartbeat:
 * - RuntimeLoop: continuous execution
 * - ControlPlane: live UI for monitoring & control
 */
export declare class AIExtensionController {
    private orchestrator;
    private statusBar;
    private outputChannel;
    private runtime;
    private controlPlane;
    constructor(context: vscode.ExtensionContext);
    /**
     * Register all VS Code commands
     */
    private registerCommands;
    /**
     * Command: Initialize project
     */
    private handleInitializeProject;
    /**
     * Command: Execute single step
     */
    private handleExecuteStep;
    /**
     * Command: Execute full plan with RuntimeLoop (THE HEARTBEAT)
     *
     * This is where the system comes ALIVE:
     * - Creates RuntimeLoop (continuous execution)
     * - Opens ControlPlane (live UI)
     * - Starts the heartbeat
     * - System runs continuously with real-time updates
     */
    private handleExecutePlanWithRuntime;
    /**
     * Command: Open Control Plane (live monitoring)
     *
     * Opens the UI if runtime is active, or starts new runtime
     */
    private handleOpenControlPlane;
    /**
     * Command: Surgical edit
     */
    private handleSurgicalEdit;
    /**
     * Command: Show status
     */
    private handleShowStatus;
    /**
     * Command: Reset
     */
    private handleReset;
    /**
     * Load VS Code settings
     */
    private loadConfig;
    /**
     * Update status bar
     */
    private updateStatusBar;
    /**
     * Log to output channel
     */
    private log;
    /**
     * Log error
     */
    private error;
    /**
     * Dispose resources
     */
    dispose(): void;
}
/**
 * Activation function - called when extension starts
 */
export declare function activate(context: vscode.ExtensionContext): void;
/**
 * Deactivation function - called when extension stops
 */
export declare function deactivate(): void;
//# sourceMappingURL=vscode-integration.d.ts.map