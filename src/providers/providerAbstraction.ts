/**
 * Provider Abstraction Layer
 * Unified interface for all AI providers (OpenRouter, GitHub, Anthropic)
 */

import { ProviderConfig } from "../core/context/contextTypes";
import { OpenCodeProvider } from "./opencodeProvider";

export interface AIProviderRequest {
  model: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;

  // 🔥 ADD THIS (Streaming Support)
  stream?: boolean;
  onChunk?: (chunk: string) => void;
}

export interface AIProviderResponse {
  content: string;
  model: string;
  tokensUsed: number;
  stopReason?: string;
}

/**
 * Abstract provider interface
 */
abstract class AIProvider {
  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  abstract call(request: AIProviderRequest): Promise<AIProviderResponse>;
  abstract validateConfig(): boolean;
}

/**
 * OpenCode-backed provider (kept class name for compatibility)
 */
export class OpenRouterProvider extends AIProvider {
  private baseURL = "https://opencode.ai/zen/v1";

  validateConfig(): boolean {
    return !!this.config.apiKey;
  }

  async call(request: AIProviderRequest): Promise<AIProviderResponse> {
    if (!this.validateConfig()) {
      throw new Error("OpenCode API key not configured");
    }

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error("Prompt cannot be empty");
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
        throw new Error(`OpenCode HTTP Error: ${response.status}`);
      }

      const data: any = await response.json();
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
    } catch (error) {
      throw new Error(`OpenCode call failed: ${error}`);
    }
  }
}

/**
 * GitHub Models Provider
 */
export class GitHubModelsProvider extends AIProvider {
  private baseURL = "https://models.inference.ai.azure.com";

  validateConfig(): boolean {
    return !!this.config.apiKey;
  }

  async call(request: AIProviderRequest): Promise<AIProviderResponse> {
    if (!this.validateConfig()) {
      throw new Error("GitHub Models token not configured");
    }

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error("Prompt cannot be empty");
    }

    try {
      const response = await fetch(
        `${this.baseURL}/chat/completions`,
        {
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
        }
      );

      if (!response.ok) {
        throw new Error(
          `GitHub Models API error: ${response.status}`
        );
      }

      const data: any = await response.json();

      return {
        content: data.choices[0].message.content,
        model: request.model,
        tokensUsed: data.usage?.total_tokens || 0,
        stopReason: data.choices[0].finish_reason,
      };
    } catch (error) {
      throw new Error(`GitHub Models call failed: ${error}`);
    }
  }
}

/**
 * Anthropic Provider
 */
export class AnthropicProvider extends AIProvider {
  private baseURL = "https://api.anthropic.com";

  validateConfig(): boolean {
    return !!this.config.apiKey;
  }

  async call(request: AIProviderRequest): Promise<AIProviderResponse> {
    if (!this.validateConfig()) {
      throw new Error("Anthropic API key not configured");
    }

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error("Prompt cannot be empty");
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
        throw new Error(
          `Anthropic API error: ${response.status}`
        );
      }

      const data: any = await response.json();

      return {
        content: data.content[0].text,
        model: request.model,
        tokensUsed: data.usage.output_tokens + data.usage.input_tokens,
        stopReason: data.stop_reason,
      };
    } catch (error) {
      throw new Error(`Anthropic call failed: ${error}`);
    }
  }
}

/**
 * Provider Factory: Create appropriate provider instance
 */
export class ProviderFactory {
  static create(
    providerName: string,
    config: ProviderConfig
  ): AIProvider {
    switch (providerName) {
      case "opencode":
        return new OpenCodeProvider(config) as unknown as AIProvider;
      case "openrouter":
        return new OpenCodeProvider(config) as unknown as AIProvider;
      case "github":
        return new GitHubModelsProvider(config);
      case "anthropic":
        return new AnthropicProvider(config);
      default:
        return new OpenCodeProvider(config) as unknown as AIProvider;
    }
  }
}
