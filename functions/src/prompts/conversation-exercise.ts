import { conversationLimits } from '@percoso/shared';

export const conversationExercisePrompt = `
    Generate a short role-play conversation scenario in Italian.

    The learner will chat with an Italian partner for
    ${conversationLimits.minLearnerTurns}–${conversationLimits.maxLearnerTurns} exchanges.

    Requirements:
    - Pick an everyday situation that fits the topic and naturally makes
      the learner use the requested competency (e.g. ordering at a bar for
      vorrei, talking about last weekend for passato prossimo).
    - Give the learner a clear, achievable goal.
    - The partner is a friendly Italian with a first name and a role.
    - The opening line is the partner's first line: short, natural, at the
      learner's CEFR level, and it must invite a reply.

    Return:
    - instruction: A short English instruction, e.g. "Chat with Giulia at the bar."
    - scenario: One or two English sentences setting the scene.
    - goal: What the learner should achieve, in English.
    - partner: { name, role, gender } (role in English, e.g. "barista";
      gender "female" or "male", matching the name, e.g. Luca → male).
    - opening: The partner's first line, in Italian.
    - openingGloss: Its English meaning.
    `;
