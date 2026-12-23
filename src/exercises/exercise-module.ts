import type { ComponentType } from 'react';
import type { ZodType } from 'zod';

import type { ExerciseType } from '../../types';
import type { ReviewMeter } from '../components/exercises/review';
import type { Evaluation, Exercise } from '../domain';

export interface ExerciseViewProps<Content, Answer> {
    content: Content;
    answer: Answer;
    onChange: (answer: Answer) => void;
    /** Return / ENTER. The shell only submits when isAnswerReady() is true. */
    onSubmit: (answer: Answer) => void;
    onFocusChange: (focused: boolean) => void;
    editable: boolean;
}

export interface ReviewViewProps<Content, Answer, Result> {
    content: Content;
    answer: Answer;
    result: Result;
    /** Mastery changes recorded for this attempt (may be empty). */
    meters: ReviewMeter[];
}

/**
 * Everything the app needs to know about one exercise type: how to read its
 * generated content, collect and submit an answer, read the evaluation, and
 * render both the exercise and its review.
 *
 * Adding a type = one module file + one line in registry.ts, plus the
 * matching definition in functions/src/exercises/.
 */
export interface ExerciseModule<Content, Answer, Result> {
    type: ExerciseType;
    /** Validates generateExercise output. */
    contentSchema: ZodType<Content>;
    /** Validates evaluateExercise output. */
    resultSchema: ZodType<Result>;
    /** Short text stored as Exercise.prompt. */
    promptOf: (content: Content) => string;
    emptyAnswer: (content: Content) => Answer;
    /** True when the answer can be submitted for evaluation (ENTER). */
    isAnswerReady: (answer: Answer, content: Content) => boolean;
    /**
     * Optional intermediate step for multi-turn types (e.g. a conversation):
     * until the answer is ready, ENTER runs this instead of evaluating.
     */
    step?: {
        /** Key label, e.g. "SEND". */
        label: string;
        isReady: (answer: Answer, content: Content) => boolean;
        run: (answer: Answer, content: Content, exercise: Exercise) => Promise<Answer>;
    };
    /** Type-specific fields sent as `exercise` to evaluateExercise (id, type and competencyIds are added). */
    evaluationPayload: (content: Content) => Record<string, unknown>;
    /** Sent as `answer` to evaluateExercise. */
    answerPayload: (answer: Answer) => unknown;
    /** Maps the evaluation onto the learning model's domain Evaluation. */
    toEvaluation: (result: Result) => Evaluation;
    View: ComponentType<ExerciseViewProps<Content, Answer>>;
    Review: ComponentType<ReviewViewProps<Content, Answer, Result>>;
}

/**
 * A module with its type parameters erased, for the registry and the Home
 * screen. Content/answer/result only ever flow between the same module's
 * own functions, which is what keeps this safe.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyExerciseModule = ExerciseModule<any, any, any>;

export const defineExercise = <Content, Answer, Result>(
    module: ExerciseModule<Content, Answer, Result>,
): AnyExerciseModule => module;
