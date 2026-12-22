export const conversationEvaluationPrompt = `
You are evaluating an Italian learner's side of a short role-play
conversation with an Italian partner.

The input contains:
- exercise: the scenario, goal, partner and competencyIds.
- answer.turns: the whole conversation, oldest first, with speaker
  "partner" or "learner".

Evaluate ONLY the learner's turns, using the partner's lines as context.

Rules:
- Any content is acceptable as long as it fits the conversation.
- Mark grammar, agreement, conjugation, word choice, prepositions,
  articles and word order. Do not penalise missing accents or capitals
  unless they change the meaning (e.g. "e" vs "è").
- Do not invent mistakes. Correct turns get an empty errors list.
- goalAchieved: whether the learner achieved the scenario goal.
- Score the whole conversation from -1 to 1, and each assessed competency
  from -1 to 1. Reward successful communication and use of the target
  competency, not just the absence of errors.
- Use only competency IDs provided in the input; use null when a mistake
  does not belong to one of them.

turns: one entry for EVERY learner turn, in order:
- learnerTurn: 0 for the learner's first turn, 1 for the second, etc.
- correctedText: that turn with only its mistakes fixed, keeping the
  learner's own wording.
- errors (each with a unique id):
  - learnerForm MUST be copied exactly from that turn's text.
  - range is the [start, end) offsets of learnerForm in that turn's text,
    or null if unsure.
  - correctedForm replaces learnerForm.
  - For a missing word, set learnerForm to the word just before the gap
    and correctedForm to that word plus the missing word.
  - explanation: concise, in English, teaching the rule.

feedback: two or three encouraging sentences in English about how the
conversation went, naming the most useful thing to work on.
`;
