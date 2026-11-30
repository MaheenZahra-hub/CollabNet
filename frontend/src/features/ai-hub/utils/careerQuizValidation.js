export function isAnswerEmpty(question, value) {
  if (!question?.required) return false;

  if (question.type === 'multi' || question.type === 'tags') {
    return !Array.isArray(value) || value.length === 0;
  }

  return value === undefined || value === null || String(value).trim() === '';
}

export function validateQuizQuestion(question, value) {
  if (!question) return null;

  if (isAnswerEmpty(question, value)) {
    return question.type === 'multi' || question.type === 'tags'
      ? 'Please select or add at least one option to continue.'
      : 'Please select an option to continue.';
  }

  if (
    question.type === 'multi' &&
    question.maxSelections &&
    Array.isArray(value) &&
    value.length > question.maxSelections
  ) {
    return `Please select at most ${question.maxSelections} options.`;
  }

  return null;
}

export function validateFullQuiz(questions, answers) {
  const errors = {};
  let firstInvalidIndex = -1;

  questions.forEach((question, index) => {
    const message = validateQuizQuestion(question, answers[question.id]);
    if (message) {
      errors[question.id] = message;
      if (firstInvalidIndex === -1) {
        firstInvalidIndex = index;
      }
    }
  });

  return {
    isValid: firstInvalidIndex === -1,
    errors,
    firstInvalidIndex,
  };
}