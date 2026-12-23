/**
 * Prices in USD per 1M tokens, for the cost estimate stored with each AI call.
 * Fill these in from the OpenAI pricing page; while a model's price is null,
 * calls are still logged with token counts and estimatedCostUsd: null.
 */
export const modelPricing: Record<string, {
    input: number;
    cachedInput: number;
    output: number;
} | null> = {
    'gpt-6-luna': null,
};
