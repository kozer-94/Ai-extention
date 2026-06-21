"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenCodeProvider = void 0;
class OpenCodeProvider {
    constructor(config) {
        this.config = config;
    }
    async call(req) {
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
            const txt = await res.text();
            throw new Error(`OpenCode API Error: ${res.status} ${txt}`);
        }
        const data = await res.json();
        return {
            content: data.choices?.[0]?.message?.content ||
                data.output ||
                "No response",
            model: req.model,
            tokensUsed: data.usage?.total_tokens || 0,
        };
    }
}
exports.OpenCodeProvider = OpenCodeProvider;
//# sourceMappingURL=opencodeProvider.js.map