/**
 * AI OS Engine - Example Usage
 */

import { Orchestrator } from "./orchestration/orchestrator";
import { ProviderConfig } from "./core/context/contextTypes";
import * as dotenv from "dotenv";

// load .env safely
dotenv.config();

/**
 * Example: Initialize and run a project plan
 */
async function exampleProjectExecution() {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    console.error("❌ Missing OPENROUTER_API_KEY in .env");
    process.exit(1);
  }

  const providerConfig: ProviderConfig = {
    provider: "openrouter",
    apiKey,
  };

  const orchestrator = new Orchestrator(providerConfig);

  const plan = orchestrator.initializeProject("Build React Component", [
    {
      title: "Plan component architecture",
      description: "Design component structure and props",
      files: ["src/components/Button.tsx"],
      mode: "planning",
    },
    {
      title: "Implement Button component",
      description: "Create Button component with TypeScript types",
      files: ["src/components/Button.tsx"],
      mode: "execution",
    },
    {
      title: "Add unit tests",
      description: "Write Jest tests for Button component",
      files: ["src/components/Button.test.tsx"],
      mode: "execution",
    },
  ]);

  console.log("📋 Project initialized:", plan.name);

  while (true) {
    const current = orchestrator.getCurrentStep();

    if (!current.step) break;

    console.log(
      `\n🚀 Step ${current.progress.currentStep}/${current.progress.totalSteps}`
    );
    console.log(`👉 ${current.step.title}`);

    const result = await orchestrator.executeStep();

    if (result.output) {
      process.stdout.write(result.output);
    }

    if (result.success) {
      console.log("✅ Done | tokens:", result.tokensUsed);
      continue;
    }

    console.log("❌ Failed:", result.output);
    break;
  }

  const finalState = orchestrator.getState();

  console.log("\n📊 FINAL:");
  console.log("Steps executed:", finalState.history.length);
}

/**
 * Example: Surgical edit
 */
async function exampleSurgicalEdit() {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    console.error("❌ Missing OPENROUTER_API_KEY in .env");
    process.exit(1);
  }

  const orchestrator = new Orchestrator({
    provider: "openrouter",
    apiKey,
  });

  console.log("🔪 Running surgical edit...");

  const result = await orchestrator.surgicalEdit(
    "In src/components/Button.tsx, add preventDefault before onClick"
  );

  console.log(result.success ? "✅ SUCCESS" : "❌ FAILED");
  console.log(result.output);
}

// run automatically
(async () => {
  console.log("KEY LOADED:", !!process.env.OPENROUTER_API_KEY);
  console.log("NODE =", process.version);
  console.log("KEY PREFIX =", process.env.OPENROUTER_API_KEY?.slice(0, 10));
  console.log("TESTING CONNECTION...");

  const res = await fetch("https://openrouter.ai/api/v1/models");
  console.log("STATUS =", res.status);
  console.log(await res.text());
  process.exit(0);

  await exampleProjectExecution();

  console.log("\n🎉 DONE");
})();