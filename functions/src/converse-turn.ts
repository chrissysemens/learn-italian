import {
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';

import {
    conversationContentSchema,
    conversationLimits,
    conversationReplySchema,
} from '@percoso/shared';

import {
    EmptyModelOutputError,
    FUNCTION_TIMEOUT_SECONDS,
    openAiClientOptions,
    toHttpsError,
} from './errors';
import { requireUid } from './auth';
import { assertWithinDailyLimit } from './usage/daily-limit';
import { AI_MODEL } from './ai-model';
import { recordUsage } from './usage/record-usage';
import { conversationTurnPrompt } from './prompts/conversation-turn';

const openAiApiKey =
    defineSecret('OPENAI_API_KEY');

const requestSchema = z.object({
    exercise: z.object({
        level: z.string(),
        competencyIds: z.array(z.string()).max(10),
        content: conversationContentSchema,
    }),
    turns: z.array(
        z.object({
            speaker: z.enum(['partner', 'learner']),
            text: z.string().min(1).max(conversationLimits.maxTurnChars * 2),
        }),
    ).min(2).max(conversationLimits.maxLearnerTurns * 2 + 1),
});

/** The partner's next line in a conversation exercise. */
export const converseTurn = onCall(
    {
        secrets: [openAiApiKey],
        timeoutSeconds: FUNCTION_TIMEOUT_SECONDS,
    },
    async request => {
        const uid = requireUid(request);
        await assertWithinDailyLimit(uid);

        const parsed = requestSchema.safeParse(request.data);
        if (!parsed.success) {
            throw new HttpsError('invalid-argument', 'Invalid conversation turn request.');
        }

        const { exercise, turns } = parsed.data;
        const learnerTurns = turns.filter(turn => turn.speaker === 'learner').length;

        if (turns[turns.length - 1].speaker !== 'learner') {
            throw new HttpsError('invalid-argument', 'The last turn must be the learner\'s.');
        }

        try {
            const openai = new OpenAI({
                apiKey: openAiApiKey.value(),
                ...openAiClientOptions,
            });

            const response = await openai.responses.parse({
                model: AI_MODEL,
                instructions: conversationTurnPrompt,
                input: JSON.stringify({ exercise, turns, learnerTurns }),
                text: {
                    format: zodTextFormat(conversationReplySchema, 'conversation_reply'),
                },
            });

            await recordUsage(response.usage, {
                stage: 'converse',
                model: AI_MODEL,
                learnerId: uid,
                exerciseType: 'conversation',
                level: exercise.level,
            });

            const reply = response.output_parsed;
            if (!reply) {
                throw new EmptyModelOutputError('The AI did not return a reply.');
            }

            // Enforce the limits whatever the model decided.
            return {
                ...reply,
                finished: learnerTurns >= conversationLimits.maxLearnerTurns
                    || (reply.finished && learnerTurns >= conversationLimits.minLearnerTurns),
            };
        } catch (error) {
            throw toHttpsError('converse', error, { learnerTurns });
        }
    },
);
