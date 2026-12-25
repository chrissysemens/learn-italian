/**
 * Prices in USD per 1M tokens, for the cost estimate stored with each AI call.
 * From the OpenAI pricing page (standard speed, short context), 2026-12-25.
 * `cacheWrite` is the 30-minute rate. While a model's price is null,
 * calls are still logged with token counts and estimatedCostUsd: null.
 */
export const modelPricing: Record<string, {
    input: number;
    cachedInput: number;
    cacheWrite: number;
    output: number;
} | null> = {
    'gpt-6-luna': { input: 0.1, cachedInput: 0.01, cacheWrite: 0.125, output: 0.5 },
};
