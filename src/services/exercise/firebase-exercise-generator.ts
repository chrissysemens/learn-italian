import {
    Exercise,
    GenerateExerciseRequest,
} from '../../domain';

import {
    ExerciseGenerator,
} from '../../interfaces';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import { getExerciseModule } from '../../exercises/registry';
import { dailyExercisesSchema } from './daily-exercises';
import { CALLABLE_TIMEOUT_MS } from './function-error-message';

import * as Crypto from 'expo-crypto';

export class FirebaseExerciseGenerator
    implements ExerciseGenerator {

    async generate(
        request: GenerateExerciseRequest,
    ): Promise<Exercise> {
        const { review } = request.context;
        const input = {
            level: request.level,
            type: request.type,
            difficulty: request.difficulty,
            competencies:
                request.context.competencies.map(
                    competency => ({
                        id: competency.id,
                        name: competency.name,
                        description: competency.description,
                    }),
                ),
            topic: {
                id: request.context.topic.id,
                name: request.context.topic.name,
            },
            ...(review ? {
                reviewTarget: {
                    learnerForm: review.learnerForm,
                    correctedForm: review.correctedForm,
                    explanation: review.explanation,
                },
            } : {}),
        };

        const generateExercise =
            httpsCallable(
                functions,
                'generateExercise',
                { timeout: CALLABLE_TIMEOUT_MS },
            );

        const result = await generateExercise(input);

        console.log(
            'RAW RESPONSE',
            JSON.stringify(result.data, null, 2),
        );


        const baseExercise = {
            id: Crypto.randomUUID(),
            level: request.level,
            difficulty: request.difficulty,
            competencyIds: request.context.competencies.map(
                competency => competency.id,
            ),
            vocabularyIds: [],
            topicId: request.context.topic.id,
            referenceAnswers: [],
        };

        const module = getExerciseModule(request.type);
        const content = module.contentSchema.parse(result.data);
        const daily = dailyExercisesSchema.safeParse((result.data as { daily?: unknown }).daily);

        return {
            ...baseExercise,
            type: request.type,
            ...(module.competencyIdsOf ? { competencyIds: module.competencyIdsOf(content) } : {}),
            prompt: module.promptOf(content),
            content,
            ...(review ? { review } : {}),
            ...(daily.success ? { daily: daily.data } : {}),
        };
    }
}
