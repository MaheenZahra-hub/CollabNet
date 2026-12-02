import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import ConfirmModal from '../ui/ConfirmModal';

const STUDENT_NAV_ITEMS = [
  {
    label: 'Dashboard',
    to: '/student/dashboard',
    matchPaths: ['/student/dashboard', '/student-dashboard'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: 'My Profile',
    to: '/student/profile',
    matchPaths: ['/student/profile', '/profile/edit'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    label: 'Find Teammates',
    to: '/student/discovery',
    matchPaths: ['/student/discovery'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    label: 'Projects',
    to: '/student/projects',
    matchPaths: ['/student/projects'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    label: 'Applications',
    to: '/student/applications',
    matchPaths: ['/student/applications', '/student/teams'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    label: 'Opportunities',
    to: '/student/opportunities',
    matchPaths: ['/student/opportunities'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
  },
  {
    label: 'Career Roadmap',
    to: '/ai-hub/career-roadmap',
    matchPaths: ['/ai-hub/career-roadmap', '/ai-hub/roadmap'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
        <line x1="9" y1="3" x2="9" y2="18" />
        <line x1="15" y1="6" x2="15" y2="21" />
      </svg>
    ),
  },
  {
    label: 'Portfolio',
    to: '/student/portfolio',
    matchPaths: ['/student/portfolio'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="14" rx="2" />
        <line x1="8" y1="20" x2="16" y2="20" />
        <line x1="12" y1="18" x2="12" y2="20" />
      </svg>
    ),
  },
  {
    label: 'Portfolio Builder',
    to: '/ai-hub/portfolio-builder',
    matchPaths: ['/ai-hub/portfolio-builder', '/ai-hub/portfolio'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    label: 'Settings',
    to: '/student/settings',
    matchPaths: ['/student/settings'],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

export default function Sidebar({
  isHidden = false,
  onToggle,
  isMobile = false,
  mobileOpen = false,
  onMobileClose,
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);

  const collapsed = !isMobile && isHidden;

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    try {
      if (isMobile && onMobileClose) onMobileClose();
      await logout();
      setLogoutConfirmOpen(false);
      navigate('/', { replace: true });
    } catch {
      setLogoutConfirmOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleNavClick = () => {
    if (isMobile && onMobileClose) {
      onMobileClose();
    }
  };

  return (
    <>
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        title="Log Out of CollabNet?"
        message="Are you sure you want to log out? You will need to sign in again to access your student workspace and projects."
        confirmLabel="Log Out"
        cancelLabel="Cancel"
        loading={loggingOut}
        loadingLabel="Logging out..."
        variant="danger"
        onCancel={() => {
          if (!loggingOut) setLogoutConfirmOpen(false);
        }}
        onConfirm={handleLogoutConfirm}
      />

      {/* Mobile Backdrop Overlay */}
      {isMobile && mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onMobileClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(2px)',
            zIndex: 45,
            transition: 'opacity 0.3s ease-in-out',
          }}
        />
      )}

      <aside
        aria-label="Student workspace navigation"
        style={{
          position: isMobile ? 'fixed' : 'sticky',
          top: 0,
          left: 0,
          height: '100vh',
          width: collapsed ? '68px' : '248px',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: collapsed ? '#4F46E5' : '#4338CA',
          borderTopRightRadius: '26px',
          borderBottomRightRadius: '26px',
          boxShadow: '4px 0 20px rgba(79, 70, 229, 0.14)',
          transform: isMobile ? (mobileOpen ? 'translateX(0)' : 'translateX(-100%)') : 'none',
          transition: 'all 0.3s ease-in-out',
          overflow: collapsed ? 'visible' : 'hidden',
          zIndex: 50,
          paddingTop: '20px',
          paddingBottom: '20px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Primary Indigo Rail Background Strip (#4F46E5) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: collapsed ? '68px' : '64px',
            backgroundColor: '#4F46E5',
            borderTopRightRadius: collapsed ? '26px' : '0',
            borderBottomRightRadius: collapsed ? '26px' : '0',
            transition: 'all 0.3s ease-in-out',
            zIndex: 0,
          }}
        />

        {/* Top Section: Header Row + Unified Nav Rows */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Header Row: Collapse/Close Toggle + Brand Name */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              height: '44px',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                width: collapsed ? '68px' : '64px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <button
                type="button"
                onClick={isMobile ? onMobileClose : onToggle}
                title={isMobile ? 'Close menu' : collapsed ? 'Expand menu' : 'Collapse menu'}
                aria-label={isMobile ? 'Close menu' : collapsed ? 'Expand menu' : 'Collapse menu'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  border: '1px solid rgba(255,255,255,0.25)',
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isMobile ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: collapsed ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.3s ease-in-out',
                    }}
                  >
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                )}
              </button>
            </div>

            {!collapsed && (
              <span
                style={{
                  paddingLeft: '16px',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '16px',
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                }}
              >
                CollabNet
              </span>
            )}
          </div>

          {/* Unified Navigation Rows */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {STUDENT_NAV_ITEMS.map((item) => {
              const isRouteActive =
                item.matchPaths?.includes(location.pathname) || location.pathname === item.to;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={handleNavClick}
                  onMouseEnter={() => setHoveredItem(item.to)}
                  onMouseLeave={() => setHoveredItem(null)}
                  aria-label={item.label}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    height: '42px',
                    textDecoration: 'none',
                  }}
                >
                  <div
                    style={{
                      width: collapsed ? '68px' : '64px',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span
                      style={{
                        width: collapsed ? '40px' : '36px',
                        height: collapsed ? '40px' : '36px',
                        borderRadius: collapsed ? '50%' : '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: collapsed
                          ? '#FFFFFF'
                          : isRouteActive
                          ? '#4F46E5'
                          : 'rgba(255,255,255,0.88)',
                        backgroundColor: collapsed
                          ? isRouteActive
                            ? '#4338CA'
                            : hoveredItem === item.to
                            ? 'rgba(255,255,255,0.14)'
                            : 'transparent'
                          : isRouteActive
                          ? '#FFFFFF'
                          : 'transparent',
                        border:
                          collapsed && isRouteActive
                            ? '3px solid #F8FAFC'
                            : '3px solid transparent',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {item.icon}
                    </span>
                  </div>

                  {collapsed && hoveredItem === item.to && (
                    <span
                      role="tooltip"
                      style={{
                        position: 'absolute',
                        left: '76px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        backgroundColor: '#0F172A',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '6px 12px',
                        borderRadius: '8px',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
                        pointerEvents: 'none',
                        zIndex: 60,
                      }}
                    >
                      {item.label}
                    </span>
                  )}

                  {!collapsed && (
                    <div
                      style={{
                        flex: 1,
                        height: '40px',
                        marginLeft: '10px',
                        paddingLeft: '16px',
                        paddingRight: '12px',
                        borderTopLeftRadius: '14px',
                        borderBottomLeftRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '13.5px',
                        fontWeight: isRouteActive ? 700 : 500,
                        color: isRouteActive ? '#4F46E5' : 'rgba(255,255,255,0.92)',
                        backgroundColor: isRouteActive
                          ? '#F8FAFC'
                          : hoveredItem === item.to
                          ? 'rgba(255,255,255,0.1)'
                          : 'transparent',
                        transition: 'background-color 0.2s ease, color 0.2s ease',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.label}
                    </div>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Log Out Row */}
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          disabled={loggingOut}
          onMouseEnter={() => setHoveredItem('logout')}
          onMouseLeave={() => setHoveredItem(null)}
          aria-label="Log Out"
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            height: '42px',
            width: '100%',
            padding: 0,
            border: 'none',
            backgroundColor: 'transparent',
            color: 'rgba(255,255,255,0.92)',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: collapsed ? '68px' : '64px',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </div>

          {collapsed && hoveredItem === 'logout' && (
            <span
              role="tooltip"
              style={{
                position: 'absolute',
                left: '76px',
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
                pointerEvents: 'none',
                zIndex: 60,
              }}
            >
              {loggingOut ? 'Logging out...' : 'Log Out'}
            </span>
          )}

          {!collapsed && (
            <span
              style={{
                paddingLeft: '26px',
                fontSize: '13.5px',
                fontWeight: 500,
                whiteSpace: 'nowrap',
              }}
            >
              {loggingOut ? 'Logging out...' : 'Log Out'}
            </span>
          )}
        </button>
      </aside>
    </>
  );
}
