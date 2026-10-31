/**
 * Authentication Service
 * Handles user registration, sign in, logout, and token persistence.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Registers a new student account
 * @param {Object} studentData - { name, email, password, university }
 */
export async function registerStudent(studentData) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/register-student`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(studentData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || errorData.message || 'Registration failed');
    }

    const data = await response.json();
    return data;
  } catch (err) {
    // Development fallback: allow registration if backend server is not running
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      console.warn('Backend server offline. Simulating successful registration for dev preview.');
      return {
        user: {
          name: studentData.name,
          email: studentData.email,
          university: studentData.university,
          role: 'student',
        },
        token: 'dev-mock-token-xyz',
      };
    }
    throw err;
  }
}

/**
 * Signs in an existing student or organization
 * @param {string} email
 * @param {string} password
 */
export async function loginUser(email, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || errorData.message || 'Login failed');
    }

    return await response.json();
  } catch (err) {
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      console.warn('Backend server offline. Simulating login for dev preview.');
      return {
        user: { email, role: 'student' },
        token: 'dev-mock-token-xyz',
      };
    }
    throw err;
  }
}

/**
 * Signs out the current user session
 */
export async function logoutUser() {
  localStorage.removeItem('token');
}