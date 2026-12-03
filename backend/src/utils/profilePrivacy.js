/**
 * @file profilePrivacy.js
 * @description Server-side field classification, access control, and sanitization
 * for student profiles, teammate discovery, and public portfolios.
 */

export const VISIBILITY_LEVELS = Object.freeze(['public', 'edu_only', 'private']);

export const DEFAULT_PRIVACY_SETTINGS = Object.freeze({
  profileVisibility: 'edu_only', // 'public' | 'edu_only' | 'private'
  discoverable: true,            // Appears in teammate discovery when not 'private'
  showAcademicDetails: true,     // semester, graduationYear
  showCareerDetails: true,       // careerGoals, experience, projectsSummary, certifications, availability
  showSocialLinks: true,         // links.github, links.linkedin, links.portfolio
  showContactInfo: false,        // alternateEmail, phone (never primary institutional email)
  portfolioPublic: false,        // Whether portfolio is publicly viewable via share link
  portfolioShareEnabled: false,  // Whether share link access is actively enabled
});

const UNIVERSITY_EMAIL_REGEX = /\.(edu|edu\.pk|ac\.uk)$/i;

export const isVerifiedUniversityUser = (decodedToken = {}) => {
  const email = typeof decodedToken.email === 'string' ? decodedToken.email.trim() : '';
  return decodedToken.role === 'student' && UNIVERSITY_EMAIL_REGEX.test(email);
};

export const isAccountActiveForDiscovery = (studentDoc = {}) => {
  const status = studentDoc?.accountStatus || 'active';
  return status === 'active';
};

/**
 * Normalizes raw privacy settings from Firestore or client payloads into a safe, strict object.
 */
export const normalizePrivacySettings = (raw = {}, fallback = DEFAULT_PRIVACY_SETTINGS) => {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const base = { ...DEFAULT_PRIVACY_SETTINGS, ...(fallback || {}) };

  const visibility = VISIBILITY_LEVELS.includes(source.profileVisibility)
    ? source.profileVisibility
    : base.profileVisibility;

  // Private profiles are never discoverable in peer search
  const discoverable =
    visibility === 'private'
      ? false
      : source.discoverable !== undefined
        ? Boolean(source.discoverable)
        : Boolean(base.discoverable);

  // Portfolio public flag & share link state
  const portfolioPublic =
    source.portfolioPublic !== undefined
      ? Boolean(source.portfolioPublic)
      : source.isPortfolioPublic !== undefined
        ? Boolean(source.isPortfolioPublic)
        : Boolean(base.portfolioPublic);

  const rawShareEnabled =
    source.portfolioShareEnabled !== undefined
      ? Boolean(source.portfolioShareEnabled)
      : source.shareEnabled !== undefined
        ? Boolean(source.shareEnabled)
        : Boolean(base.portfolioShareEnabled);

  // Sharing requires portfolio to be public
  const portfolioShareEnabled = portfolioPublic ? rawShareEnabled : false;

  return {
    profileVisibility: visibility,
    discoverable,
    showAcademicDetails:
      source.showAcademicDetails !== undefined
        ? Boolean(source.showAcademicDetails)
        : Boolean(base.showAcademicDetails),
    showCareerDetails:
      source.showCareerDetails !== undefined
        ? Boolean(source.showCareerDetails)
        : Boolean(base.showCareerDetails),
    showSocialLinks:
      source.showSocialLinks !== undefined
        ? Boolean(source.showSocialLinks)
        : Boolean(base.showSocialLinks),
    showContactInfo:
      source.showContactInfo !== undefined
        ? Boolean(source.showContactInfo)
        : Boolean(base.showContactInfo),
    portfolioPublic,
    portfolioShareEnabled,
  };
};

/**
 * Checks whether a portfolio can be viewed publicly via share/public view.
 */
export const canViewPublicPortfolio = (studentDoc, { requireShareLink = false } = {}) => {
  if (!studentDoc) return false;
  if (!isAccountActiveForDiscovery(studentDoc)) return false;
  const privacy = normalizePrivacySettings(studentDoc.privacy);
  if (!privacy.portfolioPublic) return false;
  if (requireShareLink && !privacy.portfolioShareEnabled) return false;
  return true;
};

/**
 * Determines whether a requester is authorized to view a student's profile.
 */
export const canAccessStudentProfile = (studentDoc, requester = {}) => {
  if (!studentDoc || !requester?.uid) return false;

  const ownerUid = studentDoc.uid || studentDoc.id;
  if (ownerUid && requester.uid === ownerUid) {
    return true;
  }

  if (!isAccountActiveForDiscovery(studentDoc)) {
    return false;
  }

  const privacy = normalizePrivacySettings(studentDoc.privacy);

  if (privacy.profileVisibility === 'private') {
    return false;
  }

  if (privacy.profileVisibility === 'edu_only') {
    return isVerifiedUniversityUser(requester);
  }

  // 'public' -> accessible to any authenticated CollabNet user (students & organizations)
  return true;
};

/**
 * Strips private and non-consented fields from a student document before sending it to another user.
 * Never exposes primary institutional `email`, `schemaVersion`, or internal flags to non-owners.
 */
export const sanitizeStudentProfileForViewer = (studentDoc, requester = {}) => {
  if (!studentDoc) return null;

  const ownerUid = studentDoc.uid || studentDoc.id;
  const isOwner = Boolean(ownerUid && requester?.uid === ownerUid);

  if (isOwner) {
    return {
      ...studentDoc,
      uid: ownerUid,
      privacy: normalizePrivacySettings(studentDoc.privacy),
      accountStatus: studentDoc.accountStatus || 'active',
      deactivationReason: studentDoc.deactivationReason || '',
    };
  }

  if (!canAccessStudentProfile(studentDoc, requester)) {
    return null;
  }

  const privacy = normalizePrivacySettings(studentDoc.privacy);
  const fullName = studentDoc.fullName || studentDoc.name || 'University Student';

  const sanitized = {
    uid: ownerUid,
    id: ownerUid,
    role: 'student',
    fullName,
    name: fullName,
    photoUrl: studentDoc.photoUrl || '',
    headline: studentDoc.headline || '',
    bio: studentDoc.bio || '',
    university: studentDoc.university || '',
    degree: studentDoc.degree || '',
    skills: Array.isArray(studentDoc.skills) ? studentDoc.skills : [],
    tools: Array.isArray(studentDoc.tools) ? studentDoc.tools : [],
    softSkills: Array.isArray(studentDoc.softSkills) ? studentDoc.softSkills : [],
    interests: Array.isArray(studentDoc.interests) ? studentDoc.interests : [],
    visibilityLevel: privacy.profileVisibility,
  };

  if (privacy.showAcademicDetails) {
    sanitized.semester = studentDoc.semester || '';
    sanitized.graduationYear = studentDoc.graduationYear ?? null;
  }

  if (privacy.showCareerDetails) {
    sanitized.careerGoals = studentDoc.careerGoals || '';
    sanitized.experience = studentDoc.experience || '';
    sanitized.projectsSummary = studentDoc.projectsSummary || '';
    sanitized.certifications = studentDoc.certifications || '';
    sanitized.availability = studentDoc.availability || '';
  }

  if (privacy.showSocialLinks && studentDoc.links && typeof studentDoc.links === 'object') {
    sanitized.links = {
      github: studentDoc.links.github || '',
      linkedin: studentDoc.links.linkedin || '',
      portfolio: studentDoc.links.portfolio || '',
    };
  }

  if (privacy.showContactInfo) {
    if (studentDoc.alternateEmail) {
      sanitized.alternateEmail = studentDoc.alternateEmail;
    }
    if (studentDoc.phone) {
      sanitized.phone = studentDoc.phone;
    }
  }

  return sanitized;
};

/**
 * Returns only permitted public fields for a shared/public portfolio view.
 * Explicitly excludes email, phone, alternateEmail, and private/internal metadata.
 */
export const sanitizePortfolioForPublicViewer = (studentDoc, portfolioDoc = null, items = []) => {
  if (!studentDoc) return null;

  const privacy = normalizePrivacySettings(studentDoc.privacy);
  const ownerUid = studentDoc.uid || studentDoc.id;
  const fullName = studentDoc.fullName || studentDoc.name || 'Student';

  const safeItems = Array.isArray(items)
    ? items.map((item) => ({
        id: item.id,
        title: item.title || '',
        category: item.category || 'Showcase',
        description: item.description || '',
        techStack: Array.isArray(item.techStack) ? item.techStack : [],
        repoUrl: privacy.showSocialLinks ? item.repoUrl || '' : '',
        liveUrl: privacy.showSocialLinks ? item.liveUrl || '' : '',
      }))
    : [];

  return {
    uid: ownerUid,
    fullName,
    photoUrl: studentDoc.photoUrl || '',
    headline: studentDoc.headline || '',
    bio: studentDoc.bio || '',
    university: studentDoc.university || '',
    degree: studentDoc.degree || '',
    semester: privacy.showAcademicDetails ? studentDoc.semester || '' : '',
    graduationYear: privacy.showAcademicDetails ? studentDoc.graduationYear ?? null : null,
    skills: Array.isArray(studentDoc.skills) ? studentDoc.skills : [],
    interests: Array.isArray(studentDoc.interests) ? studentDoc.interests : [],
    links:
      privacy.showSocialLinks && studentDoc.links && typeof studentDoc.links === 'object'
        ? {
            github: studentDoc.links.github || '',
            linkedin: studentDoc.links.linkedin || '',
            portfolio: studentDoc.links.portfolio || '',
          }
        : { github: '', linkedin: '', portfolio: '' },
    portfolio: portfolioDoc
      ? {
          title: portfolioDoc.title || 'Student Portfolio',
          summary: portfolioDoc.summary || '',
          includedSections: portfolioDoc.includedSections || {},
          sections: portfolioDoc.sections || {},
        }
      : null,
    items: safeItems,
    isPublic: privacy.portfolioPublic,
    shareEnabled: privacy.portfolioShareEnabled,
  };
};