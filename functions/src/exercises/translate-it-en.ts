import {
    maxTranslationChars,
    translateItEnContentSchema,
    translateItEnEvaluationSchema,
} from '@percoso/shared';

import { translateItEnEvaluationPrompt } from '../prompts/translate-it-en-evaluation';
import { translateItEnExercisePrompt } from '../prompts/translate-it-en-exercise';
import type { ExerciseDefinition } from './types';

export const translateItEn: ExerciseDefinition = {
    generation: {
        schema: translateItEnContentSchema,
        schemaName: 'translate_it_en_exercise',
        prompts: [translateItEnExercisePrompt],
        textLimit: {
            maxChars: maxTranslationChars,
            textOf: content => translateItEnContentSchema.parse(content).text,
        },
    },
    evaluation: {
        schema: translateItEnEvaluationSchema,
        schemaName: 'translate_it_en_evaluation',
        prompt: translateItEnEvaluationPrompt,
    },
};
