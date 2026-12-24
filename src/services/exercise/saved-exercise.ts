import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ReviewMeter } from '../../components/exercises/review';
import type { Exercise, Lesson, NewLesson } from '../../domain';
import { getExerciseModule } from '../../exercises/registry';
import type { CefrLevel } from '../../../types';

/** The exercise on screen and everything the learner has done with it. */
export interface SavedExercise {
    exercise: Exercise;
    answer: unknown;
    /** Set once the answer has been marked, so it can't be submitted (and counted) twice. */
    result: unknown;
    meters: ReviewMeter[];
    lesson: NewLesson | Lesson | null;
    assisted: boolean;
}

/** Bump when a change makes older saved exercises unreadable: they're then ignored. */
const VERSION = 1;

/** Per account and on this device only. */
const keyFor = (learnerId: string) => `percoso.exercise.${learnerId}`;

export const saveExercise = (learnerId: string, saved: SavedExercise): Promise<void> =>
    AsyncStorage.setItem(keyFor(learnerId), JSON.stringify({ version: VERSION, ...saved }));

/**
 * The learner's unfinished exercise, or null if there isn't a usable one:
 * nothing saved, a different level, or content this version can't read.
 */
export const loadExercise = async (learnerId: string, level: CefrLevel): Promise<SavedExercise | null> => {
    try {
        const raw = await AsyncStorage.getItem(keyFor(learnerId));
        if (!raw) return null;

        const { version, ...saved } = JSON.parse(raw) as SavedExercise & { version: number };
        if (version !== VERSION || saved.exercise.level !== level) return null;

        const module = getExerciseModule(saved.exercise.type);
        const content = module.contentSchema.parse(saved.exercise.content);
        // Throws if the answer isn't in the shape this version expects.
        module.isAnswerReady(saved.answer, content);

        return {
            ...saved,
            result: saved.result === null ? null : module.resultSchema.parse(saved.result),
        };
    } catch (error) {
        console.warn('Saved exercise ignored', error);
        return null;
    }
};
