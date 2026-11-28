import { useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../../../components/ui/Spinner';
import { resetPassword } from '../../../services/authService';
import { normalizeEmail, validateEmail } from '../../../utils/formValidation';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    const trimmedEmail = normalizeEmail(email);
    const emailError = validateEmail(trimmedEmail);

    setError(emailError);
    if (emailError) return;

    setLoading(true);
    try {
      await resetPassword(trimmedEmail);
      setIsSubmitted(true);
      setError('');
    } catch (err) {
      if (
        err?.code === 'auth/user-not-found' ||
        err?.code === 'auth/email-not-found'
      ) {
        // Do not reveal whether an account exists.
        setIsSubmitted(true);
        setError('');
      } else if (err?.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err?.code === 'auth/too-many-requests') {
        setError('Too many reset attempts. Please wait a few minutes before trying again.');
      } else {
        setError('We could not send the reset email right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetView = () => {
    setIsSubmitted(false);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
        </Link>
        <div className="auth-intro-content">
          <span className="section-label">ACCOUNT RECOVERY</span>
          <h1>Reset your <span>password.</span></h1>
          <p>
            Enter your registered email to receive a secure password reset link.
          </p>
        </div>
        <div className="auth-footer">© 2026 CollabNet. All rights reserved.</div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-container">
          <Link className="auth-back-link" to="/login">← Back to sign in</Link>
          <div className="auth-heading">
            <h2>Forgot password</h2>
            <p>We will email you a reset link if an account matches your address.</p>
          </div>

          {error && (
            <div className="form-error" role="alert" style={{ marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {isSubmitted ? (
            <div className="form-success" style={{ padding: '16px', borderRadius: '12px', background: '#ecfdf5', color: '#065f46', lineHeight: 1.6 }}>
              If an account matches <strong>{normalizeEmail(email)}</strong>, we have sent a password reset link. Please check your inbox and follow the instructions.
              <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <Link to="/login">Return to sign in</Link>
                <button
                  type="button"
                  onClick={handleResetView}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: '#047857',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    font: 'inherit',
                  }}
                >
                  Try another email
                </button>
              </div>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="forgot-email">University Email</label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError('');
                  }}
                  className={error ? 'field-invalid' : ''}
                  aria-invalid={Boolean(error)}
                  placeholder="name@university.edu"
                  autoComplete="email"
                />
              </div>

              <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
                {loading && <Spinner size="small" inline label="Sending reset email" />}
                {loading ? 'Sending reset email...' : 'Send reset link'}
              </button>
            </form>
          )}

          <div className="auth-switch">
            Remembered your password? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}