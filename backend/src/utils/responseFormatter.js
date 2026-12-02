/**
 * @file responseFormatter.js
 * @description Standardized JSON response envelopes for all CollabNet backend endpoints.
 * ES Module syntax ("type": "module").
 */

import { ERROR_CODES } from './appError.js';

/**
 * Sends a standardized success response.
 */
export const sendSuccess = (res, data = {}, message = 'Request successful.', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Sends a standardized error response without exposing internal stack traces or secrets.
 */
export const sendError = (
  res,
  {
    statusCode = 500,
    code = ERROR_CODES.INTERNAL_ERROR,
    message = 'An unexpected error occurred.',
    details = null,
  } = {}
) => {
  const payload = {
    success: false,
    message,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  return res.status(statusCode).json(payload);
};

export default { sendSuccess, sendError };