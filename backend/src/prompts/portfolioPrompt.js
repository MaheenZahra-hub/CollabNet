/**
 * @file portfolioPrompt.js
 * @description Grounded prompt builders for student portfolio bio and project descriptions.
 * Enforces strict factual grounding with zero fabricated claims or metrics.
 */

function cleanList(list = [], maxItems = 20) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Builds a strict grounding prompt for generating a professional student bio draft.
 * @param {object} input
 * @returns {string}
 */
export function buildBioPrompt(input = {}) {
  const payload = {
    fullName: String(input.fullName || '').trim(),
    degree: String(input.degree || '').trim(),
    university: String(input.university || '').trim(),
    semester: String(input.semester || '').trim(),
    graduationYear: input.graduationYear ? String(input.graduationYear).trim() : '',
    skills: cleanList(input.skills, 20),
    interests: cleanList(input.interests, 15),
    highlights: cleanList(input.highlights, 12),
  };

  return `
You are a factual portfolio assistant for university students.
Generate a concise, professional bio draft ONLY from the verified student data below.

STRICT GROUNDING RULES:
1. Use ONLY information explicitly present in VERIFIED_STUDENT_DATA.
2. NEVER invent, assume, or extrapolate degrees, universities, graduation years, job titles, companies, GPAs, awards, years of experience, or metrics/percentages.
3. If VERIFIED_STUDENT_DATA is sparse (for example, only a name or 1-2 skills), write a short, natural, accurate bio using ONLY those supplied facts. Do not pad with filler claims.
4. Do not mention "VERIFIED_STUDENT_DATA", prompts, or AI generation.
5. Return ONLY valid JSON matching this exact shape:
{"bio":"..."}

VERIFIED_STUDENT_DATA:
${JSON.stringify(payload, null, 2)}
`.trim();
}

/**
 * Builds a strict grounding prompt for generating a student project description draft.
 * @param {object} input
 * @returns {string}
 */
export function buildProjectDescriptionPrompt(input = {}) {
  const payload = {
    title: String(input.title || '').trim(),
    role: String(input.role || '').trim(),
    techStack: cleanList(input.techStack, 20),
    facts: cleanList(input.facts, 15),
    existingDescription: String(input.existingDescription || '').trim(),
  };

  return `
You are a factual portfolio assistant for university students.
Generate a clear, professional project description draft ONLY from the verified project data below.

STRICT GROUNDING RULES:
1. Use ONLY information explicitly present in VERIFIED_PROJECT_DATA.
2. NEVER invent users, performance gains, latency numbers, accuracy percentages, revenue, awards, team sizes, or features not stated in VERIFIED_PROJECT_DATA.
3. If VERIFIED_PROJECT_DATA is sparse, write a concise, accurate description based strictly on what is provided. Do not guess missing details.
4. Do not mention "VERIFIED_PROJECT_DATA", prompts, or AI generation.
5. Return ONLY valid JSON matching this exact shape:
{"description":"..."}

VERIFIED_PROJECT_DATA:
${JSON.stringify(payload, null, 2)}
`.trim();
}