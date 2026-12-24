
import {
    ExerciseDifficulty,
    CefrLevel,
    ExerciseType,
} from '../../types';


import type { DailyExercises } from './day-summary';
import type { ReviewTarget } from './review-target';

export interface Exercise {
    id: string;
    type: ExerciseType;
    level: CefrLevel;
    difficulty: ExerciseDifficulty;
    prompt: string;
    referenceAnswers: string[];
    competencyIds: string[];
    vocabularyIds: string[];
    topicId?: string;
    /**
     * Type-specific generated content, validated by the exercise module's
     * contentSchema (see src/exercises/registry.ts).
     */
    content?: unknown;
    /** The day's count once this exercise was generated, for the readout. */
    daily?: DailyExercises;
    /** Set when this is a Ripasso: the old mistake it goes back to. */
    review?: ReviewTarget;
}
