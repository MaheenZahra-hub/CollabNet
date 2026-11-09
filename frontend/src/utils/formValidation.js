export const normalizeText = (value) => value.trim().replace(/\s+/g, ' ');

export const normalizeEmail = (value) => value.trim().toLowerCase();

export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Email is required.';
  if (email.length > 254) return 'Email must be 254 characters or fewer.';

  const emailPattern = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
  return emailPattern.test(email) ? '' : 'Enter a valid email address, such as name@university.edu.';
}

export function validateInstitutionEmail(value) {
  const emailError = validateEmail(value);
  if (emailError) return emailError;
  return /\.(?:edu(?:\.pk)?|ac\.uk)$/i.test(normalizeEmail(value))
    ? ''
    : 'Use a valid institutional email ending in .edu, .edu.pk, or .ac.uk.';
}

export function validatePassword(value) {
  if (!value || !value.trim()) return 'Password is required.';
  if (value.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (value.length > 4096) return 'Password must be 4096 characters or fewer.';
  return '';
}

export function validateLoginPassword(value) {
  if (!value || !value.trim()) return 'Password is required.';
  if (value.length > 4096) return 'Password must be 4096 characters or fewer.';
  return '';
}

export function validatePersonName(value) {
  const name = normalizeText(value);
  if (!name) return 'Full name is required.';
  if (name.length < 2) return 'Full name must be at least 2 characters.';
  if (name.length > 100) return 'Full name must be 100 characters or fewer.';
  return /^[\p{L}\p{M}]+(?:[ .'\u2019\u02BC\-\u2010\u2011][\p{L}\p{M}]+)*\.?$/u.test(name)
    ? ''
    : 'Use letters, spaces, apostrophes, periods, or hyphens only.';
}

export function validateOrganizationName(value) {
  const name = normalizeText(value);
  if (!name) return 'Organization name is required.';
  if (name.length < 2) return 'Organization name must be at least 2 characters.';
  if (name.length > 80) return 'Organization name must be 80 characters or fewer.';
  const containsControlCharacter = Array.from(name).some((character) => {
    const codePoint = character.codePointAt(0);
    return codePoint <= 31 || codePoint === 127;
  });
  return containsControlCharacter ? 'Organization name contains unsupported characters.' : '';
}

export function validateRequiredText(value, label, minLength, maxLength) {
  const text = value.trim();
  if (!text) return `${label} is required.`;
  if (text.length < minLength) return `${label} must be at least ${minLength} characters.`;
  if (text.length > maxLength) return `${label} must be ${maxLength} characters or fewer.`;
  return '';
}

export function validateOptionalText(value, label, maxLength) {
  const text = normalizeText(value);
  return text.length > maxLength ? `${label} must be ${maxLength} characters or fewer.` : '';
}

const isValidHostname = (hostname) => {
  if (hostname.startsWith('[') && hostname.endsWith(']')) return true;
  const normalized = hostname.endsWith('.') ? hostname.slice(0, -1) : hostname;
  if (normalized.length > 253 || !normalized.includes('.')) return false;

  return normalized.split('.').every((label) => (
    label.length > 0
    && label.length <= 63
    && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  ));
};

export function validateHttpUrl(value, label) {
  const text = value.trim();
  if (!text) return '';

  try {
    const url = new URL(text);
    if (!['http:', 'https:'].includes(url.protocol) || !isValidHostname(url.hostname)) {
      return `${label} must be a complete http or https URL.`;
    }
    return '';
  } catch {
    return `${label} must be a valid http or https URL.`;
  }
}

export function validateSocialUrl(value, label, domain) {
  const error = validateHttpUrl(value, label);
  if (error || !value.trim()) return error;

  const hostname = new URL(value.trim()).hostname.toLowerCase();
  return hostname === domain || hostname.endsWith(`.${domain}`)
    ? ''
    : `${label} must use ${domain}.`;
}

export function validateInstagram(value) {
  const text = value.trim();
  if (!text) return '';

  const handle = text.startsWith('@') ? text.slice(1) : text;
  if (/^[A-Za-z0-9._]{1,30}$/.test(handle) && !handle.startsWith('.') && !handle.endsWith('.')) {
    return '';
  }

  const urlError = validateSocialUrl(text, 'Instagram', 'instagram.com');
  if (urlError) return 'Enter a valid Instagram handle or an instagram.com URL.';
  const url = new URL(text);
  const username = url.pathname.split('/').filter(Boolean)[0]?.replace(/^@/, '') || '';
  return /^[A-Za-z0-9._]{1,30}$/.test(username)
    ? ''
    : 'Enter a valid Instagram handle or an instagram.com URL.';
}
