import {
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';

import {
    defineSecret,
} from 'firebase-functions/params';

import OpenAI from 'openai';

import { zodTextFormat } from 'openai/helpers/zod';
//import { generatedExerciseSchema } from '@percoso/shared';
import { getExerciseDefinition } from './exercises/registry';
import { exerciseGenerationPrompt } from './prompts/exercise-generation';

const openAiApiKey =
    defineSecret('OPENAI_API_KEY');

export const generateExercise = onCall(
    {
        secrets: [openAiApiKey],
    },
    async request => {
        try {
            console.log(
                'GENERATE EXERCISE',
                request.data,
            );

            const openai = new OpenAI({
                apiKey: openAiApiKey.value(),
            });

            const definition = getExerciseDefinition(request.data?.type);

            if (!definition) {
                throw new HttpsError(
                    'invalid-argument',
                    'Unsupported exercise type.',
                );
            }

            const { generation } = definition;

            // Some types cap the learner-facing text per level (and to fit a phone screen).
            const limit = generation.textLimit;
            const maxChars = limit ? limit.maxChars(request.data?.level) : null;

            const lengthRule = maxChars === null
                ? null
                : [
                    'Length limit:',
                    `- The learner-facing text must be at most ${maxChars} characters, including spaces and punctuation.`,
                    '- Prefer one or two short sentences. Never exceed the limit.',
                ].join('\n');

            const generate = async (extra: string[] = []) => {
                const response = await openai.responses.parse({
                    model: 'gpt-6-luna',

                    instructions: [
                        exerciseGenerationPrompt,
                        ...generation.prompts,
                        ...(lengthRule ? [lengthRule] : []),
                        ...extra,
                    ].join('\n\n'),

                    input: JSON.stringify(request.data),

                    text: {
                        format: zodTextFormat(
                            generation.schema,
                            generation.schemaName,
                        ),
                    },
                });
                return response.output_parsed as unknown;
            };

            let exercise = await generate();

            // Models sometimes overshoot a length limit; retry with the overshoot spelled out.
            for (let attempt = 1; limit && maxChars !== null && exercise && attempt <= 2; attempt += 1) {
                const length = limit.textOf(exercise).length;
                if (length <= maxChars) break;

                console.warn('GENERATED TEXT TOO LONG', { length, maxChars, attempt });

                exercise = await generate([
                    `Your previous text was ${length} characters; the limit is ${maxChars}. Write a shorter text.`,
                ]);
            }

            if (!exercise) {
                throw new Error(
                    'OpenAI did not return a generated exercise.',
                );
            }

            if (limit && maxChars !== null && limit.textOf(exercise).length > maxChars) {
                throw new Error(
                    `Generated text exceeded ${maxChars} characters after retries.`,
                );
            }

            console.log(
                'GENERATED EXERCISE',
                JSON.stringify(exercise, null, 2),
            );

            return exercise;
        } catch (error) {
            console.error(
                'OPENAI ERROR',
                error,
            );

            if (error instanceof OpenAI.APIError) {
                console.error(
                    'OPENAI STATUS',
                    error.status,
                );

                console.error(
                    'OPENAI CODE',
                    error.code,
                );

                console.error(
                    'OPENAI MESSAGE',
                    error.message,
                );
            }

            throw new HttpsError(
                'internal',
                'Exercise generation failed.',
            );
        }
    },
);
