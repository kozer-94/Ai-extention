/**
 * EXECUTION QUEUE - Backpressure & Load Control
 *
 * Problem: Too many steps executing at once → resource exhaustion
 * Solution: Queue system with backpressure, concurrency limits, priority
 *
 * This enables:
 * - Controlled concurrency (1, 2, 4 parallel steps)
 * - Fair scheduling (FIFO, priority-based)
 * - Resource limiting (max tokens/sec, memory)
 * - Graceful degradation under load
 * - SLA management (deadlines, timeouts)
 */
/**
 * Execution job - represents one step execution request
 */
export interface ExecutionJob {
    jobId: string;
    stepId: number;
    projectId: string;
    priority: number;
    estimatedTokens: number;
    deadline?: Date;
    status: "queued" | "running" | "completed" | "failed" | "cancelled";
    createdAt: Date;
    startedAt?: Date;
    completedAt?: Date;
    result?: {
        success: boolean;
        output: string;
        tokensUsed: number;
        error?: string;
    };
}
/**
 * Queue metrics for monitoring
 */
export interface QueueMetrics {
    queueLength: number;
    runningJobs: number;
    completedJobs: number;
    failedJobs: number;
    avgWaitTimeMs: number;
    avgExecutionTimeMs: number;
    resourceUsage: {
        tokensPerSecond: number;
        memoryUsageMb: number;
        cpuUsagePercent: number;
    };
}
/**
 * ExecutionQueue - Fair-queued job scheduling with backpressure
 *
 * Ensures:
 * - No resource exhaustion
 * - Fair scheduling
 * - Priority support
 * - SLA compliance
 * - Graceful overload handling
 */
export declare class ExecutionQueue {
    private queue;
    private running;
    private completed;
    private failed;
    private maxConcurrentJobs;
    private maxTokensPerSecond;
    private tokensUsedInLastSecond;
    private lastTokenResetTime;
    private totalJobsProcessed;
    private totalExecutionTimeMs;
    private totalWaitTimeMs;
    constructor(options?: {
        maxConcurrentJobs?: number;
        maxTokensPerSecond?: number;
    });
    /**
     * ENQUEUE JOB
     *
     * Add execution request to queue
     * Returns job ID for tracking
     */
    enqueue(stepId: number, projectId: string, estimatedTokens: number, options?: {
        priority?: number;
        deadline?: Date;
    }): string;
    /**
     * DEQUEUE JOB
     *
     * Get next job to execute (if resources available)
     * Respects backpressure and concurrency limits
     */
    dequeue(): ExecutionJob | null;
    /**
     * COMPLETE JOB
     *
     * Mark job as successfully completed
     */
    complete(jobId: string, result: {
        output: string;
        tokensUsed: number;
    }): boolean;
    /**
     * FAIL JOB
     *
     * Mark job as failed (can retry)
     */
    fail(jobId: string, error: string): boolean;
    /**
     * REQUEUE JOB
     *
     * Put failed job back in queue for retry
     */
    requeue(jobId: string): boolean;
    /**
     * CANCEL JOB
     *
     * Cancel job before it runs
     */
    cancel(jobId: string): boolean;
    /**
     * GET JOB STATUS
     */
    getJobStatus(jobId: string): ExecutionJob | null;
    /**
     * GET QUEUE METRICS
     */
    getMetrics(): QueueMetrics;
    /**
     * IS TOKEN RATE LIMITED
     *
     * Check if adding next job would exceed token rate
     */
    private isTokenRateLimited;
    /**
     * UPDATE METRICS
     */
    private updateMetrics;
    /**
     * GENERATE JOB ID - delegates to shared utility
     */
    private generateJobId;
}
/**
 * USAGE EXAMPLE
 *
 * const queue = new ExecutionQueue({
 *   maxConcurrentJobs: 2,
 *   maxTokensPerSecond: 50000,
 * });
 *
 * // Enqueue steps
 * const jobId1 = queue.enqueue("step-1", "project-1", 1000, { priority: 5 });
 * const jobId2 = queue.enqueue("step-2", "project-1", 1200, { priority: 3 });
 *
 * // Dequeue when ready to execute
 * const job = queue.dequeue();
 * if (job) {
 *   try {
 *     const result = await executeStep(job.stepId);
 *     queue.complete(job.jobId, result);
 *   } catch (error) {
 *     queue.fail(job.jobId, error.message);
 *     queue.requeue(job.jobId); // Retry
 *   }
 * }
 *
 * // Monitor
 * const metrics = queue.getMetrics();
 * console.log(`Queue: ${metrics.queueLength}, Running: ${metrics.runningJobs}`);
 */
//# sourceMappingURL=executionQueue.d.ts.map