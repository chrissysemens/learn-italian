import { wordSearchPuzzleSchema } from '@percoso/shared';
import type { WordSearchPuzzle } from '@percoso/shared';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

import { adminDb } from './admin';
import { italianDay, wordSearchRef } from './daily-word-search';
import { releaseExercise, takeExercise, type DailyExercises } from './usage/daily-exercises';

/** The app gives a different exercise when it gets this. */
const unavailable = (reason: 'already-given' | 'no-puzzle') =>
    new HttpsError('failed-precondition', 'No word search right now.', { reason });

/**
 * Today's stored word search, as one of the learner's exercises. Each learner
 * gets it at most once, even if they skip it.
 */
export const giveWordSearch = async (
    uid: string,
    level: string,
    now = new Date(),
): Promise<WordSearchPuzzle & { daily: DailyExercises }> => {
    const day = italianDay(now);
    const given = adminDb().collection('learners').doc(uid).collection('wordSearches').doc(day);
    const [stored, before] = await Promise.all([wordSearchRef(level, day).get(), given.get()]);
    if (before.exists) throw unavailable('already-given');
    if (!stored.exists) {
        console.warn('NO WORD SEARCH TODAY', { level, day });
        throw unavailable('no-puzzle');
    }
    const puzzle = wordSearchPuzzleSchema.parse(stored.data());

    const daily = await takeExercise(uid);
    try {
        // Fails if it already exists, so two requests at once can't both get it.
        await given.create({ day, level, givenAt: FieldValue.serverTimestamp() });
    } catch (error) {
        await releaseExercise(uid, daily);
        if ((error as { code?: unknown }).code === 6) throw unavailable('already-given');
        throw error;
    }
    return { ...puzzle, daily };
};
