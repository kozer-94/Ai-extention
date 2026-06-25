"use strict";
/**
 * Shared ExecutionResult Factory
 *
 * Eliminates duplicated error/success result construction across
 * ExecutionEngine and StreamingProvider.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFailedResult = createFailedResult;
exports.createSuccessResult = createSuccessResult;
function createFailedResult(stepId, errorMessage, modelUsed = "error") {
    return {
        success: false,
        output: errorMessage,
        stepId,
        modelUsed,
        tokensUsed: 0,
        timestamp: Date.now(),
    };
}
function createSuccessResult(stepId, output, modelUsed, tokensUsed, metadata) {
    return {
        success: true,
        output,
        stepId,
        modelUsed,
        tokensUsed,
        timestamp: Date.now(),
        metadata,
    };
}
//# sourceMappingURL=resultFactory.js.map