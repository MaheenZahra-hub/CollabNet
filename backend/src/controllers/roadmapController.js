import { generateJSON, getCareerDomainRecommendations } from "../services/geminiService.js";
import { buildRoadmapPrompt } from "../prompts/roadmapPrompt.js";
import { validateQuizAnswersInput } from "../utils/jsonValidator.js";
import { AppError, badRequest, externalServiceError } from "../utils/appError.js";
import {
  listRoadmapsByStudent,
  getRoadmapByIdForStudent,
  findCachedRoadmapByInputs,
  createOrReplaceCachedRoadmap,
  updateRoadmapProgress,
} from "../services/roadmapService.js";

const EXPECTED_PHASE_TITLES = [
  "Foundations",
  "Core Engineering",
  "Advanced Integration",
  "Portfolio/Capstone Polish",
];

function validateGeneratedRoadmapPayload(roadmap, targetRole) {
  if (
    !roadmap ||
    typeof roadmap !== "object" ||
    Array.isArray(roadmap) ||
    roadmap.targetRole !== targetRole ||
    typeof roadmap.estimatedDuration !== "string" ||
    !roadmap.estimatedDuration.trim() ||
    !Array.isArray(roadmap.phases) ||
    roadmap.phases.length !== 4
  ) {
    throw new Error("Gemini returned an invalid roadmap structure.");
  }

  let totalDuration = 0;

  for (let i = 0; i < 4; i++) {
    const phase = roadmap.phases[i];

    if (
      !phase ||
      phase.phaseNumber !== i + 1 ||
      phase.title !== EXPECTED_PHASE_TITLES[i] ||
      !Array.isArray(phase.focusTags) ||
      phase.focusTags.length === 0 ||
      !phase.focusTags.every(
        (tag) => typeof tag === "string" && tag.trim()
      ) ||
      typeof phase.projectIdea !== "string" ||
      !phase.projectIdea.trim() ||
      !Number.isInteger(phase.durationWeeks) ||
      phase.durationWeeks <= 0
    ) {
      throw new Error(`Invalid roadmap phase ${i + 1}.`);
    }

    totalDuration += phase.durationWeeks;
  }

  const durationMatch = roadmap.estimatedDuration.match(/(\d+)\s*weeks?/i);
  if (durationMatch && Number(durationMatch[1]) !== totalDuration) {
    throw new Error(
      "Roadmap phase durations do not match estimated duration."
    );
  }
}

export const generateRoadmap = async (req, res) => {
  try {
    const studentUid = req.user?.uid;
    if (!studentUid) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized: student identity missing.",
      });
    }

    const {
      skills,
      degreeYear,
      targetRole,
      source = "custom",
      skillLevel = "",
      careerDomain = "",
      forceRegenerate = false,
      replaceRoadmapId = null,
    } = req.body ?? {};

    if (
      typeof skills !== "string" ||
      typeof degreeYear !== "string" ||
      typeof targetRole !== "string" ||
      !skills.trim() ||
      !degreeYear.trim() ||
      !targetRole.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "Skills, degreeYear, and targetRole are required.",
      });
    }

    if (
      skills.length > 1000 ||
      degreeYear.length > 50 ||
      targetRole.length > 200
    ) {
      return res.status(400).json({
        success: false,
        error: "One or more input fields exceed the allowed length.",
      });
    }

    const inputSnapshot = {
      skills,
      degreeYear,
      targetRole,
      source,
      skillLevel,
      careerDomain,
    };

    // Return cached roadmap if inputs match and regeneration was not explicitly requested
    if (!forceRegenerate && !replaceRoadmapId) {
      const cached = await findCachedRoadmapByInputs(studentUid, inputSnapshot);
      if (cached) {
        return res.status(200).json({
          success: true,
          cached: true,
          roadmapId: cached.id,
          roadmap: cached.roadmap,
          savedRoadmap: cached,
        });
      }
    }

    const prompt = buildRoadmapPrompt({
      skills,
      degreeYear,
      targetRole,
    });

    const roadmap = await generateJSON(prompt);
    validateGeneratedRoadmapPayload(roadmap, targetRole);

    const savedRoadmap = await createOrReplaceCachedRoadmap({
      studentUid,
      inputs: inputSnapshot,
      roadmap,
      replaceExistingId: forceRegenerate ? replaceRoadmapId : null,
    });

    return res.status(200).json({
      success: true,
      cached: false,
      roadmapId: savedRoadmap.id,
      roadmap: savedRoadmap.roadmap,
      savedRoadmap,
    });
  } catch (error) {
    console.error("Error generating career roadmap:", error);

    if (error instanceof AppError) {
      return res.status(error.statusCode || 500).json({
        success: false,
        error: error.message,
      });
    }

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
              : "Unable to generate your career roadmap at this time.",
    });
  }
};

export const getMyRoadmaps = async (req, res) => {
  try {
    const roadmaps = await listRoadmapsByStudent(req.user?.uid);
    return res.status(200).json({
      success: true,
      roadmaps,
    });
  } catch (error) {
    console.error("Error fetching saved roadmaps:", error);
    const status = error instanceof AppError ? error.statusCode : 500;
    return res.status(status).json({
      success: false,
      error: error instanceof AppError ? error.message : "Failed to load saved roadmaps.",
    });
  }
};

export const getRoadmapById = async (req, res) => {
  try {
    const item = await getRoadmapByIdForStudent(req.params.id, req.user?.uid);
    return res.status(200).json({
      success: true,
      roadmapId: item.id,
      roadmap: item.roadmap,
      savedRoadmap: item,
    });
  } catch (error) {
    console.error("Error fetching roadmap:", error);
    const status = error instanceof AppError ? error.statusCode : 500;
    return res.status(status).json({
      success: false,
      error: error instanceof AppError ? error.message : "Failed to load roadmap.",
    });
  }
};

export const updateRoadmapProgressController = async (req, res) => {
  try {
    const { completedKeys } = req.body ?? {};
    if (!Array.isArray(completedKeys)) {
      return res.status(400).json({
        success: false,
        error: "completedKeys must be an array.",
      });
    }

    const updated = await updateRoadmapProgress(
      req.params.id,
      req.user?.uid,
      completedKeys
    );

    return res.status(200).json({
      success: true,
      roadmapId: updated.id,
      progress: updated.progress,
      savedRoadmap: updated,
    });
  } catch (error) {
    console.error("Error updating roadmap progress:", error);
    const status = error instanceof AppError ? error.statusCode : 500;
    return res.status(status).json({
      success: false,
      error: error instanceof AppError ? error.message : "Failed to update progress.",
    });
  }
};

export const recommendCareerDomains = async (req, res, next) => {
  try {
    const inputCheck = validateQuizAnswersInput(req.body?.answers);
    if (!inputCheck.valid) {
      if (typeof next === "function") {
        return next(badRequest(inputCheck.message));
      }
      return res.status(400).json({
        success: false,
        error: inputCheck.message,
      });
    }

    const recommendations = await getCareerDomainRecommendations(
      inputCheck.cleanedAnswers,
    );

    return res.status(200).json({
      success: true,
      count: recommendations.length,
      scale: { min: 0, max: 100 },
      recommendations,
    });
  } catch (error) {
    console.error("Error generating career domain recommendations:", error);

    if (typeof next === "function") {
      if (error instanceof AppError) {
        return next(error);
      }
      return next(
        externalServiceError(
          "Unable to generate career domain recommendations at this time.",
        ),
      );
    }

    const statusCode = [400, 429, 502, 503].includes(error.statusCode || error.status)
      ? error.statusCode || error.status
      : 502;

    return res.status(statusCode).json({
      success: false,
      error:
        statusCode === 400
          ? error.message
          : "Unable to generate career domain recommendations at this time.",
    });
  }
};