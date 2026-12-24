import { z } from 'zod';

export const wordSearchWordSchema = z.object({
  /** As it's written, accents included, e.g. "caffè". */
  italian: z.string().min(1),
  /** Accepted English meanings. The first is the one shown to the learner. */
  meanings: z.array(z.string().min(1)).min(1),
});

export type WordSearchWord = z.infer<typeof wordSearchWordSchema>;

const placedWordSchema = wordSearchWordSchema.extend({
  /** Grid cells in reading order, as row * size + column. */
  cells: z.array(z.number().int().min(0)).min(1),
});

export type PlacedWord = z.infer<typeof placedWordSchema>;

export const wordSearchPuzzleSchema = z.object({
  size: z.number().int().positive(),
  /** One capital letter per cell, row by row. */
  letters: z.array(z.string().length(1)),
  words: z.array(placedWordSchema).min(1),
});

export type WordSearchPuzzle = z.infer<typeof wordSearchPuzzleSchema>;
