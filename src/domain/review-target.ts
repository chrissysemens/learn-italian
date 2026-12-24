import type { LearnerError } from './learner-error';

/** The old mistake a Ripasso exercise goes back to. */
export type ReviewTarget = Pick<
  LearnerError,
  'competencyId' | 'errorType' | 'learnerForm' | 'correctedForm' | 'explanation'
>;
