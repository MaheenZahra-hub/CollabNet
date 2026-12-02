import { useState, useEffect, useMemo } from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { getStudentFirestoreDoc } from '../../../services/studentService';
import {
  getOpportunitiesFeed,
  getSavedOpportunityIds,
  toggleSaveOpportunity,
} from '../../../services/eventService';
import { fetchVerifiedOpportunities } from '../../../services/opportunityService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import OpportunityCard from '../components/OpportunityCard';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'internship', label: 'Internships' },
  { value: 'fellowship', label: 'Fellowships' },
  { value: 'scholarship', label: 'Scholarships' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'competition', label: 'Competitions' },
  { value: 'project', label: 'Open Projects' },
];

function isRecordExpired(opp) {
  if (typeof opp?.isExpired === 'boolean') return opp.isExpired;
  if (!opp?.deadline) return false;
  const target = Date.parse(opp.deadline);
  return !Number.isNaN(target) && target < Date.now();
}

function isRecordVerifiedAndPublished(opp) {
  if (opp?.verificationStatus && opp.verificationStatus !== 'verified') return false;
  if (opp?.publicationStatus && opp.publicationStatus !== 'published') return false;
  return true;
}

export default function OpportunityFeed() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [opportunities, setOpportunities] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [appliedIds, setAppliedIds] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'saved'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [onlyMatched, setOnlyMatched] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');

  useEffect(() => {
    let mounted = true;
    async function loadFeed() {
      try {
        setLoading(true);
        const [apiOpps, legacyFeed, saved, profile] = await Promise.all([
          fetchVerifiedOpportunities().catch(() => []),
          getOpportunitiesFeed().catch(() => []),
          activeUser?.uid ? getSavedOpportunityIds(activeUser.uid) : Promise.resolve([]),
          activeUser?.uid ? getStudentFirestoreDoc(activeUser.uid) : Promise.resolve(null),
        ]);
        if (!mounted) return;

        const combined = [...apiOpps, ...legacyFeed].filter(
          (item) => isRecordVerifiedAndPublished(item) && !isRecordExpired(item)
        );
        const deduped = [];
        const seenIds = new Set();
        for (const item of combined) {
          if (item?.id && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            deduped.push(item);
          }
        }

        setOpportunities(deduped);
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

  const handleApply = (opp) => {
    setAppliedIds((prev) => [...new Set([...prev, opp.id])]);
    if (opp.applicationUrl && /^https:\/\//i.test(opp.applicationUrl)) {
      window.open(opp.applicationUrl, '_blank', 'noopener,noreferrer');
    }
    setFeedbackBanner(`Interest recorded for "${opp.title}".`);
    setTimeout(() => setFeedbackBanner(''), 4000);
  };

  const enrichedOpportunities = useMemo(() => {
    return opportunities.map((opp) => {
      const reqSkills = Array.isArray(opp.skills)
        ? opp.skills
        : Array.isArray(opp.requiredSkills)
        ? opp.requiredSkills
        : [];
      const matchedSkills = reqSkills
        .map((s) => s.toLowerCase())
        .filter((s) => studentSkills.includes(s));
      return { ...opp, skills: reqSkills, matchedSkills };
    });
  }, [opportunities, studentSkills]);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedOpportunities
      .filter((opp) => {
        if (viewTab === 'saved' && !savedIds.includes(opp.id)) return false;
        if (
          categoryFilter !== 'all' &&
          (opp.category || opp.opportunityType || '').toLowerCase() !== categoryFilter
        ) {
          return false;
        }
        if (onlyMatched && opp.matchedSkills.length === 0) return false;
        if (!q) return true;

        return (
          (opp.title || '').toLowerCase().includes(q) ||
          (opp.organization || opp.organizationName || opp.orgName || '').toLowerCase().includes(q) ||
          (opp.description || '').toLowerCase().includes(q) ||
          (opp.source?.sourceName || '').toLowerCase().includes(q) ||
          (opp.skills || []).some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recommended') return b.matchedSkills.length - a.matchedSkills.length;
        if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });
  }, [enrichedOpportunities, viewTab, categoryFilter, savedIds, onlyMatched, searchQuery, sortBy]);

  const filterTabs = [
    { id: 'all', label: 'All Opportunities', count: opportunities.length },
    { id: 'saved', label: 'Saved', count: savedIds.length },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="DISCOVERY FEED"
          currentPage="Opportunities"
          title="Student Opportunities & Events"
          description="Explore verified internships, fellowships, scholarships, hackathons, and open student builds matched to your skills."
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <select
                aria-label="Filter by opportunity category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="sd-focusable"
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--white)',
                  color: 'var(--dark-gray)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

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
            </div>
          }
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
          searchPlaceholder="Search internships, fellowships, organizations, sources, or skills..."
          tabs={filterTabs}
          activeTab={viewTab}
          onTabChange={setViewTab}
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
                ? 'Verified university societies and approved organizations have not posted active openings yet. Check back soon or start your own project team.'
                : 'Try clearing your search query, resetting the category dropdown, or turning off the skill-match filter.'
            }
            primaryAction={
              opportunities.length === 0
                ? { label: 'Create a Project Post', to: '/student/projects' }
                : {
                    label: 'Clear All Filters',
                    onClick: () => {
                      setSearchQuery('');
                      setViewTab('all');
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
                isApplied={appliedIds.includes(opp.id)}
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