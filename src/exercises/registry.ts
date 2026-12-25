import type { ExerciseType } from '../../types';
import { completeExercise } from './complete';
import { conversationExercise } from './conversation';
import { describeExercise } from './describe';
import { respondExercise } from './respond';
import type { AnyExerciseModule } from './exercise-module';
import { translateEnItExercise, translateItEnExercise } from './translate';
import { wordSearchExercise } from './word-search';

/** Exercise types the app can run end to end. Keep in step with functions/src/exercises/registry.ts. */
const modules: AnyExerciseModule[] = [
    completeExercise,
    translateEnItExercise,
    translateItEnExercise,
    respondExercise,
    describeExercise,
    conversationExercise,
    wordSearchExercise,
];

const byType = new Map<ExerciseType, AnyExerciseModule>(
    modules.map(module => [module.type, module]),
);

export const availableExerciseTypes: ExerciseType[] = modules.map(module => module.type);

/** Each learner gets these at most once a day. The server decides; the app then stops asking. */
export const onceADay: readonly ExerciseType[] = ['word_search', 'describe'];

export const getExerciseModule = (type: ExerciseType): AnyExerciseModule => {
    const module = byType.get(type);
    if (!module) throw new Error(`Unsupported exercise type: ${type}`);
    return module;
};
