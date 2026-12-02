/**
 * @file portfolioController.js
 * @description Controller handlers for AI portfolio drafts, public portfolio
 * retrieval with visibility enforcement, and portfolio visibility settings.
 */

import admin, { db } from '../config/firebaseAdmin.js';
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
import {
  badRequest,
  externalServiceError,
  forbidden,
  notFound,
} from '../utils/appError.js';
import {
  canViewPublicPortfolio,
  normalizePrivacySettings,
  sanitizePortfolioForPublicViewer,
} from '../utils/profilePrivacy.js';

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

/**
 * GET /api/students/:id/portfolio-public
 * Enforces portfolio visibility & share rules server-side and returns sanitized public data.
 */
export const getPublicPortfolioByUid = asyncHandler(async (req, res) => {
  const targetUid = sanitizeText(String(req.params.id || '')).slice(0, 128);
  if (!targetUid) {
    throw badRequest('Invalid portfolio identifier.');
  }

  const studentSnap = await db.collection('students').doc(targetUid).get();
  if (!studentSnap.exists) {
    throw notFound('Portfolio not found or unavailable.');
  }

  const studentDoc = { id: studentSnap.id, ...studentSnap.data() };
  const isOwner = Boolean(req.user?.uid && req.user.uid === targetUid);

  // Owners can always inspect their own portfolio; non-owners require public & shareable state
  if (!isOwner && !canViewPublicPortfolio(studentDoc, { requireShareLink: true })) {
    throw notFound('This portfolio is private or sharing is currently disabled.');
  }

  const [portfolioSnap, itemsSnap] = await Promise.all([
    db.collection('students').doc(targetUid).collection('portfolio').doc('main').get().catch(() => null),
    db.collection('students').doc(targetUid).collection('portfolioItems').get().catch(() => null),
  ]);

  const portfolioDoc = portfolioSnap && portfolioSnap.exists ? portfolioSnap.data() : null;
  const items = itemsSnap
    ? itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    : [];

  const sanitized = sanitizePortfolioForPublicViewer(studentDoc, portfolioDoc, items);

  return res.status(200).json({
    success: true,
    data: sanitized,
  });
});

/**
 * PATCH /api/students/:id/portfolio-visibility
 * Updates portfolioPublic and portfolioShareEnabled for the authenticated owner.
 */
export const updatePortfolioVisibility = asyncHandler(async (req, res) => {
  const targetUid = sanitizeText(String(req.params.id || '')).slice(0, 128);
  if (!targetUid) {
    throw badRequest('Invalid student identifier.');
  }

  if (!req.user?.uid || req.user.uid !== targetUid) {
    throw forbidden('You can only update visibility settings for your own portfolio.');
  }

  const studentRef = db.collection('students').doc(targetUid);
  const studentSnap = await studentRef.get();
  if (!studentSnap.exists) {
    throw notFound('Student profile not found.');
  }

  const existingData = studentSnap.data() || {};
  const mergedRaw = {
    ...(existingData.privacy || {}),
    portfolioPublic:
      req.body?.portfolioPublic !== undefined
        ? Boolean(req.body.portfolioPublic)
        : existingData.privacy?.portfolioPublic,
    portfolioShareEnabled:
      req.body?.portfolioShareEnabled !== undefined
        ? Boolean(req.body.portfolioShareEnabled)
        : existingData.privacy?.portfolioShareEnabled,
  };

  const normalizedPrivacy = normalizePrivacySettings(mergedRaw);

  await studentRef.set(
    {
      privacy: normalizedPrivacy,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return res.status(200).json({
    success: true,
    data: {
      uid: targetUid,
      privacy: normalizedPrivacy,
    },
  });
});

export default {
  generateBioDraft,
  generateProjectDescriptionDraft,
  getPublicPortfolioByUid,
  updatePortfolioVisibility,
};