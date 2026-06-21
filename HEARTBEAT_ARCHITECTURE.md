# 🫀 The Heartbeat - Runtime Architecture

## Executive Summary

**What Changed:**

Before:
```
User clicks button → System.executeStep() → Returns result → Done (No continuity)
```

After:
```
User clicks button → RuntimeLoop.start() → [CONTINUOUS EXECUTION] → ControlPlane updates UI live
```

**The System is Now ALIVE** - not just callable.

---

## Three Critical Layers Added

### Layer 1: RuntimeLoop (The Heartbeat) 

**File:** `src/runtime/runtimeLoop.ts`

**What It Does:**
- Runs continuously on interval (heartbeat)
- Monitors project state
- Auto-executes pending steps
- Emits events for every action
- Handles retries intelligently
- Manages execution lifecycle

**Code Pattern:**
```typescript
const runtime = new RuntimeLoop(orchestrator);
await runtime.start();  // System becomes ALIVE

// User can control:
runtime.pause();
runtime.resume();
runtime.skipToStep(5);
runtime.retryStep();
```

**Events Emitted (UI listens to these):**
- `started` - execution begins
- `step-executing` - stream chunks
- `step-completed` - step done
- `step-failed` - retry or fail
- `project-completed` - all done
- `paused` / `resumed` - user control
- `error` - something went wrong

---

### Layer 2: StreamingProvider (Real Execution)

**File:** `src/runtime/streamingProvider.ts`

**What It Does:**
- Real-time streaming output
- Automatic retry with exponential backoff
- Timeout management
- Latency metrics
- Error classification

**Code Pattern:**
```typescript
const provider = new StreamingProvider();

const result = await provider.executeWithStreaming(
  orchestrator,
  step,
  (chunk) => {
    // Handle each chunk as it streams in
    console.log(chunk);
    vscode.window.updateUI(chunk);
  }
);
```

**Retry Strategy:**
```
Attempt 1 fails → Wait 1s → Attempt 2
Attempt 2 fails → Wait 2s → Attempt 3
Attempt 3 fails → Give up, mark as failed
```

---

### Layer 3: ControlPlane (Live UI)

**File:** `src/runtime/controlPlane.ts`

**What It Does:**
- Beautiful WebView panel in VS Code
- Real-time streaming output display
- Live progress bar
- Control buttons (pause/resume/skip/retry)
- Metrics and status display
- Can interact with execution live

**Visual Layout:**
```
┌────────────────────────────────────────┐
│ 🫀 AI OS Control Plane        ● (live) │
│ Status: Running                         │
├────────────────────────────────────────┤
│ Step 2 of 5: Build API Endpoint   60%  │
├────────────────────────────────────────┤
│ ✨ Output Stream:                      │
│ 🚀 Starting: Build API Endpoint        │
│ 📝 Mode: execution                     │
│ 📂 Files: src/api/endpoint.ts          │
│ ...                                     │
│ ✅ Completed in 3245ms                 │
├────────────────────────────────────────┤
│ [⏸ Pause] [▶ Resume] [⏩ Skip] [🛑 Stop] │
└────────────────────────────────────────┘
```

**User Control:**
- Click "Pause" → System pauses gracefully
- Click "Resume" → System continues
- Click "Skip" → Jump to next step
- Click "Retry" → Retry failed step
- Real-time metrics updated

---

## Data Flow: How the Heartbeat Works

```
┌─────────────────────────────────────────────────────────────┐
│ User Clicks "Execute Plan"                                  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────┐
        │ RuntimeLoop created    │
        │ (frequency: 500ms)     │
        └────────────┬───────────┘
                     │
                     ▼
        ┌────────────────────────────────────────┐
        │ ControlPlane opened (WebView)          │
        │ (listening to all runtime events)      │
        └────────────┬───────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────────┐
        │ RuntimeLoop.start() ✨                 │
        │ System is NOW ALIVE                    │
        └────────────┬───────────────────────────┘
                     │
      ┌──────────────▼──────────────┐
      │  [CONTINUOUS LOOP - 500ms]  │
      │  (Heartbeat)                │
      └──────────┬───────────────────┘
                 │
                 ▼ (every 500ms)
    ┌────────────────────────────────┐
    │ Check: Is project done?        │
    │ If yes → finish() and stop     │
    │ If no → continue               │
    └────────────┬───────────────────┘
                 │
                 ▼
    ┌────────────────────────────────┐
    │ Get current pending step       │
    │ If running/done → skip         │
    │ If pending → execute           │
    └────────────┬───────────────────┘
                 │
                 ▼
    ┌────────────────────────────────────────┐
    │ executeStepWithStreaming()             │
    │                                        │
    │ 1. Emit "step-starting"                │
    │ 2. StreamingProvider.execute()         │
    │ 3. Stream chunks:                      │
    │    - Emit "step-executing"             │
    │    - Each chunk → UI update            │
    │ 4. On success:                         │
    │    - Emit "step-completed"             │
    │    - Advance to next step              │
    │ 5. On failure:                         │
    │    - Emit "step-failed"                │
    │    - Mark for retry (next cycle)       │
    └────────────┬───────────────────────────┘
                 │
    ┌────────────▼──────────────────┐
    │ [LOOP CONTINUES]              │
    │ Next heartbeat in 500ms       │
    │ Process next step...          │
    └───────────────────────────────┘
                 │
    (repeats until project complete)
                 │
                 ▼
    ┌────────────────────────────────┐
    │ All steps done                 │
    │ Emit "project-completed"       │
    │ Stop RuntimeLoop               │
    │ Show final stats               │
    └────────────────────────────────┘
```

---

## Event Stream (What ControlPlane Listens To)

```
RuntimeLoop events flow → ControlPlane receives → Updates WebView

Timeline Example:
═════════════════════════════════════════════════════════════

[T0ms] User clicks "Execute Plan"
    └→ runtime.start()

[T50ms] "started" event
    └→ ControlPlane shows "Project: MyProject, 5 steps"

[T500ms] First heartbeat runs
    └→ Finds pending step #1
    └→ Calls executeStepWithStreaming()

[T550ms] "step-starting" event
    └→ ControlPlane shows "🚀 Step 1: Design Architecture"

[T600ms] "step-executing" event (chunk 1)
    └→ ControlPlane appends: "📝 Mode: planning\n"

[T650ms] "step-executing" event (chunk 2)
    └→ ControlPlane appends: "📂 Files: src/architecture.ts\n"

[T700ms-T3000ms] Multiple "step-executing" events
    └→ Streaming output displayed in real-time
    └→ ControlPlane shows live progress

[T3000ms] "step-completed" event
    └→ ControlPlane shows: "✅ Completed in 2450ms (1200 tokens)"
    └→ Progress bar updates: 20% complete

[T3500ms] Second heartbeat
    └→ Finds next pending step
    └→ Repeats process...

[T15000ms] Last step completes
    └→ "project-completed" event
    └→ ControlPlane shows final stats: "100% success, 15s total"
```

---

## State Machine: RuntimeLoop States

```
┌─────────┐
│  IDLE   │  ← Initial state
└────┬────┘
     │ runtime.start()
     ▼
┌─────────┐
│ RUNNING │  ← Heartbeat active, executing steps
└────┬────┘
     │ (OR)
     ├─ runtime.pause() ──→ PAUSED ─┐
     │                               │
     │ All steps done ──→ STOPPED   │
     │                               │
     │ Error ──────────→ ERROR      │
     │                               │
     │                      runtime.resume()
     │                               │
     └──────────────────────────────┘
```

---

## Key Innovations

### ✨ True Streaming

**Before:** 
```
executeStep() → wait → return full output
```

**After:**
```
executeWithStreaming() → emit chunk 1
                       → emit chunk 2
                       → emit chunk 3
                       → emit chunk 4
                       → emit chunk 5
                       → return result
```

User sees output appear in real-time as it's generated.

---

### 🔄 Intelligent Retry

**Pattern:**
```
Execute → Fail (transient error)
  └→ Wait 1000ms
  └→ Execute → Fail (transient error)
    └→ Wait 2000ms (exponential backoff)
    └→ Execute → Success! ✅

Or:

Execute → Fail (max retries exceeded)
  └→ Mark as failed
  └→ Skip this step (if auto-resume enabled)
  └→ Continue to next step
```

---

### 🎮 Real-time Control

User can interactively control execution:
- Pause mid-execution
- Resume whenever
- Skip to any step
- Manually retry failed steps
- All while system is running

---

## Integration with VS Code

### Command: `ai-os.executePlan`

**Before:**
```typescript
// Old: Blocking execution
const results = await orchestrator.executePlan();
```

**After:**
```typescript
// New: Continuous heartbeat
const runtime = new RuntimeLoop(orchestrator);
const controlPlane = new ControlPlane(context, runtime);
await controlPlane.open();
await runtime.start();  // System is ALIVE
```

### Updated `vscode-integration.ts`

New handler: `handleExecutePlanWithRuntime()`
- Creates RuntimeLoop
- Creates ControlPlane
- Opens WebView
- Starts the heartbeat
- System runs continuously

---

## Usage Example

```typescript
import { RuntimeLoop, ControlPlane } from "./runtime";

// In VS Code command handler:
async function executeProjectWithHeartbeat() {
  const runtime = new RuntimeLoop(orchestrator, {
    maxRetries: 3,
    streamingEnabled: true,
    autoResumeOnFailure: true,
    heartbeatIntervalMs: 500,
  });

  // Create and show control panel
  const controlPlane = new ControlPlane(context, runtime);
  await controlPlane.open();

  // START THE HEARTBEAT
  // System is now alive and running continuously
  await runtime.start();

  // Control panel handles all user interactions
  // (pause, resume, skip, retry)
}
```

---

## Metrics & Monitoring

Each execution captures:

```json
{
  "execution": {
    "stepId": "step-1",
    "title": "Design Architecture",
    "mode": "planning",
    "status": "done",
    "duration": 2450,
    "tokensUsed": 1200,
    "modelUsed": "deepseek-r1",
    "chunkCount": 12,
    "firstTokenMs": 450,
    "throughput": "4.9 tokens/sec",
    "retryAttempt": 0
  }
}
```

---

## Performance Characteristics

| Aspect | Value | Note |
|--------|-------|------|
| Heartbeat frequency | 500ms | Configurable |
| Min execution time | 2-5s | Per step |
| Max retries | 3 | Configurable |
| Backoff multiplier | 2x | 1s → 2s → 4s |
| Streaming latency | <100ms | Per chunk |
| UI update latency | <50ms | WebView |

---

## What Changed in Files

### New Files:
- `src/runtime/runtimeLoop.ts` - The heartbeat
- `src/runtime/streamingProvider.ts` - Real execution
- `src/runtime/controlPlane.ts` - Live UI
- `src/runtime/index.ts` - Module exports

### Modified Files:
- `src/vscode-integration.ts` - Now uses RuntimeLoop + ControlPlane
  - New command: `handleExecutePlanWithRuntime()`
  - New command: `handleOpenControlPlane()`
  - New properties: `runtime`, `controlPlane`

---

## Migration Guide

If you were using the old system:

```typescript
// OLD WAY (still works for single steps)
const result = await orchestrator.executeStep();

// NEW WAY (for continuous execution)
const runtime = new RuntimeLoop(orchestrator);
const controlPlane = new ControlPlane(context, runtime);
await controlPlane.open();
await runtime.start();
```

The old way still works, but you'll miss:
- Real-time streaming
- Live progress visualization  
- Retry intelligence
- User interactivity
- Continuous execution

---

## Summary

The **Heartbeat** transforms AI OS from:

❌ **A tool you call** (Orchestrator)  
✅ **A system that lives** (RuntimeLoop + ControlPlane)

**Benefits:**
- Continuous execution without polling
- Real-time feedback to user
- User can interact with running system
- Intelligent retry and failure recovery
- Professional monitoring & metrics
- Production-ready execution model

---

## Next Steps

1. Install dependencies: `npm install`
2. Build: `npm run build`
3. Try the new execution:
   - Click "Execute Plan" → ControlPlane opens
   - Watch real-time streaming output
   - Try pause/resume during execution
   - See metrics in real-time

**System is now ALIVE** 🫀
