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
    label: 'My Portfolio',
    to: '/student/portfolio',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    label: 'Settings',
    to: '/student-onboarding',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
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
        backgroundColor: isHidden ? '#4F46E5' : '#4338CA',
        borderTopRightRadius: '26px',
        borderBottomRightRadius: '26px',
        boxShadow: '4px 0 20px rgba(79, 70, 229, 0.08)',
        transition: 'width 0.22s ease, background-color 0.22s ease',
        overflow: 'visible',
        zIndex: 30,
      }}
    >
      {/* Left Primary Indigo Icon Rail (#4F46E5) */}
      <div
        style={{
          width: isHidden ? '68px' : '64px',
          flexShrink: 0,
          backgroundColor: '#4F46E5',
          borderTopRightRadius: isHidden ? '26px' : 0,
          borderBottomRightRadius: isHidden ? '26px' : 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: '20px',
          paddingBottom: '20px',
          justifyContent: 'space-between',
          transition: 'width 0.22s ease',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%' }}>
          {/* Single Arrow Toggle Button (Collapses / Expands Menu) */}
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
              marginBottom: '10px',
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

          {/* Icon Rail Links — in collapsed mode, active icon pops out in a circular #F8FAFC ring badge */}
          {STUDENT_NAV_ITEMS.map((item) => (
            <NavLink
              key={`rail-${item.to}`}
              to={item.to}
              title={item.label}
              aria-label={item.label}
              style={({ isActive }) => {
                if (isHidden) {
                  return {
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textDecoration: 'none',
                    color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.85)',
                    backgroundColor: isActive ? '#4338CA' : 'transparent',
                    border: isActive ? '4px solid #F8FAFC' : '4px solid transparent',
                    transform: isActive ? 'translateX(14px)' : 'none',
                    boxShadow: isActive ? '0 4px 12px rgba(79, 70, 229, 0.25)' : 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                  };
                }

                return {
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  color: isActive ? '#4F46E5' : 'rgba(255,255,255,0.88)',
                  backgroundColor: isActive ? '#FFFFFF' : 'transparent',
                  transition: 'all 0.15s ease',
                };
              }}
            >
              {item.icon}
            </NavLink>
          ))}
        </div>

        {/* Bottom Log Out Icon */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Log Out"
          aria-label="Log Out"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'rgba(255,255,255,0.88)',
            cursor: 'pointer',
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
        </button>
      </div>

      {/* Right Deep Indigo Label Drawer (#4338CA) — shown when expanded */}
      {!isHidden && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingTop: '22px',
            paddingBottom: '20px',
            paddingLeft: '14px',
            paddingRight: 0,
            overflow: 'hidden',
          }}
        >
          <div>
            {/* Workspace Brand Header (no Hide button) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '16px',
                padding: '6px 14px 24px 8px',
                letterSpacing: '-0.01em',
              }}
            >
              <span>CollabNet</span>
            </div>

            {/* Label Navigation Links */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {STUDENT_NAV_ITEMS.map((item) => (
                <NavLink
                  key={`drawer-${item.to}`}
                  to={item.to}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    height: '42px',
                    paddingLeft: '16px',
                    paddingRight: '12px',
                    borderTopLeftRadius: '14px',
                    borderBottomLeftRadius: '14px',
                    borderTopRightRadius: 0,
                    borderBottomRightRadius: 0,
                    textDecoration: 'none',
                    fontSize: '13.5px',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? '#4F46E5' : 'rgba(255,255,255,0.9)',
                    backgroundColor: isActive ? '#F8FAFC' : 'transparent',
                    transition: 'background-color 0.15s ease, color 0.15s ease',
                    whiteSpace: 'nowrap',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Log Out Label */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            style={{
              display: 'flex',
              alignItems: 'center',
              height: '40px',
              paddingLeft: '16px',
              border: 'none',
              backgroundColor: 'transparent',
              color: 'rgba(255,255,255,0.9)',
              fontSize: '13.5px',
              fontWeight: 500,
              cursor: 'pointer',
              textAlign: 'left',
              whiteSpace: 'nowrap',
            }}
          >
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </div>
      )}
    </aside>
  );
}