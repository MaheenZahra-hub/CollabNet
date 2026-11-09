import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerStudent } from '../../../services/authService';

/**
 * Student Registration Page Component
 * Manages form state, password reveal logic, dynamic university inputs,
 * and calls the backend registration API.
 */
export default function RegisterStudent() {
  const navigate = useNavigate();

  // Controlled form state tracking all input fields
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    university: '',
    customUniversity: '',
    termsAccepted: false
  });

  // UI state for password visibility toggle and submission indicators
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Generic handler updating formData on input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Submits payload to authService and redirects on success
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side terms validation
    if (!formData.termsAccepted) {
      setError('Please accept the terms and conditions.');
      return;
    }

    setLoading(true);
    try {
      // Use custom name if 'other' was selected in dropdown
      const selectedUniversity = formData.university === 'other' 
        ? formData.customUniversity 
        : formData.university;

      // Invokes backend API via frontend/src/services/authService.js
      await registerStudent({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        university: selectedUniversity
      });

      // Redirect authenticated student to their dashboard
      navigate('/student-dashboard');
    } catch (err) {
      // Capture error response message from backend error handler
      setError(err?.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left visual branding panel */}
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
        </Link>
        <div className="auth-intro-content">
          <span className="section-label">STUDENT SIGN UP</span>
          <h1>Join your university <span>network.</span></h1>
          <p>
            CollabNet connects verified university students with teammates,
            academic collaborators, and student-focused opportunities.
          </p>
          <div className="auth-points">
            <div className="auth-point">
              <span>01</span>
              <div>
                <h3>Verified Access</h3>
                <p>Register with your university credentials to unlock projects.</p>
              </div>
            </div>
            <div className="auth-point">
              <span>02</span>
              <div>
                <h3>AI-Powered Matches</h3>
                <p>Get paired with collaborators who match your exact skill needs.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-footer">© 2026 CollabNet. All rights reserved.</div>
      </div>

      {/* Right form input panel */}
      <div className="auth-form-section">
        <Link className="auth-back-link" to="/auth">← Back to account options</Link>
        <div className="auth-form-container">
          <div className="auth-heading">
            <h2>Create an account</h2>
            <p>Enter your details below to get started</p>
          </div>

          {/* Form error display */}
          {error && (
            <div style={{ color: '#ef4444', marginBottom: '16px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {/* Student Full Name */}
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="e.g. Jane Doe"
                required
                value={formData.name}
                onChange={handleChange}
              />
            </div>

            {/* University Email (used for institutional domain check in backend) */}
            <div className="form-group">
              <label htmlFor="email">University Email</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="name@university.edu"
                required
                value={formData.email}
                onChange={handleChange}
              />
              <small>Use your institutional email for automatic verification.</small>
            </div>

            {/* University Selection Dropdown */}
            <div className="form-group">
              <label htmlFor="university">University</label>
              <select
                id="university"
                name="university"
                required
                value={formData.university}
                onChange={handleChange}
              >
                <option value="">Select your university</option>
                <option value="Kinnaird College for Women">Kinnaird College for Women</option>
                <option value="LUMS">LUMS</option>
                <option value="NUST">NUST</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Conditional input: displays only if "Other" university is chosen */}
            {formData.university === 'other' && (
              <div className="form-group">
                <label htmlFor="customUniversity">Specify University Name</label>
                <input
                  id="customUniversity"
                  name="customUniversity"
                  type="text"
                  placeholder="Enter full institution name"
                  required
                  value={formData.customUniversity}
                  onChange={handleChange}
                />
              </div>
            )}

            {/* Password input with visibility toggle */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  👁
                </button>
              </div>
            </div>

            {/* Terms acceptance checkbox */}
            <div className="form-checkbox">
              <input
                id="terms"
                name="termsAccepted"
                type="checkbox"
                checked={formData.termsAccepted}
                onChange={handleChange}
              />
              <label htmlFor="terms">
                I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
              </label>
            </div>

            {/* Submit button with loading state */}
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Quick link to login view */}
          <div className="auth-switch">
            Already have an account? <Link to="/login">Login / Sign In</Link>
            <br />
            <Link to="/register-org">Register an organization</Link>
          </div>
        </div>
      </div>
    </div>
  );
}