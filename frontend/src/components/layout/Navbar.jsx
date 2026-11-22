import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import { useNotification } from '../../context/notificationContext';
import { getStudentFirestoreDoc } from '../../services/studentService';
import ConfirmModal from '../ui/ConfirmModal';
import Spinner from '../ui/Spinner';

/**
 * Global Top Navigation Bar
 * Displays top section anchor links (Home, About, Features, How It Works, Organizations),
 * clean starter actions when signed out, and a student utility dropdown (Dashboard, My Profile,
 * Edit Profile, Sign Out) when signed in as a student.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [profileName, setProfileName] = useState('');
  const dropdownRef = useRef(null);

  const { user, userRole, studentProfile, loading, logout } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  const isLandingRoute = location.pathname === '/' || location.pathname === '/student/explore';
  const anchorBase = user && userRole === 'student' ? '/student/explore' : '/';

  useEffect(() => {
    if (!isLandingRoute || !location.hash) return;

    const targetId = location.hash.slice(1);
    const timer = setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    return () => clearTimeout(timer);
  }, [isLandingRoute, location.hash, location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const activeSection = isLandingRoute
    ? location.hash.slice(1) || 'home'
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

      if (studentProfile?.fullName || studentProfile?.name) {
        setProfileName(studentProfile.fullName || studentProfile.name);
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
  }, [user?.uid, user?.displayName, userRole, studentProfile]);

  const openLogoutConfirmation = () => {
    setProfileMenuOpen(false);
    setMobileOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleSignOutConfirm = async () => {
    setSigningOut(true);
    try {
      await logout();
      setLogoutConfirmOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutConfirmOpen(false);
      showNotification(error?.message || 'Unable to sign out. Please try again.', 'error');
    } finally {
      setSigningOut(false);
    }
  };

  const closeAllMenus = () => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  };

  const roleLabel =
    {
      student: 'Student',
      organization: 'Organization',
      admin: 'Admin',
    }[userRole] || 'Member';

  const resolvedName =
    studentProfile?.fullName ||
    studentProfile?.name ||
    profileName ||
    user?.displayName ||
    roleLabel;

  const anchorItems = [
    { id: 'home', label: 'Home', ariaCurrent: 'page' },
    { id: 'about', label: 'About', ariaCurrent: 'location' },
    { id: 'features', label: 'Features', ariaCurrent: 'location' },
    { id: 'how-it-works', label: 'How It Works', ariaCurrent: 'location' },
    { id: 'organizations', label: 'Organizations', ariaCurrent: 'location' },
  ];

  const renderAuthActions = (isMobile = false) => {
    if (loading) return null;

    if (!user) {
      return (
        <>
          <Link to="/login" className="btn btn-outline" onClick={closeAllMenus}>
            Sign In
          </Link>
          <Link to="/auth" className="btn btn-primary" onClick={closeAllMenus}>
            Join CollabNet
          </Link>
        </>
      );
    }

    if (isMobile) {
      return (
        <>
          <div className="nav-mobile-user-card">
            <span className="nav-user-email">{resolvedName}</span>
            <span className="nav-user-role">{roleLabel}</span>
          </div>

          <NavLink
            to={dashboardPath}
            className={({ isActive }) => `btn btn-outline ${isActive ? 'active' : ''}`}
            onClick={closeAllMenus}
          >
            Dashboard
          </NavLink>

          {userRole === 'student' && (
            <>
              <NavLink
                to="/student/profile"
                className={({ isActive }) => `btn btn-outline ${isActive ? 'active' : ''}`}
                onClick={closeAllMenus}
              >
                My Profile
              </NavLink>
              <NavLink
                to="/profile/edit"
                className={({ isActive }) => `btn btn-outline ${isActive ? 'active' : ''}`}
                onClick={closeAllMenus}
              >
                Edit Profile
              </NavLink>
            </>
          )}

          <button
            type="button"
            className="btn btn-outline nav-signout-danger"
            onClick={openLogoutConfirmation}
            disabled={signingOut}
          >
            {signingOut && <Spinner size="small" inline label="Signing out" />}
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </>
      );
    }

    if (userRole === 'student') {
      return (
        <div className="nav-profile-dropdown" ref={dropdownRef}>
          <button
            type="button"
            className="nav-profile-trigger"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            aria-label="Open student account menu"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
          >
            <span className="nav-profile-avatar" aria-hidden="true">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>

            <span className="nav-user-summary" style={{ alignItems: 'flex-start' }}>
              <span className="nav-user-email">{resolvedName}</span>
              <span className="nav-user-role">{roleLabel}</span>
            </span>

            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{
                color: 'var(--gray)',
                transform: profileMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.18s ease',
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {profileMenuOpen && (
            <div className="nav-dropdown-menu" role="menu" aria-label="Student account options">
              <div className="nav-dropdown-header">
                <div className="nav-dropdown-name">{resolvedName}</div>
                <div className="nav-dropdown-email">{user.email}</div>
              </div>

              <NavLink
                to="/student-dashboard"
                role="menuitem"
                className={({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`}
                onClick={closeAllMenus}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                </svg>
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/student/profile"
                role="menuitem"
                className={({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`}
                onClick={closeAllMenus}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span>My Profile</span>
              </NavLink>

              <NavLink
                to="/profile/edit"
                role="menuitem"
                className={({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`}
                onClick={closeAllMenus}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Edit Profile</span>
              </NavLink>

              <div className="nav-dropdown-divider" />

              <button
                type="button"
                role="menuitem"
                className="nav-dropdown-item nav-dropdown-signout"
                onClick={openLogoutConfirmation}
                disabled={signingOut}
              >
                {signingOut ? (
                  <Spinner size="small" inline label="Signing out" />
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                )}
                <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <>
        <Link
          to={dashboardPath}
          onClick={closeAllMenus}
          title="Go to Dashboard"
          aria-label={`Go to ${roleLabel} Dashboard`}
          className="nav-profile-trigger"
        >
          <span className="nav-profile-avatar" aria-hidden="true">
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
          onClick={openLogoutConfirmation}
          disabled={signingOut}
        >
          {signingOut && <Spinner size="small" inline label="Signing out" />}
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </button>
      </>
    );
  };

  return (
    <>
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        title="Sign Out of CollabNet?"
        message="Are you sure you want to sign out? You will need to log in again to access your workspace and projects."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        loading={signingOut}
        loadingLabel="Signing Out..."
        variant="danger"
        onCancel={() => {
          if (!signingOut) setLogoutConfirmOpen(false);
        }}
        onConfirm={handleSignOutConfirm}
      />

      <header className="navbar">
        <div className="nav-container">
          {/* Brand Logo */}
          <Link
            to={user && userRole === 'student' ? '/student-dashboard' : '/'}
            className="logo"
            onClick={closeAllMenus}
          >
            <div className="logo-mark">C</div>
            <div className="logo-name">
              Collab<span>Net</span>
            </div>
          </Link>

          {/* Desktop & Mobile Navigation Links */}
          <nav className={`nav-links ${mobileOpen ? 'open' : ''}`} aria-label="Primary navigation">
            {userRole === 'organization' && (
              <Link
                to="/org-dashboard"
                className={location.pathname === '/org-dashboard' ? 'active' : undefined}
                aria-current={location.pathname === '/org-dashboard' ? 'page' : undefined}
                onClick={closeAllMenus}
              >
                Dashboard
              </Link>
            )}

            {anchorItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <Link
                  key={item.id}
                  to={`${anchorBase}#${item.id}`}
                  className={isActive ? 'active' : undefined}
                  aria-current={isActive ? item.ariaCurrent : undefined}
                  onClick={closeAllMenus}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="mobile-nav-actions">{renderAuthActions(true)}</div>
          </nav>

          {/* Authentication Quick Action Buttons */}
          <div className="nav-actions">{renderAuthActions(false)}</div>

          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </header>
    </>
  );
}