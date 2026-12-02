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
    <div className="org-workspace-shell">
      <OrganizationSidebar
        isMobile={isMobile}
        mobileOpen={mobileOpen}
        collapsed={collapsed}
        onMobileClose={() => setMobileOpen(false)}
        onToggleDesktop={toggleCollapsed}
      />
      <div className="org-workspace-content">
        {isMobile && (
          <div className="org-mobile-header">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open organization navigation"
            >
              <span aria-hidden="true">☰</span>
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
