import type { PlacedWord, WordSearchWord } from '../../domain/word-search';

/** The word whose letters are exactly the ones selected, in any order. */
export const matchSelection = (words: PlacedWord[], selected: number[]): PlacedWord | null => {
  const cells = new Set(selected);
  return words.find(word => word.cells.length === cells.size && word.cells.every(cell => cells.has(cell))) ?? null;
};

/** Ignores capitals, accents, punctuation, and a leading "the", "a" or "to". */
const normalise = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|an|a|to) (?=.)/, '');

export const isMeaningCorrect = (word: Pick<WordSearchWord, 'meanings'>, answer: string): boolean => {
  const given = normalise(answer);
  return given.length > 0 && word.meanings.some(meaning => normalise(meaning) === given);
};
