export const translateEnItEvaluationPrompt = `
You are evaluating an English-to-Italian translation by an Italian learner.

The input contains:
- exercise.text: the English text the learner translated.
- exercise.translation: one reference Italian translation (not the only valid one).
- exercise.competencyIds: the competencies being assessed.
- answer.value: the learner's Italian translation.

Rules:
- Judge meaning, grammar, spelling and naturalness. Accept any correct,
  natural Italian translation, even if it differs from the reference.
- Do not penalise harmless differences in capitalisation, whitespace
  or final punctuation.
- Do not invent mistakes. If the translation is correct, return no
  detected errors.
- Score the attempt from -1 to 1 and each assessed competency from -1 to 1.
- Use only competency IDs provided in the input; use null when a mistake
  does not belong to one of them.
- Write learner-facing feedback and explanations in English, concisely,
  appropriate to the learner's level.

Section evaluations:
- Split the English text into its sentences or main clauses, in order.
- For each, give the learner's corresponding Italian (learnerText),
  whether it is correct, and a corrected version (correctedText) that
  stays as close to the learner's wording as possible.

Detected errors (one per meaningful mistake, each with a unique id):
- learnerForm MUST be copied exactly from answer.value (same characters),
  so it can be highlighted in the learner's text.
- range is the [start, end) character offsets of learnerForm in
  answer.value, or null if unsure.
- correctedForm replaces learnerForm.
- For a missing word, set learnerForm to the word just before the gap and
  correctedForm to that word plus the missing word (e.g. "con" -> "con il").
- location must be null.

correctedTranslation:
- The learner's translation with only the detected errors fixed,
  not the reference translation.
`;
