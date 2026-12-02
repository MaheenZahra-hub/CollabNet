import { generateJSON, getCareerDomainRecommendations } from "../services/geminiService.js";
import { buildRoadmapPrompt } from "../prompts/roadmapPrompt.js";
import { validateQuizAnswersInput } from "../utils/jsonValidator.js";
import { AppError, badRequest, externalServiceError } from "../utils/appError.js";

export const generateRoadmap = async (req, res) => {
  try {
    const { skills, degreeYear, targetRole } = req.body ?? {};

    // Validate required inputs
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

    // Enforce input length limits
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

    const prompt = buildRoadmapPrompt({
      skills,
      degreeYear,
      targetRole,
    });

    const roadmap = await generateJSON(prompt);

    const expectedTitles = [
      "Foundations",
      "Core Engineering",
      "Advanced Integration",
      "Portfolio/Capstone Polish",
    ];

    // Validate roadmap structure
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

    // Validate individual phases
    for (let i = 0; i < 4; i++) {
      const phase = roadmap.phases[i];

      if (
        !phase ||
        phase.phaseNumber !== i + 1 ||
        phase.title !== expectedTitles[i] ||
        !Array.isArray(phase.focusTags) ||
        phase.focusTags.length === 0 ||
        !phase.focusTags.every(
          (tag) => typeof tag === "string" && tag.trim(),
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

    // If the estimated duration specifies weeks, verify the total
    const durationMatch = roadmap.estimatedDuration.match(/(\d+)\s*weeks?/i);

    if (durationMatch && Number(durationMatch[1]) !== totalDuration) {
      throw new Error(
        "Roadmap phase durations do not match estimated duration.",
      );
    }

    return res.status(200).json({
      success: true,
      roadmap,
    });
  } catch (error) {
    console.error("Error generating career roadmap:", error);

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