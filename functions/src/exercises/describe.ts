import { describeContentSchema, describeEvaluationSchema } from '@percoso/shared';

import { describeEvaluationPrompt } from '../prompts/describe-evaluation';
import type { ExerciseDefinition } from './types';

export const describe: ExerciseDefinition = {
    // Pictures and questions are ours (give-scene.ts), so nothing is generated.
    // Teach Me still uses the schema to check the exercise.
    generation: {
        schema: describeContentSchema,
        schemaName: 'describe_exercise',
        prompts: [],
    },
    evaluation: {
        schema: describeEvaluationSchema,
        schemaName: 'describe_evaluation',
        prompt: describeEvaluationPrompt,
    },
};
