import {
    completeContentSchema,
    completeEvaluationSchema,
    type CompleteEvaluation,
    type CompleteExerciseContent,
} from '@percoso/shared';

import { CompleteExercise } from '../components/exercises/complete';
import { CompleteAnswer } from '../components/exercises/complete-answer';
import { toDomainEvaluation } from '../services/exercise/to-domain-evaluation';
import { defineExercise } from './exercise-module';

type Answers = Record<string, string>;

const blanksOf = (content: CompleteExerciseContent) =>
    content.segments.filter(segment => segment.type !== 'text');

export const completeExercise = defineExercise<CompleteExerciseContent, Answers, CompleteEvaluation>({
    type: 'complete',
    contentSchema: completeContentSchema,
    resultSchema: completeEvaluationSchema,
    promptOf: content => content.instruction,
    emptyAnswer: () => ({}),
    isAnswerReady: (answers, content) => {
        const blanks = blanksOf(content);
        return blanks.length > 0 && blanks.every(blank => !!answers[blank.id]?.trim());
    },
    evaluationPayload: content => ({
        instruction: content.instruction,
        segments: content.segments,
        answers: content.answers,
    }),
    answerPayload: values => ({ type: 'complete', values }),
    toEvaluation: toDomainEvaluation,
    View: ({ content, answer, onChange, onSubmit }) => (
        <CompleteExercise content={content} answers={answer} onChange={onChange} onSubmit={onSubmit} />
    ),
    Review: ({ content, answer, result }) => (
        <CompleteAnswer content={content} answers={answer} evaluation={result} />
    ),
});
