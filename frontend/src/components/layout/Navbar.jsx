import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import { useNotification } from '../../context/notificationContext';
import Spinner from '../ui/Spinner';

/**
 * Global Top Navigation Bar
 * Handles brand logo, in-page anchor navigation links, action buttons, and mobile menu toggle.
 */
export default function Navbar() {
  // Tracks whether the mobile hamburger dropdown is open or closed
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { user, userRole, logout } = useAuth();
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

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      setMobileOpen(false);
      navigate('/auth', { replace: true });
    } catch (error) {
      showNotification(error?.message || 'Unable to sign out. Please try again.', 'error');
    } finally {
      setSigningOut(false);
    }
  };

  const roleLabel = {
    student: 'Student',
    organization: 'Organization',
    admin: 'Admin',
  }[userRole] || 'Member';

  const renderAuthActions = () => (
    user ? (
      <>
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
    ) : (
      <>
        <Link to="/login" className="btn btn-outline" onClick={() => setMobileOpen(false)}>Login / Sign In</Link>
        <Link to="/auth" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Join CollabNet</Link>
      </>
    )
  );

  return (
    <header className="navbar">
      <div className="nav-container">
        {/* Brand Logo - Returns to top/home */}
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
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
        <div className="nav-actions">
          {renderAuthActions()}
        </div>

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