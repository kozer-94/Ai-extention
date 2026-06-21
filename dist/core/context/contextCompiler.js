"use strict";
/**
 * Context Compiler: Real Context Engineering
 * Builds final prompt with proper scoping and constraints
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextCompiler = void 0;
const contextSelector_1 = require("./contextSelector");
const protocols = __importStar(require("../prompts/protocolRegistry"));
class ContextCompiler {
    /**
     * Compile complete execution prompt with protocol + context
     */
    static compile(state, mode) {
        const ctx = contextSelector_1.ContextSelector.build(state);
        const protocol = this.getProtocol(mode);
        const compactHistory = contextSelector_1.ContextSelector.getCompactHistory(state);
        return `${protocol}

[CURRENT GOAL]
${ctx.goal}

[SCOPE FILES]
${ctx.files.join("\n") || "No files specified"}

[RECENT HISTORY]
${compactHistory || "No history yet"}

[CONSTRAINTS]
${ctx.constraints.join("\n")}

[EXECUTION MODE]
${mode.toUpperCase()}

[STRICT RULES]
- Work ONLY within specified files
- Do NOT analyze full project
- Do NOT modify unlisted files
- Do NOT add features outside scope
- Return ONLY the modified code + brief explanation
`;
    }
    /**
     * Get protocol based on mode
     */
    static getProtocol(mode) {
        const protocolMap = {
            planning: protocols.PLANNING_PROTOCOL,
            execution: protocols.EXECUTION_PROTOCOL,
            surgical: protocols.SURGICAL_PROTOCOL,
            reasoning: protocols.REASONING_PROTOCOL,
        };
        return protocolMap[mode] || protocols.EXECUTION_PROTOCOL;
    }
    /**
     * Estimate token usage (rough)
     */
    static estimateTokens(text) {
        // Rough approximation: 1 token ≈ 4 chars
        return Math.ceil(text.length / 4);
    }
}
exports.ContextCompiler = ContextCompiler;
//# sourceMappingURL=contextCompiler.js.map