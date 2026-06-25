import { ContextCompiler } from "../../../core/context/contextCompiler";
import { ProjectMap } from "../../../core/context/contextTypes";
import * as protocols from "../../../core/prompts/protocolRegistry";

function makeProjectMap(overrides: Partial<ProjectMap> = {}): ProjectMap {
  const now = Date.now();
  return {
    id: "test-project",
    name: "Test Project",
    currentStep: 0,
    steps: [
      {
        id: 0,
        title: "Build component",
        files: ["src/Button.tsx"],
        status: "pending",
        mode: "execution",
        createdAt: now,
      },
    ],
    history: [],
    metadata: { createdAt: now, updatedAt: now, version: "1.0.0" },
    ...overrides,
  };
}

describe("ContextCompiler", () => {
  describe("compile", () => {
    it("includes the correct protocol for execution mode", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "execution");

      expect(result).toContain(protocols.EXECUTION_PROTOCOL);
      expect(result).toContain("[CURRENT GOAL]");
      expect(result).toContain("Build component");
    });

    it("includes the correct protocol for planning mode", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "planning");

      expect(result).toContain(protocols.PLANNING_PROTOCOL);
    });

    it("includes the correct protocol for surgical mode", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "surgical");

      expect(result).toContain(protocols.SURGICAL_PROTOCOL);
    });

    it("includes the correct protocol for reasoning mode", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "reasoning");

      expect(result).toContain(protocols.REASONING_PROTOCOL);
    });

    it("includes scope files in output", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "execution");

      expect(result).toContain("[SCOPE FILES]");
      expect(result).toContain("src/Button.tsx");
    });

    it("shows 'No files specified' when step has no files", () => {
      const state = makeProjectMap({
        steps: [
          {
            id: 0,
            title: "Planit",
            files: [],
            status: "pending",
            mode: "planning",
            createdAt: Date.now(),
          },
        ],
      });
      const result = ContextCompiler.compile(state, "planning");

      expect(result).toContain("No files specified");
    });

    it("includes execution mode in uppercase", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "execution");

      expect(result).toContain("[EXECUTION MODE]");
      expect(result).toContain("EXECUTION");
    });

    it("includes strict rules section", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "execution");

      expect(result).toContain("[STRICT RULES]");
      expect(result).toContain("Work ONLY within specified files");
    });

    it("includes constraints from context", () => {
      const state = makeProjectMap();
      const result = ContextCompiler.compile(state, "execution");

      expect(result).toContain("[CONSTRAINTS]");
      expect(result).toContain("No feature creep");
    });
  });

  describe("estimateTokens", () => {
    it("estimates ~1 token per 4 characters", () => {
      expect(ContextCompiler.estimateTokens("")).toBe(0);
      expect(ContextCompiler.estimateTokens("abcd")).toBe(1);
      expect(ContextCompiler.estimateTokens("abcde")).toBe(2);
      expect(ContextCompiler.estimateTokens("a".repeat(100))).toBe(25);
    });

    it("rounds up for partial tokens", () => {
      expect(ContextCompiler.estimateTokens("ab")).toBe(1);
      expect(ContextCompiler.estimateTokens("abc")).toBe(1);
    });
  });
});
