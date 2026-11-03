/**
 * @file studentService.js
 * @description Client-side service methods for querying and updating student entities.
 */

import api from './api.js';

/**
 * Fetches the student document for the given Firebase UID.
 * @param {string} uid - Firebase Auth user UID.
 * @returns {Promise<{success: boolean, data: object}>}
 */
export const getStudentProfile = async (uid) => {
  const response = await api.get(`/students/${uid}`);
  return response.data;
};