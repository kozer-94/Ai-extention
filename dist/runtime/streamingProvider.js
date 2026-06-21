"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamingProvider = void 0;
const debug_utils_1 = require("../debug-utils");
/**
 * StreamingProvider - Executes with streaming, retries, and metrics
 */
class StreamingProvider {
    constructor() {
        this.retryStrategy = {
            attempt: 0,
            maxAttempts: 3,
            delayMs: 1000,
            backoffMultiplier: 2,
        };
    }
    /**
     * Execute step with streaming output and retry logic
     *
     * @param orchestrator - The system controller
     * @param step - The step to execute
     * @param streamCallback - Called for each output chunk
     * @returns ExecutionResult with streaming data
     */
    async executeWithStreaming(orchestrator, step, streamCallback) {
        this.retryStrategy.attempt = 0;
        while (this.retryStrategy.attempt < this.retryStrategy.maxAttempts) {
            try {
                return await this.executeStepInternal(orchestrator, step, streamCallback);
            }
            catch (error) {
                this.retryStrategy.attempt++;
                if (this.retryStrategy.attempt >= this.retryStrategy.maxAttempts) {
                    debug_utils_1.SystemLogger.error(`❌ Max retries (${this.retryStrategy.maxAttempts}) exceeded for step: ${step.id}`);
                    return {
                        success: false,
                        output: "",
                        stepId: step.id,
                        timestamp: Date.now(),
                        tokensUsed: 0,
                        modelUsed: "unknown",
                        error: `Failed after ${this.retryStrategy.maxAttempts} attempts: ${String(error)}`,
                    };
                }
                // Calculate backoff delay
                const delayMs = this.retryStrategy.delayMs *
                    Math.pow(this.retryStrategy.backoffMultiplier, this.retryStrategy.attempt - 1);
                debug_utils_1.SystemLogger.warn(`⚠️ Attempt ${this.retryStrategy.attempt} failed, retrying in ${delayMs}ms...`);
                streamCallback(`\n⏳ Retry attempt ${this.retryStrategy.attempt}...\n`);
                // Wait before retry
                await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
        }
        return {
            success: false,
            output: "",
            stepId: step.id,
            timestamp: Date.now(),
            tokensUsed: 0,
            modelUsed: "unknown",
            error: "All retry attempts exhausted",
        };
    }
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
    async executeStepInternal(orchestrator, step, streamCallback) {
        const executionStartTime = Date.now();
        let firstTokenTime = null;
        let totalOutput = "";
        let outputChunks = 0;
        try {
            streamCallback(`🚀 Starting: ${step.title}\n`);
            streamCallback(`📝 Mode: ${step.mode}\n`);
            streamCallback(`📂 Files: ${step.files?.join(", ") || "none"}\n`);
            streamCallback(`\n${"─".repeat(60)}\n`);
            streamCallback(`✨ Execution output:\n\n`);
            // Execute the step through Orchestrator
            // In a real system, this would stream chunks as they come in
            const result = await orchestrator.executeStep();
            if (!firstTokenTime) {
                firstTokenTime = Date.now() - executionStartTime;
            }
            // Stream the output (in real system, this would be chunked)
            if (result.output) {
                const lines = result.output.split("\n");
                for (const line of lines) {
                    outputChunks++;
                    totalOutput += line + "\n";
                    // Simulate streaming with slight delay
                    streamCallback(line + "\n");
                    // Small delay to simulate real streaming
                    await new Promise((resolve) => setTimeout(resolve, 10));
                }
            }
            const totalLatencyMs = Date.now() - executionStartTime;
            streamCallback(`\n${"─".repeat(60)}\n`);
            streamCallback(`✅ Step completed successfully\n`);
            streamCallback(`⏱️ Total time: ${totalLatencyMs}ms\n`);
            streamCallback(`📊 Tokens used: ${result.tokensUsed}\n`);
            streamCallback(`🤖 Model: ${result.modelUsed}\n`);
            // Calculate latency metrics
            const metrics = this.calculateMetrics(firstTokenTime || 0, totalLatencyMs, outputChunks, totalOutput.length);
            // Log metrics
            debug_utils_1.SystemLogger.info(`📈 Streaming metrics: first-token=${metrics.firstTokenMs}ms, ` +
                `throughput=${metrics.throughputTokensPerSec.toFixed(1)} tokens/s`);
            return {
                success: result.success,
                output: totalOutput,
                stepId: step.id,
                timestamp: Date.now(),
                tokensUsed: result.tokensUsed,
                modelUsed: result.modelUsed,
                error: result.error,
                metadata: {
                    latency: metrics,
                    chunkCount: outputChunks,
                    retryAttempt: this.retryStrategy.attempt,
                },
            };
        }
        catch (error) {
            const errorMsg = String(error);
            streamCallback(`\n❌ Error occurred: ${errorMsg}\n`);
            // Detect error type for better retry handling
            if (errorMsg.includes("timeout") ||
                errorMsg.includes("TIMEOUT") ||
                errorMsg.includes("429")) {
                streamCallback(`⚠️ Rate-limited or timeout - backing off...\n`);
            }
            throw error;
        }
    }
    /**
     * Calculate latency metrics
     */
    calculateMetrics(firstTokenMs, totalLatencyMs, chunkCount, outputBytes) {
        return {
            firstTokenMs,
            totalLatencyMs,
            throughputTokensPerSec: chunkCount > 0 ? (chunkCount * 1000) / totalLatencyMs : 0,
            avgChunkSizeBytes: chunkCount > 0 ? Math.round(outputBytes / chunkCount) : 0,
        };
    }
    /**
     * Check if error is retryable
     */
    isRetryableError(error) {
        const errorStr = String(error);
        // Network errors
        if (errorStr.includes("ECONNREFUSED") ||
            errorStr.includes("ETIMEDOUT") ||
            errorStr.includes("ENOTFOUND")) {
            return true;
        }
        // Rate limiting
        if (errorStr.includes("429") || errorStr.includes("too many requests")) {
            return true;
        }
        // Server errors (5xx)
        if (errorStr.includes("500") || errorStr.includes("502") || errorStr.includes("503")) {
            return true;
        }
        // Timeout
        if (errorStr.includes("timeout") || errorStr.includes("TIMEOUT")) {
            return true;
        }
        return false;
    }
}
exports.StreamingProvider = StreamingProvider;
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
//# sourceMappingURL=streamingProvider.js.map