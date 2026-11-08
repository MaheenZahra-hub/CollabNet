import ai from "../config/gemini.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

/**
 * Reusable Gemini JSON generation service.
 */
export async function generateJSON(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("A valid prompt is required.");
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const responseText = response.text;

    if (!responseText) {
      const error = new Error("Gemini returned an empty response.");
      error.status = 502;
      throw error;
    }

    try {
      return JSON.parse(responseText);
    } catch {
      const error = new Error("Gemini returned invalid JSON.");
      error.status = 502;
      throw error;
    }
  } catch (error) {
    const isRateLimited =
      error.status === 429 ||
      error.code === 429 ||
      /resource exhausted|rate limit/i.test(error.message ?? "");

    console.error("Gemini service error:", {
      status: error.status ?? error.code ?? "unknown",
      message: error.message,
    });

    if (isRateLimited) {
      const rateLimitError = new Error(
        "Gemini API rate limit reached. Please try again later.",
      );
      rateLimitError.status = 429;
      throw rateLimitError;
    }

    if (error.status) {
      throw error;
    }

    const serviceError = new Error("Gemini API request failed.");
    serviceError.status = 500;
    throw serviceError;
  }
}
