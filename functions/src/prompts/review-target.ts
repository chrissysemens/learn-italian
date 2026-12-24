/** Added when the input has a reviewTarget: a Ripasso of an old mistake. */
export const reviewTargetPrompt = `
This exercise goes back to a mistake the learner made before. The input's
reviewTarget has what they wrote (learnerForm), the correct form
(correctedForm) and why (explanation).

- The learner must need the same rule to answer correctly. Make it the main
  thing the exercise tests.
- Use a new sentence and situation. Don't reuse the old wording: change the
  subject, noun or context, so they apply the rule instead of remembering
  the answer.
- If the forms are in English, they misread the Italian. Test that they
  understand the same Italian structure now.
- Never mention or hint at the earlier mistake anywhere, including in the
  instruction.
`.trim();
