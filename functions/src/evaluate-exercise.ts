import {
  HttpsError,
  onCall,
} from 'firebase-functions/v2/https';

import {
  defineSecret,
} from 'firebase-functions/params';

import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';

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
import { getExerciseDefinition } from './exercises/registry';

const openAiApiKey =
  defineSecret('OPENAI_API_KEY');

export const evaluateExercise = onCall(
  {
    secrets: [openAiApiKey],
    timeoutSeconds: FUNCTION_TIMEOUT_SECONDS,
  },
  async request => {
    const uid = requireUid(request);
    await assertWithinDailyLimit(uid);

    try {
      console.log(
        'EVALUATE EXERCISE',
        request.data,
      );

      const openai = new OpenAI({
        apiKey: openAiApiKey.value(),
        ...openAiClientOptions,
      });

      // Each exercise type has its own evaluation prompt and response schema.
      const definition = getExerciseDefinition(request.data?.exercise?.type);

      if (!definition) {
        throw new HttpsError(
          'invalid-argument',
          `Unsupported exercise type: ${String(request.data?.exercise?.type)}. Redeploy (or rebuild) the functions.`,
        );
      }

      const response = await openai.responses.parse({
        model: AI_MODEL,
        instructions: definition.evaluation.prompt,
        input: JSON.stringify(request.data),
        text: {
          format: zodTextFormat(
            definition.evaluation.schema,
            definition.evaluation.schemaName,
          ),
        },
      });

      await recordUsage(response.usage, {
        stage: 'evaluate',
        model: AI_MODEL,
        learnerId: uid,
        exerciseType: request.data?.exercise?.type,
      });

      const evaluation: unknown = response.output_parsed;

      if (!evaluation) {
        throw new EmptyModelOutputError('The AI did not return an evaluation.');
      }

      console.log(
        'EXERCISE EVALUATION',
        JSON.stringify(evaluation, null, 2),
      );

      return evaluation;
    } catch (error) {
      throw toHttpsError('evaluate', error, {
        type: request.data?.exercise?.type,
        exerciseId: request.data?.exercise?.id,
      });
    }
  },
);