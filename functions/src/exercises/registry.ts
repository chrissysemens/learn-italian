import { complete } from './complete';
import { translateEnIt } from './translate-en-it';
import type { ExerciseDefinition } from './types';

/** Exercise types the functions can generate and evaluate, keyed by ExerciseType. */
export const exerciseDefinitions: Record<string, ExerciseDefinition> = {
    complete,
    translate_en_it: translateEnIt,
};

export const getExerciseDefinition = (type: unknown): ExerciseDefinition | null =>
    typeof type === 'string' && Object.prototype.hasOwnProperty.call(exerciseDefinitions, type)
        ? exerciseDefinitions[type]
        : null;
