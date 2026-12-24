/** How a learner is doing at one level, across practice days (docs/progression.md). */
export interface LevelProgress {
  /** Latest practice day at this level, yyyy-mm-dd (UTC). */
  day: string | null;
  /** Practice days in a row, before `day`, that ended ready to move up. */
  readyDays: number;
  /** Whether every bar is high enough now. Settled once the next practice day starts. */
  ready: boolean;
  /** The same for struggling. */
  strugglingDays: number;
  struggling: boolean;
  /** Don't offer a move again before this day, after "not yet" or "no thanks". */
  askAgainFrom: string | null;
}

export const EMPTY_LEVEL_PROGRESS: LevelProgress = {
  day: null,
  readyDays: 0,
  ready: false,
  strugglingDays: 0,
  struggling: false,
  askAgainFrom: null,
};

export type LevelOffer = 'up' | 'back';
