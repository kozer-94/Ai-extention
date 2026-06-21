# AI OS Engine - Core Architecture

**Production-grade Context Engine for AI-driven code execution inside VS Code**

## 🧠 System Overview

This is a **modular, extensible AI OS** built with clean engineering principles. Think of it as:

- **Orchestrator** = Master controller
- **Context Engine** = Intelligence layer
- **State Manager** = Long-term memory
- **Router** = Smart model selection
- **Providers** = Multi-provider abstraction
- **Protocols** = AI behavior guidelines

## 📁 Architecture

```
src/
├── core/
│   ├── context/           # Context engineering
│   │   ├── contextTypes.ts
│   │   ├── contextCompiler.ts
│   │   └── contextSelector.ts
│   ├── state/             # State machine
│   │   └── stateManager.ts
│   ├── engine/            # Execution loop
│   │   └── executionEngine.ts
│   ├── prompts/           # Protocol registry
│   │   └── protocolRegistry.ts
│   └── router/            # Model routing
│       └── modelRouter.ts
├── providers/             # AI provider abstraction
│   └── providerAbstraction.ts
├── orchestration/         # CORE BRAIN
│   └── orchestrator.ts
└── example.ts             # Usage demo
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Provider

Set environment variables:

```bash
export OPENROUTER_API_KEY="your-key"
# or for GitHub Models:
export GITHUB_MODELS_TOKEN="your-token"
# or for Anthropic:
export ANTHROPIC_API_KEY="your-key"
```

### 3. Build

```bash
npm run build
```

### 4. Use in Code

```typescript
import { Orchestrator } from "./orchestration/orchestrator";

const orchestrator = new Orchestrator({
  provider: "openrouter",
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Initialize project
orchestrator.initializeProject("My Project", [
  {
    title: "Step 1",
    files: ["src/file.ts"],
    mode: "execution",
  },
]);

// Execute
const result = await orchestrator.executeStep();
```

## 🧩 System Design Principles

### 1. Context Engineering
- **Smart context selection** - only pass relevant information
- **Scope locking** - restrict AI to specific files
- **Protocol-driven** - AI behavior guided by explicit rules

### 2. State Management
- **Persistent state** - PROJECT_MAP.json
- **Execution history** - track all AI decisions
- **Step-based execution** - one focused task per step

### 3. Execution Model
```
LOAD STATE
    ↓
BUILD CONTEXT
    ↓
ROUTE MODEL
    ↓
CALL AI
    ↓
APPLY RESULT
    ↓
UPDATE STATE
    ↓
NEXT STEP
```

### 4. Multi-Provider Support
- **OpenRouter** (default) - access 100+ models
- **GitHub Models** - free tier available
- **Anthropic** - high-quality reasoning
- **Fallback** - graceful degradation

## 🔮 Key Features

### ✅ Already Implemented
- [x] Context compiler with protocol injection
- [x] State machine with persistence
- [x] Model router with task classification
- [x] Multi-provider abstraction
- [x] Execution engine with retry logic
- [x] Orchestrator coordination layer
- [x] Surgical edit mode
- [x] Full lifecycle management

### 🚀 Ready for Next Phase
- [ ] VS Code command registration
- [ ] WebView UI panels
- [ ] Real-time progress tracking
- [ ] Verification loop (self-checking)
- [ ] Diff-based file patching
- [ ] Rollback mechanism
- [ ] Performance metrics

## 📊 Example Workflow

```typescript
// 1. Initialize
const orchestrator = new Orchestrator(providerConfig);

// 2. Set up project
orchestrator.initializeProject("Build Button Component", [
  {
    title: "Plan component structure",
    files: ["src/Button.tsx"],
    mode: "planning",
  },
  {
    title: "Implement component",
    files: ["src/Button.tsx"],
    mode: "execution",
  },
  {
    title: "Add tests",
    files: ["src/Button.test.tsx"],
    mode: "execution",
  },
]);

// 3. Execute step by step
while (true) {
  const info = orchestrator.getCurrentStep();
  console.log(`Executing: ${info.step.title}`);
  
  const result = await orchestrator.executeStep();
  if (!result.success) break;
}

// 4. Or execute full plan
const results = await orchestrator.executePlan();
```

## 🔒 Safety Features

1. **Surgical Protocol** - strict edit rules prevent unwanted changes
2. **Scope Locking** - AI only modifies listed files
3. **Step-based execution** - control flow is deterministic
4. **History tracking** - audit trail of all changes
5. **Fallback mechanism** - gracefully handle failures

## 🧠 How Context Engineering Works

Instead of:
```
User Input → AI → Code
```

We do:
```
User Input
    ↓
State Analysis
    ↓
Context Selection (what to pass to AI)
    ↓
Protocol Injection (how to behave)
    ↓
Router Selection (which model)
    ↓
Provider Execution (call API)
    ↓
Result Storage (save to state)
```

**This means**: The system is smart about WHAT information AI receives, not just relying on AI's intelligence.

## 📈 Scaling to "AI OS"

Current system is ready to become:

1. **Verification layer** - AI checks its own work
2. **Diff-based patching** - apply changes safely
3. **Multi-agent orchestration** - coordinate multiple AIs
4. **Live feedback loop** - real-time validation
5. **Self-improving router** - learn which models work best

## 💡 Engineering Philosophy

This isn't "just call an AI API". It's:

- **Control systems thinking** - what information flow maximizes correctness?
- **State machine design** - predictable, debuggable execution
- **Context engineering** - the right context beats the best model
- **Separation of concerns** - each module has ONE job
- **Production-ready** - no placeholders, no TODOs

## 📝 License

MIT
