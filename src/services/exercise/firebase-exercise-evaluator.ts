import { httpsCallable } from 'firebase/functions';

import {
  completeEvaluationSchema,
  translateEnItEvaluationSchema,
  type CompleteAnswer,
  type CompleteEvaluation,
  type TranslateEnItAnswer,
  type TranslateEnItEvaluation,
} from '@percoso/shared';

import { functions } from '../../config/firebase';
import type { Exercise } from '../../domain';

export class FirebaseExerciseEvaluator {
  async evaluate(
    exercise: Exercise,
    answer: CompleteAnswer,
  ): Promise<CompleteEvaluation> {
    if (!exercise.completeContent) {
      throw new Error(
        'Exercise has no completion content.',
      );
    }

    const evaluateExercise = httpsCallable(
      functions,
      'evaluateExercise',
    );

    const result = await evaluateExercise({
      exercise: {
        id: exercise.id,
        type: exercise.type,
        instruction: exercise.completeContent.instruction,
        segments: exercise.completeContent.segments,
        answers: exercise.completeContent.answers,
        competencyIds: exercise.competencyIds,
      },
      answer,
    });

    return completeEvaluationSchema.parse(result.data);
  }

  async evaluateTranslation(
    exercise: Exercise,
    answer: TranslateEnItAnswer,
  ): Promise<TranslateEnItEvaluation> {
    if (!exercise.translateEnItContent) {
      throw new Error(
        'Exercise has no translation content.',
      );
    }

    const evaluateExercise = httpsCallable(
      functions,
      'evaluateExercise',
    );

    const result = await evaluateExercise({
      exercise: {
        id: exercise.id,
        type: exercise.type,
        instruction: exercise.translateEnItContent.instruction,
        text: exercise.translateEnItContent.text,
        translation: exercise.translateEnItContent.translation,
        competencyIds: exercise.competencyIds,
      },
      answer,
    });

    return translateEnItEvaluationSchema.parse(result.data);
  }
}
