import { ExecutionQueue } from "../../reliability/executionQueue";

describe("ExecutionQueue", () => {
  let queue: ExecutionQueue;

  beforeEach(() => {
    queue = new ExecutionQueue({ maxConcurrentJobs: 2, maxTokensPerSecond: 100000 });
  });

  describe("enqueue", () => {
    it("returns a unique job ID", () => {
      const id1 = queue.enqueue(1, "proj-1", 1000);
      const id2 = queue.enqueue(2, "proj-1", 1200);

      expect(id1).toBeTruthy();
      expect(id2).toBeTruthy();
      expect(id1).not.toBe(id2);
    });

    it("increases queue length", () => {
      queue.enqueue(1, "proj-1", 1000);
      queue.enqueue(2, "proj-1", 1200);

      const metrics = queue.getMetrics();
      expect(metrics.queueLength).toBe(2);
    });

    it("sorts by priority (higher first)", () => {
      queue.enqueue(1, "proj-1", 1000, { priority: 3 });
      queue.enqueue(2, "proj-1", 1000, { priority: 8 });

      const job = queue.dequeue();
      expect(job).not.toBeNull();
      expect(job!.stepId).toBe(2); // higher priority
    });

    it("uses FIFO for same priority", () => {
      queue.enqueue(1, "proj-1", 1000, { priority: 5 });
      queue.enqueue(2, "proj-1", 1000, { priority: 5 });

      const job = queue.dequeue();
      expect(job!.stepId).toBe(1);
    });
  });

  describe("dequeue", () => {
    it("returns null when queue is empty", () => {
      expect(queue.dequeue()).toBeNull();
    });

    it("marks dequeued job as running", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue();

      expect(job!.status).toBe("running");
      expect(job!.startedAt).toBeDefined();
    });

    it("respects concurrency limit", () => {
      queue.enqueue(1, "proj-1", 1000);
      queue.enqueue(2, "proj-1", 1000);
      queue.enqueue(3, "proj-1", 1000);

      queue.dequeue(); // running job 1
      queue.dequeue(); // running job 2
      const third = queue.dequeue(); // should be null (limit=2)

      expect(third).toBeNull();
    });

    it("allows dequeue after completing a running job", () => {
      queue.enqueue(1, "proj-1", 1000);
      queue.enqueue(2, "proj-1", 1000);
      queue.enqueue(3, "proj-1", 1000);

      const job1 = queue.dequeue()!;
      queue.dequeue(); // job 2
      queue.complete(job1.jobId, { output: "done", tokensUsed: 50 });

      const job3 = queue.dequeue();
      expect(job3).not.toBeNull();
      expect(job3!.stepId).toBe(3);
    });
  });

  describe("complete", () => {
    it("moves job to completed list", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue()!;

      const success = queue.complete(job.jobId, { output: "ok", tokensUsed: 100 });
      expect(success).toBe(true);

      const metrics = queue.getMetrics();
      expect(metrics.completedJobs).toBe(1);
      expect(metrics.runningJobs).toBe(0);
    });

    it("returns false for unknown job ID", () => {
      expect(queue.complete("nonexistent", { output: "", tokensUsed: 0 })).toBe(false);
    });
  });

  describe("fail", () => {
    it("moves job to failed list", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue()!;

      const success = queue.fail(job.jobId, "Something went wrong");
      expect(success).toBe(true);

      const metrics = queue.getMetrics();
      expect(metrics.failedJobs).toBe(1);
      expect(metrics.runningJobs).toBe(0);
    });

    it("returns false for unknown job ID", () => {
      expect(queue.fail("nonexistent", "err")).toBe(false);
    });
  });

  describe("requeue", () => {
    it("moves a failed job back to the queue", () => {
      queue.enqueue(1, "proj-1", 1000, { priority: 5 });
      const job = queue.dequeue()!;
      queue.fail(job.jobId, "temporary error");

      const success = queue.requeue(job.jobId);
      expect(success).toBe(true);

      const metrics = queue.getMetrics();
      expect(metrics.queueLength).toBe(1);
      expect(metrics.failedJobs).toBe(0);
    });

    it("lowers priority on requeue", () => {
      queue.enqueue(1, "proj-1", 1000, { priority: 5 });
      const job = queue.dequeue()!;
      queue.fail(job.jobId, "err");
      queue.requeue(job.jobId);

      const requeuedJob = queue.dequeue()!;
      expect(requeuedJob.priority).toBe(4);
    });

    it("returns false if job is not in failed list", () => {
      expect(queue.requeue("nonexistent")).toBe(false);
    });
  });

  describe("cancel", () => {
    it("cancels a queued job", () => {
      const jobId = queue.enqueue(1, "proj-1", 1000);
      const success = queue.cancel(jobId);

      expect(success).toBe(true);
      expect(queue.getMetrics().queueLength).toBe(0);
    });

    it("cancels a running job", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue()!;
      const success = queue.cancel(job.jobId);

      expect(success).toBe(true);
      expect(queue.getMetrics().runningJobs).toBe(0);
    });

    it("returns false for unknown job", () => {
      expect(queue.cancel("nonexistent")).toBe(false);
    });
  });

  describe("getJobStatus", () => {
    it("returns job from queue", () => {
      const jobId = queue.enqueue(1, "proj-1", 1000);
      const job = queue.getJobStatus(jobId);

      expect(job).not.toBeNull();
      expect(job!.status).toBe("queued");
    });

    it("returns running job", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue()!;
      const status = queue.getJobStatus(job.jobId);

      expect(status!.status).toBe("running");
    });

    it("returns completed job", () => {
      queue.enqueue(1, "proj-1", 1000);
      const job = queue.dequeue()!;
      queue.complete(job.jobId, { output: "ok", tokensUsed: 10 });

      const status = queue.getJobStatus(job.jobId);
      expect(status!.status).toBe("completed");
    });

    it("returns null for unknown job", () => {
      expect(queue.getJobStatus("nonexistent")).toBeNull();
    });
  });

  describe("getMetrics", () => {
    it("returns zeroes for fresh queue", () => {
      const metrics = queue.getMetrics();

      expect(metrics.queueLength).toBe(0);
      expect(metrics.runningJobs).toBe(0);
      expect(metrics.completedJobs).toBe(0);
      expect(metrics.failedJobs).toBe(0);
      expect(metrics.avgWaitTimeMs).toBe(0);
      expect(metrics.avgExecutionTimeMs).toBe(0);
    });

    it("tracks resource usage", () => {
      const metrics = queue.getMetrics();
      expect(metrics.resourceUsage).toBeDefined();
      expect(metrics.resourceUsage.memoryUsageMb).toBeGreaterThanOrEqual(0);
    });
  });
});
