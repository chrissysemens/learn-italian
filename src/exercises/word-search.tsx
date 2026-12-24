import { wordSearchPuzzleSchema } from '@percoso/shared';
import type { WordSearchPuzzle } from '@percoso/shared';
import { z } from 'zod';

import { WordSearchScreen } from '../screens/word-search/word-search';
import { defineExercise } from './exercise-module';

const progressSchema = z.object({
    /** Italian words whose meaning has been answered or shown. */
    found: z.array(z.string()),
    /** Words whose first letter has been given away. */
    hinted: z.array(z.string()),
    /** The word whose meaning is being asked, if any. */
    asking: z.string().nullable(),
});

export type WordSearchProgress = z.infer<typeof progressSchema>;

export const emptyWordSearchProgress: WordSearchProgress = { found: [], hinted: [], asking: null };

const notEvaluated = (): never => {
    throw new Error('Word searches are checked in the app, not evaluated.');
};

/** Checked in the app as the learner plays, so there's no evaluation, review or change to the bars. */
export const wordSearchExercise = defineExercise<WordSearchPuzzle, WordSearchProgress, true>({
    type: 'word_search',
    contentSchema: wordSearchPuzzleSchema,
    resultSchema: z.literal(true),
    promptOf: () => 'Trova le parole',
    emptyAnswer: () => emptyWordSearchProgress,
    isAnswerReady: (answer, puzzle) => progressSchema.parse(answer).found.length >= puzzle.words.length,
    evaluationPayload: notEvaluated,
    answerPayload: notEvaluated,
    toEvaluation: notEvaluated,
    Screen: WordSearchScreen,
    View: () => null,
    Review: () => null,
});
