"use strict";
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
exports.ControlPlane = void 0;
const vscode = __importStar(require("vscode"));
const debug_utils_1 = require("../debug-utils");
/**
 * ControlPlane - Live debugging and monitoring panel
 */
class ControlPlane {
    constructor(context, runtime) {
        this.context = context;
        this.panel = null;
        this.outputBuffer = [];
        this.maxBufferSize = 10000; // Max lines in output
        this.runtime = runtime;
    }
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
    async open() {
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.Two);
            return;
        }
        this.panel = vscode.window.createWebviewPanel("ai-os-control-plane", "AI OS Control Plane", vscode.ViewColumn.Two, {
            enableScripts: true,
            retainContextWhenHidden: true,
        });
        this.panel.onDidDispose(() => {
            this.panel = null;
        });
        // Set initial HTML
        this.panel.webview.html = this.getHtmlContent();
        // Listen for messages from WebView
        this.panel.webview.onDidReceiveMessage((message) => this.handleWebViewMessage(message));
        // Attach runtime event listeners
        this.attachRuntimeListeners();
        debug_utils_1.SystemLogger.info("🖥️ Control Plane opened");
    }
    /**
     * ATTACH RUNTIME LISTENERS
     *
     * When runtime emits events, update UI in real-time
     */
    attachRuntimeListeners() {
        // Step execution events
        this.runtime.on("step-executing", (event) => {
            this.appendOutput(event.chunk);
            this.updateProgress();
        });
        this.runtime.on("step-starting", (event) => {
            this.appendOutput(`\n🚀 Step: ${event.title}\n`);
            this.updateStatus(`Running: ${event.title}`, "running");
        });
        this.runtime.on("step-completed", (event) => {
            this.appendOutput(`✅ Completed in ${event.duration}ms (${event.tokensUsed} tokens)\n`);
            this.updateProgress();
        });
        this.runtime.on("step-failed", (event) => {
            this.appendOutput(`❌ Failed: ${event.error}${event.willRetry ? " - Retrying..." : " - Max retries exceeded"}\n`);
            this.updateStatus(event.willRetry ? "Retrying..." : "Failed - Max retries", "error");
        });
        this.runtime.on("project-completed", (event) => {
            const minutes = Math.floor(event.totalTime / 60000);
            const seconds = Math.floor((event.totalTime % 60000) / 1000);
            this.appendOutput(`\n🎉 Project completed!\nTime: ${minutes}m ${seconds}s\nSuccess rate: ${event.successRate.toFixed(1)}%\n`);
            this.updateStatus("Completed!", "success");
            this.updateControlButtons("completed");
        });
        this.runtime.on("paused", (event) => {
            this.appendOutput(`\n⏸️ Paused: ${event.reason}\n`);
            this.updateStatus("Paused", "paused");
            this.updateControlButtons("paused");
        });
        this.runtime.on("resumed", (event) => {
            this.appendOutput(`\n▶️ Resumed: ${event.reason}\n`);
            this.updateStatus("Running", "running");
            this.updateControlButtons("running");
        });
        this.runtime.on("error", (event) => {
            this.appendOutput(`\n⚠️ Error: ${event.message}\n`);
            this.updateStatus(`Error: ${event.message}`, "error");
        });
        this.runtime.on("status-update", (event) => {
            this.appendOutput(`ℹ️ ${event.message}\n`);
        });
    }
    /**
     * APPEND OUTPUT (real-time streaming)
     */
    appendOutput(text) {
        this.outputBuffer.push(text);
        // Keep buffer bounded
        if (this.outputBuffer.length > this.maxBufferSize) {
            this.outputBuffer = this.outputBuffer.slice(-this.maxBufferSize);
        }
        if (this.panel) {
            this.panel.webview.postMessage({
                type: "append-output",
                text,
            });
        }
    }
    /**
     * UPDATE PROGRESS BAR
     */
    updateProgress() {
        const status = this.runtime.getStatus();
        if (this.panel) {
            this.panel.webview.postMessage({
                type: "update-progress",
                progress: status.progress,
                currentStep: status.currentStep,
                successRate: status.successRate,
            });
        }
    }
    /**
     * UPDATE STATUS MESSAGE
     */
    updateStatus(message, state) {
        if (this.panel) {
            this.panel.webview.postMessage({
                type: "update-status",
                message,
                state,
            });
        }
    }
    /**
     * UPDATE CONTROL BUTTONS
     */
    updateControlButtons(state) {
        if (this.panel) {
            this.panel.webview.postMessage({
                type: "update-buttons",
                state,
            });
        }
    }
    /**
     * HANDLE MESSAGES FROM WEBVIEW
     *
     * User clicks buttons → WebView sends message → Control plane executes
     */
    async handleWebViewMessage(message) {
        try {
            switch (message.command) {
                case "pause":
                    this.runtime.pause("User clicked pause");
                    break;
                case "resume":
                    this.runtime.resume("User clicked resume");
                    break;
                case "skip-step":
                    await this.runtime.skipToStep(message.stepIndex);
                    break;
                case "retry-step":
                    await this.runtime.retryStep();
                    break;
                case "stop":
                    await this.runtime.stop();
                    this.panel?.dispose();
                    break;
                case "copy-output": {
                    const output = this.outputBuffer.join("");
                    await vscode.env.clipboard.writeText(output);
                    vscode.window.showInformationMessage("Output copied to clipboard");
                    break;
                }
                case "clear-output":
                    this.outputBuffer = [];
                    if (this.panel) {
                        this.panel.webview.postMessage({ type: "clear-output" });
                    }
                    break;
                default:
                    debug_utils_1.SystemLogger.warn(`Unknown command: ${message.command}`);
            }
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : String(error);
            debug_utils_1.SystemLogger.error(`Control plane command '${message.command}' failed: ${errorMsg}`);
            this.appendOutput(`\n\u26a0\ufe0f Command failed: ${errorMsg}\n`);
            vscode.window.showErrorMessage(`Command failed: ${errorMsg}`);
        }
    }
    /**
     * GENERATE HTML CONTENT FOR WEBVIEW
     *
     * This is the live UI the user sees
     */
    getHtmlContent() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI OS Control Plane</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell;
      background: #1e1e1e;
      color: #e0e0e0;
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }

    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 16px;
      border-bottom: 2px solid #764ba2;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    }

    .title {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .status {
      font-size: 12px;
      opacity: 0.9;
      padding: 4px 8px;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 4px;
      width: fit-content;
    }

    .progress-container {
      background: #2d2d2d;
      padding: 16px;
      border-bottom: 1px solid #3e3e3e;
    }

    .progress-label {
      font-size: 12px;
      margin-bottom: 6px;
      display: flex;
      justify-content: space-between;
    }

    .progress-bar {
      width: 100%;
      height: 24px;
      background: #1e1e1e;
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid #3e3e3e;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
      width: 0%;
      transition: width 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 600;
    }

    .output-container {
      flex: 1;
      overflow-y: auto;
      font-family: 'Courier New', Courier, monospace;
      font-size: 12px;
      line-height: 1.5;
      padding: 12px;
      background: #1a1a1a;
    }

    .output-line {
      padding: 2px 0;
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    .output-line.success { color: #4ec9b0; }
    .output-line.error { color: #f48771; }
    .output-line.info { color: #9cdcfe; }
    .output-line.warning { color: #ce9178; }

    .controls {
      background: #2d2d2d;
      padding: 12px;
      border-top: 1px solid #3e3e3e;
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    button {
      padding: 8px 14px;
      border: none;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      background: #3e3e3e;
      color: #e0e0e0;
      border: 1px solid #4e4e4e;
    }

    button:hover {
      background: #4e4e4e;
      border-color: #5e5e5e;
    }

    button:active {
      transform: scale(0.98);
    }

    button.primary {
      background: #667eea;
      color: white;
      border-color: #667eea;
    }

    button.primary:hover {
      background: #764ba2;
      border-color: #764ba2;
    }

    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .stats {
      font-size: 11px;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid #3e3e3e;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
      color: #888;
    }

    .stat {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-value {
      color: #e0e0e0;
      font-weight: 600;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">
      <span>🫀</span>
      <span id="title-text">AI OS Control Plane</span>
      <span id="heartbeat" style="font-size: 14px; animation: pulse 1s infinite;">●</span>
    </div>
    <div class="status" id="status">Ready</div>
  </div>

  <div class="progress-container">
    <div class="progress-label">
      <span id="current-step">No step</span>
      <span id="progress-percent">0%</span>
    </div>
    <div class="progress-bar">
      <div class="progress-fill" id="progress-fill"></div>
    </div>
    <div class="stats">
      <div class="stat">
        <span>Success Rate</span>
        <span class="stat-value" id="success-rate">0%</span>
      </div>
      <div class="stat">
        <span>Time Elapsed</span>
        <span class="stat-value" id="elapsed-time">0s</span>
      </div>
      <div class="stat">
        <span>Status</span>
        <span class="stat-value" id="system-state">idle</span>
      </div>
    </div>
  </div>

  <div class="output-container" id="output"></div>

  <div class="controls">
    <button class="primary" id="pause-btn" onclick="sendMessage({command: 'pause'})">⏸ Pause</button>
    <button id="resume-btn" onclick="sendMessage({command: 'resume'})" disabled>▶ Resume</button>
    <button id="retry-btn" onclick="sendMessage({command: 'retry-step'})">🔄 Retry Step</button>
    <button id="skip-btn" onclick="sendMessage({command: 'skip-step', stepIndex: 0})">⏩ Next Step</button>
    <button id="copy-btn" onclick="sendMessage({command: 'copy-output'})">📋 Copy Output</button>
    <button id="clear-btn" onclick="sendMessage({command: 'clear-output'})">🗑 Clear</button>
    <button id="stop-btn" onclick="sendMessage({command: 'stop'})" style="margin-left: auto; background: #f44747; border-color: #f44747;">🛑 Stop</button>
  </div>

  <style>
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  </style>

  <script>
    const vscode = acquireVsCodeApi();
    let startTime = Date.now();

    // Send message to extension
    function sendMessage(message) {
      vscode.postMessage(message);
    }

    // Receive messages from extension
    window.addEventListener('message', (event) => {
      const message = event.data;

      switch (message.type) {
        case 'append-output':
          appendOutput(message.text);
          break;

        case 'update-progress':
          updateProgress(message.progress, message.currentStep, message.successRate);
          break;

        case 'update-status':
          updateStatus(message.message, message.state);
          break;

        case 'update-buttons':
          updateButtons(message.state);
          break;

        case 'clear-output':
          document.getElementById('output').innerHTML = '';
          break;
      }
    });

    // Append text to output
    function appendOutput(text) {
      const output = document.getElementById('output');
      const div = document.createElement('div');
      div.className = 'output-line';
      div.textContent = text;

      // Color code by content
      if (text.includes('✅') || text.includes('✓')) {
        div.classList.add('success');
      } else if (text.includes('❌') || text.includes('✗') || text.includes('Error')) {
        div.classList.add('error');
      } else if (text.includes('⚠️') || text.includes('warn')) {
        div.classList.add('warning');
      } else if (text.includes('ℹ️') || text.includes('info')) {
        div.classList.add('info');
      }

      output.appendChild(div);
      output.scrollTop = output.scrollHeight;
    }

    // Update progress bar
    function updateProgress(progress, step, successRate) {
      document.getElementById('progress-fill').style.width = progress + '%';
      document.getElementById('progress-percent').textContent = Math.round(progress) + '%';
      document.getElementById('current-step').textContent = step || 'Running...';
      document.getElementById('success-rate').textContent = successRate.toFixed(1) + '%';
    }

    // Update status
    function updateStatus(message, state) {
      const status = document.getElementById('status');
      status.textContent = message;
      status.style.background = {
        'running': 'rgba(102, 126, 234, 0.2)',
        'paused': 'rgba(206, 145, 120, 0.2)',
        'success': 'rgba(78, 201, 176, 0.2)',
        'error': 'rgba(244, 71, 71, 0.2)'
      }[state] || 'rgba(100, 100, 100, 0.2)';

      document.getElementById('system-state').textContent = state;
    }

    // Update button states
    function updateButtons(state) {
      const pauseBtn = document.getElementById('pause-btn');
      const resumeBtn = document.getElementById('resume-btn');

      if (state === 'running') {
        pauseBtn.disabled = false;
        resumeBtn.disabled = true;
      } else if (state === 'paused') {
        pauseBtn.disabled = true;
        resumeBtn.disabled = false;
      } else if (state === 'completed' || state === 'error') {
        pauseBtn.disabled = true;
        resumeBtn.disabled = true;
      }
    }

    // Update elapsed time
    setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      document.getElementById('elapsed-time').textContent =
        minutes > 0 ? \`\${minutes}m \${seconds}s\` : \`\${seconds}s\`;
    }, 1000);
  </script>
</body>
</html>`;
    }
}
exports.ControlPlane = ControlPlane;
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
//# sourceMappingURL=controlPlane.js.map