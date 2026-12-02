/**
 * @file careerRecommendationPrompt.js
 * @description Prompt builder for top-3 career domain recommendations from quiz answers.
 */

export function buildCareerRecommendationPrompt(quizAnswers) {
  return `
You are a career advisor analyzing a university computer science and technology student's career discovery quiz.
Evaluate the student's interests, technical/soft strengths, work preferences, and problem-solving style.

Return the TOP 3 most suitable career domains.
Strict rules:
- Return exact 3 items in "recommendations".
- Each item must have:
  - "domain": string (clear career domain name)
  - "fitScore": integer from 0 to 100
  - "matchExplanation": string (concise explanation grounded in the student's quiz answers)
  - "relevantStrengths": non-empty array of strings
  - "skillGaps": non-empty array of strings
  - "nextStep": string (one concrete, actionable next step)
- Order recommendations from highest fitScore to lowest fitScore.

Student Quiz Answers:
${JSON.stringify(quizAnswers, null, 2)}
`.trim();
}

export default { buildCareerRecommendationPrompt };