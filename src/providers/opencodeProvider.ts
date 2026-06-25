import { AIProviderRequest, AIProviderResponse } from "./providerAbstraction";
import { ProviderConfig } from "../core/context/contextTypes";

export class OpenCodeProvider {
  private config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  validateConfig(): boolean {
    return !!this.config.apiKey;
  }

  async call(req: AIProviderRequest): Promise<AIProviderResponse> {
    if (!this.validateConfig()) {
      throw new Error(
        "OpenCode API key not configured. Set OPENROUTER_API_KEY or provide apiKey in config."
      );
    }

    let res: Response;
    try {
      res = await fetch("https://api.opencode.ai/v1/chat/completions", {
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
    } catch (error) {
      throw new Error(
        `OpenCode API network error: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(
        `OpenCode API error: HTTP ${res.status} ${res.statusText}${txt ? ` - ${txt}` : ""}`
      );
    }

    const data: any = await res.json();
    const content = data.choices?.[0]?.message?.content || data.output;

    if (!content) {
      throw new Error(
        `OpenCode API returned empty content. Response structure: ${JSON.stringify(
          Object.keys(data)
        )}`
      );
    }

    return {
      content,
      model: req.model,
      tokensUsed: data.usage?.total_tokens || 0,
    };
  }
}