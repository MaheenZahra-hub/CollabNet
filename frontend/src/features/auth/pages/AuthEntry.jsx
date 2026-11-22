/**
 * @file AuthEntry.jsx
 * @description Entry screen allowing visitors to start Student registration, Organization registration, or Sign In.
 */

import { Building2, GraduationCap, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';

const choices = [
  {
    title: 'Student registration',
    description: 'Build your profile, find project teammates, and discover opportunities across your university community.',
    action: 'Create a student account',
    path: '/register?role=student',
    icon: GraduationCap,
    variant: 'student',
  },
  {
    title: 'Organization registration',
    description: 'Create your organization profile and connect with students interested in your events and opportunities.',
    action: 'Register an organization',
    path: '/register?role=organization',
    icon: Building2,
    variant: 'organization',
  },
  {
    title: 'Login / Sign in',
    description: 'Already have a CollabNet account? Students, organizations, and administrators can sign in here.',
    action: 'Sign in to CollabNet',
    path: '/login',
    icon: LogIn,
    variant: 'login',
  },
];

export default function AuthEntry() {
  return (
    <div className="auth-page">
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
        </Link>
        <div className="auth-intro-content">
          <span className="section-label">GET STARTED</span>
          <h1>Your campus <span>community.</span></h1>
          <p>
            Choose the path that fits you and make meaningful connections through CollabNet.
          </p>
        </div>
        <div className="auth-footer">© 2026 CollabNet. All rights reserved.</div>
      </div>

      <main className="auth-form-section">
        <div className="auth-form-container auth-entry-container">
          <Link className="auth-back-link" to="/">← Back to CollabNet home</Link>
          <div className="auth-heading">
            <h2>Welcome to CollabNet</h2>
            <p>Select the option that best describes what you want to do.</p>
          </div>
          <div className="auth-choice-grid">
            {choices.map(({ title, description, action, path, icon: Icon, variant }) => (
              <article className={`auth-choice-card auth-choice-${variant}`} key={path}>
                <span className="auth-choice-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <Link className="btn btn-primary auth-choice-action" to={path}>{action}</Link>
              </article>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}