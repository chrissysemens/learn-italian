import type { CompetencyProgress } from '../../domain/competency-progress';
import type { LevelOffer, LevelProgress } from '../../domain/level-progress';

/** Every bar at 75 or above, for this many practice days, means ready to move up. */
export const READY_MASTERY = 75;
const DAYS_IN_A_ROW = 5;

/**
 * Struggling is the reverse: every bar under 10. Bars start at 0 and take
 * several right answers to get there, so only skills tried enough times count,
 * and there must be a few of them. Otherwise anyone new to a level would look
 * like they were struggling.
 */
const STRUGGLING_MASTERY = 10;
const MIN_ATTEMPTS = 5;
const MIN_SKILLS = 5;

const DAYS_BEFORE_ASKING_AGAIN = 14;

/** Mastery as the learner sees it, 0 to 100. */
const shown = (mastery: number) => Math.round(mastery * 100);

export const isReady = (competencyIds: string[], progress: CompetencyProgress[]): boolean => {
  const byId = new Map(progress.map(item => [item.competencyId, item.mastery]));
  return competencyIds.length > 0
    && competencyIds.every(id => shown(byId.get(id) ?? 0) >= READY_MASTERY);
};

export const isStruggling = (competencyIds: string[], progress: CompetencyProgress[]): boolean => {
  const tried = progress.filter(item => competencyIds.includes(item.competencyId) && item.attempts >= MIN_ATTEMPTS);
  return tried.length >= MIN_SKILLS
    && tried.every(item => shown(item.mastery) < STRUGGLING_MASTERY);
};

/** After an exercise is marked. A day counts by how it ends, so later exercises can change it. */
export const recordPractice = (
  previous: LevelProgress,
  today: string,
  competencyIds: string[],
  progress: CompetencyProgress[],
): LevelProgress => {
  const newDay = previous.day !== today;
  return {
    ...previous,
    day: today,
    readyDays: !newDay ? previous.readyDays : previous.ready ? previous.readyDays + 1 : 0,
    ready: isReady(competencyIds, progress),
    strugglingDays: !newDay ? previous.strugglingDays : previous.struggling ? previous.strugglingDays + 1 : 0,
    struggling: isStruggling(competencyIds, progress),
  };
};

/** The move to suggest, if any. Only levels with a curriculum can be offered. */
export const levelOffer = (
  level: LevelProgress,
  today: string,
  { canMoveUp, canMoveBack }: { canMoveUp: boolean; canMoveBack: boolean },
): LevelOffer | null => {
  if (level.askAgainFrom && today < level.askAgainFrom) return null;
  if (canMoveUp && level.ready && level.readyDays + 1 >= DAYS_IN_A_ROW) return 'up';
  if (canMoveBack && level.struggling && level.strugglingDays + 1 >= DAYS_IN_A_ROW) return 'back';
  return null;
};

export const declineOffer = (level: LevelProgress, today: string): LevelProgress => {
  const next = new Date(`${today}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + DAYS_BEFORE_ASKING_AGAIN);
  return { ...level, askAgainFrom: next.toISOString().slice(0, 10) };
};
