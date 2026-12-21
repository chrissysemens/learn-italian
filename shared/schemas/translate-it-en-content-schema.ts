import { z } from 'zod';

/** Italian → English: the learner reads Italian and writes English. */
export const translateItEnContentSchema = z.object({
    instruction: z.string(),
    /** The Italian text to translate. */
    text: z.string(),
    /** One natural English reference translation. */
    translation: z.string(),
});

export type TranslateItEnExerciseContent =
    z.infer<typeof translateItEnContentSchema>;
