import type { Competency, Exercise } from '.';

export interface GenerateLessonRequest {
  exercise: Exercise;
  competencies: Competency[];
}
