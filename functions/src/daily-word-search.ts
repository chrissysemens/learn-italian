import { buildWordSearch, pickWords, WORDS_PER_PUZZLE, wordSearchWordSchema } from '@percoso/shared';
import type { WordSearchPuzzle, WordSearchWord } from '@percoso/shared';
import { HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { z } from 'zod';

import { adminDb } from './admin';

const TIME_ZONE = 'Europe/Rome';

/** A word isn't used again until this many puzzles later. */
const PUZZLES_BEFORE_REPEAT = 14;

const wordListSchema = z.array(wordSearchWordSchema);

/** Levels with a word list. The shared build copies them from src/curriculum. */
const WORD_LISTS: Record<string, unknown> = {
    A1: require('@percoso/shared/dist/words/A1.json'),
    A2: require('@percoso/shared/dist/words/A2.json'),
};

/** Checks a level sent by the app, which becomes part of a database path. */
export const wordSearchLevel = (level: unknown): string => {
    if (typeof level === 'string' && Object.keys(WORD_LISTS).includes(level)) return level;
    throw new HttpsError('failed-precondition', 'No word search for this level.', { reason: 'no-puzzle' });
};

/** One puzzle per level per day, shared by everyone: wordSearches/{level}/days/{yyyy-mm-dd}. */
interface StoredWordSearch extends WordSearchPuzzle {
    /** The day in Italy. */
    day: string;
}

const daysOf = (level: string) => adminDb().collection('wordSearches').doc(level).collection('days');

export const wordSearchRef = (level: string, day: string) => daysOf(level).doc(day);

/** yyyy-mm-dd in Italy. */
export const italianDay = (date: Date): string => {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    const part = (type: string) => parts.find(item => item.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
};

/** A puzzle avoiding recent words, unless too few others are left. */
export const buildDailyPuzzle = (words: WordSearchWord[], recent: Set<string>): WordSearchPuzzle => {
    let picked = pickWords(words.filter(word => !recent.has(word.italian)), WORDS_PER_PUZZLE);
    if (picked.length < WORDS_PER_PUZZLE) picked = pickWords(words, WORDS_PER_PUZZLE);
    if (picked.length < WORDS_PER_PUZZLE) throw new Error('Not enough words for a puzzle.');
    return buildWordSearch(picked);
};

/** Stores the day's puzzle, unless there already is one: it must never change under a learner. */
export const createDailyPuzzle = async (level: string, day: string): Promise<'created' | 'exists'> => {
    const ref = wordSearchRef(level, day);
    if ((await ref.get()).exists) return 'exists';

    const words = wordListSchema.parse(WORD_LISTS[level]);
    const latest = await daysOf(level).orderBy('day', 'desc').limit(PUZZLES_BEFORE_REPEAT).get();
    const recent = new Set(latest.docs.flatMap(
        item => (item.data() as StoredWordSearch).words.map(word => word.italian),
    ));

    const puzzle: StoredWordSearch = { day, ...buildDailyPuzzle(words, recent) };
    try {
        await ref.create(puzzle);
        return 'created';
    } catch (error) {
        // Another run got there first.
        if ((error as { code?: unknown }).code === 6) return 'exists';
        throw error;
    }
};

/** Makes each level's word search at midnight in Italy. Safe to run again by hand. */
export const dailyWordSearch = onSchedule(
    { schedule: '0 0 * * *', timeZone: TIME_ZONE, retryCount: 3 },
    async event => {
        const day = italianDay(new Date(event.scheduleTime));
        // One level failing shouldn't cost the others their puzzle.
        const levels = Object.keys(WORD_LISTS);
        const results = await Promise.allSettled(levels.map(level => createDailyPuzzle(level, day)));

        const failed = levels.filter((level, index) => {
            const result = results[index];
            if (result.status === 'fulfilled') {
                console.log('DAILY WORD SEARCH', { level, day, result: result.value });
                return false;
            }
            console.error('DAILY WORD SEARCH FAILED', { level, day, error: result.reason });
            return true;
        });
        // Throwing makes Cloud Scheduler try again.
        if (failed.length > 0) throw new Error(`No word search for ${failed.join(', ')} on ${day}`);
    },
);
