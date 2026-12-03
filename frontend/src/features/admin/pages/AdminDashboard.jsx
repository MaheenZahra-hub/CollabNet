import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, BadgeCheck, ShieldCheck, Menu, X, RefreshCw } from 'lucide-react';
import Navbar from '../../../components/layout/Navbar';
import { useAuth } from '../../../context/authContext';
import { useNotification } from '../../../context/notificationContext';
import {
  getAdminOverview, getAdminOrganizations, getAdminOrganization, updateOrganizationStatus,
  getAdminUsers, getAdminUser, updateUserAccount, changeUserRole, getAuditLogs,
  getPendingOrganizationApplications,
} from '../../../services/adminService';
import AdminSidebar from '../components/AdminSidebar';
import StatusBadge from '../components/StatusBadge';
import ConfirmActionModal from '../components/ConfirmActionModal';
import EmptyState from '../components/EmptyState';
import '../styles/AdminDashboard.css';

const sectionTitles = {
  overview: 'Overview',
  organizations: 'Organizations',
  users: 'Users',
  verification: 'Verification Queue',
  activity: 'Activity / Audit Logs',
};

const errorMessage = (error, fallback) => error?.response?.data?.error || error?.message || fallback;
const safeWebUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showNotification } = useNotification();
  const [section, setSection] = useState('overview');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [overview, setOverview] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ universities: [], categories: [] });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [universityFilter, setUniversityFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [proposedRole, setProposedRole] = useState('');

  const retry = useCallback(() => setReload((value) => value + 1), []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (section === 'overview') {
          const response = await getAdminOverview();
          if (active) setOverview(response.data);
        } else if (section === 'organizations') {
          const response = await getAdminOrganizations({ search: debouncedSearch, university: universityFilter, category: categoryFilter, status: statusFilter });
          if (active) {
            setOrganizations(response.data || []);
            if (response.filterOptions) setFilterOptions(response.filterOptions);
          }
        } else if (section === 'users') {
          const response = await getAdminUsers({ search: debouncedSearch, role: roleFilter, status: statusFilter });
          if (active) setUsers(response.data || []);
        } else if (section === 'verification') {
          const response = await getPendingOrganizationApplications();
          if (active) setApplications(response.data || []);
        } else {
          const response = await getAuditLogs();
          if (active) setAuditLogs(response.data || []);
        }
      } catch (loadError) {
        if (active) setError(errorMessage(loadError, 'Unable to load this section.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [section, reload, debouncedSearch, roleFilter, statusFilter, categoryFilter, universityFilter]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } catch (logoutError) {
      showNotification(errorMessage(logoutError, 'Unable to sign out.'), 'error');
    } finally {
      setSigningOut(false);
    }
  };

  const openOrganization = async (uid) => {
    setDetail({ type: 'organization', loading: true });
    try {
      const response = await getAdminOrganization(uid);
      setDetail({ type: 'organization', loading: false, data: response.data });
    } catch (detailError) {
      setDetail(null);
      showNotification(errorMessage(detailError, 'Unable to load organization details.'), 'error');
    }
  };

  const organizationHistory = (detail?.data?.applicationHistory
    || detail?.data?.application?.decisionHistory
    || detail?.data?.application?.history
    || detail?.data?.profile?.decisionHistory
    || detail?.data?.profile?.history
    || []);

  const openUser = async (uid) => {
    setDetail({ type: 'user', loading: true });
    setProposedRole('');
    try {
      const response = await getAdminUser(uid);
      setDetail({ type: 'user', loading: false, data: response.data });
      setProposedRole(response.data.role || '');
    } catch (detailError) {
      setDetail(null);
      showNotification(errorMessage(detailError, 'Unable to load user details.'), 'error');
    }
  };

  const confirmAction = async (reason) => {
    if (!confirm || submitting) return;
    setSubmitting(true);
    try {
      if (confirm.type === 'organization') {
        await updateOrganizationStatus(confirm.uid, confirm.action, reason);
        showNotification('Organization status updated.', 'success');
      } else if (confirm.type === 'account') {
        await updateUserAccount(confirm.uid, confirm.action, reason);
        showNotification(confirm.action === 'disable' ? 'Account disabled.' : 'Account reactivated.', 'success');
      } else {
        await changeUserRole(confirm.uid, confirm.role, reason);
        showNotification('User role updated.', 'success');
        setDetail((current) => current?.type === 'user'
          ? { ...current, data: { ...current.data, role: confirm.role } }
          : current);
        setProposedRole(confirm.role);
      }
      setConfirm(null);
      if (confirm.type !== 'role') setDetail(null);
      setReload((value) => value + 1);
    } catch (actionError) {
      const data = actionError?.response?.data;
      if (data?.operationApplied) {
        showNotification('Warning: the action was applied, but its audit log failed to be recorded.', 'warning');
        setConfirm(null);
        setDetail(null);
        setProposedRole('');
        setReload((value) => value + 1);
      } else {
        showNotification(errorMessage(actionError, 'Unable to apply this action.'), 'error');
        setProposedRole(detail?.type === 'user' ? detail.data?.role || '' : '');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const universities = filterOptions.universities;
  const categories = filterOptions.categories;

  const clearFilters = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setCategoryFilter('');
    setUniversityFilter('');
  };

  const renderOverview = () => {
    const cards = [
      ['totalRegisteredUsers', 'Total registered users', Users, 'blue'],
      ['totalOrganizations', 'Total organizations', Building2, 'violet'],
      ['pendingVerifications', 'Pending verification', BadgeCheck, 'amber'],
      ['approvedOrganizations', 'Approved organizations', ShieldCheck, 'green'],
      ['disabledAccounts', 'Disabled accounts', Users, 'red'],
    ];
    return (
      <div className="ad-overview-grid">
        {cards.map(([key, label, Icon, tone]) => (
          <article key={key} className="ad-stat-card">
            <div className={`ad-stat-icon ad-stat-${tone}`}><Icon size={21} /></div>
            <div><p>{label}</p><strong>{overview ? overview[key] : '-'}</strong></div>
          </article>
        ))}
      </div>
    );
  };

  const renderOrganizations = () => (
    <>
      <div className="ad-toolbar">
        <label className="ad-search"><span className="ad-sr-only">Search organizations</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or UID" /></label>
        <select aria-label="University filter" value={universityFilter} onChange={(event) => setUniversityFilter(event.target.value)}><option value="">All universities</option>{universities.map((value) => <option key={value}>{value}</option>)}</select>
        <select aria-label="Category filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select>
        <select aria-label="Verification status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="needs_changes">Needs Changes</option><option value="suspended">Suspended</option></select>
        <button type="button" className="ad-btn ad-btn-secondary" onClick={clearFilters}>Clear</button>
      </div>
      {organizations.length ? (
        <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Organization</th><th>University</th><th>Category</th><th>Status</th><th>Account</th><th><span className="ad-sr-only">View</span></th></tr></thead><tbody>
          {organizations.map((item) => <tr key={item.uid}><td><button type="button" className="ad-link" onClick={() => openOrganization(item.uid)}>{item.organizationName || 'Unnamed organization'}</button><small>{item.contactEmail || 'No contact email'}<br />{item.uid}</small></td><td>{item.university || '-'}</td><td>{item.category || '-'}</td><td><StatusBadge status={item.verificationStatus} /></td><td><StatusBadge disabled={item.accountDisabled} status={item.accountDisabled ? 'Disabled' : 'Active'} /></td><td><button type="button" className="ad-btn ad-btn-secondary ad-btn-small" onClick={() => openOrganization(item.uid)}>View</button></td></tr>)}
        </tbody></table></div>
      ) : <EmptyState title="No organizations found" description="Try clearing your filters or retry when records become available." />}
    </>
  );

  const renderUsers = () => (
    <>
      <div className="ad-toolbar">
        <label className="ad-search"><span className="ad-sr-only">Search users</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or UID" /></label>
        <select aria-label="Role filter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">All roles</option><option value="student">Student</option><option value="organization">Organization</option><option value="admin">Admin</option></select>
        <select aria-label="Account status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option></select>
        <button type="button" className="ad-btn ad-btn-secondary" onClick={clearFilters}>Clear</button>
      </div>
      {users.length ? (
        <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>User</th><th>Role</th><th>University</th><th>Status</th><th>Registered</th><th><span className="ad-sr-only">View</span></th></tr></thead><tbody>
          {users.map((item) => <tr key={item.uid}><td><button type="button" className="ad-link" onClick={() => openUser(item.uid)}>{item.name || 'Unnamed user'}</button><small>{item.email || 'No email'}<br />{item.uid}</small></td><td>{item.role ? item.role[0].toUpperCase() + item.role.slice(1) : '-'}</td><td>{item.university || '-'}</td><td><StatusBadge status={item.accountStatus} disabled={item.disabled} /></td><td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-'}</td><td><button type="button" className="ad-btn ad-btn-secondary ad-btn-small" onClick={() => openUser(item.uid)}>View</button></td></tr>)}
        </tbody></table></div>
      ) : <EmptyState title="No users found" description="Adjust the search or filters to find accounts." />}
    </>
  );

  const renderVerification = () => (
    applications.length ? (
      <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Applicant</th><th>University</th><th>Category</th><th>Submitted</th><th>Review</th></tr></thead><tbody>
        {applications.map((item) => {
          const profile = item.profile || {};
          return <tr key={item.uid}><td><button type="button" className="ad-link" onClick={() => openOrganization(item.uid)}>{profile.organizationName || 'Unnamed organization'}</button><small>{profile.contactEmail || 'No contact email'}<br />{item.uid}</small></td><td>{profile.university || '-'}</td><td>{profile.category || '-'}</td><td>{item.submittedAt ? new Date(item.submittedAt).toLocaleDateString() : '-'}</td><td><button type="button" className="ad-btn ad-btn-primary ad-btn-small" onClick={() => openOrganization(item.uid)}>Review</button></td></tr>;
        })}
      </tbody></table></div>
    ) : <EmptyState title="Verification queue is empty" description="There are no pending organization applications." />
  );

  const renderActivity = () => (
    auditLogs.length ? (
      <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Action</th><th>Administrator</th><th>Target</th><th>Change</th><th>Date</th></tr></thead><tbody>
        {auditLogs.map((item) => <tr key={item.id}><td>{item.actionType?.replace(/_/g, ' ')}</td><td><small>{item.actingAdminEmail || item.actingAdminUid}</small></td><td><small>{item.targetUid}<br />{item.targetType}</small></td><td>{item.previousState || '-'} <span aria-hidden="true">-&gt;</span> {item.newState || '-'}</td><td>{item.timestamp ? new Date(item.timestamp).toLocaleString() : '-'}</td></tr>)}
      </tbody></table></div>
    ) : <EmptyState title="No audit activity" description="Administrative actions will appear here after they are completed." />
  );

  const renderDetail = () => {
    if (!detail) return null;
    if (detail.loading) return <div className="ad-detail-panel"><p>Loading details...</p></div>;
    const data = detail.data;
    if (detail.type === 'organization') {
      const application = data.application || {};
      const profile = application.profile || data.profile || {};
      const status = application.status || data.verificationStatus || 'pending';
      const socialLinks = profile.socialLinks || {};
      const organizationFields = [
        ['Organization name', profile.organizationName],
        ['Category', profile.category],
        ['University / institution', profile.university],
        ['Official contact email', profile.contactEmail],
        ['Contact person', profile.contactPersonName],
        ['Contact role', profile.contactPersonRole],
        ['Phone', profile.contactPhone],
        ['City', profile.city],
        ['Country', profile.country],
        ['Address', profile.address],
        ['Website', socialLinks.website || profile.website],
        ['LinkedIn', socialLinks.linkedin],
        ['Instagram', socialLinks.instagram],
        ['Portfolio', socialLinks.portfolioUrl],
        ['GitHub', socialLinks.githubUrl],
        ['Tagline', profile.tagline],
        ['About / mission', profile.about],
        ['Objectives', profile.objectives],
        ['Industry / domain', profile.industry],
        ['Focus areas', Array.isArray(profile.focusAreas) ? profile.focusAreas.join(', ') : ''],
        ['Logo URL', profile.logoUrl],
        ['Verification evidence URL', socialLinks.verificationUrl || profile.verificationUrl],
        ['Placeholder icon', profile.avatarIcon],
      ];
      const historyEntries = Array.isArray(organizationHistory)
        ? [...organizationHistory].reverse()
        : [];
      const formatHistoryStatus = (value) => {
        const normalized = String(value || '').replace(/[\s-]+/g, '_').toLowerCase();
        return ({ pending: 'Pending', approved: 'Approved', rejected: 'Rejected', needs_changes: 'Needs Changes', suspended: 'Suspended' })[normalized] || String(value || 'Unknown');
      };
      const formatHistoryAction = (entry) => {
        const action = entry.action || entry.status || 'Updated';
        return String(action).replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpper());
      };
      const formatHistoryDate = (entry) => {
        const raw = entry.timestamp || entry.at || entry.updatedAt || entry.createdAt;
        if (!raw) return 'Date unavailable';
        const date = raw?.toDate ? raw.toDate() : new Date(raw);
        return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
      };
      return (
        <aside className="ad-detail-panel" aria-label="Organization details">
          <button type="button" className="ad-detail-close" onClick={() => setDetail(null)} aria-label="Close details"><X size={20} /></button>
          <h2>{profile.organizationName || 'Organization'}</h2>
          <StatusBadge status={status} disabled={data.accountDisabled} />
          <dl className="ad-detail-grid">
            <div><dt>UID</dt><dd>{data.uid}</dd></div>
            {organizationFields.map(([label, value]) => {
              const externalUrl = safeWebUrl(value);
              return (
                <div key={label} className={['About / mission', 'Objectives'].includes(label) ? 'ad-detail-wide' : undefined}>
                  <dt>{label}</dt>
                  <dd>
                    {externalUrl
                      ? <a href={externalUrl} target="_blank" rel="noreferrer">{String(value)}</a>
                      : value || '-'}
                  </dd>
                </div>
              );
            })}
            <div className="ad-detail-wide">
              <dt>Latest administrator note</dt>
              <dd>{application.changesRequestedReason || application.decisionReason || '-'}</dd>
            </div>
          </dl>
          <div className="ad-detail-actions">
            {status === 'pending' || status === 'needs_changes' ? <>
              <button type="button" className="ad-btn ad-btn-primary" onClick={() => setConfirm({ type: 'organization', uid: data.uid, action: 'approve', title: 'Approve organization?' })}>Approve</button>
              <button type="button" className="ad-btn ad-btn-danger" onClick={() => setConfirm({ type: 'organization', uid: data.uid, action: 'reject', title: 'Reject organization?' })}>Reject</button>
              {status === 'pending' && <button type="button" className="ad-btn ad-btn-secondary" onClick={() => setConfirm({ type: 'organization', uid: data.uid, action: 'request_changes', title: 'Request changes?' })}>Request changes</button>}
            </> : null}
            {status === 'approved' && (
  <button
    type="button"
    className="ad-btn ad-btn-danger"
    onClick={() => setConfirm({
      type: 'organization',
      uid: data.uid,
      action: 'suspend',
      title: 'Suspend organization?'
    })}
  >
    Suspend
  </button>
)}

{status === 'suspended' && (
  <button
    type="button"
    className="ad-btn ad-btn-primary"
    onClick={() => setConfirm({
      type: 'organization',
      uid: data.uid,
      action: 'reinstate',
      title: 'Reinstate organization?'
    })}
  >
    Reinstate
  </button>
)}
          </div>
          <section className="ad-history" aria-labelledby="organization-history-title">
            <h3 id="organization-history-title">Verification history</h3>
            {historyEntries.length ? (
              <ol>
                {[...historyEntries].map((entry, index) => (
                  <li key={`${entry.action || 'status'}-${entry.timestamp || entry.at || index}`}>
                    <strong>{formatHistoryAction(entry)}</strong>
                    <time>{formatHistoryDate(entry)}</time>
                    <span>{entry.actingAdminEmail || entry.adminEmail || entry.by || 'Administrator unavailable'}</span>
                    {(entry.previousStatus || entry.newStatus) && (
                      <span>{formatHistoryStatus(entry.previousStatus)} -&gt; {formatHistoryStatus(entry.newStatus)}</span>
                    )}
                    {entry.reason && <p>{entry.reason}</p>}
                  </li>
                ))}
              </ol>
            ) : <EmptyState title="No verification history" description="No administrative decisions have been recorded." />}
          </section>
        </aside>
      );
    }
    return (
      <aside className="ad-detail-panel" aria-label="User details">
        <button type="button" className="ad-detail-close" onClick={() => setDetail(null)} aria-label="Close details"><X size={20} /></button>
        <h2>{data.name || 'User'}</h2>
        <StatusBadge status={data.accountStatus} disabled={data.disabled} />
        <dl className="ad-detail-grid">
          <div><dt>UID</dt><dd>{data.uid}</dd></div><div><dt>Email</dt><dd>{data.email || '-'}</dd></div>
          <div><dt>Role</dt><dd>{data.role || '-'}</dd></div><div><dt>University</dt><dd>{data.university || '-'}</dd></div>
        </dl>
        <div className="ad-detail-actions">
          {data.disabled ? <button type="button" className="ad-btn ad-btn-primary" onClick={() => setConfirm({ type: 'account', uid: data.uid, action: 'reactivate', title: 'Reactivate account?' })}>Reactivate</button> :
            <button type="button" className="ad-btn ad-btn-danger" onClick={() => setConfirm({ type: 'account', uid: data.uid, action: 'disable', title: 'Disable account?' })}>Disable account</button>}
          {data.role !== 'admin' && (
            <label className="ad-role-change">
              <span>Change role <small>Current: {data.role || 'Unknown'}</small></span>
              <select
                value={proposedRole || data.role || ''}
                onChange={(event) => {
                  const role = event.target.value;
                  setProposedRole(role);
                  if (!role || role === data.role) {
                    setConfirm(null);
                    return;
                  }
                  setConfirm({ type: 'role', uid: data.uid, role, title: `Change role to ${role}?` });
                }}
              >
                <option value="">Select role</option>
                <option value="student">Student</option>
                <option value="organization">Organization</option>
              </select>
            </label>
          )}
        </div>
      </aside>
    );
  };

  return (
    <>
      <Navbar />
      <main className="ad-layout">
        <button type="button" className="ad-mobile-menu" onClick={() => setMobileMenu((value) => !value)} aria-expanded={mobileMenu}><Menu size={20} /> Admin menu</button>
        <div className={mobileMenu ? 'ad-sidebar-mobile open' : 'ad-sidebar-mobile'}>
          <AdminSidebar activeSection={section} onChange={(value) => { setSection(value); setMobileMenu(false); clearFilters(); setDetail(null); }} onLogout={handleLogout} signingOut={signingOut} />
        </div>
        <aside className="ad-sidebar-desktop"><AdminSidebar activeSection={section} onChange={(value) => { setSection(value); clearFilters(); setDetail(null); }} onLogout={handleLogout} signingOut={signingOut} /></aside>
        <section className="ad-content">
          <header className="ad-header"><div><p>Administration</p><h1>{sectionTitles[section]}</h1></div><div className="ad-admin-identity"><span>{user?.displayName || user?.email || 'Administrator'}</span><button type="button" className="ad-icon-button" onClick={retry} aria-label="Refresh section"><RefreshCw size={18} /></button></div></header>
          {error ? <section className="ad-error" role="alert"><p>{error}</p><button type="button" className="ad-btn ad-btn-primary" onClick={retry}>Retry</button></section> :
            loading ? <div className="ad-loading" role="status"><span className="ad-spinner" /> Loading {sectionTitles[section].toLowerCase()}...</div> :
              <div className="ad-section">
                {section === 'overview' && renderOverview()}
                {section === 'organizations' && renderOrganizations()}
                {section === 'users' && renderUsers()}
                {section === 'verification' && renderVerification()}
                {section === 'activity' && renderActivity()}
              </div>}
        </section>
        {renderDetail()}
      </main>
      <ConfirmActionModal
        key={confirm ? `${confirm.type}-${confirm.uid}-${confirm.action || confirm.role || ''}` : 'closed'}
        open={Boolean(confirm)}
        title={confirm?.title || 'Confirm action'}
        description="This action will be recorded in the administrative audit log."
        tone={confirm?.action === 'approve' || confirm?.action === 'reinstate' || confirm?.action === 'reactivate' ? 'primary' : 'danger'}
        requireReason={confirm?.type === 'organization' && confirm?.action === 'request_changes'}
        onClose={() => {
          if (submitting) return;
          setConfirm(null);
          setProposedRole(detail?.type === 'user' ? detail.data?.role || '' : '');
        }}
        onConfirm={(reason) => confirmAction(reason)}
      />
    </>
  );
}
