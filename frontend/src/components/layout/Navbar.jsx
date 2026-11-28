import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/authContext';
import { useNotification } from '../../context/notificationContext';
import { getStudentFirestoreDoc } from '../../services/studentService';
import ConfirmModal from '../ui/ConfirmModal';
import Spinner from '../ui/Spinner';

/**
 * Global Top Navigation Bar
 * Displays top section anchor links (Home, About, Features, How It Works, Organizations),
 * clean starter actions when signed out, and a notification bell + student utility dropdown
 * when signed in as a student.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [notifications, setNotifications] = useState([]);

  const dropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);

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
    if (!profileMenuOpen && !notifMenuOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setNotifMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
        setNotifMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen, notifMenuOpen]);

  useEffect(() => {
    if (!user?.uid || userRole !== 'student') {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setNotifications(items);
      },
      () => {
        // Keep current list if listener encounters transient error
      }
    );

    return () => unsubscribe();
  }, [user?.uid, userRole]);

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
    setNotifMenuOpen(false);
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
    setNotifMenuOpen(false);
  };

  const handleNotificationClick = async (item) => {
    closeAllMenus();
    if (!item.isRead) {
      try {
        await updateDoc(doc(db, 'notifications', item.id), { isRead: true });
      } catch {
        // Non-blocking
      }
    }
    if (item.link) {
      navigate(item.link);
    } else {
      navigate('/student/notifications');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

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

  const renderStudentNotificationsBell = () => (
    <div className="nav-profile-dropdown" ref={notifDropdownRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="nav-profile-trigger"
        aria-expanded={notifMenuOpen}
        aria-haspopup="menu"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        onClick={() => {
          setProfileMenuOpen(false);
          setNotifMenuOpen((prev) => !prev);
        }}
        style={{
          position: 'relative',
          width: '40px',
          height: '40px',
          padding: 0,
          justifyContent: 'center',
        }}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              minWidth: '18px',
              height: '18px',
              padding: '0 5px',
              borderRadius: '999px',
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              fontSize: '10.5px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #FFFFFF',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {notifMenuOpen && (
        <div
          className="nav-dropdown-menu"
          role="menu"
          aria-label="Student notifications"
          style={{ width: '320px', maxWidth: '90vw' }}
        >
          <div
            className="nav-dropdown-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div className="nav-dropdown-name">Notifications</div>
            {unreadCount > 0 && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#2563EB',
                  backgroundColor: '#EFF6FF',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {unreadCount} unread
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <div
              style={{
                padding: '18px 14px',
                textAlign: 'center',
                fontSize: '12.5px',
                color: '#64748B',
              }}
            >
              No new notifications right now.
            </div>
          ) : (
            <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
              {notifications.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className="nav-dropdown-item"
                  onClick={() => handleNotificationClick(item)}
                  style={{
                    width: '100%',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '3px',
                    backgroundColor: item.isRead ? 'transparent' : '#F8FAFC',
                    textAlign: 'left',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12.5px',
                      fontWeight: item.isRead ? 600 : 700,
                      color: '#0F172A',
                    }}
                  >
                    {!item.isRead && (
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: '#2563EB',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span>{item.title || 'Workspace Alert'}</span>
                  </div>
                  {item.body && (
                    <span
                      style={{
                        fontSize: '11.5px',
                        color: '#64748B',
                        lineHeight: 1.4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.body}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="nav-dropdown-divider" />

          <NavLink
            to="/student/notifications"
            role="menuitem"
            className={({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`}
            onClick={closeAllMenus}
            style={{ justifyContent: 'center', fontWeight: 700, color: '#2563EB' }}
          >
            View All Notifications
          </NavLink>
        </div>
      )}
    </div>
  );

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
                to="/student/notifications"
                className={({ isActive }) => `btn btn-outline ${isActive ? 'active' : ''}`}
                onClick={closeAllMenus}
              >
                Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}
              </NavLink>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {renderStudentNotificationsBell()}

          <div className="nav-profile-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="nav-profile-trigger"
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open student account menu"
              onClick={() => {
                setNotifMenuOpen(false);
                setProfileMenuOpen((prev) => !prev);
              }}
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

                <NavLink
                  to="/student/notifications"
                  role="menuitem"
                  className={({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`}
                  onClick={closeAllMenus}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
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