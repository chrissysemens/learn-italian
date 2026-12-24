import type { LessonContent } from '@percoso/shared';

export interface NewLesson {
  competencyIds: string[];
  topicId?: string;
  exerciseId: string;
  content: LessonContent;
}

/** A saved Teach Me lesson. Never changed after it's created. */
export interface Lesson extends NewLesson {
  id: string;
  /** 1 for the learner's first lesson, then 2, 3… */
  sequence: number;
  createdAt: string;
}
