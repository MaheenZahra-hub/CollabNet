import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import ConfirmModal from '../ui/ConfirmModal';

const navItems = [
  ['Overview', '/org/dashboard', ['icon-grid']],
  ['Opportunities', '/org/opportunities', ['icon-grid']],
  ['Applicants', '/org/applications', ['icon-users']],
  ['Organization Profile', '/org/profile', ['icon-user']],
  ['Settings', '/org/settings', ['icon-settings']],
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

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const width = isMobile ? 248 : collapsed ? 68 : 248;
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
          style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'rgba(15,23,42,.45)' }}
        />
      )}
      <aside aria-label="Organization workspace navigation" style={{
        position: isMobile ? 'fixed' : 'sticky', top: 0, left: 0, height: '100vh',
        width, flexShrink: 0, zIndex: 50, display: 'flex', flexDirection: 'column',
        background: '#4338ca', color: '#fff', boxShadow: '4px 0 20px rgba(79,70,229,.14)',
        transform: isMobile ? (mobileOpen ? 'translateX(0)' : 'translateX(-100%)') : 'none',
        transition: 'width .25s ease, transform .25s ease', overflow: 'hidden',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 72, padding: '18px 16px', borderBottom: '1px solid rgba(255,255,255,.12)' }}>
          {(!collapsed || isMobile) && <strong>CollabNet Org</strong>}
          {!isMobile && (
            <button type="button" onClick={onToggleDesktop} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} style={{ border: 0, background: 'transparent', color: '#fff', cursor: 'pointer' }}>
              {collapsed ? '›' : '‹'}
            </button>
          )}
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12 }}>
          {navItems.map(([label, to]) => {
            const active = location.pathname === to || (to === '/org/dashboard' && location.pathname === '/org-dashboard');
            return (
              <NavLink
                key={to}
                to={to}
                onClick={isMobile ? onMobileClose : undefined}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, minHeight: 44,
                  padding: collapsed && !isMobile ? '10px 18px' : '10px 14px',
                  borderRadius: 10, color: '#fff', textDecoration: 'none',
                  background: active ? 'rgba(255,255,255,.18)' : 'transparent',
                  fontSize: 13, fontWeight: active ? 700 : 600,
                }}
              >
                <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: active ? '#fff' : 'rgba(255,255,255,.55)', flexShrink: 0 }} />
                {(!collapsed || isMobile) && label}
              </NavLink>
            );
          })}
        </nav>
        <div style={{ marginTop: 'auto', padding: 12 }}>
          <button type="button" onClick={() => setLogoutOpen(true)} style={{ width: '100%', minHeight: 44, border: '1px solid rgba(255,255,255,.25)', borderRadius: 10, background: 'rgba(255,255,255,.1)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            {collapsed && !isMobile ? '×' : 'Log Out'}
          </button>
        </div>
      </aside>
    </>
  );
}
