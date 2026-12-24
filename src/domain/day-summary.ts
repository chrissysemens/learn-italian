/** What a learner did on one UTC day, for the score screen. */
export interface DaySummary {
  /** Exercises answered (not skipped). */
  answered: number;
  /** Mastery (0..1) at the start of the day and now, by competency id. */
  changes: Record<string, { before: number; after: number }>;
}

/** Where the learner is in today's exercises. Counted by the server. */
export interface DailyExercises {
  /** UTC day, yyyy-mm-dd. */
  day: string;
  used: number;
  limit: number;
}

/** The current UTC day. Must match the server's (functions/src/usage/daily-limit.ts). */
export const todayKey = () => new Date().toISOString().slice(0, 10);
