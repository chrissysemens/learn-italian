import { httpsCallable } from 'firebase/functions';

import {
    conversationReplySchema,
    type ConversationExerciseContent,
    type ConversationReply,
    type ConversationTurn,
} from '@percoso/shared';

import { env } from '../../config/env';
import { functions } from '../../config/firebase';
import type { Exercise } from '../../domain';
import { CALLABLE_TIMEOUT_MS } from './function-error-message';

/** Asks the converseTurn function for the partner's next line. */
export const requestPartnerReply = async (
    exercise: Exercise,
    content: ConversationExerciseContent,
    turns: ConversationTurn[],
): Promise<ConversationReply> => {
    const converseTurn = httpsCallable(functions, 'converseTurn', { timeout: CALLABLE_TIMEOUT_MS });

    const result = await converseTurn({
        learnerId: env.learnerId,
        exercise: {
            level: exercise.level,
            competencyIds: exercise.competencyIds,
            content,
        },
        turns: turns.map(({ speaker, text }) => ({ speaker, text })),
    });

    return conversationReplySchema.parse(result.data);
};
