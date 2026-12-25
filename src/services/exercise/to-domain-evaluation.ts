import type {
    CompleteEvaluation,
    DescribeEvaluation,
    RespondEvaluation,
    TranslateEnItEvaluation,
} from '@percoso/shared';

import type { Evaluation } from '../../domain';

/**
 * Maps an evaluation returned by the evaluateExercise function (nullable
 * fields, per-type extras) onto the domain Evaluation the learning model uses.
 */
export const toDomainEvaluation = (
    evaluation: CompleteEvaluation | TranslateEnItEvaluation | RespondEvaluation | DescribeEvaluation,
): Evaluation => ({
    score: evaluation.score,
    feedback: evaluation.feedback,
    competencyEvaluations: evaluation.competencyEvaluations,
    detectedErrors: evaluation.detectedErrors.map(error => ({
        id: error.id,
        errorType: error.errorType,
        competencyId: error.competencyId ?? undefined,
        category: error.category,
        range: error.range ?? undefined,
        learnerForm: error.learnerForm,
        correctedForm: error.correctedForm,
        explanation: error.explanation,
    })),
});
