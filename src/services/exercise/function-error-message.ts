import { FirebaseError } from 'firebase/app';

/** Slightly longer than the functions' own timeout (functions/src/errors.ts), so the server reports it. */
export const CALLABLE_TIMEOUT_MS = 130_000;

/**
 * Turns an error from a Firebase callable into a short, actionable message
 * for the learner (and for whoever is developing the app).
 */
export const functionErrorMessage = (
    error: unknown,
    action: 'generate' | 'evaluate' | 'converse' | 'teach',
): string => {
    const fallback = action === 'generate'
        ? 'Unable to generate an exercise.'
        : action === 'evaluate'
            ? 'Unable to evaluate your answer. Press ENTER to try again.'
            : action === 'converse'
                ? 'Your partner could not reply. Press SEND to try again.'
                : 'Unable to prepare a lesson.';

    if (!(error instanceof FirebaseError)) return fallback;

    switch (error.code) {
        case 'functions/invalid-argument':
            // Usually the app is newer than the deployed functions or emulator.
            return error.message;
        case 'functions/deadline-exceeded':
            return 'The AI took too long. Try again.';
        case 'functions/resource-exhausted':
            return 'Too many requests to the AI right now. Wait a moment and try again.';
        case 'functions/unavailable':
            return 'The AI service is unavailable. Check your connection and try again.';
        default:
            return fallback;
    }
};
