import React, { useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * User Login Page (Placeholder Scaffold)
 * Provides authentication UI matching the CollabNet design system.
 */
export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <div className="auth-page">
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
        </Link>
        <div className="auth-intro-content">
          <span className="section-label">WELCOME BACK</span>
          <h1>Access your student <span>workspace.</span></h1>
          <p>Log in to view active projects, teammates, and university opportunities.</p>
        </div>
        <div className="auth-footer">© 2026 CollabNet. All rights reserved.</div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-heading">
            <h2>Sign In</h2>
            <p>Enter your university email to continue</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="name@university.edu"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary auth-submit">
              Sign In
            </button>
          </form>

          <div className="auth-switch">
            Don't have an account? <Link to="/register-student">Join CollabNet</Link>
          </div>
        </div>
      </div>
    </div>
  );
}