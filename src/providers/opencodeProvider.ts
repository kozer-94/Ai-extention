import { AIProviderRequest, AIProviderResponse } from "./providerAbstraction";
import { ProviderConfig } from "../core/context/contextTypes";

export class OpenCodeProvider {
  private config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  async call(req: AIProviderRequest): Promise<AIProviderResponse> {
    if (!this.config.apiKey) {
      throw new Error("OpenCode API key not configured");
    }

    if (!req.prompt || req.prompt.trim().length === 0) {
      throw new Error("Prompt cannot be empty");
    }

    const res = await fetch("https://api.opencode.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: req.model,
        messages: [
          {
            role: "user",
            content: req.prompt,
          },
        ],
        max_tokens: req.maxTokens ?? 2000,
        temperature: req.temperature ?? 0.7,
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenCode API Error: ${res.status}`);
    }

    const data: any = await res.json();

    return {
      content:
        data.choices?.[0]?.message?.content ||
        data.output ||
        "No response",
      model: req.model,
      tokensUsed: data.usage?.total_tokens || 0,
    };
  }
}