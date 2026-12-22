export const respondExercisePrompt = `
    Generate a "Rispondi" exercise: a question in Italian that the learner
    answers in Italian, as in a real conversation.

    The goal is spontaneous production: the learner should have to build
    their own sentence, not copy words from the question.

    Requirements:
    - Ask one natural, personal or everyday question in Italian, the kind a
      friendly Italian speaker would ask.
    - The question must invite an answer that uses the requested
      competency (e.g. a passato prossimo question for passato prossimo,
      a preference question for mi piace).
    - Keep the question appropriate to the CEFR level, short, and easy to
      understand when heard aloud.
    - The learner can answer truthfully or invent an answer; never ask
      for sensitive personal information.

    Return:
    - instruction: A short English instruction, e.g. "Answer in a full sentence."
    - question: The question in Italian.
    - gloss: A natural English translation of the question.
    - starter: An optional Italian sentence starter that scaffolds the answer
      (e.g. "Ieri sera ho…"). Use it for easier difficulties; null otherwise.
    - exampleAnswer: One natural example answer in Italian at the learner's level.
    `;
