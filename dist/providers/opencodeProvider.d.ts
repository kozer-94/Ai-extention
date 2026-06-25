import { AIProviderRequest, AIProviderResponse } from "./providerAbstraction";
import { ProviderConfig } from "../core/context/contextTypes";
export declare class OpenCodeProvider {
    private config;
    constructor(config: ProviderConfig);
    validateConfig(): boolean;
    call(req: AIProviderRequest): Promise<AIProviderResponse>;
}
//# sourceMappingURL=opencodeProvider.d.ts.map