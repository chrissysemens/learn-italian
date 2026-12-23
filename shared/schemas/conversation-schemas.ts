import { z } from 'zod';

import {
    learnerErrorCategorySchema,
} from './evaluation-schema';

/** Conversation limits, shared by the app (enforcement) and functions (prompts, validation). */
export const conversationLimits = {
    /** The partner may wrap up after this many learner turns. */
    minLearnerTurns: 4,
    /** The conversation always ends after this many learner turns. */
    maxLearnerTurns: 6,
    /** Max characters in one learner turn. */
    maxTurnChars: 300,
} as const;

/** Generated scenario for a conversation exercise. */
export const conversationContentSchema = z.object({
    /** Short English instruction, e.g. "Chat with Giulia at the bar." */
    instruction: z.string(),
    /** One or two English sentences setting the scene. */
    scenario: z.string(),
    /** What the learner should achieve, in English, e.g. "Order a coffee and a cornetto." */
    goal: z.string(),
    partner: z.object({
        /** Italian first name. */
        name: z.string(),
        /** E.g. "barista", "new colleague". */
        role: z.string(),
        /** Matches the name, so the read-aloud voice fits (e.g. Luca → male). */
        gender: z.enum(['female', 'male']),
    }),
    /** The partner's first line, in Italian. */
    opening: z.string(),
    /** English meaning of the opening line. */
    openingGloss: z.string(),
});

export type ConversationExerciseContent =
    z.infer<typeof conversationContentSchema>;

export const conversationTurnSchema = z.object({
    speaker: z.enum(['partner', 'learner']),
    text: z.string(),
    /** English meaning (partner turns). */
    gloss: z.string().nullable().optional(),
    /** Light, in-flow hint that a learner turn contains a mistake. */
    hasMistake: z.boolean().nullable().optional(),
});

export type ConversationTurn = z.infer<typeof conversationTurnSchema>;

/** The partner's next line, returned by the converseTurn function. */
export const conversationReplySchema = z.object({
    /** The partner's reply, in Italian. */
    reply: z.string(),
    /** English meaning of the reply. */
    replyGloss: z.string(),
    /** Whether the learner's last turn contains a meaningful mistake. */
    learnerHasMistake: z.boolean(),
    /** True when the reply closes the conversation. */
    finished: z.boolean(),
});

export type ConversationReply = z.infer<typeof conversationReplySchema>;

const textRangeSchema = z.object({
    start: z.number().int().min(0),
    end: z.number().int().min(0),
});

/** End-of-conversation marking, returned by evaluateExercise. */
export const conversationEvaluationSchema = z.object({
    score: z.number().min(-1).max(1),
    feedback: z.string(),
    /** Whether the learner achieved the scenario goal. */
    goalAchieved: z.boolean(),
    competencyEvaluations: z.array(
        z.object({
            competencyId: z.string(),
            score: z.number().min(-1).max(1),
        }),
    ),
    /** One entry per learner turn, in order. */
    turns: z.array(
        z.object({
            /** 0-based index among the learner's turns. */
            learnerTurn: z.number().int().min(0),
            correctedText: z.string(),
            errors: z.array(
                z.object({
                    id: z.string(),
                    errorType: z.string(),
                    competencyId: z.string().nullable(),
                    category: learnerErrorCategorySchema,
                    range: textRangeSchema.nullable(),
                    learnerForm: z.string(),
                    correctedForm: z.string(),
                    explanation: z.string(),
                }),
            ),
        }),
    ),
});

export type ConversationEvaluation =
    z.infer<typeof conversationEvaluationSchema>;
