import type { ZodType } from 'zod';

/**
 * Everything the functions need to know about one exercise type.
 * Adding a type = one file in this folder + one line in registry.ts.
 */
export interface ExerciseDefinition {
    generation: {
        schema: ZodType;
        schemaName: string;
        /** Type-specific instructions, appended to the shared generation prompt. */
        prompts: string[];
        /** Optional length cap on the learner-facing text, per CEFR level. */
        textLimit?: {
            maxChars: (level: unknown) => number;
            textOf: (content: unknown) => string;
        };
    };
    evaluation: {
        schema: ZodType;
        schemaName: string;
        prompt: string;
    };
}
