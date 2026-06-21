# Quick Reference Guide

**AI OS Engine - Command Reference & Architecture Quick Facts**

## 🚀 Get Started (30 seconds)

```bash
npm install
npm run build
npm run dev  # watch mode
```

## 💻 Core API (How to Use)

```typescript
import { Orchestrator } from "./orchestration/orchestrator";

// 1. Create orchestrator
const ai = new Orchestrator({
  provider: "openrouter",
  apiKey: process.env.OPENROUTER_API_KEY,
});

// 2. Initialize project
ai.initializeProject("My Project", [
  {
    title: "Build Feature",
    files: ["src/feature.ts"],
    mode: "execution",
  },
]);

// 3. Execute
const result = await ai.executeStep();

// 4. Check state
const state = ai.getState();
console.log(state.currentStep, state.steps.length);
```

## 🧠 System Concepts

| Concept | Purpose |
|---------|---------|
| **Orchestrator** | Master controller - single entry point |
| **ProjectMap** | Full project state (persistent) |
| **ContextCompiler** | Builds AI prompts with constraints |
| **ModelRouter** | Selects best model for task |
| **ExecutionEngine** | Runs AI calls + state updates |
| **Providers** | Abstraction for OpenRouter/GitHub/Anthropic |
| **Protocols** | AI behavior guidelines (Planning/Execution/Surgical) |

## 📊 Data Flow

```
User Command
    ↓
Orchestrator.executeStep()
    ↓
StateManager.load()
    ↓
ContextCompiler.compile()
    ↓
RoutingEngine.resolve()
    ↓
ProviderFactory.create()
    ↓
AIProvider.call()
    ↓
ExecutionResult
    ↓
StateManager.save()
```

## 🔄 State Machine

```
PENDING → RUNNING → DONE
  ↓
  ├─→ FAILED
  └─→ SKIPPED
```

## 🎯 Protocols (Behavior Rules)

| Protocol | When to Use | AI Role |
|----------|------------|---------|
| **PLANNING** | Initial design | Architect |
| **EXECUTION** | Feature building | Developer |
| **SURGICAL** | Precise edits | Surgeon |
| **REASONING** | Explain decisions | Analyst |

## 🔌 File Structure Summary

```
src/
├── core/              # Core engine
│   ├── context/       # Intelligence layer
│   ├── state/         # Persistence
│   ├── engine/        # Execution loop
│   ├── prompts/       # AI protocols
│   └── router/        # Model selection
├── providers/         # AI APIs
├── orchestration/     # BRAIN (entry point)
└── vscode-integration.ts (VS Code commands)
```

## 📈 Metrics to Track

- **Success Rate**: % of steps that succeed
- **Token Efficiency**: tokens used per step
- **Cost per Step**: $$ spent on average
- **Model Performance**: which models work best
- **Execution Time**: how long steps take

## 🔐 Security Checklist

- [x] API keys from env vars only
- [x] File restrictions enforced
- [x] No code execution (text output only)
- [x] Audit trail in history
- [x] Human approval before changes

## ⚡ Performance Tips

1. **Use surgical mode** for small changes (cheaper)
2. **Batch related steps** together
3. **Monitor token usage** - optimize prompts
4. **Choose right model** - let router do it
5. **Cache context** when possible

## 🛠️ Common Tasks

### Initialize New Project

```typescript
orchestrator.initializeProject("Project Name", steps);
```

### Run Single Step

```typescript
const result = await orchestrator.executeStep();
```

### Run Full Plan

```typescript
const results = await orchestrator.executePlan();
```

### Apply Surgical Edit

```typescript
const result = await orchestrator.surgicalEdit("Change onClick handler");
```

### Check Progress

```typescript
const info = orchestrator.getCurrentStep();
console.log(info.progress.percentComplete); // 0-100
```

### Get History

```typescript
const history = orchestrator.getHistory(10); // last 10 steps
```

### Reset

```typescript
orchestrator.reset();
```

## 🔍 Debugging

Enable debug logs:

```bash
DEBUG=1 npm run dev
```

View logs:

```bash
cat .ai-os-state/debug.log
```

Performance metrics:

```typescript
import { DEBUG } from "./debug-utils";

const end = DEBUG.perf.start("myTask");
// ... do work ...
end(); // logs duration

DEBUG.perf.print(); // show all metrics
```

## 📦 Deployment

### As NPM Package

```bash
npm publish
```

### As VS Code Extension

```bash
vsce publish  # requires PAT token
```

### As Standalone CLI

```bash
npm run build
node dist/src/example.js
```

## 🚨 Error Handling

```typescript
try {
  const result = await orchestrator.executeStep();
  if (!result.success) {
    console.error(result.output);
  }
} catch (error) {
  // Handle network/API errors
}
```

## 💾 State Files

```
.ai-os-state/
├── PROJECT_MAP.json   # Full project state
└── debug.log          # Execution log
```

PROJECT_MAP.json structure:

```json
{
  "id": "project-1234567890",
  "name": "My Project",
  "currentStep": 0,
  "steps": [...],
  "history": [...],
  "metadata": {
    "createdAt": 1234567890,
    "updatedAt": 1234567890,
    "version": "1.0.0"
  }
}
```

## 🎓 Learning Path

1. **Start Here**: Read `README.md`
2. **Understand System**: Read `ARCHITECTURE.md`
3. **Try It Out**: Run `example.ts`
4. **Integrate with VS Code**: Read `VSCODE_INTEGRATION.md`
5. **Extend**: Add custom protocols or providers

## 🔮 Future Upgrades

- [ ] Verification loop (AI checks own work)
- [ ] WebView dashboard
- [ ] Real-time streaming
- [ ] Multi-agent orchestration
- [ ] Self-learning router
- [ ] Diff-based patching
- [ ] Auto-rollback

## 📞 Support Matrix

| Issue | Solution |
|-------|----------|
| No API key | Set env var or VS Code setting |
| Model not found | Check provider token/key |
| State corrupted | Delete `.ai-os-state/PROJECT_MAP.json` |
| Extension not loading | Run `npm run build` |
| High token usage | Use surgical mode or cheaper model |

---

**Pro Tip**: This system is designed to scale from "VS Code Extension" → "Full AI OS" without redesign. Each layer is independent and replaceable.
