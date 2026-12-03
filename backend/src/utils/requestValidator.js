/**
 * @file requestValidator.js
 * @description Reusable input validation utilities and Express validation middleware
 * for student-side backend routes (Issue 1.3 & Issue 14.3).
 * ES Module syntax ("type": "module").
 */

import { badRequest } from './appError.js';

export const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

export const sanitizeText = (val) =>
  typeof val === 'string' ? val.trim().replace(/\s+/g, ' ') : '';

export const isValidEmail = (email) =>
  typeof email === 'string' &&
  email.trim().length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export const isValidUniversityEmail = (email) =>
  isValidEmail(email) && /\.(edu|edu\.pk|ac\.uk)$/i.test(email.trim());

export const isValidHttpsUrl = (url) => {
  if (url === '' || url === null || url === undefined) return true;
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidPhone = (phone) => {
  if (phone === '' || phone === null || phone === undefined) return true;
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  if (trimmed === '') return true;
  return trimmed.length >= 7 && trimmed.length <= 25 && /^[+\d\s()-]+$/.test(trimmed);
};

/**
 * Validates and sanitizes account-level settings (fullName, alternateEmail, phone,
 * and accountStatus / deactivationReason) without duplicating profile-page fields.
 */
export const validateStudentAccountSettingsPayload = (body) => {
  const errors = [];
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const updates = {};

  if (source.fullName !== undefined) {
    if (typeof source.fullName !== 'string') {
      errors.push({ field: 'fullName', message: 'Full name must be a string.' });
    } else {
      const cleanName = sanitizeText(source.fullName);
      if (cleanName.length < 2 || cleanName.length > 100) {
        errors.push({
          field: 'fullName',
          message: 'Full name must be between 2 and 100 characters.',
        });
      } else {
        updates.fullName = cleanName;
        updates.name = cleanName;
      }
    }
  }

  if (source.alternateEmail !== undefined) {
    if (typeof source.alternateEmail !== 'string') {
      errors.push({ field: 'alternateEmail', message: 'Alternate email must be a string.' });
    } else {
      const cleanEmail = source.alternateEmail.trim().toLowerCase();
      if (cleanEmail !== '' && !isValidEmail(cleanEmail)) {
        errors.push({
          field: 'alternateEmail',
          message: 'Please enter a valid alternate email address.',
        });
      } else {
        updates.alternateEmail = cleanEmail;
      }
    }
  }

  if (source.phone !== undefined) {
    if (typeof source.phone !== 'string') {
      errors.push({ field: 'phone', message: 'Phone number must be a string.' });
    } else {
      const cleanPhone = source.phone.trim();
      if (!isValidPhone(cleanPhone)) {
        errors.push({
          field: 'phone',
          message: 'Please enter a valid phone number (7–25 characters).',
        });
      } else {
        updates.phone = cleanPhone;
      }
    }
  }

  if (source.accountStatus !== undefined) {
    const allowedStatuses = ['active', 'deactivated', 'deletion_requested'];
    if (!allowedStatuses.includes(source.accountStatus)) {
      errors.push({
        field: 'accountStatus',
        message: `accountStatus must be one of: ${allowedStatuses.join(', ')}.`,
      });
    } else {
      updates.accountStatus = source.accountStatus;
      if (source.accountStatus === 'deactivated' || source.accountStatus === 'deletion_requested') {
        updates.deactivationReason =
          typeof source.deactivationReason === 'string'
            ? source.deactivationReason.trim().slice(0, 300)
            : '';
      } else {
        updates.deactivationReason = '';
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    updates,
  };
};

/**
 * Validates an object against declarative field rules.
 * Supported rules per field:
 * - required: boolean
 * - type: 'string' | 'number' | 'boolean' | 'array' | 'object'
 * - minLength / maxLength: number (for strings or arrays)
 * - min / max: number (for numeric values)
 * - enum: Array<any>
 * - pattern: RegExp
 * - custom: (value, payload) => string | null (return error string if invalid)
 *
 * @param {object} payload
 * @param {object} schema
 * @returns {{ valid: boolean, errors: Array<{ field: string, message: string }>, sanitized: object }}
 */
export const validateSchema = (payload, schema) => {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const errors = [];
  const sanitized = { ...source };

  for (const [field, rules] of Object.entries(schema)) {
    const rawValue = source[field];
    const isMissing =
      rawValue === undefined ||
      rawValue === null ||
      (typeof rawValue === 'string' && rawValue.trim() === '');

    if (rules.required && isMissing) {
      errors.push({
        field,
        message: rules.requiredMessage || `${field} is required.`,
      });
      continue;
    }

    if (isMissing) {
      continue;
    }

    // Type validation
    if (rules.type) {
      const actualType = Array.isArray(rawValue) ? 'array' : typeof rawValue;
      if (rules.type === 'number') {
        const num = Number(rawValue);
        if (typeof rawValue === 'boolean' || Number.isNaN(num)) {
          errors.push({ field, message: `${field} must be a valid number.` });
          continue;
        }
        sanitized[field] = num;
      } else if (actualType !== rules.type) {
        errors.push({ field, message: `${field} must be of type ${rules.type}.` });
        continue;
      }
    }

    const value = sanitized[field];

    if (typeof value === 'string') {
      const trimmed = rules.preserveNewlines ? value.trim() : sanitizeText(value);
      sanitized[field] = trimmed;

      if (rules.minLength !== undefined && trimmed.length < rules.minLength) {
        errors.push({
          field,
          message: `${field} must be at least ${rules.minLength} characters.`,
        });
      }
      if (rules.maxLength !== undefined && trimmed.length > rules.maxLength) {
        errors.push({
          field,
          message: `${field} must be at most ${rules.maxLength} characters.`,
        });
      }
      if (rules.pattern && !rules.pattern.test(trimmed)) {
        errors.push({
          field,
          message: rules.patternMessage || `${field} format is invalid.`,
        });
      }
    }

    if (Array.isArray(value)) {
      if (rules.minLength !== undefined && value.length < rules.minLength) {
        errors.push({
          field,
          message: `${field} must contain at least ${rules.minLength} item(s).`,
        });
      }
      if (rules.maxLength !== undefined && value.length > rules.maxLength) {
        errors.push({
          field,
          message: `${field} must contain at most ${rules.maxLength} item(s).`,
        });
      }
    }

    if (typeof value === 'number') {
      if (rules.min !== undefined && value < rules.min) {
        errors.push({ field, message: `${field} must be at least ${rules.min}.` });
      }
      if (rules.max !== undefined && value > rules.max) {
        errors.push({ field, message: `${field} must be at most ${rules.max}.` });
      }
    }

    if (Array.isArray(rules.enum) && !rules.enum.includes(value)) {
      errors.push({
        field,
        message: `${field} must be one of: ${rules.enum.join(', ')}.`,
      });
    }

    if (typeof rules.custom === 'function') {
      const customError = rules.custom(value, sanitized);
      if (customError) {
        errors.push({ field, message: customError });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
};

/**
 * Express middleware to validate `req.body` against a schema.
 */
export const validateBody = (schema) => (req, _res, next) => {
  const { valid, errors, sanitized } = validateSchema(req.body, schema);
  if (!valid) {
    const summary = errors.map((e) => e.message).join(' ');
    return next(badRequest(summary, errors));
  }
  req.body = sanitized;
  return next();
};

/**
 * Express middleware to validate `req.params` (e.g., `:id`).
 */
export const validateParams = (schema) => (req, _res, next) => {
  const { valid, errors, sanitized } = validateSchema(req.params, schema);
  if (!valid) {
    const summary = errors.map((e) => e.message).join(' ');
    return next(badRequest(summary, errors));
  }
  req.params = sanitized;
  return next();
};

/**
 * Wraps async route controllers so unhandled promise rejections forward cleanly to errorHandler.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default {
  isNonEmptyString,
  sanitizeText,
  isValidEmail,
  isValidUniversityEmail,
  isValidHttpsUrl,
  isValidPhone,
  validateStudentAccountSettingsPayload,
  validateSchema,
  validateBody,
  validateParams,
  asyncHandler,
};