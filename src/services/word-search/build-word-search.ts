import type { PlacedWord, WordSearchPuzzle, WordSearchWord } from '../../domain/word-search';

export const GRID_SIZE = 10;
export const WORDS_PER_PUZZLE = 5;

type Random = () => number;

/** Roughly how often each letter turns up in Italian, so the filler blends in. */
const FILLER = 'AAAAAAAAAAABCCCCDDDDEEEEEEEEEEEEFGGHIIIIIIIIIILLLLLLMMMNNNNNNNOOOOOOOOOPPPQRRRRRRSSSSSTTTTTTUUUVVZ';

/** Across, down and diagonally down: always read forwards, to be kind to beginners. */
const DIRECTIONS = [[0, 1], [1, 0], [1, 1]] as const;

const ALL_DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]] as const;

/** The letters as they appear in the grid: "caffè" → "CAFFE". */
export const gridLetters = (italian: string): string =>
  italian.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

const shuffled = <T>(items: readonly T[], random: Random): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** Cells of a line starting at row/column, or null if it leaves the grid. */
const lineCells = (row: number, column: number, step: readonly [number, number], length: number, size: number): number[] | null => {
  const endRow = row + step[0] * (length - 1);
  const endColumn = column + step[1] * (length - 1);
  if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) return null;
  return Array.from({ length }, (_, i) => (row + step[0] * i) * size + column + step[1] * i);
};

const contains = (longer: string, shorter: string): boolean =>
  longer.includes(shorter) || longer.includes([...shorter].reverse().join(''));

/**
 * Picks words that fit the grid. None contains another, forwards ("ora" in
 * "lavora") or backwards ("fame" in "semaforo"), because then the shorter one
 * could be read in two places.
 */
export const pickWords = (pool: WordSearchWord[], count: number, random: Random = Math.random, size = GRID_SIZE): WordSearchWord[] => {
  const picked: WordSearchWord[] = [];
  for (const word of shuffled(pool, random)) {
    if (picked.length === count) break;
    const letters = gridLetters(word.italian);
    if (!/^[A-Z]{3,}$/.test(letters) || letters.length > size) continue;
    const clashes = picked.some(other => {
      const otherLetters = gridLetters(other.italian);
      return contains(otherLetters, letters) || contains(letters, otherLetters);
    });
    if (!clashes) picked.push(word);
  }
  return picked;
};

const place = (words: WordSearchWord[], size: number, random: Random): { grid: (string | null)[]; cells: number[][] } | null => {
  const grid: (string | null)[] = Array(size * size).fill(null);
  const cells: number[][] = Array(words.length);
  const longestFirst = words.map((_, index) => index)
    .sort((a, b) => words[b].italian.length - words[a].italian.length);

  for (const index of longestFirst) {
    const letters = gridLetters(words[index].italian);
    const starts = shuffled(Array.from({ length: size * size }, (_, cell) => cell), random);
    let line: number[] | null = null;

    // Direction first, so diagonals aren't rarer just because fewer fit.
    for (const step of shuffled(DIRECTIONS, random)) {
      for (const start of starts) {
        const candidate = lineCells(Math.floor(start / size), start % size, step, letters.length, size);
        if (candidate?.every((cell, i) => grid[cell] === null || grid[cell] === letters[i])) {
          line = candidate;
          break;
        }
      }
      if (line) break;
    }

    if (!line) return null;
    line.forEach((cell, i) => { grid[cell] = letters[i]; });
    cells[index] = line;
  }

  return { grid, cells };
};

/** How many different places a word can be read in the grid, in any direction. */
export const countOccurrences = (letters: string[], word: string, size: number): number => {
  const places = new Set<string>();
  for (let start = 0; start < letters.length; start++) {
    if (letters[start] !== word[0]) continue;
    for (const step of ALL_DIRECTIONS) {
      const line = lineCells(Math.floor(start / size), start % size, step, word.length, size);
      if (line?.every((cell, i) => letters[cell] === word[i])) {
        places.add([...line].sort((a, b) => a - b).join());
      }
    }
  }
  return places.size;
};

/**
 * Hides the words in a grid of random letters. Each word can be read in
 * exactly one place, so a learner who spots it is never told they're wrong.
 * Pass a seeded `random` to get the same puzzle every time.
 */
export const buildWordSearch = (words: WordSearchWord[], random: Random = Math.random, size = GRID_SIZE): WordSearchPuzzle => {
  for (let attempt = 0; attempt < 200; attempt++) {
    const placed = place(words, size, random);
    if (!placed) continue;

    const letters = placed.grid.map(letter => letter ?? FILLER[Math.floor(random() * FILLER.length)]);
    if (words.every(word => countOccurrences(letters, gridLetters(word.italian), size) === 1)) {
      return {
        size,
        letters,
        words: words.map((word, index): PlacedWord => ({ ...word, cells: placed.cells[index] })),
      };
    }
  }
  throw new Error('These words do not fit in the grid.');
};
