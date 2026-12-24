import { HttpsError } from 'firebase-functions/v2/https';
import OpenAI from 'openai';

/** Function timeout. Callers must allow a little longer (see the app's callable timeouts). */
export const FUNCTION_TIMEOUT_SECONDS = 120;

/**
 * OpenAI client settings: the SDK already retries 429s, 5xx and connection
 * errors with backoff; keep one retry and a per-request cap so a slow model
 * can't run past the function timeout.
 */
export const openAiClientOptions = {
    maxRetries: 1,
    timeout: 50_000,
};

/** Thrown when the model returns nothing usable (refusal or unparsable output). */
export class EmptyModelOutputError extends Error {}

const failureMessages = {
    generate: 'Exercise generation failed.',
    evaluate: 'Exercise evaluation failed.',
    converse: 'The conversation partner could not reply.',
    teach: 'The lesson could not be written.',
};

/**
 * Logs the real cause with context and converts it into an HttpsError whose
 * code the app can act on. HttpsErrors thrown on purpose pass through as-is.
 */
export const toHttpsError = (
    stage: 'generate' | 'evaluate' | 'converse' | 'teach',
    error: unknown,
    context: Record<string, unknown>,
): HttpsError => {
    if (error instanceof HttpsError) {
        console.warn('REQUEST REJECTED', { stage, ...context, code: error.code, message: error.message });
        return error;
    }

    if (error instanceof OpenAI.APIError) {
        console.error('OPENAI ERROR', {
            stage,
            ...context,
            name: error.name,
            status: error.status,
            code: error.code,
            message: error.message,
        });

        if (error instanceof OpenAI.APIConnectionTimeoutError) {
            return new HttpsError('deadline-exceeded', 'The AI took too long to respond.');
        }
        if (error instanceof OpenAI.RateLimitError) {
            return new HttpsError('resource-exhausted', 'The AI is rate limited. Try again in a moment.');
        }
        if (error instanceof OpenAI.APIConnectionError || (error.status !== undefined && error.status >= 500)) {
            return new HttpsError('unavailable', 'The AI service is unavailable. Try again.');
        }
        return new HttpsError('internal', `AI request failed (${error.status ?? 'no status'}).`);
    }

    if (error instanceof EmptyModelOutputError) {
        console.error('EMPTY MODEL OUTPUT', { stage, ...context, message: error.message });
        return new HttpsError('internal', error.message);
    }

    console.error('UNEXPECTED ERROR', { stage, ...context, error });
    return new HttpsError('internal', failureMessages[stage]);
};
