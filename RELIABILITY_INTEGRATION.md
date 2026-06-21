# Phase 3: Execution Reliability Layer
## Integration Guide

## Overview

Phase 3 implements enterprise-grade reliability through four integrated systems:

### 1. **ExecutionSnapshot** - Deterministic Replay
- **Purpose**: Capture complete state before each step
- **Enables**: Debug exact execution states, audit trails, testing
- **Pattern**: Snapshot → Execute → Verify → Save result

### 2. **StepSandbox** - Failure Isolation
- **Purpose**: Isolate step execution, prevent state corruption
- **Enables**: Failure doesn't affect other steps, safe rollback, safe retry
- **Pattern**: Sandbox → Execute → Commit/Rollback

### 3. **ExecutionQueue** - Load Control
- **Purpose**: Manage concurrent execution with backpressure
- **Enables**: Fair scheduling, resource limiting, SLA compliance
- **Pattern**: Enqueue → Dequeue → Execute → Complete/Fail

### 4. **FailureRecoveryBrain** - Auto-Healing
- **Purpose**: Intelligently decide recovery strategy on failure
- **Enables**: Automatic retry, skip, rollback, or escalate
- **Pattern**: Analyze Error → Decide Strategy → Execute Recovery

---

## Integration Points

### A. RuntimeLoop Integration

**Before each step execution:**

```typescript
// src/runtime/runtimeLoop.ts

import { SnapshotManager } from "../reliability/executionSnapshot";
import { SandboxManager } from "../reliability/stepSandbox";
import { ExecutionQueue } from "../reliability/executionQueue";
import { FailureRecoveryBrain } from "../reliability/failureRecoveryBrain";

export class RuntimeLoop {
  private snapshotManager = new SnapshotManager();
  private sandboxManager = new SandboxManager();
  private executionQueue = new ExecutionQueue({
    maxConcurrentJobs: 1, // Start with sequential
    maxTokensPerSecond: 50000,
  });
  private failureRecoveryBrain = new FailureRecoveryBrain();

  async executeStep(step: ProjectStep): Promise<void> {
    // 1. SNAPSHOT: Save pre-execution state
    const snapshot = this.snapshotManager.createSnapshot(
      this.orchestrator.getState(),
      step
    );
    
    // 2. SANDBOX: Create isolated environment
    const sandbox = this.sandboxManager.createSandbox(
      `sandbox-${step.id}`,
      this.orchestrator.getState(),
      step
    );
    sandbox.start();

    // 3. QUEUE: Enqueue job (respects concurrency limits)
    const jobId = this.executionQueue.enqueue(
      step.id,
      this.projectId,
      step.estimatedTokens || 1000,
      { priority: 5 }
    );

    // 4. Dequeue when ready
    const job = this.executionQueue.dequeue();
    if (!job) {
      this.emit("backpressure", { step, reason: "Rate limited" });
      return;
    }

    // 5. EXECUTE
    try {
      const result = await this.executeStepWithStreaming(step, sandbox);

      // 6. COMMIT: If successful
      const finalState = this.sandboxManager.commitSandbox(sandbox.sandboxId);
      this.orchestrator.setState(finalState);

      // 7. RECORD: Save success in snapshot
      snapshot.result = {
        success: true,
        output: result.output,
        tokensUsed: result.tokensUsed,
        duration: result.duration,
      };
      this.snapshotManager.saveSnapshot(snapshot);

      // 8. QUEUE: Complete job
      this.executionQueue.complete(jobId, {
        output: result.output,
        tokensUsed: result.tokensUsed,
      });

      this.emit("step-completed", { step, result });

    } catch (error) {
      // 1. ANALYZE: What kind of error?
      const decision = this.failureRecoveryBrain.analyzeFailure(
        job,
        error as Error,
        {
          attemptNumber: step.attemptCount || 1,
          totalAttempts: 3,
          successRate: this.getSuccessRate(),
          avgExecutionTime: this.getAvgExecutionTime(),
          currentQueueLength: this.executionQueue.getMetrics().queueLength,
        }
      );

      // 2. ROLLBACK: Reset to pre-execution state
      this.sandboxManager.rollbackSandbox(sandbox.sandboxId);

      // 3. RECOVER: Execute strategy
      const recovered = await this.failureRecoveryBrain.executeRecovery(
        decision,
        async (delayMs) => {
          // Retry
          step.attemptCount = (step.attemptCount || 0) + 1;
          this.executionQueue.requeue(jobId);
          this.emit("step-retry", { step, delay: delayMs });
        },
        async () => {
          // Skip
          this.executionQueue.complete(jobId, {
            output: `Skipped: ${decision.reason}`,
            tokensUsed: 0,
          });
          step.status = "skipped";
          this.emit("step-skipped", { step, reason: decision.reason });
        },
        async () => {
          // Rollback already done
          this.emit("step-rolled-back", { step });
        }
      );

      if (!recovered) {
        // Escalate
        this.executionQueue.fail(jobId, error.message);
        step.status = "failed";
        this.emit("step-failed", { step, error: error.message, decision });
      }
    }
  }

  executeStepWithStreaming(
    step: ProjectStep,
    sandbox: StepSandbox
  ): Promise<ExecutionResult> {
    // Implementation uses StreamingProvider
    // Changes are applied to sandbox, not global state
  }
}
```

### B. ControlPlane UI Integration

**Show reliability features in WebView:**

```typescript
// src/runtime/controlPlane.ts

export class ControlPlane {
  private snapshotManager: SnapshotManager;
  private sandboxManager: SandboxManager;
  private executionQueue: ExecutionQueue;

  async attachRuntimeListeners(runtime: RuntimeLoop): Promise<void> {
    // Existing listeners...

    // NEW: Snapshot events
    runtime.on("step-snapshot-created", (data) => {
      this.webView.postMessage({
        type: "snapshot-created",
        snapshot: data.snapshot.snapshotId,
        timestamp: data.snapshot.timestamp,
      });
    });

    // NEW: Sandbox events
    runtime.on("sandbox-created", (data) => {
      this.webView.postMessage({
        type: "sandbox-created",
        sandboxId: data.sandboxId,
        status: "running",
      });
    });

    // NEW: Queue status
    setInterval(() => {
      const metrics = this.executionQueue.getMetrics();
      this.webView.postMessage({
        type: "queue-status",
        queueLength: metrics.queueLength,
        runningJobs: metrics.runningJobs,
        avgWaitMs: metrics.avgWaitTimeMs,
      });
    }, 500);
  }

  async handleWebViewMessage(message: any): Promise<void> {
    // Existing handlers...

    // NEW: Replay snapshot
    if (message.command === "replay-snapshot") {
      const snapshot = this.snapshotManager.loadSnapshot(message.snapshotId);
      const result = await this.snapshotManager.replaySnapshot(snapshot);
      this.webView.postMessage({
        type: "replay-result",
        result,
      });
    }

    // NEW: Get sandbox history
    if (message.command === "get-sandbox-history") {
      const history = this.sandboxManager.getHistory();
      this.webView.postMessage({
        type: "sandbox-history",
        history,
      });
    }

    // NEW: View recovery recommendations
    if (message.command === "get-recommendations") {
      const recommendations = this.failureRecoveryBrain.getRecommendations();
      const stats = this.failureRecoveryBrain.getStatistics();
      this.webView.postMessage({
        type: "recommendations",
        recommendations,
        stats,
      });
    }
  }
}
```

### C. Orchestrator Integration

**Update Orchestrator to use reliability layer:**

```typescript
// src/core/engine/executionEngine.ts or orchestrator

export class Orchestrator {
  // Add reliability components
  private snapshotManager = new SnapshotManager();
  private sandboxManager = new SandboxManager();
  private executionQueue = new ExecutionQueue();
  private failureRecoveryBrain = new FailureRecoveryBrain();

  // Existing method: modify to use sandbox
  async runStep(step: ProjectStep): Promise<ExecutionResult> {
    // OLD: Direct state modification
    // NEW: Use sandbox for isolation

    const sandbox = this.sandboxManager.createSandbox(
      `sandbox-${step.id}`,
      this.projectMap,
      step
    );
    sandbox.start();

    try {
      const result = await super.runStep(step); // Execute with streaming
      const committed = this.sandboxManager.commitSandbox(sandbox.sandboxId);
      this.projectMap = committed;
      return result;
    } catch (error) {
      this.sandboxManager.rollbackSandbox(sandbox.sandboxId);
      throw error;
    }
  }

  // New method: replay execution
  async replaySnapshot(snapshotId: string): Promise<ExecutionResult> {
    const snapshot = this.snapshotManager.loadSnapshot(snapshotId);
    return await this.snapshotManager.replaySnapshot(snapshot);
  }

  // New method: get reliability metrics
  getReliabilityMetrics() {
    return {
      snapshots: this.snapshotManager.listSnapshots(),
      sandboxes: this.sandboxManager.getHistory(),
      queue: this.executionQueue.getMetrics(),
      recovery: {
        recommendations: this.failureRecoveryBrain.getRecommendations(),
        statistics: this.failureRecoveryBrain.getStatistics(),
      },
    };
  }
}
```

---

## Implementation Checklist

### Phase 3 Deliverables

- [x] **executionSnapshot.ts** (189 lines)
  - [x] SnapshotManager class
  - [x] createSnapshot() - capture complete state
  - [x] saveSnapshot() - persist to disk
  - [x] loadSnapshot() - restore from disk
  - [x] replaySnapshot() - deterministic re-execution
  - [x] Snapshot interface with all metadata

- [x] **stepSandbox.ts** (305 lines)
  - [x] StepSandbox class
  - [x] Deep copy isolation
  - [x] Mutation tracking
  - [x] Rollback capability
  - [x] SandboxManager for multi-sandbox management

- [x] **executionQueue.ts** (280 lines)
  - [x] ExecutionQueue class
  - [x] Enqueue/Dequeue with priority
  - [x] Token rate limiting
  - [x] Concurrency control
  - [x] Backpressure handling
  - [x] Metrics collection

- [x] **failureRecoveryBrain.ts** (310 lines)
  - [x] FailureRecoveryBrain class
  - [x] Error classification (transient/permanent/resource/timeout)
  - [x] Smart recovery decision (retry/skip/rollback/escalate/stop)
  - [x] Exponential backoff calculation
  - [x] Failure history learning
  - [x] Recommendations engine

- [ ] **RuntimeLoop Integration**
  - [ ] Import reliability components
  - [ ] Create snapshots before steps
  - [ ] Use sandboxes for execution
  - [ ] Enqueue jobs in queue
  - [ ] Call FailureRecoveryBrain on errors
  - [ ] Emit reliability events

- [ ] **ControlPlane UI Update**
  - [ ] Display queue status
  - [ ] Show snapshot timeline
  - [ ] Show sandbox history
  - [ ] Show recovery recommendations
  - [ ] Add replay controls

- [ ] **Tests**
  - [ ] Snapshot creation/load/replay
  - [ ] Sandbox isolation/rollback
  - [ ] Queue concurrency/backpressure
  - [ ] Error classification
  - [ ] Recovery decisions

- [ ] **Documentation**
  - [ ] RELIABILITY_ARCHITECTURE.md
  - [ ] RELIABILITY_QUICKSTART.md
  - [ ] Update SYSTEM_ARCHITECTURE_COMPLETE.md

---

## Migration Path

### Step 1: Parallel Implementation (No Breaking Changes)
- All reliability components operate alongside existing code
- RuntimeLoop still works without reliability layer
- Can enable/disable via feature flags

### Step 2: Gradual Adoption
```typescript
// Feature flag approach
const USE_SNAPSHOTS = process.env.ENABLE_SNAPSHOTS === "true";
const USE_SANDBOXES = process.env.ENABLE_SANDBOXES === "true";
const USE_QUEUE = process.env.ENABLE_QUEUE === "true";
const USE_RECOVERY_BRAIN = process.env.ENABLE_RECOVERY_BRAIN === "true";
```

### Step 3: Full Integration
- All features enabled by default
- Existing APIs unchanged
- New APIs for reliability features available

---

## Performance Considerations

| Component | Overhead | Trade-off |
|-----------|----------|-----------|
| Snapshots | ~10-20ms | Can debug any state |
| Sandboxes | ~5-10ms | Failure doesn't corrupt state |
| Queue | <1ms | Fair scheduling + backpressure |
| RecoveryBrain | <1ms | Smart auto-healing |
| **Total** | **~25ms per step** | **Production reliability** |

**Worth it for:**
- Enterprise production systems
- Critical business logic
- Audit trail requirements
- Debugging complex failures

---

## Next Steps

1. **RuntimeLoop Integration** - Make heartbeat actually USE the reliability layer
2. **ControlPlane Updates** - Show reliability in UI
3. **Create Tests** - Validate each component
4. **Documentation** - Complete Phase 3 docs
5. **Field Testing** - Real-world reliability testing
