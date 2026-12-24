import { z } from 'zod';

/**
 * A Teach Me lesson: what the learner needs to work an exercise out for
 * themselves. In English with Italian examples. Never contains the answer.
 */
export const lessonContentSchema = z.object({
    /** Short name of what's being taught, e.g. "Present tense: fare". */
    title: z.string(),
    keyWords: z.array(
        z.object({
            /** Dictionary form: infinitive for verbs, singular with article for nouns. */
            italian: z.string(),
            english: z.string(),
        }),
    ),
    rule: z.object({
        /** The grammar rule in plain English, in a few short sentences. */
        explanation: z.string(),
        /** Optional short reference lines, e.g. "io → faccio". Empty when not useful. */
        forms: z.array(z.string()),
    }),
    /** New sentences that use the rule, not taken from the exercise. */
    examples: z.array(
        z.object({
            italian: z.string(),
            english: z.string(),
        }),
    ),
});

export type LessonContent = z.infer<typeof lessonContentSchema>;
