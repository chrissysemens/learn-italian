import { complete } from './complete';
import { conversation } from './conversation';
import { describe } from './describe';
import { respond } from './respond';
import { translateEnIt } from './translate-en-it';
import { translateItEn } from './translate-it-en';
import type { ExerciseDefinition } from './types';

/** Exercise types the functions can generate and evaluate, keyed by ExerciseType. */
export const exerciseDefinitions: Record<string, ExerciseDefinition> = {
    complete,
    translate_en_it: translateEnIt,
    translate_it_en: translateItEn,
    respond,
    describe,
    conversation,
};

export const getExerciseDefinition = (type: unknown): ExerciseDefinition | null =>
    typeof type === 'string' && Object.prototype.hasOwnProperty.call(exerciseDefinitions, type)
        ? exerciseDefinitions[type]
        : null;
