import { useState, useEffect, useMemo } from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import ComingSoonCard from '../../../components/ui/ComingSoonCard';
import { useAuth } from '../../../context/authContext';
import {
  getDiscoverableStudents,
  getStudentFirestoreDoc,
} from '../../../services/studentService';
import { sendTeamInvite } from '../../../services/teamService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import InviteMemberModal from '../components/InviteMemberModal';

const SHOW_COMING_SOON = true;

export default function TeammateDiscovery() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [peers, setPeers] = useState([]);
  const [mySkills, setMySkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [sortBy, setSortBy] = useState('match');

  const [inviteTarget, setInviteTarget] = useState(null);

  useEffect(() => {
    if (SHOW_COMING_SOON) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function loadStudents() {
      try {
        setLoading(true);
        const [discoverablePeers, myProfile] = await Promise.all([
          getDiscoverableStudents(),
          activeUser?.uid ? getStudentFirestoreDoc(activeUser.uid) : Promise.resolve(null),
        ]);

        if (!mounted) return;

        const ownSkills = Array.isArray(myProfile?.skills)
          ? myProfile.skills.map((s) => s.toLowerCase())
          : [];
        setMySkills(ownSkills);

        const filteredSelf = discoverablePeers.filter(
          (student) => student.id !== activeUser?.uid && student.uid !== activeUser?.uid
        );

        setPeers(filteredSelf);
      } catch (err) {
        console.error('Failed to load students for discovery:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadStudents();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const enrichedPeers = useMemo(() => {
    return peers.map((peer) => {
      const peerSkills = Array.isArray(peer.skills) ? peer.skills : [];
      const sharedSkills = peerSkills.filter((s) => mySkills.includes(s.toLowerCase()));
      return { ...peer, sharedSkills };
    });
  }, [peers, mySkills]);

  const filteredPeers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enrichedPeers
      .filter((peer) => {
        if (domainFilter === 'matched' && peer.sharedSkills.length === 0) return false;
        if (
          domainFilter !== 'all' &&
          domainFilter !== 'matched' &&
          !(peer.interests || []).some((i) => i.toLowerCase().includes(domainFilter))
        ) {
          return false;
        }

        if (!q) return true;

        return (
          (peer.fullName || peer.name || '').toLowerCase().includes(q) ||
          (peer.university || '').toLowerCase().includes(q) ||
          (peer.degree || '').toLowerCase().includes(q) ||
          (peer.bio || '').toLowerCase().includes(q) ||
          (peer.skills || []).some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'match') return b.sharedSkills.length - a.sharedSkills.length;
        if (sortBy === 'name') {
          return (a.fullName || a.name || '').localeCompare(b.fullName || b.name || '');
        }
        return 0;
      });
  }, [enrichedPeers, domainFilter, searchQuery, sortBy]);

  if (SHOW_COMING_SOON) {
    return (
      <div className="sd-shell">
        <Navbar />
        <main className="sd-main">
          <ComingSoonCard
            eyebrow="AI MATCHMAKING & DISCOVERY"
            title="Find Teammates"
            description="Teammate discovery is scheduled for a future release. Your existing discovery logic is preserved for when it is ready."
          />
        </main>
        <Footer />
      </div>
    );
  }

  const handleSendInvite = async (payload) => {
    if (!activeUser?.uid) return;
    await sendTeamInvite({
      ...payload,
      fromUid: activeUser.uid,
      fromName: activeUser.displayName || 'Student',
      toUid: inviteTarget?.uid || inviteTarget?.id || '',
      toName: inviteTarget?.fullName || inviteTarget?.name || payload.toName,
    });
    setFeedbackBanner(
      `Team invitation sent to ${inviteTarget?.fullName || inviteTarget?.name || 'teammate'}.`
    );
    setTimeout(() => setFeedbackBanner(''), 4000);
  };

  const getInitials = (name) => {
    if (!name) return 'ST';
    return name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const filterTabs = [
    { id: 'all', label: 'All Students', count: peers.length },
    {
      id: 'matched',
      label: 'Shared Skills',
      count: enrichedPeers.filter((p) => p.sharedSkills.length > 0).length,
    },
    { id: 'ai', label: 'AI & Data' },
    { id: 'web', label: 'Web Dev' },
    { id: 'design', label: 'UI/UX Design' },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="AI MATCHMAKING & DISCOVERY"
          currentPage="Find Teammates"
          title="Discover Student Collaborators"
          description="Browse verified university peers by technical stack, academic program, and shared project interests."
        />

        {feedbackBanner && (
          <div
            role="status"
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#047857',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {feedbackBanner}
          </div>
        )}

        <SubPageFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search by student name, university, degree, or skill (e.g., React, Python)..."
          tabs={filterTabs}
          activeTab={domainFilter}
          onTabChange={setDomainFilter}
          sortOptions={[
            { value: 'match', label: 'Best Skill Overlap' },
            { value: 'name', label: 'Name (A–Z)' },
          ]}
          sortValue={sortBy}
          onSortChange={setSortBy}
        />

        {loading ? (
          <SubPageGridSkeleton count={6} />
        ) : filteredPeers.length === 0 ? (
          <SubPageEmptyState
            title={
              peers.length === 0
                ? 'No discoverable student profiles found yet'
                : 'No teammates match your search'
            }
            description={
              peers.length === 0
                ? 'Students with public or university-peer profiles will appear here once they complete onboarding.'
                : 'Try searching for a broader skill tag or resetting your domain filter.'
            }
            primaryAction={
              peers.length === 0
                ? { label: 'Privacy & Discovery Settings', to: '/student/settings' }
                : {
                    label: 'Reset Filters',
                    onClick: () => {
                      setSearchQuery('');
                      setDomainFilter('all');
                    },
                  }
            }
            secondaryAction={{ label: 'View My Teams', to: '/student/teams' }}
          />
        ) : (
          <section
            aria-label="Student directory"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '18px',
            }}
          >
            {filteredPeers.map((peer) => {
              const name = peer.fullName || peer.name || 'University Student';
              const skills = Array.isArray(peer.skills) ? peer.skills : [];

              return (
                <article
                  key={peer.id || peer.uid}
                  className="sd-card sd-card-hover"
                  style={{
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '13px', marginBottom: '12px' }}>
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '13px',
                          background: 'linear-gradient(135deg, var(--blue), var(--blue-dark))',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '15px',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(name)}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: '15.5px',
                            fontWeight: 700,
                            color: 'var(--black)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {name}
                        </h2>
                        <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--gray)' }}>
                          {peer.degree || 'Student'} • {peer.university || 'University'}
                        </p>
                      </div>
                    </div>

                    {peer.sharedSkills.length > 0 && (
                      <div style={{ marginBottom: '10px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: '#ECFDF5',
                            color: '#047857',
                            border: '1px solid #A7F3D0',
                          }}
                        >
                          {peer.sharedSkills.length} Shared Skill{peer.sharedSkills.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    )}

                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: 'var(--gray)',
                        lineHeight: 1.6,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {peer.bio || 'Looking to collaborate on campus hackathons and software builds.'}
                    </p>

                    {skills.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
                        {skills.slice(0, 6).map((skill) => {
                          const isShared = peer.sharedSkills.includes(skill);
                          return (
                            <span
                              key={skill}
                              style={{
                                padding: '3px 9px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 600,
                                backgroundColor: isShared ? 'var(--blue-light)' : 'var(--off-white)',
                                color: isShared ? 'var(--blue-dark)' : 'var(--dark-gray)',
                                border: `1px solid ${isShared ? 'var(--blue-border)' : 'var(--border)'}`,
                              }}
                            >
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      paddingTop: '14px',
                      borderTop: '1px solid #F1F5F9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    {peer.links?.github ? (
                      <a
                        href={peer.links.github}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '12px', fontWeight: 700, color: 'var(--blue)' }}
                      >
                        GitHub ↗
                      </a>
                    ) : peer.graduationYear ? (
                      <span style={{ fontSize: '11.5px', color: 'var(--light-gray)' }}>
                        Class of {peer.graduationYear}
                      </span>
                    ) : (
                      <span style={{ fontSize: '11.5px', color: 'var(--light-gray)' }}>
                        Verified Peer
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setInviteTarget(peer)}
                      className="sd-focusable"
                      style={{
                        padding: '8px 15px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor: 'var(--blue)',
                        color: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Invite to Team
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <InviteMemberModal
        key={inviteTarget ? `discovery-${inviteTarget.uid || inviteTarget.id}` : 'discovery-closed'}
        isOpen={Boolean(inviteTarget)}
        recipient={inviteTarget}
        onClose={() => setInviteTarget(null)}
        onSubmit={handleSendInvite}
      />

      <Footer />
    </div>
  );
}