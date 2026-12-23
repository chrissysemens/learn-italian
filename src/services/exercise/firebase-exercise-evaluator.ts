import { httpsCallable } from 'firebase/functions';

import { env } from '../../config/env';
import { functions } from '../../config/firebase';
import type { Exercise } from '../../domain';
import type { AnyExerciseModule } from '../../exercises/exercise-module';
import { CALLABLE_TIMEOUT_MS } from './function-error-message';

export class FirebaseExerciseEvaluator {
  /**
   * Sends an answer to evaluateExercise and validates the result with the
   * exercise module's schema. The module decides what to send for its type.
   */
  async evaluate<Result>(
    module: AnyExerciseModule,
    exercise: Exercise,
    answer: unknown,
  ): Promise<Result> {
    const content = module.contentSchema.parse(exercise.content);

    const evaluateExercise = httpsCallable(
      functions,
      'evaluateExercise',
      { timeout: CALLABLE_TIMEOUT_MS },
    );

    const result = await evaluateExercise({
      learnerId: env.learnerId,
      exercise: {
        id: exercise.id,
        type: exercise.type,
        competencyIds: exercise.competencyIds,
        ...module.evaluationPayload(content),
      },
      answer: module.answerPayload(answer),
    });

    return module.resultSchema.parse(result.data) as Result;
  }
}
