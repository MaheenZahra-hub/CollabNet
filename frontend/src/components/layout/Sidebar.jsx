import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';

const STUDENT_NAV_ITEMS = [
  {
    label: 'Dashboard',
    to: '/student-dashboard',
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
    label: 'Find Teammates',
    to: '/student/discovery',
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
    label: 'My Projects',
    to: '/student/projects',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    label: 'My Teams',
    to: '/student/teams',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <line x1="9" y1="9" x2="9.01" y2="9" />
        <line x1="15" y1="9" x2="15.01" y2="9" />
      </svg>
    ),
  },
  {
    label: 'Opportunities',
    to: '/student/opportunities',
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
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
        <line x1="9" y1="3" x2="9" y2="18" />
        <line x1="15" y1="6" x2="15" y2="21" />
      </svg>
    ),
  },
  {
    label: 'Portfolio Builder',
    to: '/ai-hub/portfolio-builder',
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
    label: 'My Profile',
    to: '/student/profile',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    label: 'Edit Profile',
    to: '/student-onboarding',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
  },
];

export default function Sidebar({ isHidden = false, onToggle }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <aside
      aria-label="Student workspace navigation"
      style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        width: isHidden ? '68px' : '245px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: isHidden ? '#4F46E5' : '#4338CA',
        borderTopRightRadius: '26px',
        borderBottomRightRadius: '26px',
        boxShadow: '4px 0 20px rgba(79, 70, 229, 0.08)',
        transition: 'width 0.22s ease, background-color 0.22s ease',
        overflow: 'hidden',
        zIndex: 30,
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
          width: isHidden ? '68px' : '64px',
          backgroundColor: '#4F46E5',
          transition: 'width 0.22s ease',
          zIndex: 0,
        }}
      />

      {/* Top Section: Header Row + Unified Nav Rows */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header Row: Toggle Arrow in 64px column + Brand Name aligned beside it */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            height: '44px',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              width: isHidden ? '68px' : '64px',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <button
              type="button"
              onClick={onToggle}
              title={isHidden ? 'Expand menu' : 'Collapse menu'}
              aria-label={isHidden ? 'Expand menu' : 'Collapse menu'}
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
                  transform: isHidden ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.22s ease',
                }}
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>

          {!isHidden && (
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

        {/* Unified Navigation Rows — Icon & Text Share the Exact Same Row */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {STUDENT_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              aria-label={item.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                height: '44px',
                textDecoration: 'none',
              }}
            >
              {({ isActive }) => (
                <>
                  {/* Left Column (64px / 68px): Perfectly Centered Icon */}
                  <div
                    style={{
                      width: isHidden ? '68px' : '64px',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span
                      style={{
                        width: isHidden ? '42px' : '38px',
                        height: isHidden ? '42px' : '38px',
                        borderRadius: isHidden ? '50%' : '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isHidden
                          ? '#FFFFFF'
                          : isActive
                          ? '#4F46E5'
                          : 'rgba(255,255,255,0.88)',
                        backgroundColor: isHidden
                          ? isActive
                            ? '#4338CA'
                            : 'transparent'
                          : isActive
                          ? '#FFFFFF'
                          : 'transparent',
                        border: isHidden && isActive ? '3px solid #F8FAFC' : '3px solid transparent',
                        boxSizing: 'border-box',
                        transition: 'all 0.18s ease',
                      }}
                    >
                      {item.icon}
                    </span>
                  </div>

                  {/* Right Column: Label Pill Aligned Horizontally with the Icon */}
                  {!isHidden && (
                    <div
                      style={{
                        flex: 1,
                        height: '42px',
                        marginLeft: '10px',
                        paddingLeft: '16px',
                        paddingRight: '12px',
                        borderTopLeftRadius: '14px',
                        borderBottomLeftRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '13.5px',
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? '#4F46E5' : 'rgba(255,255,255,0.9)',
                        backgroundColor: isActive ? '#F8FAFC' : 'transparent',
                        transition: 'background-color 0.15s ease, color 0.15s ease',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.label}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Log Out Row — Icon & Text Share the Exact Same Row */}
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        title="Log Out"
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
          color: 'rgba(255,255,255,0.9)',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            width: isHidden ? '68px' : '64px',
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

        {!isHidden && (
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
  );
}