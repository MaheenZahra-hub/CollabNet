/**
 * @file geminiService.js
 * @description Gemini AI services for JSON generation and career domain recommendations.
 */

import ai from '../config/gemini.js';
import { buildCareerRecommendationPrompt } from '../prompts/careerRecommendationPrompt.js';
import {
  parseAndValidateJson,
  validateCareerRecommendationsOutput,
} from '../utils/jsonValidator.js';
import { externalServiceError } from '../utils/appError.js';

function isRetryableError(err) {
  const status = err?.status || err?.statusCode || err?.code;
  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }
  return err?.name === 'TimeoutError' || err?.name === 'AbortError';
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generates and parses a JSON response from Gemini for existing match/roadmap features.
 * @param {string} prompt
 * @param {string[]} [requiredKeys]
 * @returns {Promise<object>}
 */
export async function generateJSON(prompt, requiredKeys = []) {
  const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        abortSignal: AbortSignal.timeout(15000),
      },
    });

    return parseAndValidateJson(response?.text, requiredKeys);
  } catch (err) {
    console.error('[generateJSON] Error:', {
      model: modelName,
      status: err?.status || err?.statusCode,
      message: err?.message,
    });
    if (err?.isOperational) {
      throw err;
    }
    const status = err?.status || err?.statusCode || err?.code;
    const wrapped = externalServiceError(
      'AI service failed to generate a valid response. Please try again.'
    );
    wrapped.status = status || 502;
    throw wrapped;
  }
}

/**
 * Generates top 3 career domain recommendations from validated quiz answers.
 * @param {Record<string, unknown>} quizAnswers
 * @param {{ maxRetries?: number, timeoutMs?: number }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function getCareerDomainRecommendations(
  quizAnswers,
  { maxRetries = 2, timeoutMs = 15000 } = {}
) {
  const prompt = buildCareerRecommendationPrompt(quizAnswers);
  const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });

      const parsed = parseAndValidateJson(response?.text, ['recommendations']);
      const validation = validateCareerRecommendationsOutput(parsed);

      if (!validation.valid) {
        throw externalServiceError(
          `AI career recommendations failed validation: ${validation.reason}`
        );
      }

      return [...parsed.recommendations].sort((a, b) => b.fitScore - a.fitScore);
    } catch (err) {
      console.error(`[getCareerDomainRecommendations] Attempt ${attempt + 1} failed:`, {
        model: modelName,
        status: err?.status || err?.statusCode,
        message: err?.message,
      });
      lastError = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      break;
    }
  }

  throw externalServiceError(
    lastError?.message && !String(lastError.message).includes('GEMINI_API_KEY')
      ? 'Unable to generate career recommendations right now. Please try again.'
      : 'AI service is temporarily unavailable. Please try again.'
  );
}