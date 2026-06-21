# Integration Guide: VS Code Extension

This document explains how to integrate the AI OS Engine into VS Code as a working extension.

## 📋 Prerequisites

- Node.js 18+
- VS Code 1.85+
- `vsce` CLI: `npm install -g @vscode/vsce`

## 🚀 Setup Steps

### 1. Install Dependencies

```bash
npm install
npm install -g @vscode/vsce
```

### 2. Configure API Keys

Create `.env.local` in workspace root:

```env
OPENROUTER_API_KEY=sk-or-xxxxxxxxxxxxx
# or
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
# or
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
```

Or set in VS Code settings:

```json
{
  "ai-os.provider": "openrouter",
  "ai-os.apiKey": "sk-or-xxxxxxxxxxxxx"
}
```

### 3. Build

```bash
npm run build
```

### 4. Run Extension in Debug Mode

Open VS Code command palette and run:

```
Debug: Select and Start Debugging
```

Select "Run Extension". This launches a new VS Code window with the extension loaded.

### 5. Test Commands

In the debug window:

1. Press `Ctrl+Shift+P` (Cmd+Shift+P on Mac)
2. Type "AI OS: Initialize Project"
3. Follow prompts

## 🎮 Available Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| `ai-os.initializeProject` | None | Create new AI project |
| `ai-os.executeStep` | `Ctrl+Alt+E` | Run current step |
| `ai-os.executePlan` | `Ctrl+Alt+A` | Run all remaining steps |
| `ai-os.surgicalEdit` | `Ctrl+Alt+S` | Apply targeted edit |
| `ai-os.showStatus` | `Ctrl+Alt+T` | Show project status |
| `ai-os.reset` | None | Reset all progress |

## 📁 Project Structure for VS Code

```
your-project/
├── .ai-os-state/
│   ├── PROJECT_MAP.json      # Project state
│   └── debug.log             # Execution logs
├── src/
│   ├── vscode-integration.ts # VS Code entry point
│   ├── core/                 # Core system
│   └── ...
├── dist/                     # Compiled output
├── package.json
└── tsconfig.json
```

## 🔧 VS Code Configuration

Users can configure AI OS in `.vscode/settings.json`:

```json
{
  "ai-os.provider": "openrouter",
  "ai-os.apiKey": "sk-or-xxxxxxxxxxxxx"
}
```

## 📦 Publishing to VS Code Marketplace

### 1. Create Publisher Account

- Go to https://aka.ms/vscode-publish
- Create publisher account (one-time)

### 2. Create Personal Access Token (PAT)

In Azure DevOps:
1. Go to `dev.azure.com`
2. Create new token with "Marketplace" scope
3. Copy token

### 3. Publish

```bash
vsce publish --pat <YOUR_PAT>
```

Or for specific version:

```bash
vsce publish patch  # bumps patch version
vsce publish minor  # bumps minor version
```

## 🧪 Debug Mode

Enable debug logs:

```bash
DEBUG=1 npm run build
```

Then in debug console, you'll see:

```
[DEBUG] [PERF] ContextCompiler.compile: 45ms
[DEBUG] [PERF] ProviderCall: 2341ms
```

## 🔗 Extension Architecture

```
VS Code
   ↓
vscode-integration.ts (activation)
   ↓
AIExtensionController (commands)
   ↓
Orchestrator (business logic)
   ↓
Core Engine (context + execution)
   ↓
State Manager (persistence)
```

## 📊 Testing Workflow

### Manual Testing

1. Open debug extension
2. `Ctrl+Shift+P` → "AI OS: Initialize Project"
3. Enter project name
4. `Ctrl+Shift+P` → "AI OS: Execute Step"
5. Check output in "AI OS Engine" panel

### Automated Testing (Future)

```bash
npm run test
```

## 🐛 Troubleshooting

### "No API key configured"

Set environment variable or VS Code setting

### "Model not found"

Check OpenRouter/GitHub Models token validity

### "State file corrupted"

Delete `.ai-os-state/PROJECT_MAP.json` and reinitialize

### Extension not activating

Check `dist/` exists: `npm run build`

## 📈 Next Steps

### Phase 2: UI/UX

- [ ] WebView sidebar
- [ ] Progress visualization
- [ ] Real-time output streaming
- [ ] File diff preview

### Phase 3: Advanced Features

- [ ] Verification loop
- [ ] Auto-rollback on failure
- [ ] Multi-provider cost estimation
- [ ] Execution history explorer

### Phase 4: Enterprise

- [ ] Team collaboration
- [ ] Audit logging
- [ ] Role-based access
- [ ] Metrics dashboard

## 💡 Pro Tips

1. **Set default model in router** for faster iterations
2. **Use surgical edit** for quick fixes (cheaper than full planning)
3. **Monitor tokens** - check analytics to optimize costs
4. **Version control** `.ai-os-state/` for project tracking

## 🤝 Contributing

To contribute improvements:

1. Fork the repo
2. Create feature branch: `git checkout -b feat/my-feature`
3. Commit changes: `git commit -am "Add feature"`
4. Push branch: `git push origin feat/my-feature`
5. Open PR

---

**Ready to go?** Start with:

```bash
npm install
npm run build
# Then debug in VS Code
```
