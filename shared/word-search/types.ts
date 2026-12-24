export interface WordSearchWord {
  /** As it's written, accents included, e.g. "caffè". */
  italian: string;
  /** Accepted English meanings. The first is the one shown to the learner. */
  meanings: string[];
}

export interface PlacedWord extends WordSearchWord {
  /** Grid cells in reading order, as row * size + column. */
  cells: number[];
}

export interface WordSearchPuzzle {
  size: number;
  /** One capital letter per cell, row by row. */
  letters: string[];
  words: PlacedWord[];
}
