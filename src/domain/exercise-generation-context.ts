import {
  Competency,
  ReviewTarget,
  Topic,
} from '.';

export interface ExerciseGenerationContext {
  competencies: Competency[];
  topic: Topic;
  /** For a Ripasso: the old mistake to go back to. */
  review?: ReviewTarget;
}