import {
    translateEnItContentSchema,
    translateEnItEvaluationSchema,
    translateItEnContentSchema,
    translateItEnEvaluationSchema,
    type TranslateEnItEvaluation,
    type TranslateEnItExerciseContent,
} from '@percoso/shared';

import { ReviewExercise } from '../components/exercises/review';
import type { ReviewMark } from '../components/exercises/review';
import { TranslateExercise } from '../components/exercises/translate';
import { toDomainEvaluation } from '../services/exercise/to-domain-evaluation';
import { defineExercise } from './exercise-module';

/** "word_order" → "Word order". */
export const categoryLabel = (category: string) => {
    const words = category.replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
};

type TranslationDirection = 'en_it' | 'it_en';

/** Both translation directions share the same content, answer and result shapes. */
const translationExercise = (direction: TranslationDirection) => defineExercise<TranslateEnItExerciseContent, string, TranslateEnItEvaluation>({
    type: direction === 'en_it' ? 'translate_en_it' : 'translate_it_en',
    contentSchema: direction === 'en_it' ? translateEnItContentSchema : translateItEnContentSchema,
    resultSchema: direction === 'en_it' ? translateEnItEvaluationSchema : translateItEnEvaluationSchema,
    promptOf: content => content.instruction,
    emptyAnswer: () => '',
    isAnswerReady: answer => answer.trim().length > 0,
    evaluationPayload: content => ({
        instruction: content.instruction,
        text: content.text,
        translation: content.translation,
    }),
    answerPayload: value => ({ type: direction === 'en_it' ? 'translate_en_it' : 'translate_it_en', value: value.trim() }),
    toEvaluation: toDomainEvaluation,
    View: ({ content, answer, onChange, onSubmit, onFocusChange, editable }) => (
        <TranslateExercise
            direction={direction}
            text={content.text}
            value={answer}
            onChange={onChange}
            onSubmit={onSubmit}
            onFocusChange={onFocusChange}
            editable={editable}
        />
    ),
    Review: ({ content, answer, result, meters }) => (
        <ReviewExercise
            source={content.text}
            learnerText={answer.trim()}
            score={result.score}
            marks={result.detectedErrors.map((item): ReviewMark => ({
                learnerForm: item.learnerForm,
                correctedForm: item.correctedForm,
                explanation: item.explanation,
                label: categoryLabel(item.category),
                range: item.range,
            }))}
            corrected={result.correctedTranslation}
            meters={meters}
            feedback={result.feedback}
        />
    ),
});

export const translateEnItExercise = translationExercise('en_it');
export const translateItEnExercise = translationExercise('it_en');
