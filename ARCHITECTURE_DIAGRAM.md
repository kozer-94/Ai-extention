# 🧠 AI OS Engine - System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                     ╔════════════════════════════════════╗                │
│                     ║   AI OS ENGINE - CORE BRAIN       ║                │
│                     ║   (Orchestrator - Master Control)  ║                │
│                     ╚════════════════════════════════════╝                │
│                                    │                                      │
│         ┌──────────────────────────┼──────────────────────────┐           │
│         │                          │                          │           │
│         ▼                          ▼                          ▼           │
│   ╔═══════════╗              ╔═══════════╗            ╔════════════╗    │
│   ║  Context  ║              ║   State   ║            ║ Execution  ║    │
│   ║ Engineering║              ║ Management║            ║  Engine    ║    │
│   ╚═════╤═════╝              ╚═════╤═════╝            ╚════╤═══════╝    │
│         │                          │                       │              │
│         ├─ ContextCompiler         ├─ StateManager         ├─ Router     │
│         ├─ ContextSelector         └─ PROJECT_MAP.json     ├─ Provider   │
│         └─ Protocols                                       └─ Lifecycle  │
│                                                                            │
│         ┌──────────────────────────────────────────────────┐              │
│         │                                                  │              │
│         ▼                          ▼                       ▼              │
│   ╔══════════════╗          ╔════════════╗          ╔═══════════╗       │
│   ║   PROTOCOLS  ║          ║   ROUTER   ║          ║ PROVIDERS ║       │
│   ╠══════════════╣          ╠════════════╣          ╠═══════════╣       │
│   ║ • Planning   ║          ║ • Classify ║          ║ • OpenRouter      │
│   ║ • Execution  ║          ║ • Route    ║          ║ • GitHub Models   │
│   ║ • Surgical   ║          ║ • Select   ║          ║ • Anthropic       │
│   ║ • Reasoning  ║          ║ • Optimize ║          ║ • Fallback        │
│   ╚══════════════╝          ╚════════════╝          ╚═══════════╝       │
│                                                                            │
│                   ╔════════════════════════════════╗                     │
│                   ║   EXECUTION LOOP (THE CYCLE)   ║                     │
│                   ╠════════════════════════════════╣                     │
│                   ║                                ║                     │
│    ┌──────────────┐                                ║                     │
│    │ LOAD STATE   │                                ║                     │
│    └──────┬───────┘                                ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ BUILD CONTEXT   │ ◄────── Protocol Injection  ║                     │
│    └──────┬──────────┘                             ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ ROUTE MODEL     │ ◄────── Task Classification ║                     │
│    └──────┬──────────┘                             ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ CALL AI API     │ ◄────── Provider Selection  ║                     │
│    └──────┬──────────┘                             ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ APPLY RESULT    │                             ║                     │
│    └──────┬──────────┘                             ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ UPDATE STATE    │ ◄────── Persistence Layer   ║                     │
│    └──────┬──────────┘                             ║                     │
│           │                                        ║                     │
│    ┌──────▼──────────┐                             ║                     │
│    │ NEXT STEP       │                             ║                     │
│    └─────────────────┘                             ║                     │
│                                                    ║                     │
│                   ╚════════════════════════════════╝                     │
│                                                                            │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                    VS CODE EXTENSION INTEGRATION                            │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────┐     │
│   │               User Commands (Command Palette)                   │     │
│   │  • AI OS: Initialize Project                                   │     │
│   │  • AI OS: Execute Step        (Ctrl+Alt+E)                    │     │
│   │  • AI OS: Execute Plan        (Ctrl+Alt+A)                    │     │
│   │  • AI OS: Surgical Edit       (Ctrl+Alt+S)                    │     │
│   │  • AI OS: Show Status         (Ctrl+Alt+T)                    │     │
│   │  • AI OS: Reset Project                                        │     │
│   └─────────────┬──────────────────────────────────────────────────┘     │
│                 │                                                         │
│                 ▼                                                         │
│   ┌────────────────────────────┐        ┌──────────────────┐            │
│   │ AIExtensionController      │        │ Status Bar       │            │
│   │ (Command Handler)          │───────▶│ (Progress)       │            │
│   └────────────┬───────────────┘        └──────────────────┘            │
│                │                                                         │
│                ▼                                                         │
│   ┌────────────────────────────┐        ┌──────────────────┐            │
│   │ Orchestrator               │        │ Output Channel   │            │
│   │ (Business Logic)           │───────▶│ (Logs)           │            │
│   └────────────┬───────────────┘        └──────────────────┘            │
│                │                                                         │
│                ▼                                                         │
│   ┌────────────────────────────┐                                       │
│   │ AI OS Engine Core          │                                       │
│   │ (Everything Above)         │                                       │
│   └────────────────────────────┘                                       │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                     DATA FLOW (ProjectMap State)                           │
│                                                                             │
│  PROJECT_MAP.json (Disk - Persistent)                                      │
│  ├─ id: "ai-os-1234567890"                                                │
│  ├─ name: "Build Feature"                                                 │
│  ├─ currentStep: 1 (current execution position)                            │
│  │                                                                         │
│  ├─ steps: [  (planned work)                                              │
│  │    ├─ Step 0: {status: "done", mode: "planning", files: [...]}        │
│  │    ├─ Step 1: {status: "running", mode: "execution", files: [...]}    │
│  │    └─ Step 2: {status: "pending", mode: "surgical", files: [...]}     │
│  │  ]                                                                     │
│  │                                                                         │
│  ├─ history: [  (execution records - audit trail)                        │
│  │    ├─ {stepId: 0, model: "deepseek-r1", result: "...", tokens: 2341} │
│  │    └─ {stepId: 1, model: "qwen-coder", result: "...", tokens: 1256}  │
│  │  ]                                                                     │
│  │                                                                         │
│  └─ metadata: {createdAt, updatedAt, version}                            │
│                                                                             │
│  STATE MUTATIONS:                                                          │
│  • updateStepStatus(stepId, newStatus) → persist                         │
│  • recordExecution(record) → append to history                           │
│  • nextStep() → increment currentStep                                    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                      CONTEXT ENGINEERING FLOW                              │
│                                                                             │
│  Current State                                                             │
│     │                                                                      │
│     ├─ What files need modification?                                      │
│     ├─ What decisions were made before?                                   │
│     └─ What constraints apply?                                            │
│                                                                             │
│     ▼                                                                      │
│  ContextSelector.build()                                                   │
│     │                                                                      │
│     └─ Returns: ONLY relevant information                                 │
│           • Goal of current step                                          │
│           • Files to modify                                               │
│           • Last 5 execution records (not 100)                           │
│           • Constraints (scope-locked)                                    │
│                                                                             │
│     ▼                                                                      │
│  ContextCompiler.compile()                                                │
│     │                                                                      │
│     ├─ Inject Protocol (PLANNING/EXECUTION/SURGICAL)                     │
│     ├─ Add Context Snapshot                                              │
│     ├─ Add Constraints                                                   │
│     └─ Add Execution Rules                                               │
│                                                                             │
│     ▼                                                                      │
│  Final Prompt = Protocol + Context + Constraints + Rules                 │
│                                                                             │
│  ✓ AI gets EXACTLY what it needs                                         │
│  ✓ No feature creep                                                      │
│  ✓ No unrelated changes                                                  │
│  ✓ Predictable behavior                                                  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                        ROUTER DECISION TREE                                │
│                                                                             │
│  Task Classification:                                                     │
│                                                                             │
│  Input: User prompt/task                                                  │
│     │                                                                      │
│     ├─ Contains "plan" / "architecture"?  ──► PLANNING  ┐                │
│     │                                                     │                │
│     ├─ Contains "fix" / "change" / "patch"?  ──► SURGICAL┤                │
│     │                                                     ├─▶ MODEL ROUTE │
│     ├─ Contains "code" / "build" / "create"? ──► EXECUTION┤              │
│     │                                                     │                │
│     ├─ Contains "why" / "explain"?  ──► REASONING        │                │
│     │                                                     │                │
│     └─ Length > 5000 tokens?  ──► LONG_CONTEXT          ┘                │
│                                                                             │
│  MODEL SELECTION:                                                         │
│                                                                             │
│  PLANNING      ──▶ deepseek-r1 (best reasoning)                          │
│  EXECUTION     ──▶ qwen-coder (best code quality)                        │
│  SURGICAL      ──▶ qwen-coder (precision edits)                          │
│  REASONING     ──▶ deepseek-r1 (chain-of-thought)                        │
│  LONG_CONTEXT  ──▶ qwen-long (200k context window)                       │
│                                                                             │
│  Fallback Chain: Primary ──▶ Secondary ──▶ Anthropic ──▶ Generic         │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                    PROVIDER ABSTRACTION LAYER                              │
│                                                                             │
│  AIProvider (Abstract Interface)                                           │
│     │                                                                      │
│     ├─▶ OpenRouterProvider                                               │
│     │     └─ call(request) ──▶ POST /chat/completions                   │
│     │     └─ 100+ models supported                                       │
│     │                                                                      │
│     ├─▶ GitHubModelsProvider                                             │
│     │     └─ call(request) ──▶ POST /inference/models/...               │
│     │     └─ Free tier available                                         │
│     │                                                                      │
│     └─▶ AnthropicProvider                                                │
│           └─ call(request) ──▶ POST /v1/messages                        │
│           └─ Claude family models                                        │
│                                                                             │
│  Each provider returns: {content, model, tokensUsed, stopReason}         │
│  Factory pattern allows easy swapping at runtime                          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

EXECUTION LIFECYCLE:

  ┌─────────────────┐
  │ Project Start   │
  └────────┬────────┘
           │
           ▼
  ┌─────────────────────────────┐
  │ Step 0: PENDING → RUNNING   │
  │ • Set status = RUNNING      │
  │ • Compile context           │
  │ • Route model               │
  │ • Call AI                   │
  │ • Get result                │
  │ • Record execution          │
  │ • Set status = DONE         │
  │ • Advance to step 1         │
  └────────┬────────────────────┘
           │
           ▼
  ┌─────────────────────────────┐
  │ Step 1: PENDING → RUNNING   │
  │ (repeat)                    │
  └────────┬────────────────────┘
           │
          ...
           │
           ▼
  ┌─────────────────┐
  │ All Done!       │
  │ Project Success │
  └─────────────────┘

SUCCESS:
  • State persisted ✓
  • History recorded ✓
  • Predictable flow ✓
  • Zero feature creep ✓
  • Full audit trail ✓
```

---

## 🔑 Key Design Principles Visualized

**Before (Traditional AI):**
```
User Input ──▶ [AI thinks + decides] ──▶ Code
                    (black box)
                    
Problem: AI might do anything
```

**After (AI OS Engine):**
```
User Input
    │
    ├─▶ [System decides WHAT to pass to AI]
    ├─▶ [System decides HOW AI should behave]
    ├─▶ [System decides WHICH model to use]
    │
    ▼
[AI executes EXACTLY what's asked]
    │
    ▼
[System validates + persists result]
    │
    ▼
Code (predictable)

Control: System controls AI behavior, not vice versa
```

---

**This diagram shows why this system scales to "AI OS": Every component is independent, modular, and replaceable.**
