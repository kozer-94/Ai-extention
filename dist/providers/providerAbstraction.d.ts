/**
 * Provider Abstraction Layer
 * Unified interface for all AI providers (OpenRouter, GitHub, Anthropic)
 */
import { ProviderConfig } from "../core/context/contextTypes";
export interface AIProviderRequest {
    model: string;
    prompt: string;
    maxTokens?: number;
    temperature?: number;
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
declare abstract class AIProvider {
    protected config: ProviderConfig;
    constructor(config: ProviderConfig);
    abstract call(request: AIProviderRequest): Promise<AIProviderResponse>;
    abstract validateConfig(): boolean;
}
/**
 * OpenCode-backed provider (kept class name for compatibility)
 */
export declare class OpenRouterProvider extends AIProvider {
    private baseURL;
    validateConfig(): boolean;
    call(request: AIProviderRequest): Promise<AIProviderResponse>;
}
/**
 * GitHub Models Provider
 */
export declare class GitHubModelsProvider extends AIProvider {
    private baseURL;
    validateConfig(): boolean;
    call(request: AIProviderRequest): Promise<AIProviderResponse>;
}
/**
 * Anthropic Provider
 */
export declare class AnthropicProvider extends AIProvider {
    private baseURL;
    validateConfig(): boolean;
    call(request: AIProviderRequest): Promise<AIProviderResponse>;
}
/**
 * Provider Factory: Create appropriate provider instance
 */
export declare class ProviderFactory {
    static create(providerName: string, config: ProviderConfig): AIProvider;
}
export {};
//# sourceMappingURL=providerAbstraction.d.ts.map