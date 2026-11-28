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

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw externalServiceError('AI service returned an unexpected data format.');
  }

  for (const key of requiredKeys) {
    if (!(key in parsed) || parsed[key] === undefined || parsed[key] === null) {
      throw externalServiceError(`AI response was missing expected field: ${key}.`);
    }
  }

  return parsed;
};

export default { parseAndValidateJson };