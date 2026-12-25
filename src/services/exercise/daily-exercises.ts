import { FirebaseError } from 'firebase/app';
import { z } from 'zod';

import type { DailyExercises } from '../../domain';

export const dailyExercisesSchema = z.object({
    day: z.string(),
    used: z.number(),
    limit: z.number(),
});

/** Today's count if this error means the day's exercises are used up, otherwise null. */
export const dailyLimitReached = (error: unknown): DailyExercises | null => {
    if (!(error instanceof FirebaseError) || error.code !== 'functions/resource-exhausted') return null;

    const details = (error as FirebaseError & { details?: unknown }).details;
    const parsed = dailyExercisesSchema.extend({ reason: z.literal('daily-exercises') }).safeParse(details);
    if (!parsed.success) return null;

    const { day, used, limit } = parsed.data;
    return { day, used, limit };
};

/** The server has no word search or picture to give: this learner has had today's, or there isn't one. */
export const nothingToday = (error: unknown): boolean =>
    error instanceof FirebaseError && error.code === 'functions/failed-precondition';
