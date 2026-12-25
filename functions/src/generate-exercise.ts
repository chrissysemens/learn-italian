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
import {
    EmptyModelOutputError,
    FUNCTION_TIMEOUT_SECONDS,
    openAiClientOptions,
    toHttpsError,
} from './errors';
import { requireUid } from './auth';
import { wordSearchLevel } from './daily-word-search';
import { giveScene } from './give-scene';
import { giveWordSearch } from './give-word-search';
import { assertWithinDailyLimit } from './usage/daily-limit';
import { releaseExercise, takeExercise, type DailyExercises } from './usage/daily-exercises';
import { AI_MODEL } from './ai-model';
import { recordUsage } from './usage/record-usage';
import { getExerciseDefinition } from './exercises/registry';
import { exerciseGenerationPrompt } from './prompts/exercise-generation';
import { reviewTargetPrompt } from './prompts/review-target';

const openAiApiKey =
    defineSecret('OPENAI_API_KEY');

export const generateExercise = onCall(
    {
        secrets: [openAiApiKey],
        timeoutSeconds: FUNCTION_TIMEOUT_SECONDS,
    },
    async request => {
        const uid = requireUid(request);
        await assertWithinDailyLimit(uid);
        let daily: DailyExercises | null = null;

        try {
            console.log(
                'GENERATE EXERCISE',
                request.data,
            );

            // Already made overnight, so there's nothing to generate.
            if (request.data?.type === 'word_search') {
                return await giveWordSearch(uid, wordSearchLevel(request.data?.level));
            }

            // Our own pictures and questions, so nothing to generate here either.
            if (request.data?.type === 'describe') {
                return await giveScene(uid, request.data?.level);
            }

            const openai = new OpenAI({
                apiKey: openAiApiKey.value(),
                ...openAiClientOptions,
            });

            const definition = getExerciseDefinition(request.data?.type);

            if (!definition) {
                throw new HttpsError(
                    'invalid-argument',
                    `Unsupported exercise type: ${String(request.data?.type)}. Redeploy (or rebuild) the functions.`,
                );
            }

            daily = await takeExercise(uid);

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

            let attempts = 0;
            const generate = async (extra: string[] = []) => {
                attempts += 1;
                const response = await openai.responses.parse({
                    model: AI_MODEL,

                    instructions: [
                        exerciseGenerationPrompt,
                        ...generation.prompts,
                        ...(request.data?.reviewTarget ? [reviewTargetPrompt] : []),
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
                await recordUsage(response.usage, {
                    stage: 'generate',
                    model: AI_MODEL,
                    learnerId: uid,
                    exerciseType: request.data?.type,
                    level: request.data?.level,
                    attempt: attempts,
                });
                return response.output_parsed as unknown;
            };

            const startedAt = Date.now();
            let exercise = await generate();

            if (!exercise) {
                throw new EmptyModelOutputError('The AI did not return an exercise.');
            }

            // Models sometimes overshoot a length limit: retry with the overshoot spelled
            // out, keep the shortest attempt, and never fail just for being long.
            if (limit && maxChars !== null) {
                let best = exercise;
                let bestLength = limit.textOf(best).length;

                for (let attempt = 1; bestLength > maxChars && attempt <= 2; attempt += 1) {
                    // Leave room for one more model call inside the function timeout.
                    if (Date.now() - startedAt > 45_000) break;

                    console.warn('GENERATED TEXT TOO LONG', { length: bestLength, maxChars, attempt });

                    const retry = await generate([
                        `Your previous text was ${bestLength} characters; the limit is ${maxChars}. Write a shorter text.`,
                    ]);
                    if (!retry) continue;

                    const length = limit.textOf(retry).length;
                    if (length < bestLength) {
                        best = retry;
                        bestLength = length;
                    }
                }

                if (bestLength > maxChars) {
                    console.warn('USING OVER-LIMIT TEXT', { length: bestLength, maxChars });
                }
                exercise = best;
            }

            console.log(
                'GENERATED EXERCISE',
                JSON.stringify(exercise, null, 2),
            );

            return { ...(exercise as Record<string, unknown>), daily };
        } catch (error) {
            if (daily) await releaseExercise(uid, daily);
            throw toHttpsError('generate', error, {
                type: request.data?.type,
                level: request.data?.level,
            });
        }
    },
);
