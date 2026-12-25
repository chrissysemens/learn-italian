import { z } from 'zod';

import { respondEvaluationSchema } from './respond-evaluation-schema';

/** A picture's facts, written by us (src/curriculum/{level}/scenes.json). */
export const sceneSchema = z.object({
    id: z.string(),
    /** What's in the picture, in English: for the marker and screen readers. */
    description: z.string(),
    /** Useful words, shown after answering. Nouns have their article. */
    words: z.array(z.object({ italian: z.string(), english: z.string() })),
});

/** Descrivi: the learner writes about one of our own pictures, in Italian. */
export const describeContentSchema = z.object({
    scene: sceneSchema,
    /** The question about the picture, in Italian. */
    question: z.string(),
    /** What to do, in English. */
    instruction: z.string(),
    /** The skills this question practises. */
    competencyIds: z.array(z.string()).min(1),
});

/** Like Rispondi, but the answer only has to be about the picture. */
export const describeEvaluationSchema = respondEvaluationSchema
    .omit({ answersQuestion: true })
    .extend({
        /** False only when the answer has nothing to do with the picture, or isn't in Italian. */
        aboutPicture: z.boolean(),
    });

export type Scene = z.infer<typeof sceneSchema>;
export type DescribeExerciseContent = z.infer<typeof describeContentSchema>;
export type DescribeEvaluation = z.infer<typeof describeEvaluationSchema>;
