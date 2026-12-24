import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';

import { lessonContentSchema } from '@percoso/shared';

import { AI_MODEL } from './ai-model';
import { requireUid } from './auth';
import {
    EmptyModelOutputError,
    FUNCTION_TIMEOUT_SECONDS,
    openAiClientOptions,
    toHttpsError,
} from './errors';
import { getExerciseDefinition } from './exercises/registry';
import { lessonPrompt } from './prompts/lesson';
import { assertWithinDailyLimit } from './usage/daily-limit';
import { recordUsage } from './usage/record-usage';

const openAiApiKey = defineSecret('OPENAI_API_KEY');

/** Generous for any real exercise; stops the callable being used as a free chatbot. */
const MAX_CONTENT_CHARS = 8_000;

const requestSchema = z.object({
    exercise: z.object({
        type: z.string().max(40),
        level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
        content: z.unknown(),
    }),
    competencies: z.array(
        z.object({
            id: z.string().max(100),
            name: z.string().max(200),
            description: z.string().max(1_000),
        }),
    ).min(1).max(10),
});

/** Teach Me: a short lesson for the exercise on screen, without its answer. */
export const teachExercise = onCall(
    {
        secrets: [openAiApiKey],
        timeoutSeconds: FUNCTION_TIMEOUT_SECONDS,
    },
    async request => {
        const uid = requireUid(request);
        await assertWithinDailyLimit(uid);

        const parsed = requestSchema.safeParse(request.data);
        if (!parsed.success) {
            throw new HttpsError('invalid-argument', 'Invalid lesson request.');
        }
        const { exercise, competencies } = parsed.data;

        // The same schema that generated the exercise also validates it here.
        const content = getExerciseDefinition(exercise.type)?.generation.schema.safeParse(exercise.content);
        if (!content?.success || JSON.stringify(content.data).length > MAX_CONTENT_CHARS) {
            throw new HttpsError('invalid-argument', 'This exercise can\'t be turned into a lesson.');
        }

        try {
            const openai = new OpenAI({
                apiKey: openAiApiKey.value(),
                ...openAiClientOptions,
            });

            const response = await openai.responses.parse({
                model: AI_MODEL,
                instructions: lessonPrompt,
                input: JSON.stringify({
                    exercise: { type: exercise.type, level: exercise.level, content: content.data },
                    competencies,
                }),
                text: { format: zodTextFormat(lessonContentSchema, 'lesson') },
            });

            await recordUsage(response.usage, {
                stage: 'teach',
                model: AI_MODEL,
                learnerId: uid,
                exerciseType: exercise.type,
                level: exercise.level,
            });

            if (!response.output_parsed) {
                throw new EmptyModelOutputError('The AI did not return a lesson.');
            }
            return response.output_parsed;
        } catch (error) {
            throw toHttpsError('teach', error, { type: exercise.type, level: exercise.level });
        }
    },
);
