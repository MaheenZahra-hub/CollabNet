export const normalizeText = (value) => value.trim().replace(/\s+/g, " ");

export const normalizeEmail = (value) => value.trim().toLowerCase();

export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return "Email is required.";
  if (email.length > 254) return "Email must be 254 characters or fewer.";

  const emailPattern =
    /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
  return emailPattern.test(email)
    ? ""
    : "Enter a valid email address, such as name@university.edu.";
}

export {
  validateInstitutionEmail,
  isInstitutionalEmail,
  INSTITUTION_EMAIL_ERROR,
} from "./domainValidator";

export function validatePassword(value) {
  if (!value || !value.trim()) return "Password is required.";
  if (value.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (value.length > 4096) return "Password must be 4096 characters or fewer.";
  return "";
}

export function validateLoginPassword(value) {
  if (!value || !value.trim()) return "Password is required.";
  if (value.length > 4096) return "Password must be 4096 characters or fewer.";
  return "";
}

export function validatePersonName(value) {
  const name = normalizeText(value);
  if (!name) return "Full name is required.";
  if (name.length < 2) return "Full name must be at least 2 characters.";
  if (name.length > 100) return "Full name must be 100 characters or fewer.";
  return /^[\p{L}\p{M}]+(?:[ .'\u2019\u02BC\-\u2010\u2011][\p{L}\p{M}]+)*\.?$/u.test(
    name,
  )
    ? ""
    : "Use letters, spaces, apostrophes, periods, or hyphens only.";
}

export function validateOrganizationName(value) {
  const name = normalizeText(value);
  if (!name) return "Organization name is required.";
  if (name.length < 2)
    return "Organization name must be at least 2 characters.";
  if (name.length > 80)
    return "Organization name must be 80 characters or fewer.";
  const containsControlCharacter = Array.from(name).some((character) => {
    const codePoint = character.codePointAt(0);
    return codePoint <= 31 || codePoint === 127;
  });
  return containsControlCharacter
    ? "Organization name contains unsupported characters."
    : "";
}

export function validateRequiredText(value, label, minLength, maxLength) {
  const text = value.trim();
  if (!text) return `${label} is required.`;
  if (text.length < minLength)
    return `${label} must be at least ${minLength} characters.`;
  if (text.length > maxLength)
    return `${label} must be ${maxLength} characters or fewer.`;
  return "";
}

export function validateOptionalText(value, label, maxLength) {
  const text = normalizeText(value);
  return text.length > maxLength
    ? `${label} must be ${maxLength} characters or fewer.`
    : "";
}

const isValidHostname = (hostname) => {
  if (hostname.startsWith("[") && hostname.endsWith("]")) return true;
  const normalized = hostname.endsWith(".") ? hostname.slice(0, -1) : hostname;
  if (normalized.length > 253 || !normalized.includes(".")) return false;

  return normalized
    .split(".")
    .every(
      (label) =>
        label.length > 0 &&
        label.length <= 63 &&
        /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
    );
};

export function validateHttpUrl(value, label) {
  const text = value.trim();
  if (!text) return "";

  try {
    const url = new URL(text);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !isValidHostname(url.hostname)
    ) {
      return `${label} must be a complete http or https URL.`;
    }
    return "";
  } catch {
    return `${label} must be a valid http or https URL.`;
  }
}

export function validateSocialUrl(value, label, domain) {
  const error = validateHttpUrl(value, label);
  if (error || !value.trim()) return error;

  const hostname = new URL(value.trim()).hostname.toLowerCase();
  return hostname === domain || hostname.endsWith(`.${domain}`)
    ? ""
    : `${label} must use ${domain}.`;
}

export function validateInstagram(value) {
  const text = value.trim();
  if (!text) return "";

  const handle = text.startsWith("@") ? text.slice(1) : text;
  if (
    /^[A-Za-z0-9._]{1,30}$/.test(handle) &&
    !handle.startsWith(".") &&
    !handle.endsWith(".")
  ) {
    return "";
  }

  const urlError = validateSocialUrl(text, "Instagram", "instagram.com");
  if (urlError)
    return "Enter a valid Instagram handle or an instagram.com URL.";
  const url = new URL(text);
  const username =
    url.pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "") || "";
  return /^[A-Za-z0-9._]{1,30}$/.test(username)
    ? ""
    : "Enter a valid Instagram handle or an instagram.com URL.";
}

// --- Student Onboarding Validation & Sanitization ---

export function normalizeUrl(value) {
  const trimmed = (value || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Auto-prepend https:// only if user omitted protocol (e.g., "github.com/username")
  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function validateGraduationYear(value) {
  const num = Number(value);
  const currentYear = new Date().getFullYear();
  if (!value && value !== 0) return "Graduation year is required.";
  if (
    !Number.isInteger(num) ||
    num < currentYear - 1 ||
    num > currentYear + 8
  ) {
    return `Enter a valid graduation year between ${currentYear - 1} and ${currentYear + 8}.`;
  }
  return "";
}

export function validateSkillsList(skills) {
  if (!Array.isArray(skills) || skills.length < 3) {
    return "Add at least 3 technical skills so AI matching can score your profile.";
  }
  if (skills.length > 25) {
    return "You can add up to 25 skills.";
  }
  return "";
}

export function calculateStudentProfileCompletion(profile) {
  if (!profile) return 0;

  const checks = [
    Boolean((profile.fullName || profile.name || "").trim()),
    Boolean((profile.university || "").trim()),
    Boolean((profile.degree || "").trim()),
    Boolean((profile.semester || "").trim()),
    Boolean(profile.graduationYear),
    Array.isArray(profile.skills) && profile.skills.length >= 3,
    Array.isArray(profile.interests) && profile.interests.length > 0,
    Boolean((profile.bio || "").trim()),
    Boolean((profile.careerGoals || "").trim()),
    Boolean(
      (profile.experience || "").trim() ||
        (profile.projectsSummary || "").trim(),
    ),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function validateStudentOnboarding(values) {
  const errors = {
    fullName: validatePersonName(values.fullName || ""),
    university: validateRequiredText(
      values.university || "",
      "University name",
      2,
      120,
    ),
    degree: validateRequiredText(
      values.degree || "",
      "Degree / Program",
      2,
      100,
    ),
    semester: validateRequiredText(
      values.semester || "",
      "Current semester / year",
      2,
      60,
    ),
    graduationYear: validateGraduationYear(values.graduationYear),
    skills: validateSkillsList(values.skills),
    experience: validateOptionalText(
      values.experience || "",
      "Experience summary",
      1500,
    ),
    careerGoals: validateOptionalText(
      values.careerGoals || "",
      "Career goals",
      600,
    ),
    projectsSummary: validateOptionalText(
      values.projectsSummary || "",
      "Projects summary",
      1200,
    ),
    certifications: validateOptionalText(
      values.certifications || "",
      "Certifications and achievements",
      1000,
    ),
    availability: validateOptionalText(
      values.availability || "",
      "Availability preference",
      120,
    ),
    photoUrl: "",
    bio: "",
    githubUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
  };

  const rawBio = (values.bio || "").trim();
  if (rawBio.length > 250) {
    errors.bio = "Short bio must be 250 characters or fewer.";
  }

  if (values.photoUrl?.trim()) {
    errors.photoUrl = validateHttpUrl(
      normalizeUrl(values.photoUrl),
      "Profile picture URL",
    );
  }

  if (values.githubUrl?.trim()) {
    errors.githubUrl = validateSocialUrl(
      normalizeUrl(values.githubUrl),
      "GitHub URL",
      "github.com",
    );
  }
  if (values.linkedinUrl?.trim()) {
    errors.linkedinUrl = validateSocialUrl(
      normalizeUrl(values.linkedinUrl),
      "LinkedIn URL",
      "linkedin.com",
    );
  }
  if (values.portfolioUrl?.trim()) {
    errors.portfolioUrl = validateHttpUrl(
      normalizeUrl(values.portfolioUrl),
      "Portfolio URL",
    );
  }

  return errors;
}

export function getPasswordCriteria(password = "") {
  return {
    length: password.length >= MIN_PASSWORD_LENGTH,
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
  };
}

export function getPasswordStrength(password = "") {
  const criteria = getPasswordCriteria(password);
  const score = Object.values(criteria).filter(Boolean).length;

  if (!password) {
    return { level: "", label: "", score, criteria };
  }

  let level = "weak";
  let label = "Weak";

  if (password.length >= MIN_PASSWORD_LENGTH && score === 4) {
    level = "strong";
    label = "Strong";
  } else if (password.length >= MIN_PASSWORD_LENGTH && score >= 2) {
    level = "medium";
    label = "Medium";
  }

  return { level, label, score, criteria };
}

export function validateRegistrationPassword(value) {
  if (!value || !value.trim()) {
    return "Password is required.";
  }

  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (value.length > 4096) {
    return "Password must be 4096 characters or fewer.";
  }

  if (!/[0-9]/.test(value)) {
    return "Password must include at least one number.";
  }

  if (!/[^A-Za-z0-9\s]/.test(value)) {
    return "Password must include at least one special character.";
  }

  return "";
}

// --- Student Profile Edit Validation ---

export function validatePhone(value) {
  const text = (value || "").trim();
  if (!text) return "";
  return /^\+?[0-9\s\-()]{7,20}$/.test(text)
    ? ""
    : "Enter a valid phone number (7–20 digits, e.g., +92 300 1234567).";
}

export function validateStudentProfile(values) {
  const baseErrors = validateStudentOnboarding(values);

  const headline = (values.headline || "").trim();
  const alternateEmail = (values.alternateEmail || "").trim();

  return {
    ...baseErrors,
    headline:
      headline.length > 120
        ? "Headline / Title must be 120 characters or fewer."
        : "",
    alternateEmail: alternateEmail ? validateEmail(alternateEmail) : "",
    phone: validatePhone(values.phone || ""),
  };
}