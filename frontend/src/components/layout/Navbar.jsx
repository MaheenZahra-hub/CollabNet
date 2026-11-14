import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import { useNotification } from '../../context/notificationContext';
import Spinner from '../ui/Spinner';

const PUBLIC_PATHS = ['/', '/auth', '/login', '/register-student', '/register-org'];

/**
 * Global Top Navigation Bar
 * Shows clean starter actions on public pages (never leaking cached emails on '/'),
 * and role-aware workspace links + Dashboard return button on authenticated routes.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { user, userRole, logout } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  const isPublicPage = PUBLIC_PATHS.includes(location.pathname);

  const dashboardPath =
    userRole === 'admin'
      ? '/admin-dashboard'
      : userRole === 'organization'
      ? '/org-dashboard'
      : '/student-dashboard';

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      setMobileOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      showNotification(error?.message || 'Unable to sign out. Please try again.', 'error');
    } finally {
      setSigningOut(false);
    }
  };

  const roleLabel =
    {
      student: 'Student',
      organization: 'Organization',
      admin: 'Admin',
    }[userRole] || 'Member';

  const renderAuthActions = () => {
    // On public/starter pages, never display cached user emails
    if (isPublicPage || !user) {
      return (
        <>
          <Link to="/login" className="btn btn-outline" onClick={() => setMobileOpen(false)}>
            Sign In
          </Link>
          <Link to="/auth" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
            Join CollabNet
          </Link>
        </>
      );
    }

    return (
      <>
        <Link
          to={dashboardPath}
          className="btn btn-outline"
          onClick={() => setMobileOpen(false)}
        >
          Dashboard
        </Link>
        <div className="nav-user-summary" aria-label={`${roleLabel} account`}>
          <span className="nav-user-email">{user.email || user.displayName || 'Account'}</span>
          <span className="nav-user-role">{roleLabel}</span>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut && <Spinner size="small" inline label="Signing out" />}
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </button>
      </>
    );
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        {/* Brand Logo */}
        <Link
          to={!isPublicPage && user ? dashboardPath : '/'}
          className="logo"
          onClick={() => setMobileOpen(false)}
        >
          <div className="logo-mark">C</div>
          <div className="logo-name">
            Collab<span>Net</span>
          </div>
        </Link>

        {/* Desktop & Mobile Navigation Links */}
        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          {!isPublicPage && user && userRole === 'student' ? (
            <>
              <Link
                to="/student-dashboard"
                className={location.pathname === '/student-dashboard' ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                to="/student/discovery"
                className={location.pathname === '/student/discovery' ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                Discover Teammates
              </Link>
              <Link
                to="/ai-hub/career-roadmap"
                className={location.pathname.includes('roadmap') ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                Career Roadmap
              </Link>
              <Link
                to="/ai-hub/portfolio-builder"
                className={location.pathname.includes('portfolio') ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                Portfolio Builder
              </Link>
              <Link
                to="/student-onboarding"
                className={location.pathname === '/student-onboarding' ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                Edit Profile
              </Link>
            </>
          ) : !isPublicPage && user && userRole === 'organization' ? (
            <Link
              to="/org-dashboard"
              className={location.pathname === '/org-dashboard' ? 'active' : ''}
              onClick={() => setMobileOpen(false)}
            >
              Organization Dashboard
            </Link>
          ) : (
            <>
              <a href="/#home" className="active" onClick={() => setMobileOpen(false)}>
                Home
              </a>
              <a href="/#about" onClick={() => setMobileOpen(false)}>
                About
              </a>
              <a href="/#features" onClick={() => setMobileOpen(false)}>
                Features
              </a>
              <a href="/#how-it-works" onClick={() => setMobileOpen(false)}>
                How It Works
              </a>
              <a href="/#organizations" onClick={() => setMobileOpen(false)}>
                Organizations
              </a>
            </>
          )}

          <div className="mobile-nav-actions">{renderAuthActions()}</div>
        </nav>

        {/* Authentication Quick Action Buttons */}
        <div className="nav-actions">{renderAuthActions()}</div>

        {/* Mobile Hamburger Toggle Button */}
        <button
          className="mobile-menu-btn"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          ☰
        </button>
      </div>
    </header>
  );
}