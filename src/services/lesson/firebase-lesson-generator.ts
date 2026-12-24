import { httpsCallable } from 'firebase/functions';
import { lessonContentSchema } from '@percoso/shared';

import { functions } from '../../config/firebase';
import type { GenerateLessonRequest, NewLesson } from '../../domain';
import type { LessonGenerator } from '../../interfaces';
import { CALLABLE_TIMEOUT_MS } from '../exercise/function-error-message';

export class FirebaseLessonGenerator implements LessonGenerator {
  async generate({ exercise, competencies }: GenerateLessonRequest): Promise<NewLesson> {
    const teachExercise = httpsCallable(functions, 'teachExercise', { timeout: CALLABLE_TIMEOUT_MS });

    const result = await teachExercise({
      exercise: {
        type: exercise.type,
        level: exercise.level,
        content: exercise.content,
      },
      competencies: competencies.map(({ id, name, description }) => ({ id, name, description })),
    });

    return {
      competencyIds: exercise.competencyIds,
      // Firestore rejects undefined values, so leave the key out.
      ...(exercise.topicId ? { topicId: exercise.topicId } : {}),
      exerciseId: exercise.id,
      content: lessonContentSchema.parse(result.data),
    };
  }
}
