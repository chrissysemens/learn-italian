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
  completeEvaluationSchema,
  translateEnItEvaluationSchema,
} from '@percoso/shared';

import {
  completeEvaluationPrompt,
} from './prompts/complete-evaluation';
import {
  translateEnItEvaluationPrompt,
} from './prompts/translate-en-it-evaluation';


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
      const type: unknown = request.data?.exercise?.type;
      const input = JSON.stringify(request.data);

      let evaluation: unknown;

      if (type === 'complete') {
        const response = await openai.responses.parse({
          model: 'gpt-6-luna',
          instructions: completeEvaluationPrompt,
          input,
          text: {
            format: zodTextFormat(
              completeEvaluationSchema,
              'complete_evaluation',
            ),
          },
        });
        evaluation = response.output_parsed;
      } else if (type === 'translate_en_it') {
        const response = await openai.responses.parse({
          model: 'gpt-6-luna',
          instructions: translateEnItEvaluationPrompt,
          input,
          text: {
            format: zodTextFormat(
              translateEnItEvaluationSchema,
              'translate_en_it_evaluation',
            ),
          },
        });
        evaluation = response.output_parsed;
      } else {
        throw new HttpsError(
          'invalid-argument',
          'Unsupported exercise type.',
        );
      }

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