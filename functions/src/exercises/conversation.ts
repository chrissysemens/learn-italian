import {
    conversationContentSchema,
    conversationEvaluationSchema,
    maxTranslationChars,
} from '@percoso/shared';

import { conversationEvaluationPrompt } from '../prompts/conversation-evaluation';
import { conversationExercisePrompt } from '../prompts/conversation-exercise';
import type { ExerciseDefinition } from './types';

/** Conversation: generation sets the scene; the turns go through converseTurn; evaluation marks the whole chat. */
export const conversation: ExerciseDefinition = {
    generation: {
        schema: conversationContentSchema,
        schemaName: 'conversation_exercise',
        prompts: [conversationExercisePrompt],
        textLimit: {
            maxChars: maxTranslationChars,
            textOf: content => conversationContentSchema.parse(content).opening,
        },
    },
    evaluation: {
        schema: conversationEvaluationSchema,
        schemaName: 'conversation_evaluation',
        prompt: conversationEvaluationPrompt,
    },
};
