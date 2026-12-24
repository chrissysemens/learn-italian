import { LearnerError } from '../../domain';

/**
 * The learner used this skill without repeating the mistake. That's a good
 * sign, but the exercise may not have tested the mistake itself, so only a
 * Ripasso can resolve it (see review-outcome.ts).
 */
export const updateLearnerErrorSuccess = (
  error: LearnerError,
): LearnerError => ({
  ...error,
  status: error.status === 'active' ? 'improving' : error.status,
});
