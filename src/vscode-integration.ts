/**
 * VS Code Extension Integration
 * How to wire the AI OS Engine into VS Code commands and UI
 * 
 * UPDATED: Now includes RuntimeLoop + ControlPlane (The Heartbeat)
 */

import * as vscode from "vscode";
import { Orchestrator } from "./orchestration/orchestrator";
import { ProviderConfig } from "./core/context/contextTypes";
import { RuntimeLoop, ControlPlane } from "./runtime";

/**
 * Extension controller - manages VS Code commands and state
 * 
 * This now includes the Heartbeat:
 * - RuntimeLoop: continuous execution
 * - ControlPlane: live UI for monitoring & control
 */
export class AIExtensionController {
  private orchestrator: Orchestrator;
  private statusBar: vscode.StatusBarItem;
  private outputChannel: vscode.OutputChannel;
  private runtime: RuntimeLoop | null = null;
  private controlPlane: ControlPlane | null = null;

  constructor(context: vscode.ExtensionContext) {
    this.outputChannel = vscode.window.createOutputChannel("AI OS Engine");
    this.statusBar = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBar.text = "$(robot) AI OS: Ready";
    this.statusBar.show();

    // Initialize orchestrator with config from workspace settings
    const config = this.loadConfig();
    this.orchestrator = new Orchestrator(config);

    this.registerCommands(context);
  }

  /**
   * Register all VS Code commands
   */
  private registerCommands(context: vscode.ExtensionContext): void {
    // Initialize project
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.initializeProject", () =>
        this.handleInitializeProject()
      )
    );

    // Execute current step
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.executeStep", () =>
        this.handleExecuteStep()
      )
    );

    // Execute full plan with RuntimeLoop (THE HEARTBEAT)
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.executePlan", () =>
        this.handleExecutePlanWithRuntime()
      )
    );

    // Open Control Plane (live UI)
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.openControlPlane", () =>
        this.handleOpenControlPlane()
      )
    );

    // Surgical edit
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.surgicalEdit", () =>
        this.handleSurgicalEdit()
      )
    );

    // Show status
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.showStatus", () =>
        this.handleShowStatus()
      )
    );

    // Reset project
    context.subscriptions.push(
      vscode.commands.registerCommand("ai-os.reset", () =>
        this.handleReset()
      )
    );
  }

  /**
   * Command: Initialize project
   */
  private async handleInitializeProject(): Promise<void> {
    const projectName = await vscode.window.showInputBox({
      prompt: "Project name",
      placeHolder: "My AI Project",
    });

    if (!projectName) return;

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
    } catch (error) {
      this.error(`Failed to initialize project: ${error}`);
    }
  }

  /**
   * Command: Execute single step
   */
  private async handleExecuteStep(): Promise<void> {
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
        this.updateStatusBar(
          `Done: ${info.progress.currentStep}/${info.progress.totalSteps}`
        );
      } else {
        this.error(`Step ${result.stepId} failed: ${result.output}`);
      }
    } catch (error) {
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
  private async handleExecutePlanWithRuntime(): Promise<void> {
    const info = this.orchestrator.getCurrentStep();

    const confirm = await vscode.window.showWarningMessage(
      `Execute all remaining ${
        info.progress.totalSteps - info.progress.currentStep + 1
      } steps with live monitoring?`,
      "Yes",
      "No"
    );

    if (confirm !== "Yes") return;

    try {
      // Create RuntimeLoop (the heartbeat)
      this.runtime = new RuntimeLoop(this.orchestrator, {
        maxRetries: 3,
        streamingEnabled: true,
        autoResumeOnFailure: true,
      });

      // Create ControlPlane UI
      const context = vscode.window as any; // Get VS Code context
      this.controlPlane = new ControlPlane(context, this.runtime);

      // Open the live control panel
      await this.controlPlane.open();

      // START THE HEARTBEAT
      await this.runtime.start();

      this.updateStatusBar("🫀 Heartbeat active...");
      this.log("🫀 RuntimeLoop started - System is ALIVE");
    } catch (error) {
      this.error(`Runtime execution failed: ${error}`);
    }
  }

  /**
   * Command: Open Control Plane (live monitoring)
   * 
   * Opens the UI if runtime is active, or starts new runtime
   */
  private async handleOpenControlPlane(): Promise<void> {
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
  private async handleSurgicalEdit(): Promise<void> {
    const task = await vscode.window.showInputBox({
      prompt: "What do you want to edit?",
      placeHolder: "Fix the onClick handler in Button.tsx",
    });

    if (!task) return;

    try {
      this.updateStatusBar("🔪 Surgical edit...");
      const result = await this.orchestrator.surgicalEdit(task);

      if (result.success) {
        this.log("✅ Surgical edit applied:");
        this.log(result.output);
        this.updateStatusBar("Ready");
      } else {
        this.error(`Surgical edit failed: ${result.output}`);
      }
    } catch (error) {
      this.error(`Surgical edit error: ${error}`);
    }
  }

  /**
   * Command: Show status
   */
  private async handleShowStatus(): Promise<void> {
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
  private async handleReset(): Promise<void> {
    const confirm = await vscode.window.showWarningMessage(
      "Reset all progress? This cannot be undone.",
      "Yes",
      "No"
    );

    if (confirm !== "Yes") return;

    this.orchestrator.reset();
    this.log("✅ Project reset");
    this.updateStatusBar("Ready");
  }

  /**
   * Load VS Code settings
   */
  private loadConfig(): ProviderConfig {
    const config = vscode.workspace.getConfiguration("ai-os");

    const providerConfig: ProviderConfig = {
      provider:
        (config.get("provider") as any) || "openrouter",
      apiKey:
        config.get("apiKey") ||
        process.env.OPENROUTER_API_KEY ||
        process.env.GITHUB_TOKEN,
    };

    if (!providerConfig.apiKey) {
      vscode.window.showWarningMessage(
        "AI OS: No API key configured. Set ai-os.apiKey in settings or OPENROUTER_API_KEY environment variable."
      );
    }

    return providerConfig;
  }

  /**
   * Update status bar
   */
  private updateStatusBar(text: string): void {
    this.statusBar.text = `$(robot) ${text}`;
  }

  /**
   * Log to output channel
   */
  private log(message: string): void {
    this.outputChannel.appendLine(`[${new Date().toLocaleTimeString()}] ${message}`);
  }

  /**
   * Log error
   */
  private error(message: string): void {
    this.outputChannel.appendLine(`[ERROR] ${message}`);
    vscode.window.showErrorMessage(message);
  }

  /**
   * Dispose resources
   */
  dispose(): void {
    this.statusBar.dispose();
    this.outputChannel.dispose();
  }
}

/**
 * Activation function - called when extension starts
 */
export function activate(context: vscode.ExtensionContext) {
  try {
    console.log("AI OS Engine activating...");

    const controller = new AIExtensionController(context);
    context.subscriptions.push(controller);

    console.log("AI OS Engine active!");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`AI OS Engine activation failed: ${message}`);
    vscode.window.showErrorMessage(
      `AI OS Engine failed to activate: ${message}`
    );
  }
}

/**
 * Deactivation function - called when extension stops
 */
export function deactivate() {
  console.log("AI OS Engine deactivated");
}
