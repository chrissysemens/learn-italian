/**
 * Maximum length (characters) of the source text in translation exercises,
 * per CEFR level. Short passages keep the answer area usable on a phone and
 * keep early levels focused on one idea at a time.
 */
export const translationMaxChars = {
    A1: 100,
    A2: 140,
    B1: 200,
    B2: 260,
    C1: 320,
    C2: 400,
} as const;

export type TranslationLevel = keyof typeof translationMaxChars;

/** Limit for a level; unknown levels fall back to the strictest (A1). */
export const maxTranslationChars = (level: unknown): number =>
    typeof level === 'string' && level in translationMaxChars
        ? translationMaxChars[level as TranslationLevel]
        : translationMaxChars.A1;
