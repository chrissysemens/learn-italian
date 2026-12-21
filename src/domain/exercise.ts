
import {
    ExerciseDifficulty,
    CefrLevel,
    ExerciseType,
} from '../../types';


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
}
