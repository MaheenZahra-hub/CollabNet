// Shared validation and request builder for Recommended and Custom career paths

const VALID_SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];

export function buildRoadmapRequest({
  source,
  careerDomain,
  skillLevel,
  fitScore = null,
  matchExplanation = '',
  userId = null,
}) {
  const cleanDomain = typeof careerDomain === 'string' ? careerDomain.trim() : '';
  const cleanSkillLevel =
    typeof skillLevel === 'string' ? skillLevel.trim().toLowerCase() : '';
  const normalizedSource = source === 'custom' ? 'custom' : 'recommended';

  const errors = {};

  if (!cleanDomain) {
    errors.careerDomain =
      normalizedSource === 'custom'
        ? 'Please enter a career domain.'
        : 'Please select one of the recommended career domains.';
  }

  if (!cleanSkillLevel || !VALID_SKILL_LEVELS.includes(cleanSkillLevel)) {
    errors.skillLevel = 'Please select your current skill level.';
  }

  if (Object.keys(errors).length > 0) {
    return {
      isValid: false,
      errors,
      request: null,
    };
  }

  const parsedFitScore =
    normalizedSource === 'recommended' &&
    typeof fitScore === 'number' &&
    !Number.isNaN(fitScore)
      ? Math.max(0, Math.min(100, Math.round(fitScore)))
      : null;

  return {
    isValid: true,
    errors: {},
    request: {
      source: normalizedSource,
      careerDomain: cleanDomain,
      skillLevel: cleanSkillLevel,
      recommendation:
        normalizedSource === 'recommended'
          ? {
              domain: cleanDomain,
              fitScore: parsedFitScore,
              matchExplanation:
                typeof matchExplanation === 'string' ? matchExplanation.trim() : '',
            }
          : null,
      userId: userId || null,
    },
  };
}