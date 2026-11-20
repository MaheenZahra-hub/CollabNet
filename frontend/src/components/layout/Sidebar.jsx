import { NavLink } from 'react-router-dom';

const STUDENT_NAV_ITEMS = [
  { label: 'Dashboard', to: '/student-dashboard', icon: '🏠' },
  { label: 'Find Teammates', to: '/student/discovery', icon: '🎯' },
  { label: 'Career Roadmap', to: '/ai-hub/career-roadmap', icon: '🗺️' },
  { label: 'Portfolio Builder', to: '/ai-hub/portfolio-builder', icon: '📄' },
  { label: 'My Portfolio', to: '/student/portfolio', icon: '👤' },
  { label: 'Edit Profile', to: '/student-onboarding', icon: '⚙️' },
];

export default function Sidebar() {
  return (
    <aside
      aria-label="Student workspace navigation"
      style={{
        width: '240px',
        flexShrink: 0,
        backgroundColor: '#FFFFFF',
        borderRight: '1px solid #E2E8F0',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div
        style={{
          fontSize: '11px',
          fontWeight: 700,
          color: '#94A3B8',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          padding: '0 12px 8px 12px',
        }}
      >
        Workspace
      </div>

      {STUDENT_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '12px',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: 600,
            color: isActive ? '#4F46E5' : '#475569',
            backgroundColor: isActive ? '#EEF2FF' : 'transparent',
            transition: 'background-color 0.15s ease, color 0.15s ease',
          })}
        >
          <span aria-hidden="true">{item.icon}</span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </aside>
  );
}