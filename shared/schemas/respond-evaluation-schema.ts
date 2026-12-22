import { z } from 'zod';

import {
    learnerErrorCategorySchema,
} from './evaluation-schema';

const textRangeSchema = z.object({
    start: z.number().int().min(0),
    end: z.number().int().min(0),
});

export const respondEvaluationSchema = z.object({
    score: z.number().min(-1).max(1),

    feedback: z.string(),

    /** Whether the answer actually responds to the question asked. */
    answersQuestion: z.boolean(),

    competencyEvaluations: z.array(
        z.object({
            competencyId: z.string(),
            score: z.number().min(-1).max(1),
        }),
    ),

    /** The learner's own answer with only the mistakes fixed. */
    correctedAnswer: z.string(),

    detectedErrors: z.array(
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
});

export type RespondEvaluation =
    z.infer<typeof respondEvaluationSchema>;
