import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  CalendarDays,
  CalendarPlus,
  Pencil,
  Plus,
  UsersRound,
} from 'lucide-react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import Badge from '../../../components/ui/Badge';
import Spinner from '../../../components/ui/Spinner';
import OrganizationAvatar from '../../../components/ui/OrganizationAvatar';
import { getOrganizationProfile } from '../../../services/orgService';

const tabs = [
  { id: 'active', label: 'Active Postings' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'past', label: 'Past Events' },
];

const emptyStates = {
  active: {
    title: 'No active events or opportunities yet.',
    description: 'Host workshops, launch hackathons, or recruit student developers to your society.',
  },
  drafts: {
    title: 'No drafts yet.',
    description: 'Event and opportunity drafts you create will be available here.',
  },
  past: {
    title: 'No past events.',
    description: 'Completed events and closed opportunities will appear here.',
  },
};

function PostEventButton({ compact = false }) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled
      title="Event and opportunity posting will be available in a future update."
      style={{ opacity: 0.65, cursor: 'not-allowed', gap: '8px' }}
    >
      {compact ? <Plus size={16} aria-hidden="true" /> : <CalendarPlus size={18} aria-hidden="true" />}
      Post New Event / Opportunity
      {!compact && <span>(Coming soon)</span>}
    </button>
  );
}

export default function OrgDashboard() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileMissing, setProfileMissing] = useState(false);
  const [activeTab, setActiveTab] = useState('active');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      setLoading(true);
      setError('');
      setProfileMissing(false);

      try {
        const response = await getOrganizationProfile();
        if (!response?.success || !response.data) {
          throw new Error('The organization profile could not be loaded.');
        }
        if (active) setProfile(response.data);
      } catch (loadError) {
        if (active && loadError?.status === 404) {
          setProfile(null);
          setProfileMissing(true);
        } else if (active) {
          setError(loadError?.message || 'Unable to load your organization profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  const retry = () => setReloadCount((count) => count + 1);
  const currentEmptyState = emptyStates[activeTab];

  return (
    <>
      <Navbar />
      <main className="section-container" style={{ padding: '48px 0 64px', minHeight: '65vh' }}>
        {loading ? (
          <Spinner label="Loading dashboard..." />
        ) : error ? (
          <section className="card" role="alert" style={{ padding: '32px', textAlign: 'center' }}>
            <h1>Unable to load your organization dashboard</h1>
            <p style={{ margin: '12px 0 20px', color: 'var(--gray)' }}>{error}</p>
            <button type="button" className="btn btn-primary" onClick={retry}>Try again</button>
          </section>
        ) : profileMissing ? (
          <section className="card" style={{ padding: '32px', textAlign: 'center' }}>
            <h1>Organization profile not found</h1>
            <p style={{ margin: '12px 0 20px', color: 'var(--gray)' }}>
              Complete your organization profile to set up this dashboard.
            </p>
            <Link to="/register-org" className="btn btn-primary">Complete organization profile</Link>
          </section>
        ) : profile ? (
          <>
            <header className="flex flex-col gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-center gap-5">
                <OrganizationAvatar
                  imageUrl={profile.logoUrl}
                  iconName={profile.avatarIcon}
                  name={profile.organizationName || 'Organization'}
                  size="large"
                />
                <div className="min-w-0">
                  <div className="mb-2"><Badge>{profile.category || 'Organization'}</Badge></div>
                  <h1 className="break-words text-3xl font-bold tracking-tight text-slate-900">
                    {profile.organizationName}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">{profile.university}</p>
                  {profile.tagline && <p className="mt-2 text-slate-700">{profile.tagline}</p>}
                </div>
              </div>
              <Link to="/register-org" className="btn btn-outline shrink-0" style={{ gap: '8px' }}>
                <Pencil size={15} aria-hidden="true" />
                Edit Club Profile
              </Link>
            </header>

            <section aria-label="Organization metrics" className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: 'Total Events Hosted', icon: CalendarDays },
                { label: 'Active Opportunities', icon: BriefcaseBusiness },
                { label: 'Student Inquiries / Applicants', icon: UsersRound },
              ].map(({ label, icon: Icon }) => (
                <article key={label} className="card flex items-center gap-4 p-5">
                  <span className="rounded-xl bg-blue-50 p-3 text-blue-700">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-slate-600">{label}</p>
                    <p className="text-2xl font-bold text-slate-900">0</p>
                  </div>
                </article>
              ))}
            </section>

            <section className="mt-10">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Events &amp; opportunities</h2>
                  <p className="mt-1 text-sm text-slate-600">Manage your organization&apos;s campus postings.</p>
                </div>
                <PostEventButton />
              </div>

              <div className="border-b border-slate-200" role="tablist" aria-label="Organization postings">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    id={`organization-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls="organization-tab-panel"
                    onClick={() => setActiveTab(tab.id)}
                    className={`mr-6 border-b-2 px-1 py-3 text-sm font-semibold transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                id="organization-tab-panel"
                role="tabpanel"
                aria-labelledby={`organization-tab-${activeTab}`}
                className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center"
              >
                <CalendarPlus className="mx-auto mb-4 text-slate-400" size={36} aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-900">{currentEmptyState.title}</h3>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">{currentEmptyState.description}</p>
                {activeTab === 'active' && (
                  <div className="mt-5">
                    <PostEventButton compact />
                  </div>
                )}
              </div>
            </section>
          </>
        ) : null}
      </main>
      <Footer />
    </>
  );
}
