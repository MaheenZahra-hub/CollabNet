import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import ComingSoonCard from '../../../components/ui/ComingSoonCard';
import { useAuth } from '../../../context/authContext';
import {
  getStudentTeams,
  getTeamInvites,
  sendTeamInvite,
  respondToTeamInvite,
  saveTeamCharter,
} from '../../../services/teamService';
import { getDiscoverableStudents } from '../../../services/studentService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import MatchCard from '../components/MatchCard';
import InviteMemberModal from '../components/InviteMemberModal';
import TeamCharterModal from '../components/TeamCharterModal';

const SHOW_COMING_SOON = true;

export default function MyTeams() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [teams, setTeams] = useState([]);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const [outgoingInvites, setOutgoingInvites] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'incoming' | 'outgoing'
  const [searchQuery, setSearchQuery] = useState('');

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedTeamForInvite, setSelectedTeamForInvite] = useState('');
  const [inviteRecipients, setInviteRecipients] = useState([]);
  const [inviteRecipientsLoading, setInviteRecipientsLoading] = useState(false);
  const [inviteRecipientsError, setInviteRecipientsError] = useState('');
  const [charterTeam, setCharterTeam] = useState(null);

  useEffect(() => {
    if (SHOW_COMING_SOON) {
      setLoading(false);
      return;
    }

    let mounted = true;
    async function loadCollaborations() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const [teamList, invites] = await Promise.all([
          getStudentTeams(activeUser.uid),
          getTeamInvites(activeUser.uid),
        ]);
        if (!mounted) return;
        setTeams(teamList);
        setIncomingInvites(invites.incoming.filter((i) => i.status === 'pending'));
        setOutgoingInvites(invites.outgoing);
      } catch (err) {
        console.error('Failed to load teams and invites:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadCollaborations();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const currentItems = useMemo(() => {
    const source =
      activeTab === 'incoming'
        ? incomingInvites
        : activeTab === 'outgoing'
        ? outgoingInvites
        : teams;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;

    return source.filter((item) =>
      [item.teamName, item.name, item.fromName, item.toName, item.toEmail, item.role, item.description]
        .filter(Boolean)
        .some((val) => val.toLowerCase().includes(q))
    );
  }, [activeTab, teams, incomingInvites, outgoingInvites, searchQuery]);

  if (SHOW_COMING_SOON) {
    return (
      <div className="sd-shell">
        <Navbar />
        <main className="sd-main">
          <ComingSoonCard
            eyebrow="APPLICATIONS & COLLABORATION"
            title="Applications"
            description="This page is scheduled for a future enhancement. Your existing teams and invitation code is preserved for when it is ready."
          />
        </main>
        <Footer />
      </div>
    );
  }

  const handleSendInvite = async (payload) => {
    if (!activeUser?.uid) return;
    const created = await sendTeamInvite({
      ...payload,
      fromUid: activeUser.uid,
      fromName: activeUser.displayName || 'Student',
    });
    setOutgoingInvites((prev) => [created, ...prev]);
    setActiveTab('outgoing');
  };

  const handleOpenInviteModal = async (teamName = '') => {
    setSelectedTeamForInvite(teamName);
    setInviteModalOpen(true);
    setInviteRecipientsLoading(true);
    setInviteRecipientsError('');
    try {
      const students = await getDiscoverableStudents();
      setInviteRecipients(
        students.filter((student) => (student.uid || student.id) !== activeUser?.uid),
      );
    } catch (error) {
      console.error('Failed to load discoverable invitation recipients:', error);
      setInviteRecipients([]);
      setInviteRecipientsError('Could not load students to invite. Please try again.');
    } finally {
      setInviteRecipientsLoading(false);
    }
  };

  const handleRespond = async (invite, status) => {
    await respondToTeamInvite(invite.id, status);
    setIncomingInvites((prev) => prev.filter((item) => item.id !== invite.id));
  };

  const handleSaveCharter = async (teamId, charter) => {
    await saveTeamCharter(teamId, charter);
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, charter } : t)));
  };

  const tabs = [
    { id: 'teams', label: 'Active Teams', count: teams.length },
    { id: 'incoming', label: 'Incoming Invites', count: incomingInvites.length },
    { id: 'outgoing', label: 'Sent Invites', count: outgoingInvites.length },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="COLLABORATION HUB"
          currentPage="My Teams"
          title="My Teams & Match Requests"
          description="Coordinate with your active project teams, review incoming teammate invitations, and manage team charters."
          actions={
            <>
              <button
                type="button"
                onClick={() => handleOpenInviteModal()}
                className="sd-focusable"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--blue-border)',
                  backgroundColor: 'var(--blue-light)',
                  color: 'var(--blue-dark)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + Invite Teammate
              </button>
              <Link
                to="/student/discovery"
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--blue)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Find Teammates
              </Link>
            </>
          }
        />

        <SubPageFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search teams, roles, or teammates..."
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {loading ? (
          <SubPageGridSkeleton count={3} />
        ) : currentItems.length === 0 ? (
          <SubPageEmptyState
            title={
              activeTab === 'incoming'
                ? 'No pending incoming invites'
                : activeTab === 'outgoing'
                ? 'No sent invitations yet'
                : 'No active collaboration teams yet'
            }
            description={
              activeTab === 'incoming'
                ? 'When fellow students invite you to join their project team, their requests will appear here.'
                : 'Discover peers with complementary skills in AI Matchmaking or send a direct team invite.'
            }
            primaryAction={{ label: 'Discover Teammates', to: '/student/discovery' }}
            secondaryAction={{
              label: '+ Send Team Invite',
              onClick: () => handleOpenInviteModal(),
            }}
          />
        ) : (
          <section
            aria-label="Teams and invitations"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '18px',
            }}
          >
            {currentItems.map((item) => (
              <MatchCard
                key={item.id}
                item={item}
                variant={activeTab === 'teams' ? 'team' : activeTab}
                onAccept={(inv) => handleRespond(inv, 'accepted')}
                onDecline={(inv) => handleRespond(inv, 'declined')}
                onOpenCharter={(team) => setCharterTeam(team)}
                onInviteMember={(team) => {
                  handleOpenInviteModal(team.teamName || '');
                }}
              />
            ))}
          </section>
        )}
      </main>

      <InviteMemberModal
        key={inviteModalOpen ? `my-teams-${selectedTeamForInvite}` : 'my-teams-closed'}
        isOpen={inviteModalOpen}
        defaultTeamName={selectedTeamForInvite}
        recipients={inviteRecipients}
        recipientsLoading={inviteRecipientsLoading}
        recipientsError={inviteRecipientsError}
        onClose={() => setInviteModalOpen(false)}
        onSubmit={handleSendInvite}
      />

      <TeamCharterModal
        isOpen={Boolean(charterTeam)}
        team={charterTeam}
        onClose={() => setCharterTeam(null)}
        onSave={handleSaveCharter}
      />

      <Footer />
    </div>
  );
}