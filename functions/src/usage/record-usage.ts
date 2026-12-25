import { FieldValue } from 'firebase-admin/firestore';

import { adminDb } from '../admin';
import { countAiCall } from './daily-limit';
import { modelPricing } from './pricing';

/** The `usage` block of an OpenAI Responses API result. */
interface ResponseUsage {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    input_tokens_details?: { cached_tokens?: number; cache_write_tokens?: number } | null;
    output_tokens_details?: { reasoning_tokens?: number } | null;
}

export interface UsageContext {
    stage: 'generate' | 'evaluate' | 'converse' | 'teach';
    model: string;
    /** The signed-in user's uid. */
    learnerId: string;
    exerciseType?: unknown;
    level?: unknown;
    /** E.g. 2 for the first length-limit retry. */
    attempt?: number;
}

const asString = (value: unknown) =>
    typeof value === 'string' && value.length > 0 && value.length <= 128 ? value : null;

export const estimateCostUsd = (model: string, usage: ResponseUsage): number | null => {
    const price = modelPricing[model];
    if (!price) return null;
    const cached = usage.input_tokens_details?.cached_tokens ?? 0;
    const written = usage.input_tokens_details?.cache_write_tokens ?? 0;
    const uncached = Math.max(0, usage.input_tokens - cached - written);
    return (
        uncached * price.input
        + cached * price.cachedInput
        + written * price.cacheWrite
        + usage.output_tokens * price.output
    ) / 1_000_000;
};

/**
 * Writes one aiUsage document per OpenAI call. Never throws: losing a usage
 * row must not fail the learner's request. The collection is server-only
 * (firestore.rules grants clients nothing outside learners/).
 */
export const recordUsage = async (
    usage: ResponseUsage | null | undefined,
    context: UsageContext,
): Promise<void> => {
    await countAiCall(context.learnerId);
    try {
        if (!usage) {
            console.warn('AI USAGE MISSING', { stage: context.stage, model: context.model });
            return;
        }

        await adminDb().collection('aiUsage').add({
            createdAt: FieldValue.serverTimestamp(),
            stage: context.stage,
            model: context.model,
            learnerId: context.learnerId,
            exerciseType: asString(context.exerciseType),
            level: asString(context.level),
            attempt: context.attempt ?? 1,
            inputTokens: usage.input_tokens,
            cachedInputTokens: usage.input_tokens_details?.cached_tokens ?? 0,
            cacheWriteTokens: usage.input_tokens_details?.cache_write_tokens ?? 0,
            outputTokens: usage.output_tokens,
            reasoningTokens: usage.output_tokens_details?.reasoning_tokens ?? 0,
            totalTokens: usage.total_tokens,
            estimatedCostUsd: estimateCostUsd(context.model, usage),
        });
    } catch (error) {
        console.error('AI USAGE NOT RECORDED', { stage: context.stage, error });
    }
};
