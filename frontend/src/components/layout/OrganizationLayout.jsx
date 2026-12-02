import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import OrganizationSidebar from './OrganizationSidebar';

export default function OrganizationLayout() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('collabnet_org_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem('collabnet_org_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage restrictions.
      }
      return next;
    });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f8fafc' }}>
      <OrganizationSidebar
        isMobile={isMobile}
        mobileOpen={mobileOpen}
        collapsed={collapsed}
        onMobileClose={() => setMobileOpen(false)}
        onToggleDesktop={toggleCollapsed}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        {isMobile && (
          <div style={{
            position: 'sticky', top: 0, zIndex: 40, display: 'flex',
            alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 16px', background: '#4338ca', color: '#fff',
          }}>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open organization navigation"
              style={{ border: '1px solid rgba(255,255,255,.35)', borderRadius: 8, background: 'rgba(255,255,255,.12)', color: '#fff', padding: '8px 12px', fontWeight: 700 }}
            >
              Menu
            </button>
            <strong>CollabNet</strong>
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
