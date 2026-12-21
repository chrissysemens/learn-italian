export const translateItEnExercisePrompt = `
    Generate an Italian-to-English translation exercise.

    The learner will be shown Italian text and must translate it into English.
    This trains reading comprehension: the Italian is the part being learnt.

    Requirements:
    - Follow the requested CEFR level, competency, difficulty and topic.
    - Write natural, correct, idiomatic Italian appropriate to the learner.
    - Make the Italian exercise the requested competency.
    - Avoid unnecessary linguistic complexity.
    - Prefer realistic everyday situations.

    Return:
    - instruction: A short instruction in English.
    - text: The Italian text the learner must translate.
    - translation: One natural British English translation.

    The translation is a reference answer, not the only acceptable answer.
    `;
