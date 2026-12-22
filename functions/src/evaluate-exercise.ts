import {
  HttpsError,
  onCall,
} from 'firebase-functions/v2/https';

import {
  defineSecret,
} from 'firebase-functions/params';

import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';

import { getExerciseDefinition } from './exercises/registry';

const openAiApiKey =
  defineSecret('OPENAI_API_KEY');

export const evaluateExercise = onCall(
  {
    secrets: [openAiApiKey],
  },
  async request => {
    try {
      console.log(
        'EVALUATE EXERCISE',
        request.data,
      );

      const openai = new OpenAI({
        apiKey: openAiApiKey.value(),
      });

      // Each exercise type has its own evaluation prompt and response schema.
      const definition = getExerciseDefinition(request.data?.exercise?.type);

      if (!definition) {
        throw new HttpsError(
          'invalid-argument',
          'Unsupported exercise type.',
        );
      }

      const response = await openai.responses.parse({
        model: 'gpt-6-luna',
        instructions: definition.evaluation.prompt,
        input: JSON.stringify(request.data),
        text: {
          format: zodTextFormat(
            definition.evaluation.schema,
            definition.evaluation.schemaName,
          ),
        },
      });

      const evaluation: unknown = response.output_parsed;

      if (!evaluation) {
        throw new Error(
          'OpenAI did not return an evaluation.',
        );
      }

      console.log(
        'EXERCISE EVALUATION',
        JSON.stringify(evaluation, null, 2),
      );

      return evaluation;
    } catch (error) {
      console.error(
        'OPENAI EVALUATION ERROR',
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
        'Exercise evaluation failed.',
      );
    }
  },
);