import { LayoutDashboard, Building2, Users, BadgeCheck, Activity, LogOut } from 'lucide-react';

const items = [
  ['overview', 'Overview', LayoutDashboard],
  ['organizations', 'Organizations', Building2],
  ['users', 'Users', Users],
  ['verification', 'Verification Queue', BadgeCheck],
  ['activity', 'Activity / Audit Logs', Activity],
];

export default function AdminSidebar({ activeSection, onChange, onLogout, signingOut }) {
  return (
    <aside className="ad-sidebar" aria-label="Admin navigation">
      <div className="ad-brand"><span>C</span><strong>CollabNet</strong></div>
      <nav className="ad-nav">
        {items.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={activeSection === id ? 'ad-nav-item active' : 'ad-nav-item'}
            onClick={() => onChange(id)}
            aria-current={activeSection === id ? 'page' : undefined}
          >
            <Icon size={19} aria-hidden="true" />{label}
          </button>
        ))}
      </nav>
      <button type="button" className="ad-nav-item ad-logout" onClick={onLogout} disabled={signingOut}>
        <LogOut size={19} aria-hidden="true" />{signingOut ? 'Signing out...' : 'Sign Out'}
      </button>
    </aside>
  );
}
