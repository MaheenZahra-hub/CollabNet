import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import { useNotification } from '../../context/notificationContext';
import { getStudentFirestoreDoc } from '../../services/studentService';
import Spinner from '../ui/Spinner';

/**
 * Global Top Navigation Bar
 * Displays standard top links (Home, About, Features, How It Works, Organizations),
 * clean starter actions when signed out, and a clickable profile pill (icon + student name)
 * on every page when signed in so users can always return to their dashboard.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [profileName, setProfileName] = useState('');
  const { user, userRole, loading, logout } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return;

    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [location.hash, location.pathname]);

  const activeSection = location.pathname === '/'
    ? (location.hash.slice(1) || 'home')
    : null;

  const dashboardPath =
    userRole === 'admin'
      ? '/admin-dashboard'
      : userRole === 'organization'
      ? '/org-dashboard'
      : '/student-dashboard';

  useEffect(() => {
    let active = true;

    async function loadUserName() {
      if (!user?.uid) {
        setProfileName('');
        return;
      }

      if (user.displayName) {
        setProfileName(user.displayName);
      }

      if (userRole === 'student') {
        try {
          const docData = await getStudentFirestoreDoc(user.uid);
          if (active && (docData?.fullName || docData?.name)) {
            setProfileName(docData.fullName || docData.name);
          }
        } catch {
          // Keep displayName fallback if Firestore fetch fails
        }
      }
    }

    loadUserName();
    return () => {
      active = false;
    };
  }, [user?.uid, user?.displayName, userRole]);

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

  const resolvedName = profileName || user?.displayName || roleLabel;

  const renderAuthActions = () => {
  if (loading) return null;

  if (!user) {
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
          onClick={() => setMobileOpen(false)}
          title="Go to Dashboard"
          aria-label={`Go to ${roleLabel} Dashboard`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '9px',
            padding: '5px 11px 5px 7px',
            borderRadius: '999px',
            border: '1px solid var(--border)',
            background: 'var(--off-white)',
            textDecoration: 'none',
            cursor: 'pointer',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: 'var(--blue-light)',
              border: '1px solid var(--blue-border)',
              color: 'var(--blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <span className="nav-user-summary" style={{ alignItems: 'flex-start' }}>
            <span className="nav-user-email">{resolvedName}</span>
            <span className="nav-user-role">{roleLabel}</span>
          </span>
        </Link>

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
        <Link to="/" className="logo" onClick={() => setMobileOpen(false)}>
          <div className="logo-mark">C</div>
          <div className="logo-name">
            Collab<span>Net</span>
          </div>
        </Link>

        {/* Desktop & Mobile Navigation Links */}
        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          {/* Close menu when any section link is clicked on mobile */}
          {userRole === 'organization' && (
            <Link
              to="/org-dashboard"
              className={location.pathname === '/org-dashboard' ? 'active' : undefined}
              aria-current={location.pathname === '/org-dashboard' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
            >
              Dashboard
            </Link>
          )}
          <Link
            to="/#home"
            className={activeSection === 'home' ? 'active' : undefined}
            aria-current={activeSection === 'home' ? 'page' : undefined}
            onClick={() => setMobileOpen(false)}
          >
            Home
          </Link>
          <Link
            to="/#about"
            className={activeSection === 'about' ? 'active' : undefined}
            aria-current={activeSection === 'about' ? 'location' : undefined}
            onClick={() => setMobileOpen(false)}
          >
            About
          </Link>
          <Link
            to="/#features"
            className={activeSection === 'features' ? 'active' : undefined}
            aria-current={activeSection === 'features' ? 'location' : undefined}
            onClick={() => setMobileOpen(false)}
          >
            Features
          </Link>
          <Link
            to="/#how-it-works"
            className={activeSection === 'how-it-works' ? 'active' : undefined}
            aria-current={activeSection === 'how-it-works' ? 'location' : undefined}
            onClick={() => setMobileOpen(false)}
          >
            How It Works
          </Link>
          <Link
            to="/#organizations"
            className={activeSection === 'organizations' ? 'active' : undefined}
            aria-current={activeSection === 'organizations' ? 'location' : undefined}
            onClick={() => setMobileOpen(false)}
          >
            Organizations
          </Link>
          <div className="mobile-nav-actions">
            {renderAuthActions()}
          </div>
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