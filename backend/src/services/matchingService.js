/**
 * @file matchingService.js
 * @description Deterministic scoring, AI ranking hydration, validation, and fallback logic
 * for Issue 9.2 (AI Opportunity Matching and Recommendation Service).
 */

import { generateJSON } from "./geminiService.js";
import { buildOpportunityMatchingPrompt } from "../prompts/matchingPrompt.js";

function toCleanStringArray(val) {
  if (!Array.isArray(val)) return [];
  const seen = new Set();
  const out = [];
  for (const item of val) {
    if (typeof item === "string" || typeof item === "number") {
      const cleaned = String(item).trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(cleaned);
      }
    }
  }
  return out;
}

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

/**
 * Extracts only permitted, safe profile attributes for opportunity matching.
 */
export function buildSanitizedMatchingProfile(studentDoc = {}) {
  if (!studentDoc || typeof studentDoc !== "object") {
    return {
      degree: "",
      semester: "",
      graduationYear: null,
      university: "",
      headline: "",
      bio: "",
      careerGoals: "",
      experience: "",
      projectsSummary: "",
      skills: [],
      tools: [],
      softSkills: [],
      interests: [],
    };
  }

  const combinedSkills = toCleanStringArray([
    ...(Array.isArray(studentDoc.skills) ? studentDoc.skills : []),
    ...(Array.isArray(studentDoc.tools) ? studentDoc.tools : []),
  ]);

  const careerGoalsText = Array.isArray(studentDoc.careerGoals)
    ? studentDoc.careerGoals.filter(Boolean).join(", ")
    : typeof studentDoc.careerGoals === "string"
      ? studentDoc.careerGoals.trim()
      : "";

  return {
    degree: typeof studentDoc.degree === "string" ? studentDoc.degree.trim() : "",
    semester: typeof studentDoc.semester === "string" ? studentDoc.semester.trim() : "",
    graduationYear: studentDoc.graduationYear ?? null,
    university: typeof studentDoc.university === "string" ? studentDoc.university.trim() : "",
    headline: typeof studentDoc.headline === "string" ? studentDoc.headline.trim() : "",
    bio: typeof studentDoc.bio === "string" ? studentDoc.bio.trim() : "",
    careerGoals: careerGoalsText,
    experience:
      typeof studentDoc.experience === "string" ? studentDoc.experience.trim() : "",
    projectsSummary:
      typeof studentDoc.projectsSummary === "string"
        ? studentDoc.projectsSummary.trim()
        : "",
    skills: combinedSkills,
    tools: toCleanStringArray(studentDoc.tools),
    softSkills: toCleanStringArray(studentDoc.softSkills),
    interests: toCleanStringArray(studentDoc.interests),
  };
}

export function isStudentProfileIncomplete(profile = {}) {
  const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;
  const hasInterests = Array.isArray(profile.interests) && profile.interests.length > 0;
  const hasGoals = Boolean(profile.careerGoals && String(profile.careerGoals).trim());
  const hasEducation = Boolean(
    (profile.degree && String(profile.degree).trim()) ||
      (profile.headline && String(profile.headline).trim()) ||
      (profile.projectsSummary && String(profile.projectsSummary).trim())
  );
  return !(hasSkills || hasInterests || hasGoals || hasEducation);
}

/**
 * Computes a consistent deterministic match score and skill/gap breakdown against a stored opportunity.
 */
export function computeDeterministicOpportunityMatch(profile = {}, opportunity = {}) {
  const studentSkills = toCleanStringArray([
    ...(profile.skills || []),
    ...(profile.tools || []),
  ]);
  const studentSkillSet = new Set(studentSkills.map((s) => s.toLowerCase()));

  const oppSkills = toCleanStringArray(opportunity.skills || opportunity.requiredSkills);
  const oppSkillLower = oppSkills.map((s) => s.toLowerCase());

  const matchedSkills = oppSkills.filter((skill) =>
    studentSkillSet.has(skill.toLowerCase())
  );
  const skillGaps = oppSkills.filter(
    (skill) => !studentSkillSet.has(skill.toLowerCase())
  );

  // 1. Skills score (up to 60 points)
  let skillPoints = 0;
  if (oppSkills.length > 0) {
    skillPoints = (matchedSkills.length / oppSkills.length) * 60;
  } else if (studentSkills.length > 0) {
    skillPoints = 30;
  } else {
    skillPoints = 15;
  }

  // 2. Interests, category & career goals alignment (up to 25 points)
  const interestTerms = toCleanStringArray([
    ...(profile.interests || []),
    ...(profile.careerGoals ? String(profile.careerGoals).split(/[,;/]+/) : []),
  ]).map((t) => t.toLowerCase());

  const oppContextText = [
    opportunity.title,
    opportunity.category,
    opportunity.description,
    opportunity.eligibility,
    ...oppSkillLower,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  let interestMatches = 0;
  for (const term of interestTerms) {
    if (term.length >= 2 && oppContextText.includes(term)) {
      interestMatches += 1;
    }
  }
  const interestPoints =
    interestTerms.length > 0
      ? Math.min(25, (interestMatches / Math.min(interestTerms.length, 4)) * 25)
      : 10;

  // 3. Education / eligibility signal (up to 15 points)
  let educationPoints = 8;
  const eligibilityText = String(opportunity.eligibility || "").toLowerCase();
  const degreeText = String(profile.degree || "").toLowerCase();
  if (!eligibilityText) {
    educationPoints = 10;
  } else if (
    degreeText &&
    (eligibilityText.includes(degreeText) ||
      eligibilityText.includes("computer") ||
      eligibilityText.includes("all majors") ||
      eligibilityText.includes("undergraduate") ||
      eligibilityText.includes("student"))
  ) {
    educationPoints = 15;
  }

  const incomplete = isStudentProfileIncomplete(profile);
  const rawScore = incomplete
    ? Math.min(45, skillPoints + interestPoints + educationPoints)
    : skillPoints + interestPoints + educationPoints;

  const fitScore = clampScore(rawScore);

  const matchedPart =
    matchedSkills.length > 0
      ? `Matches your skills in ${matchedSkills.join(", ")}.`
      : incomplete
        ? "Your profile has limited skill/goal details, so this is a general baseline match."
        : "Aligns with your broader academic profile and interests.";

  const gapPart =
    skillGaps.length > 0
      ? ` Skill gaps to build: ${skillGaps.slice(0, 5).join(", ")}.`
      : oppSkills.length > 0
        ? " No major listed skill gaps."
        : "";

  const explanation = `${matchedPart}${gapPart}`.trim();

  return {
    fitScore,
    matchedSkills,
    skillGaps: skillGaps.slice(0, 8),
    explanation,
  };
}

/**
 * Strictly validates AI-returned items against verified database records.
 * Rejects unknown/hallucinated IDs and hydrates authoritative fields from stored records.
 */
export function validateAndHydrateRecommendations(
  aiRecommendations,
  verifiedOpportunities,
  studentProfile
) {
  const oppMap = new Map();
  for (const opp of Array.isArray(verifiedOpportunities) ? verifiedOpportunities : []) {
    if (opp && opp.id !== undefined && opp.id !== null) {
      oppMap.set(String(opp.id), opp);
    }
  }

  const seenIds = new Set();
  const hydrated = [];

  for (const item of Array.isArray(aiRecommendations) ? aiRecommendations : []) {
    if (!item || typeof item !== "object") continue;

    const rawId = item.opportunityId ?? item.id;
    if (rawId === undefined || rawId === null) continue;

    const oppId = String(rawId).trim();
    if (!oppId || seenIds.has(oppId) || !oppMap.has(oppId)) {
      continue;
    }

    seenIds.add(oppId);
    const storedOpp = oppMap.get(oppId);
    const baseline = computeDeterministicOpportunityMatch(studentProfile, storedOpp);

    const aiMatchedSkills = toCleanStringArray(item.matchedSkills);
    const aiSkillGaps = toCleanStringArray(item.skillGaps);
    const aiExplanation =
      typeof item.explanation === "string" && item.explanation.trim()
        ? item.explanation.trim()
        : baseline.explanation;

    const blendedScore =
      item.fitScore !== undefined && !Number.isNaN(Number(item.fitScore))
        ? clampScore(Number(item.fitScore) * 0.7 + baseline.fitScore * 0.3)
        : baseline.fitScore;

    hydrated.push({
      opportunityId: String(storedOpp.id),
      id: String(storedOpp.id),
      title: storedOpp.title,
      organization: storedOpp.organization || storedOpp.orgName || "",
      category: storedOpp.category || "",
      location: storedOpp.location || "",
      isRemote: Boolean(storedOpp.isRemote),
      deadline: storedOpp.deadline || null,
      applicationUrl: storedOpp.applicationUrl || null,
      sourceUrl: storedOpp.source?.sourceUrl || storedOpp.applicationUrl || null,
      fitScore: blendedScore,
      matchedSkills: aiMatchedSkills.length > 0 ? aiMatchedSkills : baseline.matchedSkills,
      skillGaps: aiSkillGaps.length > 0 ? aiSkillGaps : baseline.skillGaps,
      explanation: aiExplanation,
    });
  }

  return hydrated.sort((a, b) => b.fitScore - a.fitScore);
}

/**
 * Builds deterministic fallback recommendations when Gemini is unavailable or returns invalid output.
 */
export function buildFallbackRecommendations(verifiedOpportunities, studentProfile, limit = 10) {
  const list = Array.isArray(verifiedOpportunities) ? verifiedOpportunities : [];
  return list
    .map((opp) => {
      const match = computeDeterministicOpportunityMatch(studentProfile, opp);
      return {
        opportunityId: String(opp.id),
        id: String(opp.id),
        title: opp.title,
        organization: opp.organization || opp.orgName || "",
        category: opp.category || "",
        location: opp.location || "",
        isRemote: Boolean(opp.isRemote),
        deadline: opp.deadline || null,
        applicationUrl: opp.applicationUrl || null,
        sourceUrl: opp.source?.sourceUrl || opp.applicationUrl || null,
        fitScore: match.fitScore,
        matchedSkills: match.matchedSkills,
        skillGaps: match.skillGaps,
        explanation: match.explanation,
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, limit);
}

/**
 * Generates personalized opportunity recommendations grounded in verified opportunities.
 */
export async function generateOpportunityRecommendations({
  studentDoc,
  verifiedOpportunities,
  limit = 10,
  generateJsonFn = generateJSON,
}) {
  const safeLimit = Math.max(1, Math.min(25, Number(limit) || 10));
  const sanitizedProfile = buildSanitizedMatchingProfile(studentDoc);
  const profileIncomplete = isStudentProfileIncomplete(sanitizedProfile);

  const activeOpportunities = (
    Array.isArray(verifiedOpportunities) ? verifiedOpportunities : []
  ).filter(
    (opp) =>
      opp &&
      opp.id &&
      opp.verificationStatus === "verified" &&
      opp.publicationStatus === "published" &&
      !opp.isExpired
  );

  if (activeOpportunities.length === 0) {
    return {
      recommendations: [],
      meta: {
        totalCandidates: 0,
        profileIncomplete,
        usedFallback: false,
      },
    };
  }

  const rankedCandidates = activeOpportunities
    .map((opp) => ({
      opp,
      base: computeDeterministicOpportunityMatch(sanitizedProfile, opp),
    }))
    .sort((a, b) => b.base.fitScore - a.base.fitScore)
    .slice(0, 20)
    .map((entry) => entry.opp);

  try {
    const prompt = buildOpportunityMatchingPrompt({
      studentProfile: sanitizedProfile,
      candidates: rankedCandidates,
    });
    const aiResponse = await generateJsonFn(prompt, ["recommendations"]);
    const hydrated = validateAndHydrateRecommendations(
      aiResponse?.recommendations,
      activeOpportunities,
      sanitizedProfile
    );

    if (hydrated.length > 0) {
      return {
        recommendations: hydrated.slice(0, safeLimit),
        meta: {
          totalCandidates: activeOpportunities.length,
          profileIncomplete,
          usedFallback: false,
        },
      };
    }

    return {
      recommendations: buildFallbackRecommendations(
        activeOpportunities,
        sanitizedProfile,
        safeLimit
      ),
      meta: {
        totalCandidates: activeOpportunities.length,
        profileIncomplete,
        usedFallback: true,
      },
    };
  } catch (error) {
    console.warn(
      "[matchingService] Falling back to deterministic matching due to AI error:",
      error?.message || error
    );
    return {
      recommendations: buildFallbackRecommendations(
        activeOpportunities,
        sanitizedProfile,
        safeLimit
      ),
      meta: {
        totalCandidates: activeOpportunities.length,
        profileIncomplete,
        usedFallback: true,
      },
    };
  }
}
