import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
          <a href="/#home" className="active" onClick={() => setMobileOpen(false)}>Home</a>
          <a href="/#about" onClick={() => setMobileOpen(false)}>About</a>
          <a href="/#features" onClick={() => setMobileOpen(false)}>Features</a>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)}>How It Works</a>
          <a href="/#organizations" onClick={() => setMobileOpen(false)}>Organizations</a>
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