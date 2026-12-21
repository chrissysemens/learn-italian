import {
    maxTranslationChars,
    translateEnItContentSchema,
    translateEnItEvaluationSchema,
} from '@percoso/shared';

import { translateEnItEvaluationPrompt } from '../prompts/translate-en-it-evaluation';
import { translateEnItExercisePrompt } from '../prompts/translate-en-it-exercise';
import type { ExerciseDefinition } from './types';

export const translateEnIt: ExerciseDefinition = {
    generation: {
        schema: translateEnItContentSchema,
        schemaName: 'translate_en_it_exercise',
        prompts: [translateEnItExercisePrompt],
        textLimit: {
            maxChars: maxTranslationChars,
            textOf: content => translateEnItContentSchema.parse(content).text,
        },
    },
    evaluation: {
        schema: translateEnItEvaluationSchema,
        schemaName: 'translate_en_it_evaluation',
        prompt: translateEnItEvaluationPrompt,
    },
};
