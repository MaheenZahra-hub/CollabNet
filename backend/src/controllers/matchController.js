import { generateJSON } from "../services/geminiService.js";
import { buildMatchingPrompt } from "../prompts/matchingPrompt.js";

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

    // Build the compatibility prompt
    const prompt = buildMatchingPrompt({
      student1,
      student2,
    });

    // Generate compatibility analysis
    const result = await generateJSON(prompt);

    // Determine the expected compatibility tier
    const expectedTier =
      result.matchScore >= 75
        ? "High"
        : result.matchScore >= 45
          ? "Moderate"
          : "Low";

    // Validate Gemini's response
    if (
      !result ||
      typeof result !== "object" ||
      Array.isArray(result) ||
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

    const statusCode = error.status === 429 ? 429 : 500;

    return res.status(statusCode).json({
      success: false,
      error:
        statusCode === 429
          ? "Gemini API rate limit reached. Please try again later."
          : "Unable to generate teammate compatibility at this time.",
    });
  }
};
