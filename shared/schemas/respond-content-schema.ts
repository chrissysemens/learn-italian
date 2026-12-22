import { z } from 'zod';

/** Rispondi: the learner answers an Italian question in Italian. */
export const respondContentSchema = z.object({
    /** Short English instruction, e.g. "Answer in a full sentence." */
    instruction: z.string(),
    /** The question, in Italian. Can be read aloud. */
    question: z.string(),
    /** English meaning of the question, revealed on tap. */
    gloss: z.string(),
    /** Optional Italian sentence starter shown as a placeholder, e.g. "Ieri sera ho…". */
    starter: z.string().nullable(),
    /** One natural example answer, used as a reference by the marker. */
    exampleAnswer: z.string(),
});

export type RespondExerciseContent =
    z.infer<typeof respondContentSchema>;
