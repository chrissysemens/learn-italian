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

// Rispondi: answer an Italian question in Italian
export {
    respondContentSchema,
} from './schemas/respond-content-schema';

export type {
    RespondExerciseContent,
} from './schemas/respond-content-schema';

export {
    respondEvaluationSchema,
} from './schemas/respond-evaluation-schema';

export type {
    RespondEvaluation,
} from './schemas/respond-evaluation-schema';

export type {
    RespondAnswer,
} from './domain/exercises/respond-answer';

// Descrivi: write about one of our own pictures
export {
    describeContentSchema,
    describeEvaluationSchema,
    sceneSchema,
} from './schemas/describe-schemas';

export type {
    DescribeEvaluation,
    DescribeExerciseContent,
    Scene,
} from './schemas/describe-schemas';

// Conversation: a short role-play with an Italian partner
export {
    conversationContentSchema,
    conversationEvaluationSchema,
    conversationLimits,
    conversationReplySchema,
    conversationTurnSchema,
} from './schemas/conversation-schemas';

export type {
    ConversationEvaluation,
    ConversationExerciseContent,
    ConversationReply,
    ConversationTurn,
} from './schemas/conversation-schemas';

// Teach Me lessons
export {
    lessonContentSchema,
} from './schemas/lesson-content-schema';

export type {
    LessonContent,
} from './schemas/lesson-content-schema';

// "Something wrong?" reports
export {
    mistakeReportSchema,
    REPORT_NOTE_MAX_CHARS,
} from './schemas/mistake-report-schema';

export type {
    MistakeReport,
    ReportReason,
    ReportSource,
} from './schemas/mistake-report-schema';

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

// Word search
export {
    buildWordSearch,
    GRID_SIZE,
    pickWords,
    WORDS_PER_PUZZLE,
} from './word-search/build-word-search';

export {
    isMeaningCorrect,
    matchSelection,
} from './word-search/check-word-search';

export {
    wordSearchPuzzleSchema,
    wordSearchWordSchema,
} from './word-search/types';

export type {
    PlacedWord,
    WordSearchPuzzle,
    WordSearchWord,
} from './word-search/types';
