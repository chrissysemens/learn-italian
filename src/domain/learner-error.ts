// learner-error.ts

import { ExerciseType, LearnerErrorCategory, LearnerErrorStatus } from "../../types";

export interface LearnerError {
  errorType: string;
  competencyId: string;
  category: LearnerErrorCategory;
  learnerForm: string;
  correctedForm: string;
  explanation: string;

  /** The type of exercise it was last made in. Missing on older records. */
  exerciseType?: ExerciseType;

  occurrences: number;
  /** Ripasso exercises got right since the mistake was last made. */
  successfulAttemptsSinceLastSeen: number;

  lastSeen?: string;
  /** When a Ripasso last went back to it. */
  lastReviewed?: string;
  status: LearnerErrorStatus;
}