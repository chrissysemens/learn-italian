import {
    completeContentSchema,
    completeEvaluationSchema,
} from '@percoso/shared';

import { singleWordBlankPrompt } from '../prompts/blank-strategies';
import { completeEvaluationPrompt } from '../prompts/complete-evaluation';
import { completeExercisePrompt } from '../prompts/complete-exercise';
import type { ExerciseDefinition } from './types';

export const complete: ExerciseDefinition = {
    generation: {
        schema: completeContentSchema,
        schemaName: 'complete_exercise',
        prompts: [completeExercisePrompt, singleWordBlankPrompt],
    },
    evaluation: {
        schema: completeEvaluationSchema,
        schemaName: 'complete_evaluation',
        prompt: completeEvaluationPrompt,
    },
};
