import { useState, useEffect, useMemo } from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { getStudentFirestoreDoc } from '../../../services/studentService';
import {
  getOpportunitiesFeed,
  getOpportunityApplicationUrl,
  getSavedOpportunityIds,
  toggleSaveOpportunity,
} from '../../../services/eventService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import OpportunityCard from '../components/OpportunityCard';

export default function OpportunityFeed() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [opportunities, setOpportunities] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackBanner, setFeedbackBanner] = useState('');
  const [feedbackIsError, setFeedbackIsError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [onlyMatched, setOnlyMatched] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');

  useEffect(() => {
    let mounted = true;
    async function loadFeed() {
      try {
        setLoading(true);
        const [feed, saved, profile] = await Promise.all([
          getOpportunitiesFeed(),
          activeUser?.uid ? getSavedOpportunityIds(activeUser.uid) : Promise.resolve([]),
          activeUser?.uid ? getStudentFirestoreDoc(activeUser.uid) : Promise.resolve(null),
        ]);
        if (!mounted) return;
        setOpportunities(feed);
        setSavedIds(saved);
        setStudentSkills(
          Array.isArray(profile?.skills) ? profile.skills.map((s) => s.toLowerCase()) : []
        );
      } catch (err) {
        console.error('Failed to load opportunity feed:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadFeed();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const handleToggleSave = async (opp) => {
    if (!activeUser?.uid) return;
    const currentlySaved = savedIds.includes(opp.id);
    const nextState = await toggleSaveOpportunity(activeUser.uid, opp, currentlySaved);
    setSavedIds((prev) =>
      nextState ? [...new Set([...prev, opp.id])] : prev.filter((id) => id !== opp.id)
    );
  };

  const handleApply = async (opp) => {
    setFeedbackBanner('');
    setFeedbackIsError(false);
    try {
      const applicationUrl = await getOpportunityApplicationUrl(opp.id);
      if (!applicationUrl) throw new Error('This opportunity has no application link.');
      setFeedbackIsError(false);
      window.location.assign(applicationUrl);
    } catch (error) {
      setFeedbackIsError(true);
      setFeedbackBanner(
        error.response?.data?.error || error.message || 'Unable to open the application link.'
      );
    }
  };

  const enrichedOpportunities = useMemo(() => {
    return opportunities.map((opp) => {
      const reqSkills = Array.isArray(opp.requiredSkills)
        ? opp.requiredSkills
        : Array.isArray(opp.skills) ? opp.skills : [];
      const matchedSkills = reqSkills
        .map((s) => s.toLowerCase())
        .filter((s) => studentSkills.includes(s));
      return { ...opp, matchedSkills };
    });
  }, [opportunities, studentSkills]);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedOpportunities
      .filter((opp) => {
        if (categoryFilter === 'saved' && !savedIds.includes(opp.id)) return false;
        if (
          categoryFilter !== 'all' &&
          categoryFilter !== 'saved' &&
          (opp.category || '').toLowerCase() !== categoryFilter
        ) {
          return false;
        }
        if (onlyMatched && opp.matchedSkills.length === 0) return false;
        if (!q) return true;

        return (
          (opp.title || '').toLowerCase().includes(q) ||
          (opp.organization || opp.orgName || '').toLowerCase().includes(q) ||
          (opp.description || '').toLowerCase().includes(q) ||
          (Array.isArray(opp.requiredSkills) ? opp.requiredSkills : opp.skills || [])
            .some((skill) => skill.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recommended') return b.matchedSkills.length - a.matchedSkills.length;
        if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });
  }, [enrichedOpportunities, categoryFilter, savedIds, onlyMatched, searchQuery, sortBy]);

  const filterTabs = [
    { id: 'all', label: 'All Opportunities', count: opportunities.length },
    { id: 'saved', label: 'Saved', count: savedIds.length },
    {
      id: 'hackathon',
      label: 'Hackathons',
      count: opportunities.filter((o) => (o.category || '').toLowerCase() === 'hackathon').length,
    },
    {
      id: 'competition',
      label: 'Competitions',
      count: opportunities.filter((o) => (o.category || '').toLowerCase() === 'competition').length,
    },
    {
      id: 'project',
      label: 'Open Projects',
      count: opportunities.filter((o) => (o.category || '').toLowerCase() === 'project').length,
    },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="DISCOVERY FEED"
          currentPage="Opportunities"
          title="Student Opportunities & Events"
          description="Explore verified hackathons, campus society roles, competitions, and open student builds matched to your skills."
          actions={
            <button
              type="button"
              onClick={() => setOnlyMatched((prev) => !prev)}
              className="sd-focusable"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                border: `1px solid ${onlyMatched ? 'var(--blue)' : 'var(--border)'}`,
                backgroundColor: onlyMatched ? 'var(--blue-light)' : 'var(--white)',
                color: onlyMatched ? 'var(--blue-dark)' : 'var(--dark-gray)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {onlyMatched ? '✓ Showing Skill Matches' : 'Filter by My Skills'}
            </button>
          }
        />

        {feedbackBanner && (
          <div
            role={feedbackIsError ? 'alert' : 'status'}
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: feedbackIsError ? '#FEF2F2' : '#ECFDF5',
              border: `1px solid ${feedbackIsError ? '#FECACA' : '#A7F3D0'}`,
              color: feedbackIsError ? '#B91C1C' : '#047857',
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
          searchPlaceholder="Search hackathons, organizations, or required skills..."
          tabs={filterTabs}
          activeTab={categoryFilter}
          onTabChange={setCategoryFilter}
          sortOptions={[
            { value: 'recommended', label: 'Best Skill Match' },
            { value: 'title', label: 'Title (A–Z)' },
          ]}
          sortValue={sortBy}
          onSortChange={setSortBy}
        />

        {loading ? (
          <SubPageGridSkeleton count={6} />
        ) : filteredOpportunities.length === 0 ? (
          <SubPageEmptyState
            title={
              opportunities.length === 0
                ? 'No published opportunities yet'
                : 'No opportunities match your filters'
            }
            description={
              opportunities.length === 0
                ? 'Verified university societies and organizations have not posted active openings yet. Check back soon or start your own project team.'
                : 'Try clearing your search query, turning off the skill-match filter, or viewing all categories.'
            }
            primaryAction={
              opportunities.length === 0
                ? { label: 'Create a Project Post', to: '/student/projects' }
                : {
                    label: 'Clear All Filters',
                    onClick: () => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setOnlyMatched(false);
                    },
                  }
            }
            secondaryAction={{ label: 'Back to Dashboard', to: '/student-dashboard' }}
          />
        ) : (
          <section
            aria-label="Opportunities list"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '18px',
            }}
          >
            {filteredOpportunities.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                isSaved={savedIds.includes(opp.id)}
                matchedSkills={opp.matchedSkills}
                onToggleSave={handleToggleSave}
                onApply={handleApply}
              />
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}