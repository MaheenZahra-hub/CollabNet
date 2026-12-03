import { generateJSON } from "../services/geminiService.js";
import { buildMatchingPrompt } from "../prompts/matchingPrompt.js";
import { db } from "../config/firebaseAdmin.js";
import { listVerifiedOpportunities } from "../services/opportunityService.js";
import { sanitizeStudentProfileForViewer } from "../utils/profilePrivacy.js";
import { generateOpportunityRecommendations } from "../services/matchingService.js";

export const getMatches = async (req, res) => {
  try {
    const { student1, student2 } = req.body ?? {};

    // Validate both student profiles
    if (
      !student1 ||
      !student2 ||
      typeof student1 !== "object" ||
      typeof student2 !== "object" ||
      Array.isArray(student1) ||
      Array.isArray(student2)
    ) {
      return res.status(400).json({
        success: false,
        error: "Two valid student profiles are required.",
      });
    }

    // Validate required profile attributes
    const requiredFields = [
      "skills",
      "academicMajor",
      "personalInterests",
      "projectExperience",
    ];

    for (const [index, profile] of [student1, student2].entries()) {
      for (const field of requiredFields) {
        const value = profile[field];

        if (
          value === undefined ||
          value === null ||
          (typeof value === "string" && !value.trim()) ||
          (Array.isArray(value) && value.length === 0)
        ) {
          return res.status(400).json({
            success: false,
            error: `Student ${index + 1} is missing a valid ${field} field.`,
          });
        }
      }
    }

    const prompt = buildMatchingPrompt({ student1, student2 });
    const result = await generateJSON(prompt);

    // Validate response object before accessing its properties
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error("Gemini returned an invalid matching response.");
    }

    const expectedTier =
      result.matchScore >= 75
        ? "High"
        : result.matchScore >= 45
          ? "Moderate"
          : "Low";

    // Validate Gemini response fields
    if (
      !Number.isInteger(result.matchScore) ||
      result.matchScore < 0 ||
      result.matchScore > 100 ||
      !["High", "Moderate", "Low"].includes(result.compatibilityTier) ||
      result.compatibilityTier !== expectedTier ||
      !Array.isArray(result.strengths) ||
      !result.strengths.every((item) => typeof item === "string") ||
      !Array.isArray(result.growthOpportunities) ||
      !result.growthOpportunities.every((item) => typeof item === "string") ||
      typeof result.collaborationSummary !== "string" ||
      !result.collaborationSummary.trim()
    ) {
      throw new Error("Gemini returned an invalid matching response.");
    }

    return res.status(200).json({
      success: true,
      match: result,
    });
  } catch (error) {
    console.error("Error generating teammate compatibility:", error);

    const statusCode = [429, 502, 503].includes(error.status)
      ? error.status
      : 500;

    return res.status(statusCode).json({
      success: false,
      error:
        statusCode === 429
          ? "Gemini API rate limit reached. Please try again later."
          : statusCode === 503
            ? "Gemini service is temporarily unavailable. Please try again later."
            : statusCode === 502
              ? "Gemini returned an invalid response. Please try again."
              : "Unable to generate teammate compatibility at this time.",
    });
  }
};

export const getOpportunityRecommendations = async (req, res) => {
  try {
    const requester = req.user || {};
    const uid = requester.uid;

    if (!uid) {
      return res.status(401).json({
        success: false,
        error: "Authentication is required to fetch opportunity recommendations.",
      });
    }

    const studentSnap = await db.collection("students").doc(String(uid)).get();
    const rawStudentDoc = studentSnap.exists
      ? { id: studentSnap.id, uid: studentSnap.id, ...studentSnap.data() }
      : {
          id: String(uid),
          uid: String(uid),
          role: requester.role || "student",
        };

    const permittedProfile = sanitizeStudentProfileForViewer(rawStudentDoc, requester);
    const verifiedOpportunities = await listVerifiedOpportunities({
      category: req.query?.category,
      includeExpired: false,
    });

    const limitParam = req.query?.limit ? Number(req.query.limit) : 10;
    const { recommendations, meta } = await generateOpportunityRecommendations({
      studentDoc: permittedProfile || rawStudentDoc,
      verifiedOpportunities,
      limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 10,
    });

    return res.status(200).json({
      success: true,
      recommendations,
      meta,
    });
  } catch (error) {
    console.error("Error generating opportunity recommendations:", error);
    const statusCode = error?.statusCode || error?.status || 500;
    return res.status(statusCode).json({
      success: false,
      error: "Unable to load opportunity recommendations at this time.",
    });
  }
};