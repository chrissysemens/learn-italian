import {
    respondContentSchema,
    respondEvaluationSchema,
    type RespondEvaluation,
    type RespondExerciseContent,
} from '@percoso/shared';

import { RespondExercise } from '../components/exercises/respond';
import { ReviewExercise } from '../components/exercises/review';
import type { ReviewMark } from '../components/exercises/review';
import { toDomainEvaluation } from '../services/exercise/to-domain-evaluation';
import { defineExercise } from './exercise-module';
import { categoryLabel } from './translate';

export const respondExercise = defineExercise<RespondExerciseContent, string, RespondEvaluation>({
    type: 'respond',
    contentSchema: respondContentSchema,
    resultSchema: respondEvaluationSchema,
    promptOf: content => content.question,
    emptyAnswer: () => '',
    isAnswerReady: answer => answer.trim().length > 0,
    evaluationPayload: content => ({
        instruction: content.instruction,
        question: content.question,
        exampleAnswer: content.exampleAnswer,
    }),
    answerPayload: value => ({ type: 'respond', value: value.trim() }),
    toEvaluation: toDomainEvaluation,
    View: ({ content, answer, onChange, onSubmit, onFocusChange, editable }) => (
        <RespondExercise
            content={content}
            value={answer}
            onChange={onChange}
            onSubmit={onSubmit}
            onFocusChange={onFocusChange}
            editable={editable}
        />
    ),
    Review: ({ content, answer, result, meters }) => (
        <ReviewExercise
            source={content.question}
            learnerText={answer.trim()}
            score={result.score}
            marks={result.detectedErrors.map((item): ReviewMark => ({
                learnerForm: item.learnerForm,
                correctedForm: item.correctedForm,
                explanation: item.explanation,
                label: categoryLabel(item.category),
                range: item.range,
            }))}
            corrected={result.correctedAnswer}
            meters={meters}
            feedback={
                result.answersQuestion
                    ? result.feedback
                    : `Off-topic: ${result.feedback}`
            }
        />
    ),
});
