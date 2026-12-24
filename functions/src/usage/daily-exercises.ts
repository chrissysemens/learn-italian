import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

import { adminDb } from '../admin';
import { counterRef, todayKey } from './daily-limit';

/**
 * Exercises a learner can have written per UTC day (docs/progression.md).
 * Generous while testing: set FREE_DAILY_EXERCISES in functions/.env to
 * change it, and bring it down to 10–15 before launch.
 */
const DEFAULT_FREE_DAILY_EXERCISES = 50;

export const freeDailyExercises = (): number => {
    const configured = Number(process.env.FREE_DAILY_EXERCISES);
    return Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_FREE_DAILY_EXERCISES;
};

/** Sent to the app with each exercise, for the "04 / 12" readout. */
export interface DailyExercises {
    /** UTC day, yyyy-mm-dd. */
    day: string;
    used: number;
    limit: number;
}

/**
 * Uses up one of today's exercises, or throws resource-exhausted. Taken
 * before generating, in a transaction, so parallel requests can't get past
 * the limit. Call releaseExercise if generation then fails.
 */
export const takeExercise = async (uid: string): Promise<DailyExercises> => {
    const day = todayKey();
    const limit = freeDailyExercises();
    const ref = counterRef(uid, day);

    return adminDb().runTransaction(async transaction => {
        const used = ((await transaction.get(ref)).get('exercises') as number | undefined) ?? 0;
        if (used >= limit) {
            throw new HttpsError(
                'resource-exhausted',
                'That\'s all of today\'s exercises. A domani!',
                { reason: 'daily-exercises', day, used, limit },
            );
        }
        transaction.set(ref, { uid, day, exercises: used + 1 }, { merge: true });
        return { day, used: used + 1, limit };
    });
};

/** Gives an exercise back when it couldn't be generated. Never throws. */
export const releaseExercise = async (uid: string, { day }: DailyExercises): Promise<void> => {
    try {
        await counterRef(uid, day).update({ exercises: FieldValue.increment(-1) });
    } catch (error) {
        console.error('EXERCISE NOT RELEASED', { uid, error });
    }
};
