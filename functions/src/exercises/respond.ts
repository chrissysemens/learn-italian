import {
    maxTranslationChars,
    respondContentSchema,
    respondEvaluationSchema,
} from '@percoso/shared';

import { respondEvaluationPrompt } from '../prompts/respond-evaluation';
import { respondExercisePrompt } from '../prompts/respond-exercise';
import type { ExerciseDefinition } from './types';

export const respond: ExerciseDefinition = {
    generation: {
        schema: respondContentSchema,
        schemaName: 'respond_exercise',
        prompts: [respondExercisePrompt],
        // Questions are read (and heard), so keep them as short as translation texts.
        textLimit: {
            maxChars: maxTranslationChars,
            textOf: content => respondContentSchema.parse(content).question,
        },
    },
    evaluation: {
        schema: respondEvaluationSchema,
        schemaName: 'respond_evaluation',
        prompt: respondEvaluationPrompt,
    },
};
