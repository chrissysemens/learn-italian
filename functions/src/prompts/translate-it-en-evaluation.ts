export const translateItEnEvaluationPrompt = `
You are evaluating an Italian-to-English translation by an Italian learner.
The goal is comprehension of the Italian: judge whether the learner
understood it, not how polished their English is.

The input contains:
- exercise.text: the Italian text the learner translated.
- exercise.translation: one reference English translation (not the only valid one).
- exercise.competencyIds: the competencies being assessed.
- answer.value: the learner's English translation.

Rules:
- Accept any English that conveys the meaning of the Italian, including
  loose or informal wording.
- Treat as mistakes: misunderstood words, wrong tense or person, wrong
  subject or object, missing or invented information, wrong negation.
- Do not penalise English spelling, punctuation or style unless it
  changes the meaning.
- Do not invent mistakes. If the meaning is right, return no detected errors.
- Score the attempt from -1 to 1 and each assessed competency from -1 to 1.
- Use only competency IDs provided in the input; use null when a mistake
  does not belong to one of them.
- Explanations must point at the Italian that was misunderstood, e.g.
  "ho perso is past tense: I lost, not I lose". Keep them concise, in English.

Section evaluations:
- Split the Italian text into its sentences or main clauses, in order.
- For each, give sourceText (the Italian), the learner's corresponding
  English (learnerText), whether it is correct, and a corrected version
  (correctedText) that stays as close to the learner's wording as possible.

Detected errors (one per meaningful mistake, each with a unique id):
- learnerForm MUST be copied exactly from answer.value (same characters),
  so it can be highlighted in the learner's text.
- range is the [start, end) character offsets of learnerForm in
  answer.value, or null if unsure.
- correctedForm replaces learnerForm.
- For a missing word, set learnerForm to the word just before the gap and
  correctedForm to that word plus the missing word.
- location must be null.

correctedTranslation:
- The learner's translation with only the detected errors fixed,
  not the reference translation.
`;
