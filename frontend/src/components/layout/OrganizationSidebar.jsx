import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/authContext';
import ConfirmModal from '../ui/ConfirmModal';
import '../../features/organization/pages/OrgDashboard.css';

const navItems = [
  { label: 'Overview', to: '/org/dashboard', icon: LayoutDashboard },
  { label: 'Opportunities', to: '/org/opportunities', icon: CalendarPlus },
  { label: 'Applicants', to: '/org/applications', icon: Users },
  { label: 'Organization Profile', to: '/org/profile', icon: Building2 },
  { label: 'Settings', to: '/org/settings', icon: Settings },
];

export default function OrganizationSidebar({
  isMobile,
  mobileOpen,
  collapsed,
  onMobileClose,
  onToggleDesktop,
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [hoveredItem, setHoveredItem] = useState('');
  const isCollapsed = collapsed && !isMobile;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (isMobile) onMobileClose();
      await logout();
      navigate('/', { replace: true });
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const width = isMobile ? 248 : isCollapsed ? 68 : 248;
  return (
    <>
      <ConfirmModal
        isOpen={logoutOpen}
        title="Log out of CollabNet?"
        message="You will need to sign in again to access the organization workspace."
        confirmLabel="Log Out"
        loading={loggingOut}
        onCancel={() => !loggingOut && setLogoutOpen(false)}
        onConfirm={handleLogout}
      />
      {isMobile && mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onMobileClose}
          className="org-sidebar-backdrop"
        />
      )}
      <aside
        aria-label="Organization workspace navigation"
        className={`org-sidebar ${isMobile ? 'is-mobile' : ''} ${isCollapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}
        style={{ width }}
      >
        <div className="org-sidebar-rail" aria-hidden="true" />
        <div className="org-sidebar-main">
          <div className="org-sidebar-header">
            <div className="org-sidebar-toggle-cell">
              <button
                type="button"
                onClick={isMobile ? onMobileClose : onToggleDesktop}
                aria-label={isMobile ? 'Close navigation' : isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
                title={isMobile ? 'Close navigation' : isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
                className="org-sidebar-toggle"
              >
                {isMobile ? <span aria-hidden="true">×</span> : isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
            </div>
            {!isCollapsed && <span className="org-sidebar-brand">CollabNet</span>}
          </div>
          <nav className="org-sidebar-nav">
          {navItems.map(({ label, to, icon: Icon }) => {
            const active = location.pathname === to || (to === '/org/dashboard' && location.pathname === '/org-dashboard');
            return (
              <NavLink
                key={to}
                to={to}
                onClick={isMobile ? onMobileClose : undefined}
                onMouseEnter={() => setHoveredItem(to)}
                onMouseLeave={() => setHoveredItem('')}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                className={`org-sidebar-link ${active ? 'is-active' : ''}`}
              >
                <span className="org-sidebar-icon">
                  <span className="org-sidebar-glyph">
                    <Icon size={18} strokeWidth={2.1} aria-hidden="true" />
                  </span>
                </span>
                {!isCollapsed && <span className="org-sidebar-label">{label}</span>}
                {isCollapsed && hoveredItem === to && (
                  <span className="org-sidebar-tooltip" role="tooltip">{label}</span>
                )}
              </NavLink>
            );
          })}
          </nav>
        </div>
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          disabled={loggingOut}
          onMouseEnter={() => setHoveredItem('logout')}
          onMouseLeave={() => setHoveredItem('')}
          aria-label="Log out"
          className="org-sidebar-logout"
        >
          <span className="org-sidebar-logout-icon"><LogOut size={18} strokeWidth={2.1} aria-hidden="true" /></span>
          {!isCollapsed && <span className="org-sidebar-label">{loggingOut ? 'Logging out...' : 'Log Out'}</span>}
          {isCollapsed && hoveredItem === 'logout' && (
            <span className="org-sidebar-tooltip" role="tooltip">{loggingOut ? 'Logging out...' : 'Log Out'}</span>
          )}
        </button>
      </aside>
    </>
  );
}
