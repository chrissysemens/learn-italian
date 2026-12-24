import type { Evaluation } from '../../domain/evaluation';
import type { LearnerError } from '../../domain/learner-error';
import type { ReviewTarget } from '../../domain/review-target';

/** Ripasso exercises a learner has to get right before a mistake is resolved. */
export const REVIEWS_TO_RESOLVE = 2;

/**
 * Whether a Ripasso went well: the skill was shown and nothing in it was
 * marked wrong. Compares skills rather than error types, because the
 * evaluator can give the same mistake a different type each time.
 */
export const reviewPassed = (evaluation: Evaluation, target: Pick<ReviewTarget, 'competencyId'>): boolean => {
  const score = evaluation.competencyEvaluations
    .find(item => item.competencyId === target.competencyId)?.score ?? evaluation.score;

  return score > 0
    && !evaluation.detectedErrors.some(error => error.competencyId === target.competencyId);
};

/** The mistake after a Ripasso. It isn't reviewed again today either way. */
export const applyReview = (error: LearnerError, passed: boolean): LearnerError => {
  const lastReviewed = new Date().toISOString();
  if (!passed) return { ...error, lastReviewed };

  const successes = error.successfulAttemptsSinceLastSeen + 1;
  return {
    ...error,
    lastReviewed,
    successfulAttemptsSinceLastSeen: successes,
    status: successes >= REVIEWS_TO_RESOLVE ? 'resolved' : 'improving',
  };
};
