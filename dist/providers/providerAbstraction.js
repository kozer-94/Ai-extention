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
        let response;
        try {
            response = await fetch(`${this.baseURL}/chat/completions`, {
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
        }
        catch (error) {
            throw new Error(`GitHub Models network error: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (!response.ok) {
            const body = await response.text().catch(() => "");
            throw new Error(`GitHub Models API error: HTTP ${response.status} ${response.statusText}${body ? ` - ${body}` : ""}`);
        }
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) {
            throw new Error(`GitHub Models returned unexpected response structure: missing choices[0].message.content`);
        }
        return {
            content,
            model: request.model,
            tokensUsed: data.usage?.total_tokens || 0,
            stopReason: data.choices[0].finish_reason,
        };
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
        let response;
        try {
            response = await fetch(`${this.baseURL}/v1/messages`, {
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
        }
        catch (error) {
            throw new Error(`Anthropic network error: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (!response.ok) {
            const body = await response.text().catch(() => "");
            throw new Error(`Anthropic API error: HTTP ${response.status} ${response.statusText}${body ? ` - ${body}` : ""}`);
        }
        const data = await response.json();
        const content = data.content?.[0]?.text;
        if (!content) {
            throw new Error(`Anthropic returned unexpected response structure: missing content[0].text`);
        }
        const tokensUsed = (data.usage?.output_tokens || 0) + (data.usage?.input_tokens || 0);
        return {
            content,
            model: request.model,
            tokensUsed,
            stopReason: data.stop_reason,
        };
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