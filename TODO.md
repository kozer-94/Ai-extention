# Provider Swap Layer TODO

- [x] Add new provider: `src/providers/opencodeProvider.ts`
- [x] Update provider factory in `src/providers/providerAbstraction.ts` to support `opencode`
- [x] Update provider union types in `src/core/context/contextTypes.ts`
- [x] Switch routing defaults to `opencode` in `src/core/router/modelRouter.ts`
- [x] Run TypeScript check to validate changes
- [x] Update `runFullPlan` in `src/core/engine/executionEngine.ts` with loop-safety logic.
- [x] Verify `StateManager.nextStep(state)` remains in `runStep` after success.
- [x] Mark completed items after code update.
