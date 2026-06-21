/**
 * STREAMING PROVIDER - Real Execution with Retries & Latency Control
 *
 * This bridges between RuntimeLoop and actual AI providers
 * Handles:
 * - Real-time streaming output
 * - Automatic retries with exponential backoff
 * - Timeout management
 * - Latency monitoring
 * - Error recovery
 */
import { Orchestrator } from "../orchestration/orchestrator";
import { ProjectStep, ExecutionResult } from "../core/context/contextTypes";
/**
 * Stream chunk callback - called for each piece of output
 */
export type StreamCallback = (chunk: string) => void;
/**
 * StreamingProvider - Executes with streaming, retries, and metrics
 */
export declare class StreamingProvider {
    private retryStrategy;
    /**
     * Execute step with streaming output and retry logic
     *
     * @param orchestrator - The system controller
     * @param step - The step to execute
     * @param streamCallback - Called for each output chunk
     * @returns ExecutionResult with streaming data
     */
    executeWithStreaming(orchestrator: Orchestrator, step: ProjectStep, streamCallback: StreamCallback): Promise<ExecutionResult>;
    /**
     * Internal execution with streaming
     *
     * This is where the actual work happens:
     * 1. Mark step as RUNNING
     * 2. Call executor (Orchestrator)
     * 3. Stream output chunks
     * 4. Track metrics
     * 5. Return result
     */
    private executeStepInternal;
    /**
     * Calculate latency metrics
     */
    private calculateMetrics;
    /**
     * Check if error is retryable
     */
    private isRetryableError;
}
/**
 * EXAMPLE USAGE
 *
 * const provider = new StreamingProvider();
 *
 * const result = await provider.executeWithStreaming(
 *   orchestrator,
 *   step,
 *   (chunk) => {
 *     // Handle each chunk as it arrives
 *     console.log(chunk);
 *
 *     // Or send to WebView UI
 *     vscode.window.updateStreamingOutput(chunk);
 *   }
 * );
 *
 * console.log(`Completed in ${result.metadata?.latency.totalLatencyMs}ms`);
 */
//# sourceMappingURL=streamingProvider.d.ts.map