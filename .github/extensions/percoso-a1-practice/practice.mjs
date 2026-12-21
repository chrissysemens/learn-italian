export const canvasId = "percoso-a1-practice";
export const lessonId = "a1-greetings-introductions";
export const stateFormat = "percoso-a1-practice-state";
export const stateVersion = 1;

export const questions = [
  {
    id: "good-morning",
    prompt: "How do you say “Good morning”?",
    choices: [
      { id: "buongiorno", label: "Buongiorno" },
      { id: "buonanotte", label: "Buonanotte" },
      { id: "arrivederci", label: "Arrivederci" },
    ],
    correctChoiceId: "buongiorno",
    explanation: "Buongiorno means “Good morning” or “Good day.”",
  },
  {
    id: "nice-to-meet-you",
    prompt: "What does “Piacere” mean when meeting someone?",
    choices: [
      { id: "please", label: "Please" },
      { id: "nice-to-meet-you", label: "Nice to meet you" },
      { id: "see-you-soon", label: "See you soon" },
    ],
    correctChoiceId: "nice-to-meet-you",
    explanation: "Piacere literally means “pleasure” and is used when introducing yourself.",
  },
  {
    id: "your-name",
    prompt: "How do you ask “What’s your name?” (informal)",
    choices: [
      { id: "come-stai", label: "Come stai?" },
      { id: "come-ti-chiami", label: "Come ti chiami?" },
      { id: "dove-abiti", label: "Dove abiti?" },
    ],
    correctChoiceId: "come-ti-chiami",
    explanation: "Come ti chiami? literally asks “How do you call yourself?”",
  },
];

export function createInitialState(identity) {
  return {
    format: stateFormat,
    version: stateVersion,
    identity,
    answers: [],
  };
}

export function validateState(state, identity) {
  if (
    !state ||
    typeof state !== "object" ||
    Array.isArray(state) ||
    state.format !== stateFormat ||
    state.version !== stateVersion ||
    state.identity !== identity ||
    !Array.isArray(state.answers)
  ) {
    return false;
  }

  const seen = new Set();
  return state.answers.every((answer) => {
    if (
      !answer ||
      typeof answer !== "object" ||
      Array.isArray(answer) ||
      typeof answer.questionId !== "string" ||
      typeof answer.choiceId !== "string" ||
      typeof answer.correct !== "boolean" ||
      typeof answer.answeredAt !== "string" ||
      !Number.isFinite(Date.parse(answer.answeredAt))
    ) {
      return false;
    }

    const question = questions.find((item) => item.id === answer.questionId);
    const valid =
      question &&
      question.choices.some((choice) => choice.id === answer.choiceId) &&
      answer.correct === (answer.choiceId === question.correctChoiceId) &&
      !seen.has(answer.questionId);
    seen.add(answer.questionId);
    return Boolean(valid);
  });
}

export function recordAnswer(state, questionId, choiceId) {
  const question = questions.find((item) => item.id === questionId);
  if (!question || !question.choices.some((choice) => choice.id === choiceId)) {
    return null;
  }

  const answer = {
    questionId,
    choiceId,
    correct: choiceId === question.correctChoiceId,
    answeredAt: new Date().toISOString(),
  };
  return {
    ...state,
    answers: [
      ...state.answers.filter((item) => item.questionId !== questionId),
      answer,
    ],
  };
}

export function getProgress(state) {
  return {
    completed: state.answers.length,
    total: questions.length,
    correct: state.answers.filter((answer) => answer.correct).length,
  };
}
