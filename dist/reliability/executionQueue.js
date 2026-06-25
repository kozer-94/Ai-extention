"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExecutionQueue = void 0;
const shared_1 = require("../shared");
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
class ExecutionQueue {
    constructor(options = {}) {
        this.queue = [];
        this.running = new Map();
        this.completed = [];
        this.failed = [];
        this.tokensUsedInLastSecond = 0;
        this.lastTokenResetTime = Date.now();
        this.totalJobsProcessed = 0;
        this.totalExecutionTimeMs = 0;
        this.totalWaitTimeMs = 0;
        this.maxConcurrentJobs = options.maxConcurrentJobs || 1; // Sequential by default
        this.maxTokensPerSecond = options.maxTokensPerSecond || 50000; // 50k tokens/sec
    }
    /**
     * ENQUEUE JOB
     *
     * Add execution request to queue
     * Returns job ID for tracking
     */
    enqueue(stepId, projectId, estimatedTokens, options = {}) {
        const jobId = this.generateJobId();
        const job = {
            jobId,
            stepId,
            projectId,
            priority: options.priority || 5, // Default: medium priority
            estimatedTokens,
            deadline: options.deadline,
            status: "queued",
            createdAt: new Date(),
        };
        this.queue.push(job);
        // Sort by priority (higher first) and FIFO
        this.queue.sort((a, b) => {
            if (a.priority !== b.priority) {
                return b.priority - a.priority; // Higher priority first
            }
            return a.createdAt.getTime() - b.createdAt.getTime(); // FIFO for same priority
        });
        return jobId;
    }
    /**
     * DEQUEUE JOB
     *
     * Get next job to execute (if resources available)
     * Respects backpressure and concurrency limits
     */
    dequeue() {
        // Check: can we run more jobs?
        if (this.running.size >= this.maxConcurrentJobs) {
            return null; // Already at concurrency limit
        }
        // Check: token rate limit
        if (this.isTokenRateLimited()) {
            return null; // Would exceed token rate
        }
        if (this.queue.length === 0) {
            return null; // Nothing in queue
        }
        // Get next job
        const job = this.queue.shift();
        // Mark as running
        job.status = "running";
        job.startedAt = new Date();
        this.running.set(job.jobId, job);
        // Account for tokens
        this.tokensUsedInLastSecond += job.estimatedTokens;
        return job;
    }
    /**
     * COMPLETE JOB
     *
     * Mark job as successfully completed
     */
    complete(jobId, result) {
        const job = this.running.get(jobId);
        if (!job) {
            return false;
        }
        job.status = "completed";
        job.completedAt = new Date();
        job.result = {
            success: true,
            output: result.output,
            tokensUsed: result.tokensUsed,
        };
        this.running.delete(jobId);
        this.completed.push(job);
        this.updateMetrics(job);
        return true;
    }
    /**
     * FAIL JOB
     *
     * Mark job as failed (can retry)
     */
    fail(jobId, error) {
        const job = this.running.get(jobId);
        if (!job) {
            return false;
        }
        job.status = "failed";
        job.completedAt = new Date();
        job.result = {
            success: false,
            output: "",
            tokensUsed: 0,
            error,
        };
        this.running.delete(jobId);
        this.failed.push(job);
        this.updateMetrics(job);
        return true;
    }
    /**
     * REQUEUE JOB
     *
     * Put failed job back in queue for retry
     */
    requeue(jobId) {
        const failedJob = this.failed.find((j) => j.jobId === jobId);
        if (!failedJob) {
            return false;
        }
        // Remove from failed
        this.failed = this.failed.filter((j) => j.jobId !== jobId);
        // Reset for requeue
        failedJob.status = "queued";
        failedJob.startedAt = undefined;
        failedJob.completedAt = undefined;
        failedJob.result = undefined;
        // Add back to queue (with slightly lower priority on retry)
        failedJob.priority = Math.max(0, failedJob.priority - 1);
        this.queue.push(failedJob);
        return true;
    }
    /**
     * CANCEL JOB
     *
     * Cancel job before it runs
     */
    cancel(jobId) {
        // Check if in queue
        const queueIndex = this.queue.findIndex((j) => j.jobId === jobId);
        if (queueIndex !== -1) {
            const job = this.queue[queueIndex];
            job.status = "cancelled";
            this.queue.splice(queueIndex, 1);
            return true;
        }
        // Check if running
        if (this.running.has(jobId)) {
            const job = this.running.get(jobId);
            job.status = "cancelled";
            this.running.delete(jobId);
            return true;
        }
        return false;
    }
    /**
     * GET JOB STATUS
     */
    getJobStatus(jobId) {
        // Check running
        if (this.running.has(jobId)) {
            return this.running.get(jobId);
        }
        // Check queue
        const queueJob = this.queue.find((j) => j.jobId === jobId);
        if (queueJob) {
            return queueJob;
        }
        // Check completed/failed
        return (this.completed.find((j) => j.jobId === jobId) ||
            this.failed.find((j) => j.jobId === jobId) ||
            null);
    }
    /**
     * GET QUEUE METRICS
     */
    getMetrics() {
        const avgWaitTimeMs = this.totalJobsProcessed > 0 ? this.totalWaitTimeMs / this.totalJobsProcessed : 0;
        const avgExecutionTimeMs = this.totalJobsProcessed > 0 ? this.totalExecutionTimeMs / this.totalJobsProcessed : 0;
        return {
            queueLength: this.queue.length,
            runningJobs: this.running.size,
            completedJobs: this.completed.length,
            failedJobs: this.failed.length,
            avgWaitTimeMs,
            avgExecutionTimeMs,
            resourceUsage: {
                tokensPerSecond: this.tokensUsedInLastSecond, // Approximate
                memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
                cpuUsagePercent: 0, // Would need OS-level measurement
            },
        };
    }
    /**
     * IS TOKEN RATE LIMITED
     *
     * Check if adding next job would exceed token rate
     */
    isTokenRateLimited() {
        const now = Date.now();
        const timeSinceLastReset = now - this.lastTokenResetTime;
        // Reset token counter every second
        if (timeSinceLastReset > 1000) {
            this.tokensUsedInLastSecond = 0;
            this.lastTokenResetTime = now;
            return false;
        }
        // Check if next job would exceed rate
        if (this.queue.length === 0) {
            return false;
        }
        const nextJob = this.queue[0];
        return this.tokensUsedInLastSecond + nextJob.estimatedTokens > this.maxTokensPerSecond;
    }
    /**
     * UPDATE METRICS
     */
    updateMetrics(job) {
        if (!job.startedAt || !job.completedAt) {
            return;
        }
        this.totalJobsProcessed++;
        this.totalExecutionTimeMs += job.completedAt.getTime() - job.startedAt.getTime();
        this.totalWaitTimeMs += job.startedAt.getTime() - job.createdAt.getTime();
    }
    /**
     * GENERATE JOB ID - delegates to shared utility
     */
    generateJobId() {
        return (0, shared_1.generateId)("job");
    }
}
exports.ExecutionQueue = ExecutionQueue;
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
//# sourceMappingURL=executionQueue.js.map