import type { ExerciseType } from '../../../types';
import type { LearnerError } from '../../domain/learner-error';

/** Roughly one exercise in four goes back to an old mistake, when there is one. */
export const REVIEW_CHANCE = 0.25;

const dayOf = (iso: string) => iso.slice(0, 10);

/**
 * Mistakes worth going back to: not yet resolved, in this level's curriculum,
 * and neither made nor reviewed today, because the gap is what makes it stick.
 */
export const reviewCandidates = (
  errors: LearnerError[],
  competencyIds: string[],
  today: string,
): LearnerError[] => errors.filter(error =>
  error.status !== 'resolved'
  && competencyIds.includes(error.competencyId)
  && (!error.lastSeen || dayOf(error.lastSeen) < today)
  && (!error.lastReviewed || dayOf(error.lastReviewed) < today),
);

/** Picks a mistake to review, or null for a normal exercise. Frequent and active mistakes come up more. */
export const selectReview = (
  errors: LearnerError[],
  competencyIds: string[],
  today: string,
  random: () => number = Math.random,
): LearnerError | null => {
  const candidates = reviewCandidates(errors, competencyIds, today);
  if (candidates.length === 0 || random() >= REVIEW_CHANCE) return null;

  const weights = candidates.map(error => error.occurrences * (error.status === 'active' ? 2 : 1));
  let position = random() * weights.reduce((total, weight) => total + weight, 0);
  for (const [index, candidate] of candidates.entries()) {
    position -= weights[index];
    if (position <= 0) return candidate;
  }
  return candidates[candidates.length - 1];
};

/**
 * Types that make the learner produce the form being reviewed. Open-ended
 * types would let them avoid it. A mistake made in English (translating from
 * Italian) can only be tested the same way.
 */
export const reviewTypesFor = (error: LearnerError): ExerciseType[] =>
  error.exerciseType === 'translate_it_en'
    ? ['translate_it_en']
    : ['complete', 'translate_en_it'];
