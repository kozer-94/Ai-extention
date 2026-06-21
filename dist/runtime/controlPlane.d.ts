/**
 * CONTROL PLANE - Live VS Code UI for Runtime Control
 *
 * This is the "Tower" that:
 * - Shows what's happening in real-time
 * - Allows user to control execution (pause/resume/skip)
 * - Streams live output
 * - Shows metrics and status
 *
 * Architecture:
 *   RuntimeLoop (events) → ControlPlane (UI updates) → VS Code WebView
 */
import * as vscode from "vscode";
import { RuntimeLoop } from "./runtimeLoop";
/**
 * ControlPlane - Live debugging and monitoring panel
 */
export declare class ControlPlane {
    private context;
    private panel;
    private runtime;
    private outputBuffer;
    private maxBufferSize;
    constructor(context: vscode.ExtensionContext, runtime: RuntimeLoop);
    /**
     * OPEN THE CONTROL PANEL
     *
     * Creates or shows the WebView panel where user sees:
     * - Live execution output
     * - Progress bar
     * - Current step
     * - Control buttons
     * - Metrics
     */
    open(): Promise<void>;
    /**
     * ATTACH RUNTIME LISTENERS
     *
     * When runtime emits events, update UI in real-time
     */
    private attachRuntimeListeners;
    /**
     * APPEND OUTPUT (real-time streaming)
     */
    private appendOutput;
    /**
     * UPDATE PROGRESS BAR
     */
    private updateProgress;
    /**
     * UPDATE STATUS MESSAGE
     */
    private updateStatus;
    /**
     * UPDATE CONTROL BUTTONS
     */
    private updateControlButtons;
    /**
     * HANDLE MESSAGES FROM WEBVIEW
     *
     * User clicks buttons → WebView sends message → Control plane executes
     */
    private handleWebViewMessage;
    /**
     * GENERATE HTML CONTENT FOR WEBVIEW
     *
     * This is the live UI the user sees
     */
    private getHtmlContent;
}
/**
 * INTEGRATION WITH VSCODE EXTENSION
 *
 * In vscode-integration.ts:
 *
 * const controlPlane = new ControlPlane(context, runtime);
 * await controlPlane.open();
 *
 * User sees:
 * - Live execution with streaming output
 * - Real-time progress bar
 * - Pause/Resume/Skip/Retry buttons
 * - Status and metrics
 * - Can interact with execution live
 */
//# sourceMappingURL=controlPlane.d.ts.map