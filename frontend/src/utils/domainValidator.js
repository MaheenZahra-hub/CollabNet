/**
 * @file domainValidator.js
 * @description Validates institutional university email domains for student registration.
 */

import { validateEmail } from './formValidation';

const BLOCKED_PUBLIC_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
]);

const ALLOWED_ACADEMIC_SUFFIXES = ['.edu', '.edu.pk', '.ac.uk'];

const ALLOWLISTED_UNIVERSITY_DOMAINS = new Set([
  'kinnaird.edu.pk',
  'lums.edu.pk',
  'nust.edu.pk',
]);

export const INSTITUTION_EMAIL_ERROR =
  'Please register using your official university email.';

export function isInstitutionalEmail(email) {
  if (!email || typeof email !== 'string') return false;

  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) return false;

  const domain = normalized.slice(atIndex + 1);

  if (BLOCKED_PUBLIC_DOMAINS.has(domain)) return false;
  if (ALLOWLISTED_UNIVERSITY_DOMAINS.has(domain)) return true;

  return ALLOWED_ACADEMIC_SUFFIXES.some((suffix) => domain.endsWith(suffix));
}

export function validateInstitutionEmail(email) {
  const emailError = validateEmail(email);
  if (emailError) return emailError;

  return isInstitutionalEmail(email) ? '' : INSTITUTION_EMAIL_ERROR;
}