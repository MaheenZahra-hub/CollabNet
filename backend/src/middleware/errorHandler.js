/**
 * @file errorHandler.js
 * @description Centralized Express error-handling and 404 middleware for CollabNet backend.
 * Sanitizes Firestore, Firebase Auth, external API, and unexpected errors so secrets/stacks
 * are never exposed to clients (Issue 1.3).
 * ES Module syntax ("type": "module").
 */

import { AppError, ERROR_CODES } from '../utils/appError.js';
import { sendError } from '../utils/responseFormatter.js';
import { logger } from '../utils/logger.js';

/**
 * Maps known Firestore, Firebase Auth, and body-parser errors to safe HTTP status & codes.
 */
const normalizeError = (err) => {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    };
  }

  // Malformed JSON payload from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      code: ERROR_CODES.INVALID_JSON,
      message: 'Malformed JSON in request body.',
      details: null,
    };
  }

  const rawCode = String(err?.code || '');

  // Firebase Auth errors
  if (rawCode.startsWith('auth/')) {
    if (rawCode === 'auth/email-already-exists') {
      return {
        statusCode: 409,
        code: ERROR_CODES.CONFLICT,
        message: 'An account with this email address already exists.',
        details: null,
      };
    }
    if (rawCode === 'auth/id-token-expired' || rawCode === 'auth/argument-error') {
      return {
        statusCode: 401,
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Authentication token is invalid or expired.',
        details: null,
      };
    }
    return {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Authentication request could not be processed.',
      details: null,
    };
  }

  // Firestore gRPC / Admin SDK errors (numeric codes or string slugs)
  if (
    rawCode === 'not-found' ||
    rawCode === '5' ||
    err?.code === 5
  ) {
    return {
      statusCode: 404,
      code: ERROR_CODES.NOT_FOUND,
      message: 'Requested database record was not found.',
      details: null,
    };
  }

  if (
    rawCode === 'permission-denied' ||
    rawCode === '7' ||
    err?.code === 7
  ) {
    return {
      statusCode: 403,
      code: ERROR_CODES.FORBIDDEN,
      message: 'Database permission denied for this operation.',
      details: null,
    };
  }

  if (
    rawCode === 'already-exists' ||
    rawCode === '6' ||
    err?.code === 6
  ) {
    return {
      statusCode: 409,
      code: ERROR_CODES.CONFLICT,
      message: 'Record already exists.',
      details: null,
    };
  }

  if (
    rawCode === 'invalid-argument' ||
    rawCode === '3' ||
    err?.code === 3
  ) {
    return {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid data provided for database operation.',
      details: null,
    };
  }

  if (
    rawCode === 'resource-exhausted' ||
    rawCode === '8' ||
    err?.code === 8 ||
    err?.status === 429
  ) {
    return {
      statusCode: 429,
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Service is temporarily busy. Please try again in a moment.',
      details: null,
    };
  }

  if (
    rawCode === 'unavailable' ||
    rawCode === 'deadline-exceeded' ||
    rawCode === '14' ||
    rawCode === '4' ||
    err?.code === 14 ||
    err?.code === 4
  ) {
    return {
      statusCode: 503,
      code: ERROR_CODES.FIRESTORE_ERROR,
      message: 'Database service is temporarily unavailable. Please try again.',
      details: null,
    };
  }

  // Fallback for all unexpected internal exceptions (never leak err.message or stack)
  return {
    statusCode: 500,
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'An unexpected internal server error occurred.',
    details: null,
  };
};

/**
 * 404 handler for unmatched API routes.
 */
export const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    code: ERROR_CODES.NOT_FOUND,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global Express error-handling middleware (must have 4 parameters).
 */
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const normalized = normalizeError(err);

  // Log full diagnostic internally (with automatic secret redaction)
  logger.error(err?.message || 'Unhandled server error', {
    code: normalized.code,
    statusCode: normalized.statusCode,
    method: req?.method,
    path: req?.originalUrl,
    uid: req?.user?.uid || null,
    ...(process.env.NODE_ENV !== 'production' && err?.stack ? { stack: err.stack } : {}),
  });

  return sendError(res, normalized);
};

export default errorHandler;