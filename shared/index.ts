export {
    generatedExerciseSchema,
} from './schemas/generated-exercise-schema';

// Complete exercise
export {
    completeContentSchema,
} from './schemas/complete-content-schema';

export type {
    CompleteExerciseContent,
} from './schemas/complete-content-schema';

export type {
    CompleteAnswer,
} from './domain/exercises/complete-answer';

// English → Italian translation exercise
export {
    translateEnItContentSchema,
} from './schemas/translate-en-it-content-schema';

export type {
    TranslateEnItExerciseContent,
} from './schemas/translate-en-it-content-schema';

export type {
    TranslateEnItAnswer,
} from './domain/exercises/translate-en-it-answer';

// Italian → English translation exercise
export {
    translateItEnContentSchema,
} from './schemas/translate-it-en-content-schema';

export type {
    TranslateItEnExerciseContent,
} from './schemas/translate-it-en-content-schema';

// Exercise evaluation
export {
    completeEvaluationSchema,
    translateEnItEvaluationSchema,
    translateItEnEvaluationSchema,
    learnerErrorCategorySchema,
} from './schemas/evaluation-schema';

export type {
    CompleteEvaluation,
    TranslateEnItEvaluation,
    TranslateItEnEvaluation,
    LearnerErrorCategory,
} from './schemas/evaluation-schema';
// Generation limits
export {
    translationMaxChars,
    maxTranslationChars,
} from './limits';

export type {
    TranslationLevel,
} from './limits';
