import api from './api';

const TRACK_TO_ROLE = {
  fullstack: 'Full-Stack Software Engineer',
  ai: 'AI / Machine Learning Engineer',
  uiux: 'Product & UI/UX Designer',
  'security-systems': 'Cybersecurity & Systems Engineer',
  undecided: 'Software Engineer',
};

function extractErrorMessage(error, fallback) {
  const data = error?.response?.data;
  const candidates = [data?.error, data?.message, error?.message];

  for (const item of candidates) {
    if (typeof item === 'string' && item.trim()) {
      return item.trim();
    }
    if (item && typeof item === 'object') {
      if (typeof item.message === 'string' && item.message.trim()) {
        return item.message.trim();
      }
      if (typeof item.error === 'string' && item.error.trim()) {
        return item.error.trim();
      }
    }
  }

  return fallback;
}

function formatSkillsString(rawSkills = []) {
  const unique = Array.from(
    new Set(
      (Array.isArray(rawSkills) ? rawSkills : [rawSkills])
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );
  const joined = unique.join(', ') || 'General Programming';
  return joined.slice(0, 1000).trim();
}

function cleanStringList(items = [], maxItems = 20) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of items) {
    const val = String(entry ?? '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(val);
    if (out.length >= maxItems) break;
  }
  return out;
}

function resolveDegreeYear(studentProfile = null) {
  const rawYear =
    studentProfile?.degreeYear ||
    studentProfile?.yearOfStudy ||
    studentProfile?.academicYear ||
    studentProfile?.year ||
    'Undergraduate';
  return String(rawYear).trim().slice(0, 50) || 'Undergraduate';
}

export async function fetchSavedRoadmaps() {
  try {
    const response = await api.get('/ai/roadmaps');
    return response?.data ?? response;
  } catch (error) {
    throw new Error(
      extractErrorMessage(error, 'Could not load your saved roadmaps.'),
      { cause: error }
    );
  }
}

export async function updateSavedRoadmapProgress(roadmapId, completedKeys = []) {
  if (!roadmapId) return null;
  try {
    const response = await api.patch(`/ai/roadmap/${roadmapId}/progress`, {
      completedKeys,
    });
    return response?.data ?? response;
  } catch (error) {
    throw new Error(
      extractErrorMessage(error, 'Could not save roadmap progress.'),
      { cause: error }
    );
  }
}

export async function submitCareerDiscoveryQuiz(payload, studentProfile = null) {
  const answers = payload?.answers || {};

  const skillSource =
    Array.isArray(answers.existingSkills) && answers.existingSkills.length > 0
      ? answers.existingSkills
      : Array.isArray(studentProfile?.skills) && studentProfile.skills.length > 0
      ? studentProfile.skills
      : answers.technicalInterests || [];

  const skills = formatSkillsString(skillSource);
  const degreeYear = resolveDegreeYear(studentProfile);

  const rawRole =
    TRACK_TO_ROLE[answers.targetCareerTrack] ||
    answers.targetCareerTrack ||
    'Software Engineer';
  const targetRole = String(rawRole).trim().slice(0, 200) || 'Software Engineer';

  try {
    const response = await api.post('/ai/roadmap', {
      source: 'career-discovery-quiz',
      skills,
      degreeYear,
      targetRole,
      ...payload,
    });
    return response?.data ?? response;
  } catch (error) {
    const status = error?.response?.status;

    if (status === 400) {
      throw new Error(
        extractErrorMessage(error, 'Some quiz answers were invalid. Please review and try again.'),
        { cause: error }
      );
    }
    if (status === 401 || status === 403) {
      throw new Error(
        extractErrorMessage(error, 'Your session expired. Please sign in again.'),
        { cause: error }
      );
    }
    if (status === 429) {
      throw new Error(
        extractErrorMessage(error, 'Too many requests right now. Please wait and try again.'),
        { cause: error }
      );
    }
    if (status >= 500) {
      throw new Error(
        extractErrorMessage(error, 'Server error while submitting quiz. Your answers are saved.'),
        { cause: error }
      );
    }

    throw new Error(
      extractErrorMessage(
        error,
        'Could not reach the server. Your answers are saved—please try again.'
      ),
      { cause: error }
    );
  }
}

export async function getCareerDomainRecommendations(payload, studentProfile = null) {
  const answers = payload?.answers || {};

  const skillSource =
    Array.isArray(answers.existingSkills) && answers.existingSkills.length > 0
      ? answers.existingSkills
      : Array.isArray(studentProfile?.skills) && studentProfile.skills.length > 0
      ? studentProfile.skills
      : answers.technicalInterests || [];

  const skills = formatSkillsString(skillSource);
  const degreeYear = resolveDegreeYear(studentProfile);

  const rawRole =
    TRACK_TO_ROLE[answers.targetCareerTrack] ||
    answers.targetCareerTrack ||
    'Software Engineer';
  const targetRole = String(rawRole).trim().slice(0, 200) || 'Software Engineer';

  try {
    const response = await api.post('/ai/career-recommendations', {
      source: 'career-discovery-quiz',
      skills,
      degreeYear,
      targetRole,
      ...payload,
    });
    return response?.data ?? response;
  } catch (error) {
    const status = error?.response?.status;

    if (status === 400) {
      throw new Error(
        extractErrorMessage(error, 'Some quiz answers were invalid. Please review and try again.'),
        { cause: error }
      );
    }
    if (status === 401 || status === 403) {
      throw new Error(
        extractErrorMessage(error, 'Your session expired. Please sign in again.'),
        { cause: error }
      );
    }
    if (status === 429) {
      throw new Error(
        extractErrorMessage(error, 'Too many requests right now. Please wait and try again.'),
        { cause: error }
      );
    }
    if (status >= 500) {
      throw new Error(
        extractErrorMessage(
          error,
          'Could not generate career recommendations right now. Your answers are saved.'
        ),
        { cause: error }
      );
    }

    throw new Error(
      extractErrorMessage(
        error,
        'Could not reach the server. Your answers are saved—please try again.'
      ),
      { cause: error }
    );
  }
}

// Standardized roadmap generation request for Recommended and Custom paths (Issue 5.3 + 6.2)
export async function generateCareerRoadmapRequest(
  roadmapRequest,
  studentProfile = null,
  options = {}
) {
  const careerDomain = String(roadmapRequest?.careerDomain || '').trim();
  const skillLevel = String(roadmapRequest?.skillLevel || '').trim().toLowerCase();
  const source = roadmapRequest?.source === 'custom' ? 'custom' : 'recommended';

  if (!careerDomain || !skillLevel) {
    throw new Error('Career domain and skill level are required to generate a roadmap.');
  }

  const skills = formatSkillsString(
    Array.isArray(studentProfile?.skills) ? studentProfile.skills : []
  );
  const degreeYear = resolveDegreeYear(studentProfile);

  try {
    const response = await api.post('/ai/roadmap', {
      source,
      careerDomain,
      skillLevel,
      targetRole: careerDomain.slice(0, 200),
      skills,
      degreeYear,
      recommendation: roadmapRequest?.recommendation ?? null,
      forceRegenerate: Boolean(options?.forceRegenerate),
      replaceRoadmapId: options?.replaceRoadmapId || null,
    });
    return response?.data ?? response;
  } catch (error) {
    const status = error?.response?.status;

    if (status === 400) {
      throw new Error(
        extractErrorMessage(error, 'Invalid roadmap request. Please check your domain and skill level.'),
        { cause: error }
      );
    }
    if (status === 401 || status === 403) {
      throw new Error(
        extractErrorMessage(error, 'Your session expired. Please sign in again.'),
        { cause: error }
      );
    }
    if (status === 429) {
      throw new Error(
        extractErrorMessage(error, 'Too many requests right now. Please wait and try again.'),
        { cause: error }
      );
    }

    throw new Error(
      extractErrorMessage(error, 'Could not generate roadmap right now. Please try again.'),
      { cause: error }
    );
  }
}

/**
 * Generates a grounded professional bio draft (does not write to Firestore).
 */
export async function generatePortfolioBioDraft(bioInput = {}) {
  const payload = {
    fullName: String(bioInput.fullName || '').trim().slice(0, 120),
    degree: String(bioInput.degree || '').trim().slice(0, 140),
    university: String(bioInput.university || '').trim().slice(0, 160),
    semester: String(bioInput.semester || '').trim().slice(0, 60),
    graduationYear:
      bioInput.graduationYear !== undefined && bioInput.graduationYear !== null
        ? String(bioInput.graduationYear).trim().slice(0, 20)
        : '',
    skills: cleanStringList(bioInput.skills, 20),
    interests: cleanStringList(bioInput.interests, 15),
    highlights: cleanStringList(bioInput.highlights, 12),
  };

  try {
    const response = await api.post('/ai/portfolio/bio', payload);
    return response?.data ?? response;
  } catch (error) {
    throw new Error(
      extractErrorMessage(error, 'Could not generate bio draft right now. Please try again.'),
      { cause: error }
    );
  }
}

/**
 * Generates a grounded project description draft (does not write to Firestore).
 */
export async function generatePortfolioProjectDescriptionDraft(projectInput = {}) {
  const title = String(projectInput.title || '').trim().slice(0, 160);
  if (!title) {
    throw new Error('Project title is required before generating a description.');
  }

  const payload = {
    title,
    role: String(projectInput.role || '').trim().slice(0, 120),
    techStack: cleanStringList(projectInput.techStack, 20),
    facts: cleanStringList(projectInput.facts, 15),
    existingDescription: String(projectInput.existingDescription || '')
      .trim()
      .slice(0, 1200),
  };

  try {
    const response = await api.post('/ai/portfolio/project-description', payload);
    return response?.data ?? response;
  } catch (error) {
    throw new Error(
      extractErrorMessage(
        error,
        'Could not generate project description draft right now. Please try again.'
      ),
      { cause: error }
    );
  }
}

/**
 * Fetches personalized AI opportunity recommendations grounded in verified platform opportunities.
 */
export async function fetchOpportunityRecommendations(params = {}) {
  try {
    const query = {};
    if (params?.category && String(params.category).trim()) {
      query.category = String(params.category).trim();
    }
    if (params?.limit) {
      query.limit = params.limit;
    }

    const response = await api.get('/ai/opportunity-recommendations', {
      params: query,
    });
    return response?.data ?? response;
  } catch (error) {
    const status = error?.response?.status;

    if (status === 401 || status === 403) {
      throw new Error(
        extractErrorMessage(error, 'Your session expired. Please sign in again.'),
        { cause: error }
      );
    }
    if (status === 429) {
      throw new Error(
        extractErrorMessage(error, 'Too many requests right now. Please wait and try again.'),
        { cause: error }
      );
    }

    throw new Error(
      extractErrorMessage(
        error,
        'Could not load personalized opportunity recommendations right now.'
      ),
      { cause: error }
    );
  }
}