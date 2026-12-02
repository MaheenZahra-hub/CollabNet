import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { getStudentProfile, getStudentFirestoreDoc } from '../../../services/studentService';
import { getStudentProjects, getTeamInvites } from '../../../services/teamService';
import {
  fetchSavedOpportunityRecords,
  fetchStudentRoadmaps,
  fetchStudentRoadmapProgress,
  fetchStudentTeamMembershipRecords,
} from '../../../models/studentEcosystemService';
import { calculateStudentProfileCompletion } from '../../../utils/formValidation';

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading student workspace" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="sd-skeleton" style={{ height: '176px', borderRadius: '18px' }} />
      <div className="sd-grid">
        <div className="sd-col-left">
          <div className="sd-stats-row">
            <div className="sd-skeleton" style={{ height: '86px' }} />
            <div className="sd-skeleton" style={{ height: '86px' }} />
            <div className="sd-skeleton" style={{ height: '86px' }} />
          </div>
          <div className="sd-ai-grid">
            <div className="sd-skeleton" style={{ height: '176px' }} />
            <div className="sd-skeleton" style={{ height: '176px' }} />
            <div className="sd-skeleton" style={{ height: '176px' }} />
          </div>
          <div className="sd-skeleton" style={{ height: '290px' }} />
        </div>
        <div className="sd-col-right">
          <div className="sd-skeleton" style={{ height: '320px' }} />
          <div className="sd-skeleton" style={{ height: '240px' }} />
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { user, currentUser, studentProfile } = useAuth();
  const activeUser = user || currentUser;

  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [teamMemberships, setTeamMemberships] = useState([]);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const [savedOpportunities, setSavedOpportunities] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [roadmapProgressList, setRoadmapProgressList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sectionWarnings, setSectionWarnings] = useState([]);
  const [activeTab, setActiveTab] = useState('projects'); // 'projects' | 'requests' | 'saved'

  useEffect(() => {
    let isSubscribed = true;

    async function loadData() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }

      const uid = activeUser.uid;

      try {
        setLoading(true);
        setError(null);
        setSectionWarnings([]);

        const [
          apiProfileRes,
          firestoreProfileRes,
          projectsRes,
          membershipsRes,
          invitesRes,
          savedOppsRes,
          roadmapsRes,
          progressRes,
        ] = await Promise.allSettled([
          getStudentProfile(uid),
          getStudentFirestoreDoc(uid),
          getStudentProjects(uid),
          fetchStudentTeamMembershipRecords(uid),
          getTeamInvites(uid),
          fetchSavedOpportunityRecords(uid),
          fetchStudentRoadmaps(uid),
          fetchStudentRoadmapProgress(uid),
        ]);

        if (!isSubscribed) return;

        const mergedProfile = {
          ...(apiProfileRes.status === 'fulfilled' && apiProfileRes.value?.success
            ? apiProfileRes.value.data
            : {}),
          ...(firestoreProfileRes.status === 'fulfilled' && firestoreProfileRes.value
            ? firestoreProfileRes.value
            : {}),
        };

        const skippedOnboarding = sessionStorage.getItem('skipOnboardingRedirect') === 'true';
        if (!mergedProfile?.profileCompleted && !skippedOnboarding) {
          navigate('/student/onboarding', { replace: true });
          return;
        }

        if (Object.keys(mergedProfile).length > 0) {
          setProfile(mergedProfile);
        } else if (apiProfileRes.status === 'rejected' && firestoreProfileRes.status === 'rejected') {
          setError('Could not retrieve profile data. Please refresh.');
        }

        const warnings = [];

        if (projectsRes.status === 'fulfilled' && Array.isArray(projectsRes.value)) {
          setProjects(projectsRes.value.filter((p) => !p.ownerId || p.ownerId === uid || (Array.isArray(p.members) && p.members.includes(uid))));
        } else {
          setProjects([]);
          warnings.push('projects');
        }

        if (membershipsRes.status === 'fulfilled' && Array.isArray(membershipsRes.value)) {
          setTeamMemberships(membershipsRes.value.filter((m) => !m.studentUid || m.studentUid === uid));
        } else {
          setTeamMemberships([]);
        }

        if (invitesRes.status === 'fulfilled' && invitesRes.value) {
          const incoming = Array.isArray(invitesRes.value.incoming) ? invitesRes.value.incoming : [];
          setIncomingInvites(incoming.filter((inv) => !inv.toUid || inv.toUid === uid));
        } else {
          setIncomingInvites([]);
          warnings.push('team invitations');
        }

        if (savedOppsRes.status === 'fulfilled' && Array.isArray(savedOppsRes.value)) {
          setSavedOpportunities(savedOppsRes.value.filter((s) => !s.studentUid || s.studentUid === uid));
        } else {
          setSavedOpportunities([]);
          warnings.push('saved opportunities');
        }

        if (roadmapsRes.status === 'fulfilled' && Array.isArray(roadmapsRes.value)) {
          setRoadmaps(roadmapsRes.value.filter((r) => !r.ownerStudentUid || r.ownerStudentUid === uid));
        } else {
          setRoadmaps([]);
          warnings.push('career roadmap');
        }

        if (progressRes.status === 'fulfilled' && Array.isArray(progressRes.value)) {
          setRoadmapProgressList(progressRes.value.filter((pr) => !pr.studentUid || pr.studentUid === uid));
        } else {
          setRoadmapProgressList([]);
        }

        setSectionWarnings(warnings);
      } catch (err) {
        if (isSubscribed) {
          console.error('Failed to load student dashboard data:', err);
          setError('Could not retrieve dashboard data. Please refresh.');
        }
      } finally {
        if (isSubscribed) setLoading(false);
      }
    }

    loadData();

    return () => {
      isSubscribed = false;
    };
  }, [activeUser?.uid, navigate]);

  useEffect(() => {
    if (studentProfile) {
      setProfile((prev) => ({ ...(prev || {}), ...studentProfile }));
    }
  }, [studentProfile]);

  const completionPercent = profile ? calculateStudentProfileCompletion(profile) : 30;
  const isProfileIncomplete = !profile?.profileCompleted || completionPercent < 75;
  const skillsList = Array.isArray(profile?.skills) ? profile.skills : [];
  const fullName = profile?.fullName || activeUser?.displayName || 'Student';
  const firstName = fullName.split(' ')[0];

  const activeRoadmapSummary = useMemo(() => {
    if (roadmaps.length > 0) {
      const current = roadmaps[0];
      const matchingProgress = roadmapProgressList.find((p) => p.roadmapId === current.id) || roadmapProgressList[0];
      const computedPercent =
        typeof matchingProgress?.completionPercent === 'number'
          ? matchingProgress.completionPercent
          : typeof current.progressPercent === 'number'
          ? current.progressPercent
          : 0;

      return {
        hasRoadmap: true,
        title: current.title || current.targetRole || 'Active Career Roadmap',
        percent: Math.max(0, Math.min(100, Math.round(computedPercent))),
      };
    }

    if (roadmapProgressList.length > 0) {
      const latest = roadmapProgressList[0];
      const pct = typeof latest.completionPercent === 'number' ? latest.completionPercent : 0;
      return {
        hasRoadmap: true,
        title: latest.roadmapTitle || 'Career Roadmap Track',
        percent: Math.max(0, Math.min(100, Math.round(pct))),
      };
    }

    return {
      hasRoadmap: false,
      title: 'No active roadmap yet',
      percent: 0,
    };
  }, [roadmaps, roadmapProgressList]);

  const activeProjectsCount = projects.length;
  const pendingInvites = useMemo(
    () => incomingInvites.filter((inv) => !inv.status || inv.status === 'pending'),
    [incomingInvites]
  );

  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const getInitials = (name) => {
    if (!name) return 'CN';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const emptyStates = {
    projects: {
      title: 'No active project collaborations',
      text:
        skillsList.length < 3
          ? 'Add at least three skill tags to your profile so peers and AI matchmaking can pair you with active builds.'
          : 'You have not joined any project teams yet. Explore open builds or create a new project post.',
      primaryLabel: 'Explore Opportunities',
      primaryTo: '/student/opportunities',
      secondaryLabel: 'Create Project Post',
      secondaryTo: '/student/projects',
    },
    requests: {
      title: 'No incoming team invitations',
      text: 'Complete your profile tags and bio to improve visibility in the student teammate discovery feed.',
      primaryLabel: 'Find Teammates',
      primaryTo: '/student/discovery',
      secondaryLabel: 'Update Profile Tags',
      secondaryTo: '/student/profile',
    },
    saved: {
      title: 'No saved opportunities',
      text: 'Save hackathons, student roles, and project openings to track upcoming deadlines in one place.',
      primaryLabel: 'Browse Opportunities',
      primaryTo: '/student/opportunities',
      secondaryLabel: 'Open Career Roadmap',
      secondaryTo: '/ai-hub/career-roadmap',
    },
  }[activeTab];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Error Alert */}
            {error && (
              <div
                role="alert"
                style={{
                  padding: '14px 20px',
                  borderRadius: '14px',
                  backgroundColor: '#FFF1F2',
                  border: '1px solid #FECDD3',
                  color: '#9F1239',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="sd-focusable"
                  style={{
                    fontSize: '12px',
                    backgroundColor: '#FFE4E6',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    color: '#9F1239',
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Partial Module Warning (Non-Breaking) */}
            {!error && sectionWarnings.length > 0 && (
              <div
                role="status"
                style={{
                  padding: '12px 18px',
                  borderRadius: '12px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  color: '#475569',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                Some workspace items ({sectionWarnings.join(', ')}) could not be loaded right now; remaining modules are still available.
              </div>
            )}

            {/* Personalized Hero Greeting Banner */}
            <section className="sd-hero" aria-label="Student welcome overview">
              <div className="sd-hero-body">
                <div className="sd-hero-date">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>{todayLabel}</span>
                </div>

                <h1 className="sd-hero-title">Welcome back, {firstName}</h1>
                <p className="sd-hero-sub">
                  {isProfileIncomplete
                    ? `Your profile is ${completionPercent}% complete. Add your technical skills so the AI matching engine can pair you with project teams.`
                    : 'Your workspace is ready. Discover matched collaborators, generate a career roadmap, or launch a new project.'}
                </p>

                <div className="sd-hero-chips">
                  <span className="sd-hero-chip">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                    <span>{profile?.university || 'University Student'}</span>
                  </span>
                  <span className="sd-hero-chip">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                    <span>{profile?.degree || 'Computer Science'}</span>
                  </span>
                  <span className="sd-hero-chip">
                    <span>Class of {profile?.graduationYear || profile?.gradYear || '2027'}</span>
                  </span>
                </div>
              </div>

              <div className="sd-hero-actions">
                <Link to="/student/discovery" className="sd-hero-cta-primary sd-focusable">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span>Find Teammates</span>
                </Link>
                <Link to="/student/projects" className="sd-hero-cta-secondary sd-focusable">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>Create Project Post</span>
                </Link>
              </div>
            </section>

            {/* Incomplete Profile Action Banner */}
            {isProfileIncomplete && (
              <div
                className="sd-card"
                style={{
                  backgroundColor: '#FFFBEB',
                  borderColor: '#FDE68A',
                  padding: '16px 22px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    aria-hidden="true"
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      backgroundColor: '#FEF3C7',
                      border: '1px solid #FDE68A',
                      color: '#B45309',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#78350F' }}>
                      Your profile is {completionPercent}% complete
                    </h2>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: '#92400E' }}>
                      Add your skills and bio so the AI matching engine can pair you with team projects.
                    </p>
                  </div>
                </div>
                <Link
                  to={!profile?.profileCompleted ? '/student/onboarding' : '/student/profile'}
                  className="sd-focusable"
                  style={{
                    textDecoration: 'none',
                    padding: '9px 18px',
                    backgroundColor: '#D97706',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    borderRadius: '10px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Complete Profile →
                </Link>
              </div>
            )}

            {/* Asymmetric 12-Column Grid (8 Cols Left Workspace / 4 Cols Right Rail) */}
            <div className="sd-grid">
              {/* LEFT WORKSPACE */}
              <div className="sd-col-left">
                {/* Summary Stat Cards */}
                <section aria-label="Workspace metrics" className="sd-stats-row">
                  <Link
                    to="/student/projects"
                    className="sd-stat-card sd-focusable"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className="sd-stat-icon" aria-hidden="true">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                      </svg>
                    </div>
                    <div>
                      <div className="sd-stat-label">Active Projects</div>
                      <div className="sd-stat-value">{activeProjectsCount}</div>
                      <div className="sd-stat-sub">
                        {teamMemberships.length > 0
                          ? `${teamMemberships.length} active team${teamMemberships.length === 1 ? '' : 's'}`
                          : 'Ready to collaborate'}
                      </div>
                    </div>
                  </Link>

                  <Link
                    to="/student/applications"
                    className="sd-stat-card sd-focusable"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className="sd-stat-icon" aria-hidden="true">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    </div>
                    <div>
                      <div className="sd-stat-label">Team Invitations</div>
                      <div className="sd-stat-value">{pendingInvites.length}</div>
                      <div className="sd-stat-sub">{skillsList.length} skill tags indexed</div>
                    </div>
                  </Link>

                  <Link
                    to="/student/profile"
                    className="sd-stat-card sd-focusable"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className="sd-stat-icon" aria-hidden="true">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    </div>
                    <div>
                      <div className="sd-stat-label">Profile Readiness</div>
                      <div className="sd-stat-value">{completionPercent}%</div>
                      <div className="sd-stat-sub" style={{ color: isProfileIncomplete ? '#B45309' : 'var(--blue)' }}>
                        {isProfileIncomplete ? 'Complete skill tags' : 'Discovery active'}
                      </div>
                    </div>
                  </Link>
                </section>

                {/* Active Roadmap & Progress Summary */}
                <section className="sd-card" style={{ padding: '20px 22px' }} aria-label="Active roadmap progress">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Active Career Roadmap
                      </div>
                      <h2 style={{ margin: '3px 0 0 0', fontSize: '15.5px', fontWeight: 700, color: '#0F172A' }}>
                        {activeRoadmapSummary.title}
                      </h2>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="sd-badge sd-badge-blue">
                        {activeRoadmapSummary.hasRoadmap ? `${activeRoadmapSummary.percent}% Complete` : 'Not Started'}
                      </span>
                      <Link
                        to="/ai-hub/career-roadmap"
                        className="sd-focusable"
                        style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--blue)', textDecoration: 'none' }}
                      >
                        {activeRoadmapSummary.hasRoadmap ? 'Continue Roadmap →' : 'Start Roadmap →'}
                      </Link>
                    </div>
                  </div>

                  {activeRoadmapSummary.hasRoadmap ? (
                    <div style={{ marginTop: '12px' }}>
                      <div style={{ width: '100%', height: '7px', borderRadius: '999px', backgroundColor: 'var(--blue-light)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${activeRoadmapSummary.percent}%`,
                            height: '100%',
                            borderRadius: '999px',
                            backgroundColor: 'var(--blue)',
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p style={{ margin: '8px 0 0 0', fontSize: '12.5px', color: '#64748B' }}>
                      You have not saved a roadmap yet. Open Career Roadmap to choose a track and check off milestones.
                    </p>
                  )}
                </section>

                {/* AI Collaboration Engines */}
                <section aria-labelledby="ai-hub-title">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h2 id="ai-hub-title" style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0F172A' }}>
                      AI Collaboration Engines
                    </h2>
                    <span className="sd-badge sd-badge-blue">AI Workspace</span>
                  </div>

                  <div className="sd-ai-grid">
                    {/* Teammate Discovery */}
                    <Link
                      to="/student/discovery"
                      className="sd-card sd-card-hover sd-focusable"
                      style={{
                        textDecoration: 'none',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '172px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: 'var(--blue-light)', border: '1px solid var(--blue-border)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <circle cx="12" cy="12" r="6" />
                              <circle cx="12" cy="12" r="2" />
                            </svg>
                          </div>
                          <span className="sd-badge sd-badge-blue">Active</span>
                        </div>
                        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>AI Matchmaking</h3>
                        <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.5 }}>
                          Find students with complementary skills for projects.
                        </p>
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--blue)', marginTop: '14px' }}>
                        Launch Engine →
                      </span>
                    </Link>

                    {/* Career Roadmap */}
                    <Link
                      to="/ai-hub/career-roadmap"
                      className="sd-card sd-card-hover sd-focusable"
                      style={{
                        textDecoration: 'none',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '172px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: 'var(--blue-light)', border: '1px solid var(--blue-border)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                              <line x1="9" y1="3" x2="9" y2="18" />
                              <line x1="15" y1="6" x2="15" y2="21" />
                            </svg>
                          </div>
                          <span className="sd-badge sd-badge-slate">Guided</span>
                        </div>
                        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>Career Roadmap</h3>
                        <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.5 }}>
                          Generate step-by-step milestones for your target tech roles.
                        </p>
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--blue)', marginTop: '14px' }}>
                        View Roadmap →
                      </span>
                    </Link>

                    {/* Portfolio Builder */}
                    <Link
                      to="/ai-hub/portfolio-builder"
                      className="sd-card sd-card-hover sd-focusable"
                      style={{
                        textDecoration: 'none',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '172px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: 'var(--blue-light)', border: '1px solid var(--blue-border)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                            </svg>
                          </div>
                          <span className="sd-badge sd-badge-slate">Builder</span>
                        </div>
                        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>Portfolio Builder</h3>
                        <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.5 }}>
                          Turn your achievements into a polished tech portfolio.
                        </p>
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--blue)', marginTop: '14px' }}>
                        Build Portfolio →
                      </span>
                    </Link>
                  </div>
                </section>

                {/* Primary Collaboration Feed & Empty States */}
                <section className="sd-card" style={{ padding: '24px' }} aria-label="Workspace activity feed">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      paddingBottom: '16px',
                      borderBottom: '1px solid #F1F5F9',
                      marginBottom: '20px',
                    }}
                  >
                    <div
                      role="tablist"
                      aria-label="Collaboration categories"
                      style={{
                        display: 'inline-flex',
                        padding: '4px',
                        borderRadius: '10px',
                        backgroundColor: '#F1F5F9',
                        gap: '4px',
                      }}
                    >
                      {[
                        { id: 'projects', label: `My Projects (${projects.length})` },
                        { id: 'requests', label: `Team Invites (${pendingInvites.length})` },
                        { id: 'saved', label: `Saved Opportunities (${savedOpportunities.length})` },
                      ].map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(tab.id)}
                            className="sd-focusable"
                            style={{
                              padding: '7px 14px',
                              border: 'none',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              backgroundColor: isActive ? '#FFFFFF' : 'transparent',
                              color: isActive ? 'var(--blue)' : '#64748B',
                              boxShadow: isActive ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <Link
                      to={
                        activeTab === 'projects'
                          ? '/student/projects'
                          : activeTab === 'requests'
                          ? '/student/applications'
                          : '/student/opportunities'
                      }
                      className="sd-focusable"
                      style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--blue)', textDecoration: 'none' }}
                    >
                      View all →
                    </Link>
                  </div>

                  {/* Active Tab Items or Guided Empty State */}
                  {activeTab === 'projects' && projects.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {projects.slice(0, 4).map((proj) => (
                        <Link
                          key={proj.id}
                          to="/student/projects"
                          className="sd-focusable"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            backgroundColor: 'var(--off-white)',
                            border: '1px solid var(--border)',
                            textDecoration: 'none',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                              {proj.title || 'Untitled Project'}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                              {proj.domain || 'Software Development'}
                            </div>
                          </div>
                          <span className="sd-badge sd-badge-blue">{proj.status || 'Active'}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {activeTab === 'requests' && pendingInvites.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {pendingInvites.slice(0, 4).map((invite) => (
                        <Link
                          key={invite.id}
                          to="/student/applications"
                          className="sd-focusable"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            backgroundColor: 'var(--off-white)',
                            border: '1px solid var(--border)',
                            textDecoration: 'none',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                              {invite.teamName || 'Project Team'}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                              Invited by {invite.fromName || 'Teammate'} · Role: {invite.role || 'Contributor'}
                            </div>
                          </div>
                          <span className="sd-badge sd-badge-blue">Pending</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {activeTab === 'saved' && savedOpportunities.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {savedOpportunities.slice(0, 4).map((opp) => (
                        <Link
                          key={opp.id}
                          to="/student/opportunities"
                          className="sd-focusable"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            backgroundColor: 'var(--off-white)',
                            border: '1px solid var(--border)',
                            textDecoration: 'none',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                              {opp.title || opp.opportunityTitle || 'Saved Opportunity'}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                              {opp.organizationName || opp.category || 'Campus & Tech Opportunity'}
                            </div>
                          </div>
                          <span className="sd-badge sd-badge-slate">Saved</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {((activeTab === 'projects' && projects.length === 0) ||
                    (activeTab === 'requests' && pendingInvites.length === 0) ||
                    (activeTab === 'saved' && savedOpportunities.length === 0)) && (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '44px 20px',
                        borderRadius: '14px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px dashed #CBD5E1',
                      }}
                    >
                      <div
                        aria-hidden="true"
                        style={{
                          width: '48px',
                          height: '48px',
                          backgroundColor: '#FFFFFF',
                          borderRadius: '12px',
                          border: '1px solid var(--blue-border)',
                          color: 'var(--blue)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 14px auto',
                          boxShadow: '0 2px 8px rgba(37, 99, 235, 0.06)',
                        }}
                      >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                          <line x1="12" y1="11" x2="12" y2="17" />
                          <line x1="9" y1="14" x2="15" y2="14" />
                        </svg>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                        {emptyStates.title}
                      </h3>
                      <p style={{ margin: '6px auto 20px auto', fontSize: '12.5px', color: '#64748B', maxWidth: '410px', lineHeight: 1.6 }}>
                        {emptyStates.text}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
                        <Link
                          to={emptyStates.primaryTo}
                          className="sd-focusable"
                          style={{
                            textDecoration: 'none',
                            padding: '9px 18px',
                            backgroundColor: 'var(--blue)',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            borderRadius: '10px',
                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.18)',
                          }}
                        >
                          {emptyStates.primaryLabel}
                        </Link>
                        <Link
                          to={emptyStates.secondaryTo}
                          className="sd-focusable"
                          style={{
                            textDecoration: 'none',
                            padding: '9px 18px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            color: '#334155',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            borderRadius: '10px',
                          }}
                        >
                          {emptyStates.secondaryLabel}
                        </Link>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* RIGHT RAIL: Student Profile Snapshot & Quick Actions */}
              <aside className="sd-col-right" aria-label="Student profile and shortcuts">
                {/* Profile Card */}
                <section className="sd-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '14px',
                        background: 'linear-gradient(135deg, var(--blue), var(--blue-dark))',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '17px',
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(fullName)}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h2 style={{ margin: 0, fontWeight: 700, color: '#0F172A', fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {fullName}
                      </h2>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748B', wordBreak: 'break-all' }}>
                        {activeUser?.email}
                      </p>
                    </div>
                  </div>

                  {/* Profile Progress Bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700, marginBottom: '6px' }}>
                      <span style={{ color: '#475569' }}>Profile Completion</span>
                      <span style={{ color: 'var(--blue)' }}>{completionPercent}%</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: 'var(--blue-light)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${completionPercent}%`,
                          height: '100%',
                          borderRadius: '999px',
                          backgroundColor: 'var(--blue)',
                          transition: 'width 0.35s ease',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 style={{ margin: '0 0 6px 0', fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Bio
                    </h3>
                    <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
                      {profile?.bio || 'No bio provided yet. Add a short bio to introduce your tech interests.'}
                    </p>
                  </div>

                  <div>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Skills & Tech Stack
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                      {skillsList.length > 0 ? (
                        skillsList.map((skill, idx) => (
                          <span
                            key={idx}
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              backgroundColor: 'var(--blue-light)',
                              color: 'var(--blue-dark)',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              border: '1px solid var(--blue-border)',
                            }}
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontStyle: 'italic' }}>
                          No skills listed yet.
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ paddingTop: '14px', borderTop: '1px solid #F1F5F9' }}>
                    <Link
                      to="/student/profile"
                      className="sd-focusable"
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        textDecoration: 'none',
                        padding: '10px 16px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        borderRadius: '10px',
                      }}
                    >
                      Edit Profile
                    </Link>
                  </div>
                </section>

                {/* Quick Actions */}
                <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                      Quick Actions
                    </h2>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748B' }}>Shortcuts</span>
                  </div>

                  <Link
                    to="/student/discovery"
                    className="sd-focusable"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--off-white)',
                      border: '1px solid var(--border)',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'var(--blue-light)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>Browse Teammates</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>Filter peers by tech stack</div>
                      </div>
                    </div>
                    <span style={{ color: 'var(--blue)', fontWeight: 700, fontSize: '14px' }}>→</span>
                  </Link>

                  <Link
                    to="/student/opportunities"
                    className="sd-focusable"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--off-white)',
                      border: '1px solid var(--border)',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'var(--blue-light)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>Explore Opportunities</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>Hackathons & campus roles</div>
                      </div>
                    </div>
                    <span style={{ color: 'var(--blue)', fontWeight: 700, fontSize: '14px' }}>→</span>
                  </Link>

                  <Link
                    to="/student/portfolio"
                    className="sd-focusable"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--off-white)',
                      border: '1px solid var(--border)',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'var(--blue-light)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>View My Portfolio</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>Preview your public showcase</div>
                      </div>
                    </div>
                    <span style={{ color: 'var(--blue)', fontWeight: 700, fontSize: '14px' }}>→</span>
                  </Link>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}