/**
 * @file portfolioController.js
 * @description Controller handlers for generating grounded AI portfolio bio and
 * project description drafts without auto-saving or auto-publishing to Firestore.
 */

import { generateJSON } from '../services/geminiService.js';
import {
  buildBioPrompt,
  buildProjectDescriptionPrompt,
} from '../prompts/portfolioPrompt.js';
import {
  asyncHandler,
  validateSchema,
  sanitizeText,
} from '../utils/requestValidator.js';
import { badRequest, externalServiceError } from '../utils/appError.js';

function normalizeStringArray(value, maxItems = 20, maxItemLen = 120) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];

  for (const raw of value) {
    const cleaned = sanitizeText(String(raw ?? '')).slice(0, maxItemLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }

  return result;
}

const bioSchema = {
  fullName: { type: 'string', maxLength: 120 },
  degree: { type: 'string', maxLength: 140 },
  university: { type: 'string', maxLength: 160 },
  semester: { type: 'string', maxLength: 60 },
  graduationYear: { type: 'string', maxLength: 20 },
  skills: { type: 'array', maxLength: 25 },
  interests: { type: 'array', maxLength: 20 },
  highlights: { type: 'array', maxLength: 15 },
};

const projectDescriptionSchema = {
  title: {
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 160,
    requiredMessage: 'Project title is required to generate a description.',
  },
  role: { type: 'string', maxLength: 120 },
  techStack: { type: 'array', maxLength: 25 },
  facts: { type: 'array', maxLength: 20 },
  existingDescription: { type: 'string', maxLength: 1200, preserveNewlines: true },
};

function sanitizeDraftText(rawText, maxLen = 1500) {
  if (typeof rawText !== 'string') return '';
  return rawText
    .replace(/^```(?:json|text|markdown)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * POST /api/ai/portfolio/bio
 * Returns an editable bio draft without writing to Firestore.
 */
export const generateBioDraft = asyncHandler(async (req, res) => {
  const rawBody = req.body && typeof req.body === 'object' ? req.body : {};
  const normalizedYear =
    rawBody.graduationYear !== undefined && rawBody.graduationYear !== null
      ? String(rawBody.graduationYear)
      : '';

  const { valid, errors, sanitized } = validateSchema(
    { ...rawBody, graduationYear: normalizedYear },
    bioSchema
  );

  if (!valid) {
    throw badRequest(errors.map((e) => e.message).join(' '), errors);
  }

  const bioInput = {
    fullName: sanitized.fullName || '',
    degree: sanitized.degree || '',
    university: sanitized.university || '',
    semester: sanitized.semester || '',
    graduationYear: sanitized.graduationYear || '',
    skills: normalizeStringArray(sanitized.skills, 20, 80),
    interests: normalizeStringArray(sanitized.interests, 15, 80),
    highlights: normalizeStringArray(sanitized.highlights, 12, 180),
  };

  const factCount =
    (bioInput.fullName ? 1 : 0) +
    (bioInput.degree ? 1 : 0) +
    (bioInput.university ? 1 : 0) +
    bioInput.skills.length +
    bioInput.interests.length +
    bioInput.highlights.length;

  if (factCount === 0) {
    throw badRequest(
      'Provide at least a name, degree, skill, or interest from your profile to generate a bio draft.'
    );
  }

  const prompt = buildBioPrompt(bioInput);
  const aiResult = await generateJSON(prompt, ['bio']);
  const draft = sanitizeDraftText(aiResult?.bio, 1200);

  if (!draft) {
    throw externalServiceError('AI returned an empty bio draft. Please try again.');
  }

  const warnings = [];
  if (factCount <= 2) {
    warnings.push(
      'Limited profile details were available, so the draft stays concise and strictly factual.'
    );
  }

  return res.status(200).json({
    success: true,
    isDraft: true,
    published: false,
    draft,
    warnings,
    groundedOn: {
      hasName: Boolean(bioInput.fullName),
      hasDegree: Boolean(bioInput.degree),
      hasUniversity: Boolean(bioInput.university),
      skillsCount: bioInput.skills.length,
      interestsCount: bioInput.interests.length,
      highlightsCount: bioInput.highlights.length,
    },
  });
});

/**
 * POST /api/ai/portfolio/project-description
 * Returns an editable project description draft without writing to Firestore.
 */
export const generateProjectDescriptionDraft = asyncHandler(async (req, res) => {
  const rawBody = req.body && typeof req.body === 'object' ? req.body : {};
  const { valid, errors, sanitized } = validateSchema(rawBody, projectDescriptionSchema);

  if (!valid) {
    throw badRequest(errors.map((e) => e.message).join(' '), errors);
  }

  const projectInput = {
    title: sanitized.title,
    role: sanitized.role || '',
    techStack: normalizeStringArray(sanitized.techStack, 20, 80),
    facts: normalizeStringArray(sanitized.facts, 15, 220),
    existingDescription: sanitized.existingDescription
      ? sanitized.existingDescription.slice(0, 1200)
      : '',
  };

  const prompt = buildProjectDescriptionPrompt(projectInput);
  const aiResult = await generateJSON(prompt, ['description']);
  const draft = sanitizeDraftText(aiResult?.description, 1500);

  if (!draft) {
    throw externalServiceError(
      'AI returned an empty project description draft. Please try again.'
    );
  }

  const warnings = [];
  if (projectInput.techStack.length === 0 && projectInput.facts.length === 0) {
    warnings.push(
      'Only the project title was supplied, so the draft only reflects that title without added claims.'
    );
  }

  return res.status(200).json({
    success: true,
    isDraft: true,
    published: false,
    draft,
    warnings,
    groundedOn: {
      title: projectInput.title,
      hasRole: Boolean(projectInput.role),
      techStackCount: projectInput.techStack.length,
      factsCount: projectInput.facts.length,
    },
  });
});

export default {
  generateBioDraft,
  generateProjectDescriptionDraft,
};