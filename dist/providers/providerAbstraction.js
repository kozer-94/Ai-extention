"use strict";
/**
 * Provider Abstraction Layer
 * Unified interface for all AI providers (OpenRouter, GitHub, Anthropic)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderFactory = exports.AnthropicProvider = exports.GitHubModelsProvider = exports.OpenRouterProvider = void 0;
const opencodeProvider_1 = require("./opencodeProvider");
/**
 * Abstract provider interface
 */
class AIProvider {
    constructor(config) {
        this.config = config;
    }
}
/**
 * OpenCode-backed provider (kept class name for compatibility)
 */
class OpenRouterProvider extends AIProvider {
    constructor() {
        super(...arguments);
        this.baseURL = "https://opencode.ai/zen/v1";
    }
    validateConfig() {
        return !!this.config.apiKey;
    }
    async call(request) {
        if (!this.validateConfig()) {
            throw new Error("OpenCode API key not configured");
        }
        try {
            const response = await fetch(`${this.baseURL}/chat/completions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
                body: JSON.stringify({
                    model: request.model,
                    messages: [
                        {
                            role: "user",
                            content: request.prompt,
                        },
                    ],
                    max_tokens: request.maxTokens ?? 1000,
                    temperature: request.temperature ?? 0.7,
                    stream: false,
                }),
            });
            if (!response || !response.ok) {
                const text = await response.text().catch(() => "");
                throw new Error(`OpenCode HTTP Error: ${response.status} ${text}`);
            }
            const data = await response.json();
            const content = data?.choices?.[0]?.message?.content;
            if (!content) {
                throw new Error("OpenCode returned empty content");
            }
            return {
                content,
                model: request.model,
                tokensUsed: data?.usage?.total_tokens || 0,
                stopReason: data?.choices?.[0]?.finish_reason,
            };
        }
        catch (error) {
            throw new Error(`OpenCode call failed: ${error}`);
        }
    }
}
exports.OpenRouterProvider = OpenRouterProvider;
/**
 * GitHub Models Provider
 */
class GitHubModelsProvider extends AIProvider {
    constructor() {
        super(...arguments);
        this.baseURL = "https://models.inference.ai.azure.com";
    }
    validateConfig() {
        return !!this.config.apiKey;
    }
    async call(request) {
        if (!this.validateConfig()) {
            throw new Error("GitHub Models token not configured");
        }
        try {
            const response = await fetch(`${this.baseURL}/chat/completions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${this.config.apiKey}`,
                },
                body: JSON.stringify({
                    model: request.model,
                    messages: [
                        {
                            role: "user",
                            content: request.prompt,
                        },
                    ],
                    max_tokens: request.maxTokens || 2048,
                    temperature: request.temperature || 0.7,
                }),
            });
            if (!response.ok) {
                throw new Error(`GitHub Models API error: ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            return {
                content: data.choices[0].message.content,
                model: request.model,
                tokensUsed: data.usage?.total_tokens || 0,
                stopReason: data.choices[0].finish_reason,
            };
        }
        catch (error) {
            throw new Error(`GitHub Models call failed: ${error}`);
        }
    }
}
exports.GitHubModelsProvider = GitHubModelsProvider;
/**
 * Anthropic Provider
 */
class AnthropicProvider extends AIProvider {
    constructor() {
        super(...arguments);
        this.baseURL = "https://api.anthropic.com";
    }
    validateConfig() {
        return !!this.config.apiKey;
    }
    async call(request) {
        if (!this.validateConfig()) {
            throw new Error("Anthropic API key not configured");
        }
        try {
            const response = await fetch(`${this.baseURL}/v1/messages`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": this.config.apiKey || "",
                    "anthropic-version": "2023-06-01",
                },
                body: JSON.stringify({
                    model: request.model,
                    max_tokens: request.maxTokens || 4096,
                    messages: [
                        {
                            role: "user",
                            content: request.prompt,
                        },
                    ],
                }),
            });
            if (!response.ok) {
                throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            return {
                content: data.content[0].text,
                model: request.model,
                tokensUsed: data.usage.output_tokens + data.usage.input_tokens,
                stopReason: data.stop_reason,
            };
        }
        catch (error) {
            throw new Error(`Anthropic call failed: ${error}`);
        }
    }
}
exports.AnthropicProvider = AnthropicProvider;
/**
 * Provider Factory: Create appropriate provider instance
 */
class ProviderFactory {
    static create(providerName, config) {
        switch (providerName) {
            case "opencode":
                return new opencodeProvider_1.OpenCodeProvider(config);
            case "openrouter":
                return new opencodeProvider_1.OpenCodeProvider(config);
            case "github":
                return new GitHubModelsProvider(config);
            case "anthropic":
                return new AnthropicProvider(config);
            default:
                return new opencodeProvider_1.OpenCodeProvider(config);
        }
    }
}
exports.ProviderFactory = ProviderFactory;
//# sourceMappingURL=providerAbstraction.js.map