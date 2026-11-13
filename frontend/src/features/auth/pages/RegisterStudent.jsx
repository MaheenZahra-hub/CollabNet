import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from '../../../components/ui/Spinner';
import { registerStudent } from '../../../services/authService';
import { useAuth } from '../../../context/authContext';
import {
  normalizeEmail,
  normalizeText,
  validateInstitutionEmail,
  validatePassword,
  validatePersonName,
  validateRequiredText,
} from '../../../utils/formValidation';

/**
 * Student Registration Page Component
 * Manages form state, password reveal logic, dynamic university inputs,
 * and calls the backend registration API.
 */
export default function RegisterStudent() {
  const navigate = useNavigate();
  const { login } = useAuth();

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
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = (name, value, values = formData) => {
    if (name === 'name') return validatePersonName(value);
    if (name === 'email') return validateInstitutionEmail(value);
    if (name === 'password') return validatePassword(value);
    if (name === 'university') {
      return ['Kinnaird College for Women', 'LUMS', 'NUST', 'other'].includes(value)
        ? ''
        : 'Select a university.';
    }
    if (name === 'customUniversity' && values.university === 'other') {
      return validateRequiredText(value, 'University name', 2, 120);
    }
    if (name === 'termsAccepted') {
      return value ? '' : 'You must accept the terms and conditions.';
    }
    return '';
  };

  const validateForm = (values = formData) => {
    const errors = {
      name: validatePersonName(values.name),
      email: validateInstitutionEmail(values.email),
      password: validatePassword(values.password),
      university: validateField('university', values.university, values),
      termsAccepted: validateField('termsAccepted', values.termsAccepted, values),
    };
    if (values.university === 'other') {
      errors.customUniversity = validateRequiredText(values.customUniversity, 'University name', 2, 120);
    }
    return errors;
  };

  const formErrors = validateForm();
  const formIsValid = !Object.values(formErrors).some(Boolean);

  // Generic handler updating formData on input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValues = {
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    };
    if (name === 'university' && value !== 'other') {
      nextValues.customUniversity = '';
    }
    setFormData((prev) => ({
      ...prev,
      [name]: nextValues[name],
      ...(name === 'university' && value !== 'other' ? { customUniversity: '' } : {}),
    }));
    setError('');
    if (touched[name]) {
      setFieldErrors((previous) => ({
        ...previous,
        [name]: validateField(name, nextValues[name], nextValues),
        ...(name === 'university' && value !== 'other' ? { customUniversity: '' } : {}),
      }));
    }
    if (name === 'university' && value === 'other' && touched.customUniversity) {
      setFieldErrors((previous) => ({
        ...previous,
        customUniversity: validateField('customUniversity', nextValues.customUniversity, nextValues),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const rawValue = type === 'checkbox' ? checked : value;
    const normalizedValue = name === 'email'
      ? normalizeEmail(rawValue)
      : ['name', 'customUniversity'].includes(name)
        ? normalizeText(rawValue)
        : rawValue;
    const nextValues = { ...formData, [name]: normalizedValue };
    if (normalizedValue !== value) {
      setFormData((previous) => ({ ...previous, [name]: normalizedValue }));
    }
    setTouched((previous) => ({ ...previous, [name]: true }));
    setFieldErrors((previous) => ({
      ...previous,
      [name]: validateField(name, normalizedValue, nextValues),
    }));
  };

  // Submits payload to authService and redirects on success
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    const nextErrors = validateForm();
    setFieldErrors(nextErrors);
    setTouched(Object.fromEntries(Object.keys(nextErrors).map((field) => [field, true])));
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setLoading(true);
    try {
      // Use custom name if 'other' was selected in dropdown
      const selectedUniversity = formData.university === 'other'
        ? normalizeText(formData.customUniversity)
        : formData.university;

      // Invokes backend API via frontend/src/services/authService.js
      const studentData = {
        name: normalizeText(formData.name),
        email: normalizeEmail(formData.email),
        password: formData.password,
        university: selectedUniversity
      };
      await registerStudent(studentData);
      await login(studentData.email, studentData.password);

      // Redirect newly registered student to complete their onboarding profile
      navigate('/student-onboarding');
    } catch (err) {
      // Capture error response message from backend error handler
      const message = err?.response?.data?.message || err.message || 'Registration failed';
      if (err?.status === 409 || /already exists/i.test(message)) {
        setTouched((previous) => ({ ...previous, email: true }));
        setFieldErrors((previous) => ({
          ...previous,
          email: 'An account already exists for this email. Sign in or use a different email.',
        }));
      }
      setError(message);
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
        <div className="auth-form-container">
          <Link className="auth-back-link" to="/auth">← Back to account options</Link>
          <div className="auth-heading">
            <h2>Create an account</h2>
            <p>Enter your details below to get started</p>
          </div>

          {/* Form error display */}
          {error && (
            <div className="form-error" role="alert" style={{ marginBottom: '16px' }}>
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Student Full Name */}
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="e.g. Jane Doe"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={100}
                className={fieldErrors.name ? 'field-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'student-name-error' : undefined}
              />
              {fieldErrors.name && <small id="student-name-error" className="field-error">{fieldErrors.name}</small>}
            </div>

            {/* University Email (used for institutional domain check in backend) */}
            <div className="form-group">
              <label htmlFor="email">University Email</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="name@university.edu"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={254}
                className={fieldErrors.email ? 'field-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'student-email-error' : 'student-email-guidance'}
              />
              {fieldErrors.email
                ? <small id="student-email-error" className="field-error">{fieldErrors.email}</small>
                : <small id="student-email-guidance" className="form-hint">Use your institutional email for automatic verification.</small>}
            </div>

            {/* University Selection Dropdown */}
            <div className="form-group">
              <label htmlFor="university">University</label>
              <select
                id="university"
                name="university"
                value={formData.university}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldErrors.university ? 'field-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.university)}
                aria-describedby={fieldErrors.university ? 'student-university-error' : undefined}
              >
                <option value="">Select your university</option>
                <option value="Kinnaird College for Women">Kinnaird College for Women</option>
                <option value="LUMS">LUMS</option>
                <option value="NUST">NUST</option>
                <option value="other">Other</option>
              </select>
              {fieldErrors.university && <small id="student-university-error" className="field-error">{fieldErrors.university}</small>}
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
                  value={formData.customUniversity}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  maxLength={120}
                  className={fieldErrors.customUniversity ? 'field-invalid' : ''}
                  aria-invalid={Boolean(fieldErrors.customUniversity)}
                  aria-describedby={fieldErrors.customUniversity ? 'student-custom-university-error' : undefined}
                />
                {fieldErrors.customUniversity && <small id="student-custom-university-error" className="field-error">{fieldErrors.customUniversity}</small>}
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
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  maxLength={4096}
                  className={fieldErrors.password ? 'field-invalid' : ''}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'student-password-error' : 'student-password-guidance'}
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
              {fieldErrors.password
                ? <small id="student-password-error" className="field-error">{fieldErrors.password}</small>
                : <small id="student-password-guidance" className="form-hint">Use at least 8 characters. Passwords are case-sensitive.</small>}
            </div>

            {/* Terms acceptance checkbox */}
            <div className="form-checkbox">
              <input
                id="terms"
                name="termsAccepted"
                type="checkbox"
                checked={formData.termsAccepted}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(fieldErrors.termsAccepted)}
                aria-describedby={fieldErrors.termsAccepted ? 'student-terms-error' : undefined}
              />
              <label htmlFor="terms">
                I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
              </label>
            </div>
            {fieldErrors.termsAccepted && <small id="student-terms-error" className="field-error">{fieldErrors.termsAccepted}</small>}

            {/* Submit button with loading state */}
            {!formIsValid && <p className="form-hint">Complete all required fields correctly to create your account.</p>}
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading || !formIsValid}>
              {loading && <Spinner size="small" inline label="Creating account" />}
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