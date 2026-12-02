/**
 * @file jsonValidator.js
 * @description Safe JSON parser and schema validator for AI responses and external payloads.
 * ES Module syntax ("type": "module").
 */

import { externalServiceError } from './appError.js';

/**
 * Strips markdown code fences (```json ... ```) and parses JSON safely.
 * @param {string} rawText
 * @param {string[]} requiredKeys - Optional list of top-level keys that must exist.
 * @returns {object}
 */
export const parseAndValidateJson = (rawText, requiredKeys = []) => {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw externalServiceError('AI service returned an empty response.');
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw externalServiceError('AI service returned malformed data. Please try again.');
  }

  if (Array.isArray(parsed) && requiredKeys.includes('recommendations')) {
    parsed = { recommendations: parsed };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw externalServiceError('AI service returned an unexpected data format.');
  }

  if (requiredKeys.includes('recommendations') && !('recommendations' in parsed)) {
    const altKey = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
    if (altKey) {
      parsed.recommendations = parsed[altKey];
    }
  }

  for (const key of requiredKeys) {
    if (!(key in parsed) || parsed[key] === undefined || parsed[key] === null) {
      throw externalServiceError(`AI response was missing expected field: ${key}.`);
    }
  }

  return parsed;
};

/**
 * Validates incoming career quiz answers before calling Gemini.
 * @param {unknown} answers
 * @returns {{ valid: boolean, message?: string, cleanedAnswers?: Record<string, unknown> }}
 */
export const validateQuizAnswersInput = (answers) => {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { valid: false, message: 'Quiz answers must be provided as an object.' };
  }

  const entries = Object.entries(answers).filter(([, value]) => {
    if (value === null || value === undefined) return false;
    if (Array.isArray(value)) return value.some((item) => String(item).trim() !== '');
    return String(value).trim() !== '';
  });

  if (entries.length < 5) {
    return {
      valid: false,
      message: 'Please answer more quiz questions so we can generate accurate career recommendations.',
    };
  }

  return {
    valid: true,
    cleanedAnswers: Object.fromEntries(entries),
  };
};

/**
 * Validates structured career domain recommendations returned by Gemini.
 * Enforces exact count of 3 and fitScore in [0, 100].
 * @param {unknown} payload
 * @returns {{ valid: boolean, reason?: string }}
 */
export const validateCareerRecommendationsOutput = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'Payload must be an object.' };
  }

  if (!Array.isArray(payload.recommendations)) {
    return { valid: false, reason: 'Missing recommendations array.' };
  }

  if (payload.recommendations.length !== 3) {
    return {
      valid: false,
      reason: `Expected exactly 3 recommendations, got ${payload.recommendations.length}.`,
    };
  }

  for (const rec of payload.recommendations) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
      return { valid: false, reason: 'Each recommendation must be an object.' };
    }
    if (typeof rec.domain !== 'string' || !rec.domain.trim()) {
      return { valid: false, reason: 'Invalid or empty domain.' };
    }
    if (
      typeof rec.fitScore !== 'number' ||
      Number.isNaN(rec.fitScore) ||
      !Number.isInteger(rec.fitScore) ||
      rec.fitScore < 0 ||
      rec.fitScore > 100
    ) {
      return { valid: false, reason: 'fitScore must be an integer between 0 and 100.' };
    }
    if (typeof rec.matchExplanation !== 'string' || !rec.matchExplanation.trim()) {
      return { valid: false, reason: 'Invalid or empty matchExplanation.' };
    }
    if (
      !Array.isArray(rec.relevantStrengths) ||
      rec.relevantStrengths.length === 0 ||
      rec.relevantStrengths.some((s) => typeof s !== 'string' || !s.trim())
    ) {
      return { valid: false, reason: 'relevantStrengths must be a non-empty string array.' };
    }
    if (
      !Array.isArray(rec.skillGaps) ||
      rec.skillGaps.length === 0 ||
      rec.skillGaps.some((g) => typeof g !== 'string' || !g.trim())
    ) {
      return { valid: false, reason: 'skillGaps must be a non-empty string array.' };
    }
    if (typeof rec.nextStep !== 'string' || !rec.nextStep.trim()) {
      return { valid: false, reason: 'Invalid or empty nextStep.' };
    }
  }

  return { valid: true };
};

export default {
  parseAndValidateJson,
  validateQuizAnswersInput,
  validateCareerRecommendationsOutput,
};