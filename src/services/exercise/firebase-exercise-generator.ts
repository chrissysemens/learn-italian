import {
    Exercise,
    GenerateExerciseRequest,
} from '../../domain';

import {
    ExerciseGenerator,
} from '../../interfaces';
import { httpsCallable } from 'firebase/functions';
import { env } from '../../config/env';
import { functions } from '../../config/firebase';
import { getExerciseModule } from '../../exercises/registry';
import { CALLABLE_TIMEOUT_MS } from './function-error-message';

import * as Crypto from 'expo-crypto';

export class FirebaseExerciseGenerator
    implements ExerciseGenerator {

    async generate(
        request: GenerateExerciseRequest,
    ): Promise<Exercise> {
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
        };

        const generateExercise =
            httpsCallable(
                functions,
                'generateExercise',
                { timeout: CALLABLE_TIMEOUT_MS },
            );

        // learnerId attributes AI usage (functions/src/usage); self-reported until auth exists.
        const result = await generateExercise({ ...input, learnerId: env.learnerId });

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

        return {
            ...baseExercise,
            type: request.type,
            prompt: module.promptOf(content),
            content,
        };
    }
}
