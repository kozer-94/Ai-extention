import {
  ProviderFactory,
  OpenRouterProvider,
  GitHubModelsProvider,
  AnthropicProvider,
} from "../../providers/providerAbstraction";
import { OpenCodeProvider } from "../../providers/opencodeProvider";
import { ProviderConfig } from "../../core/context/contextTypes";

describe("ProviderFactory", () => {
  const config: ProviderConfig = {
    provider: "opencode",
    apiKey: "test-key",
  };

  describe("create", () => {
    it("creates OpenCodeProvider for 'opencode'", () => {
      const provider = ProviderFactory.create("opencode", config);
      expect(provider).toBeDefined();
    });

    it("creates OpenCodeProvider for 'openrouter'", () => {
      const provider = ProviderFactory.create("openrouter", config);
      expect(provider).toBeDefined();
    });

    it("creates GitHubModelsProvider for 'github'", () => {
      const provider = ProviderFactory.create("github", config);
      expect(provider).toBeInstanceOf(GitHubModelsProvider);
    });

    it("creates AnthropicProvider for 'anthropic'", () => {
      const provider = ProviderFactory.create("anthropic", config);
      expect(provider).toBeInstanceOf(AnthropicProvider);
    });

    it("defaults to OpenCodeProvider for unknown providers", () => {
      const provider = ProviderFactory.create("unknown", config);
      expect(provider).toBeDefined();
    });
  });
});

describe("OpenRouterProvider", () => {
  describe("validateConfig", () => {
    it("returns true when apiKey is set", () => {
      const provider = new OpenRouterProvider({
        provider: "openrouter",
        apiKey: "key123",
      });
      expect(provider.validateConfig()).toBe(true);
    });

    it("returns false when apiKey is missing", () => {
      const provider = new OpenRouterProvider({
        provider: "openrouter",
      });
      expect(provider.validateConfig()).toBe(false);
    });
  });

  describe("call", () => {
    it("throws when config is invalid", async () => {
      const provider = new OpenRouterProvider({ provider: "openrouter" });
      await expect(
        provider.call({ model: "test", prompt: "hello" })
      ).rejects.toThrow("OpenCode API key not configured");
    });
  });
});

describe("GitHubModelsProvider", () => {
  describe("validateConfig", () => {
    it("returns true when apiKey is set", () => {
      const provider = new GitHubModelsProvider({
        provider: "opencode",
        apiKey: "token123",
      });
      expect(provider.validateConfig()).toBe(true);
    });

    it("returns false when apiKey is missing", () => {
      const provider = new GitHubModelsProvider({
        provider: "opencode",
      });
      expect(provider.validateConfig()).toBe(false);
    });
  });

  describe("call", () => {
    it("throws when config is invalid", async () => {
      const provider = new GitHubModelsProvider({ provider: "opencode" });
      await expect(
        provider.call({ model: "test", prompt: "hello" })
      ).rejects.toThrow("GitHub Models token not configured");
    });
  });
});

describe("AnthropicProvider", () => {
  describe("validateConfig", () => {
    it("returns true when apiKey is set", () => {
      const provider = new AnthropicProvider({
        provider: "opencode",
        apiKey: "sk-ant-123",
      });
      expect(provider.validateConfig()).toBe(true);
    });

    it("returns false when apiKey is missing", () => {
      const provider = new AnthropicProvider({
        provider: "opencode",
      });
      expect(provider.validateConfig()).toBe(false);
    });
  });

  describe("call", () => {
    it("throws when config is invalid", async () => {
      const provider = new AnthropicProvider({ provider: "opencode" });
      await expect(
        provider.call({ model: "test", prompt: "hello" })
      ).rejects.toThrow("Anthropic API key not configured");
    });
  });
});

describe("OpenRouterProvider (with mocked fetch)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("calls the API and returns parsed response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            { message: { content: "hello world" }, finish_reason: "stop" },
          ],
          usage: { total_tokens: 42 },
        }),
    });

    const provider = new OpenRouterProvider({
      provider: "openrouter",
      apiKey: "key",
    });

    const response = await provider.call({
      model: "test-model",
      prompt: "greet me",
      maxTokens: 100,
      temperature: 0.5,
    });

    expect(response.content).toBe("hello world");
    expect(response.tokensUsed).toBe(42);
    expect(response.model).toBe("test-model");
  });

  it("throws on non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.resolve("Internal Server Error"),
    });

    const provider = new OpenRouterProvider({
      provider: "openrouter",
      apiKey: "key",
    });

    await expect(
      provider.call({ model: "m", prompt: "p" })
    ).rejects.toThrow("OpenCode call failed");
  });

  it("throws on empty content", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: "" } }],
        }),
    });

    const provider = new OpenRouterProvider({
      provider: "openrouter",
      apiKey: "key",
    });

    await expect(
      provider.call({ model: "m", prompt: "p" })
    ).rejects.toThrow("OpenCode call failed");
  });
});

describe("GitHubModelsProvider (with mocked fetch)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("calls the API and returns parsed response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            { message: { content: "github response" }, finish_reason: "stop" },
          ],
          usage: { total_tokens: 55 },
        }),
    });

    const provider = new GitHubModelsProvider({
      provider: "opencode",
      apiKey: "token",
    });

    const response = await provider.call({
      model: "gpt-4",
      prompt: "hello",
    });

    expect(response.content).toBe("github response");
    expect(response.tokensUsed).toBe(55);
  });

  it("throws on non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
    });

    const provider = new GitHubModelsProvider({
      provider: "opencode",
      apiKey: "token",
    });

    await expect(
      provider.call({ model: "m", prompt: "p" })
    ).rejects.toThrow("GitHub Models call failed");
  });
});

describe("AnthropicProvider (with mocked fetch)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("calls the API and returns parsed response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          content: [{ text: "anthropic response" }],
          usage: { input_tokens: 10, output_tokens: 20 },
          stop_reason: "end_turn",
        }),
    });

    const provider = new AnthropicProvider({
      provider: "opencode",
      apiKey: "sk-ant",
    });

    const response = await provider.call({
      model: "claude-3",
      prompt: "hello",
    });

    expect(response.content).toBe("anthropic response");
    expect(response.tokensUsed).toBe(30);
    expect(response.stopReason).toBe("end_turn");
  });

  it("throws on non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
    });

    const provider = new AnthropicProvider({
      provider: "opencode",
      apiKey: "sk-ant",
    });

    await expect(
      provider.call({ model: "m", prompt: "p" })
    ).rejects.toThrow("Anthropic call failed");
  });
});

describe("OpenCodeProvider (with mocked fetch)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("calls the API and returns parsed response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: "opencode response" } }],
          usage: { total_tokens: 33 },
        }),
    });

    const provider = new OpenCodeProvider({
      provider: "opencode",
      apiKey: "key",
    });

    const response = await provider.call({
      model: "qwen/qwen-max",
      prompt: "hello",
    });

    expect(response.content).toBe("opencode response");
    expect(response.tokensUsed).toBe(33);
  });

  it("throws on non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.resolve("server error"),
    });

    const provider = new OpenCodeProvider({
      provider: "opencode",
      apiKey: "key",
    });

    await expect(
      provider.call({ model: "m", prompt: "p" })
    ).rejects.toThrow("OpenCode API Error");
  });

  it("returns fallback content when choices are empty", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          output: "fallback output",
          usage: { total_tokens: 10 },
        }),
    });

    const provider = new OpenCodeProvider({
      provider: "opencode",
      apiKey: "key",
    });

    const response = await provider.call({
      model: "m",
      prompt: "p",
    });

    expect(response.content).toBe("fallback output");
  });
});
