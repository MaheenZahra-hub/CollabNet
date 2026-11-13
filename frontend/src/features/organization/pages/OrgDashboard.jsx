import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Archive,
  BadgeCheck,
  CalendarDays,
  CalendarPlus,
  Clock,
  FileText,
  GraduationCap,
  Inbox,
  Megaphone,
  Pencil,
  Plus,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { getOrganizationProfile } from '../../../services/orgService';
import './OrgDashboard.css';

const tabs = [
  { id: 'active', label: 'Active Postings', countKey: 'activePostingsCount', icon: CalendarPlus },
  { id: 'drafts', label: 'Drafts', countKey: 'draftsCount', icon: FileText },
  { id: 'past', label: 'Past Events', countKey: 'pastEventsCount', icon: Archive },
];

const emptyStates = {
  active: {
    title: 'No active events or opportunities yet.',
    description: 'Host workshops, launch hackathons, or recruit student developers to your society.',
    icon: CalendarPlus,
  },
  drafts: {
    title: 'No drafts yet.',
    description: 'Event and opportunity drafts you create will be available here.',
    icon: FileText,
  },
  past: {
    title: 'No past events yet.',
    description: 'Completed events and closed opportunities will appear here.',
    icon: Archive,
  },
};

const metrics = [
  { label: 'Total Events Hosted', valueKey: 'eventsCount', icon: CalendarDays, tone: 'blue' },
  { label: 'Active Opportunities', valueKey: 'activeOpportunitiesCount', icon: Megaphone, tone: 'violet' },
  { label: 'Student Applicants', valueKey: 'applicantsCount', icon: Users, tone: 'green' },
];

function getCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'O';
}

function OrganizationAvatar({ imageUrl, name }) {
  const [failedImageUrl, setFailedImageUrl] = useState('');
  const showImage = imageUrl && failedImageUrl !== imageUrl;

  return (
    <div className="od-avatar" role="img" aria-label={`${name} avatar`}>
      {showImage ? (
        <img
          src={imageUrl}
          alt=""
          className="od-avatar-img"
          onError={() => setFailedImageUrl(imageUrl)}
        />
      ) : getInitials(name)}
    </div>
  );
}

function PostEventButton({ onClick, compact = false, variant = 'solid' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`od-btn ${variant === 'light' ? 'od-btn-light' : 'od-btn-primary'}`}
    >
      <Plus size={compact ? 17 : 18} aria-hidden="true" />
      {compact ? 'Post Event' : 'Post Event / Opportunity'}
    </button>
  );
}

function LoadingPlaceholder({ className }) {
  return <span aria-hidden="true" className={`od-skeleton ${className}`} />;
}

function PostEventModal({ onClose, closeButtonRef }) {
  return (
    <div
      className="od-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-event-modal-title"
        className="od-modal"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="od-modal-close"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div className="od-icon-circle od-icon-circle-lg">
          <CalendarPlus size={28} aria-hidden="true" />
        </div>
        <h2 id="post-event-modal-title" className="od-modal-title">
          Event creation is coming soon
        </h2>
        <p className="od-modal-text">
          The event and opportunity posting flow is planned for Sprint 2. Check back soon to share your next opportunity with students.
        </p>
        <button type="button" onClick={onClose} className="od-btn od-btn-primary od-modal-action">
          Got it
        </button>
      </section>
    </div>
  );
}

export default function OrgDashboard() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileMissing, setProfileMissing] = useState(false);
  const [activeTab, setActiveTab] = useState('active');
  const [reloadCount, setReloadCount] = useState(0);
  const [showPostEventModal, setShowPostEventModal] = useState(false);
  const closeButtonRef = useRef(null);
  const tabRefs = useRef({});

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

  useEffect(() => {
    if (!showPostEventModal) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setShowPostEventModal(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showPostEventModal]);

  const retry = () => setReloadCount((count) => count + 1);
  const profileLoading = loading && !profile;
  const currentEmptyState = emptyStates[activeTab];
  const displayName = profile?.organizationName || 'Organization';
  const verificationStatus = String(profile?.verificationStatus || 'pending').toLowerCase();
  const isVerified = verificationStatus === 'verified';
  const EmptyStateIcon = currentEmptyState.icon;

  return (
    <>
      <Navbar />
      <main className="section-container od-main">
        {profileMissing ? (
          <Navigate to="/register-org" replace />
        ) : error && !profile ? (
          <section className="od-card od-error" role="alert">
            <h1 className="od-error-title">Unable to load your organization dashboard</h1>
            <p className="od-error-text">{error}</p>
            <button type="button" onClick={retry} className="od-btn od-btn-primary">
              Retry
            </button>
          </section>
        ) : profile || loading ? (
          <div className="od-stack" aria-busy={profileLoading}>
            {error && profile && (
              <section className="od-card od-refresh-error" role="alert">
                <p className="od-error-text">
                  Your dashboard could not be refreshed. The last loaded information is still displayed. {error}
                </p>
                <button type="button" onClick={retry} className="od-btn od-btn-primary">
                  Retry
                </button>
              </section>
            )}
            <header className="od-banner" aria-label="Organization profile">
              <div className="od-banner-identity">
                {profileLoading ? (
                  <LoadingPlaceholder className="od-skeleton-avatar" />
                ) : (
                  <OrganizationAvatar imageUrl={profile.logoUrl} name={displayName} />
                )}
                <div className="od-banner-info">
                  <div className="od-title-row">
                    {profileLoading ? (
                      <LoadingPlaceholder className="od-skeleton-name" />
                    ) : (
                      <h1 className="od-name">{displayName}</h1>
                    )}
                    {profileLoading ? (
                      <LoadingPlaceholder className="od-skeleton-status" />
                    ) : (
                      <span className={`od-status ${isVerified ? 'is-verified' : 'is-pending'}`}>
                        {isVerified ? <BadgeCheck size={14} aria-hidden="true" /> : <Clock size={14} aria-hidden="true" />}
                        {isVerified ? 'Verified' : 'Pending Verification'}
                      </span>
                    )}
                  </div>
                  {!profileLoading && profile.tagline && <p className="od-tagline">{profile.tagline}</p>}
                  <div className="od-meta">
                    {profileLoading ? (
                      <>
                        <LoadingPlaceholder className="od-skeleton-category" />
                        <LoadingPlaceholder className="od-skeleton-university" />
                      </>
                    ) : (
                      <>
                        <span className="od-pill">{profile.category || 'Organization'}</span>
                        <span className="od-university">
                          <GraduationCap size={16} aria-hidden="true" />
                          <span className="od-truncate">{profile.university || 'University not provided'}</span>
                        </span>
                      </>
                    )}
                  </div>
                  {!profileLoading && profile.about && <p className="od-about">{profile.about}</p>}
                </div>
              </div>
              <div className="od-banner-actions">
                <Link to="/register-org" className="od-btn od-btn-ghost">
                  <Pencil size={16} aria-hidden="true" />
                  Edit Club Profile
                </Link>
                <PostEventButton variant="light" onClick={() => setShowPostEventModal(true)} />
              </div>
            </header>

            <section aria-label="Organization metrics" className="od-metrics">
              {metrics.map(({ label, valueKey, icon: Icon, tone }) => (
                <article key={valueKey} className="od-metric" aria-busy={profileLoading}>
                  <span className={`od-metric-icon tone-${tone}`}>
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <div className="od-metric-body">
                    {profileLoading ? (
                      <LoadingPlaceholder className="od-skeleton-metric-value" />
                    ) : (
                      <p className="od-metric-value">{getCount(profile[valueKey])}</p>
                    )}
                    <p className="od-metric-label">{label}</p>
                  </div>
                </article>
              ))}
            </section>

            <section aria-labelledby="postings-heading" className="od-card" aria-busy={profileLoading}>
              <div className="od-card-head">
                <h2 id="postings-heading" className="od-card-title">Events &amp; opportunities</h2>
                <p className="od-card-sub">Manage your organization&apos;s campus postings.</p>
              </div>

              <div className="od-tabs-wrap">
                <div className="od-tabs" role="tablist" aria-label="Organization postings">
                  {tabs.map((tab) => {
                    const selected = activeTab === tab.id;
                    const TabIcon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        id={`organization-tab-${tab.id}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls="organization-tab-panel"
                        tabIndex={selected ? 0 : -1}
                        ref={(element) => {
                          tabRefs.current[tab.id] = element;
                        }}
                        onClick={() => setActiveTab(tab.id)}
                        onKeyDown={(event) => {
                          const currentIndex = tabs.findIndex((item) => item.id === tab.id);
                          let nextIndex;

                          if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
                          else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
                          else if (event.key === 'Home') nextIndex = 0;
                          else if (event.key === 'End') nextIndex = tabs.length - 1;
                          else return;

                          event.preventDefault();
                          const nextTab = tabs[nextIndex];
                          setActiveTab(nextTab.id);
                          tabRefs.current[nextTab.id]?.focus();
                        }}
                        className={`od-tab ${selected ? 'is-active' : ''}`}
                      >
                        <TabIcon size={16} aria-hidden="true" />
                        {tab.label}
                        <span className="od-count">
                          {profileLoading
                            ? <LoadingPlaceholder className="od-skeleton-count" />
                            : getCount(profile[tab.countKey])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                id="organization-tab-panel"
                role="tabpanel"
                aria-labelledby={`organization-tab-${activeTab}`}
                className="od-empty"
              >
                <div className="od-icon-circle od-icon-circle-lg">
                  <EmptyStateIcon size={30} aria-hidden="true" />
                </div>
                <h3 className="od-empty-title">{currentEmptyState.title}</h3>
                <p className="od-empty-text">{currentEmptyState.description}</p>
                <PostEventButton compact onClick={() => setShowPostEventModal(true)} />
              </div>
            </section>

            <section aria-labelledby="applications-heading" className="od-card">
              <div className="od-card-head">
                <h2 id="applications-heading" className="od-card-title">Recent Student Applications</h2>
                <p className="od-card-sub">Students who apply to your opportunities will show up here.</p>
              </div>
              <div className="od-empty od-empty-compact">
                <div className="od-icon-circle">
                  <Inbox size={24} aria-hidden="true" />
                </div>
                <p className="od-empty-title od-empty-title-sm">No applications yet</p>
              </div>
            </section>
          </div>
        ) : null}
      </main>
      <Footer />
      {showPostEventModal && (
        <PostEventModal
          onClose={() => setShowPostEventModal(false)}
          closeButtonRef={closeButtonRef}
        />
      )}
    </>
  );
}