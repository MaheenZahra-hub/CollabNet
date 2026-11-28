/**
 * @file appError.js
 * @description Standardized operational error class and factory helpers for CollabNet backend.
 * ES Module syntax ("type": "module").
 */

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_JSON: 'INVALID_JSON',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  FIRESTORE_ERROR: 'FIRESTORE_ERROR',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export class AppError extends Error {
  /**
   * @param {string} message - Safe, user-facing error message.
   * @param {number} statusCode - HTTP status code (default 500).
   * @param {string} code - Machine-readable error code from ERROR_CODES.
   * @param {Array<object>|null} details - Optional field-level validation errors.
   */
  constructor(message, statusCode = 500, code = ERROR_CODES.INTERNAL_ERROR, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export const badRequest = (message, details = null, code = ERROR_CODES.VALIDATION_ERROR) =>
  new AppError(message, 400, code, details);

export const unauthorized = (message = 'Authentication required.') =>
  new AppError(message, 401, ERROR_CODES.UNAUTHORIZED);

export const forbidden = (message = 'You do not have permission to perform this action.') =>
  new AppError(message, 403, ERROR_CODES.FORBIDDEN);

export const notFound = (message = 'Requested resource was not found.') =>
  new AppError(message, 404, ERROR_CODES.NOT_FOUND);

export const conflict = (message = 'Resource already exists or conflicts with current state.') =>
  new AppError(message, 409, ERROR_CODES.CONFLICT);

export const externalServiceError = (
  message = 'An external service failed to respond. Please try again shortly.'
) => new AppError(message, 502, ERROR_CODES.EXTERNAL_API_ERROR);