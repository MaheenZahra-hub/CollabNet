import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { getStudentFirestoreDoc } from '../../../services/studentService';
import {
  getOpportunitiesFeed,
  getOpportunityApplicationUrl,
} from '../../../services/eventService';
import { fetchVerifiedOpportunities } from '../../../services/opportunityService';
import { fetchOpportunityRecommendations } from '../../../services/aiService';
import {
  fetchTrackedOpportunities,
  saveOpportunityForStudent,
  unsaveOpportunityForStudent,
  updateTrackedApplicationStatus,
} from '../../../services/savedOpportunityService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import OpportunityCard from '../components/OpportunityCard';

const PAGE_SIZE = 9;

// Set to false once real Firestore opportunities are published for testing
const ENABLE_LOCAL_TEST_MOCKS = false;

const LOCAL_MOCK_OPPORTUNITIES = [
  {
    id: 'mock-opp-1',
    title: 'Full-Stack Web Engineering Internship',
    organization: 'CivicTech Lahore',
    category: 'internship',
    description:
      'Build responsive React interfaces and Node.js/Express REST APIs for student collaboration tools.',
    eligibility: 'BSCS / Software Engineering students',
    skills: ['React', 'JavaScript', 'Node.js', 'Tailwind CSS'],
    location: 'Lahore / Hybrid',
    isRemote: false,
    deadline: '2027-02-20T23:59:59.000Z',
    applicationUrl: 'https://example.org/apply/fullstack-intern',
    source: {
      sourceType: 'verified_org',
      sourceName: 'CivicTech Lahore',
      sourceUrl: 'https://example.org/fullstack-intern',
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
  },
  {
    id: 'mock-opp-2',
    title: 'Applied AI & ML Student Fellowship',
    organization: 'Kinnaird Computing Lab',
    category: 'fellowship',
    description:
      'Collaborate on Python data pipelines, evaluation harnesses, and applied LLM workflows.',
    eligibility: 'Undergraduate CS & AI students',
    skills: ['Python', 'Machine Learning', 'Git'],
    location: 'Remote',
    isRemote: true,
    deadline: '2027-03-05T23:59:59.000Z',
    applicationUrl: 'https://example.org/apply/ai-fellowship',
    source: {
      sourceType: 'verified_org',
      sourceName: 'Kinnaird Computing Lab',
      sourceUrl: 'https://example.org/ai-fellowship',
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
  },
  {
    id: 'mock-opp-3',
    title: 'UI/UX Product Design Challenge',
    organization: 'DesignSystems Collective',
    category: 'hackathon',
    description:
      'Design accessible mobile and web workflows, wireframes, and interactive prototypes.',
    eligibility: 'Open to all university students',
    skills: ['Figma', 'UI/UX', 'Prototyping'],
    location: 'Online',
    isRemote: true,
    deadline: '2027-01-28T23:59:59.000Z',
    applicationUrl: 'https://example.org/apply/uiux-challenge',
    source: {
      sourceType: 'curated_feed',
      sourceName: 'DesignSystems Collective',
      sourceUrl: 'https://example.org/uiux-challenge',
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
  },
];

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'internship', label: 'Internships' },
  { value: 'fellowship', label: 'Fellowships' },
  { value: 'scholarship', label: 'Scholarships' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'competition', label: 'Competitions' },
  { value: 'research', label: 'Research' },
  { value: 'project', label: 'Open Projects' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'job', label: 'Jobs' },
];

function isRecordExpired(opp) {
  if (typeof opp?.isExpired === 'boolean') return opp.isExpired;
  const rawDeadline = opp?.applicationDeadline || opp?.deadline;
  if (!rawDeadline) return false;
  const dateObj =
    typeof rawDeadline?.toDate === 'function' ? rawDeadline.toDate() : new Date(rawDeadline);
  return !Number.isNaN(dateObj.getTime()) && dateObj.getTime() < Date.now();
}

function getDeadlineTimestamp(opp) {
  const rawDeadline = opp?.applicationDeadline || opp?.deadline;
  if (!rawDeadline) return Number.POSITIVE_INFINITY;
  const dateObj =
    typeof rawDeadline?.toDate === 'function' ? rawDeadline.toDate() : new Date(rawDeadline);
  return Number.isNaN(dateObj.getTime()) ? Number.POSITIVE_INFINITY : dateObj.getTime();
}

function isRecordVerifiedAndPublished(opp) {
  if (opp?.verificationStatus && opp.verificationStatus !== 'verified') return false;
  if (opp?.publicationStatus && opp.publicationStatus !== 'published') return false;
  return true;
}

function getSafeExternalUrl(opp) {
  const candidate =
    opp?.applicationUrl || opp?.applyUrl || opp?.externalUrl || opp?.source?.sourceUrl;
  if (!candidate || typeof candidate !== 'string') return null;
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function OpportunityFeed() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [opportunities, setOpportunities] = useState([]);
  const [aiRecommendationsById, setAiRecommendationsById] = useState({});
  const [savedIds, setSavedIds] = useState([]);
  const [appliedIds, setAppliedIds] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');
  const [feedbackIsError, setFeedbackIsError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'saved'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [deadlineBefore, setDeadlineBefore] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(false);
  const [includeExpired, setIncludeExpired] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const loadFeed = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [apiResult, legacyResult, trackedEntries, profile, aiResult] =
        await Promise.allSettled([
          fetchVerifiedOpportunities({ includeExpired: true }),
          getOpportunitiesFeed(),
          activeUser?.uid
            ? fetchTrackedOpportunities('All')
            : Promise.resolve([]),
          activeUser?.uid ? getStudentFirestoreDoc(activeUser.uid) : Promise.resolve(null),
          activeUser?.uid ? fetchOpportunityRecommendations({ limit: 20 }) : Promise.resolve(null),
        ]);

      const apiOpps =
        apiResult.status === 'fulfilled' && Array.isArray(apiResult.value) ? apiResult.value : [];
      const legacyFeed =
        legacyResult.status === 'fulfilled' && Array.isArray(legacyResult.value)
          ? legacyResult.value
          : [];

      if (apiResult.status === 'rejected' && legacyResult.status === 'rejected') {
        throw apiResult.reason || new Error('Unable to load opportunities right now.');
      }

      const combined = [...apiOpps, ...legacyFeed].filter(isRecordVerifiedAndPublished);
      const deduped = [];
      const seenIds = new Set();

      for (const item of combined) {
        if (item?.id && !seenIds.has(item.id)) {
          seenIds.add(item.id);
          deduped.push({
            ...item,
            isExpired: isRecordExpired(item),
          });
        }
      }

      const finalItems =
        deduped.length === 0 && ENABLE_LOCAL_TEST_MOCKS
          ? LOCAL_MOCK_OPPORTUNITIES.map((item) => ({
              ...item,
              isExpired: isRecordExpired(item),
            }))
          : deduped;

      const recMap = {};
      const aiPayload = aiResult.status === 'fulfilled' ? aiResult.value : null;
      const aiList = Array.isArray(aiPayload?.recommendations)
        ? aiPayload.recommendations
        : Array.isArray(aiPayload)
        ? aiPayload
        : [];
      for (const rec of aiList) {
        const recId = rec?.opportunityId ?? rec?.id;
        if (recId !== undefined && recId !== null) {
          recMap[String(recId)] = rec;
        }
      }

      const trackedList =
        trackedEntries.status === 'fulfilled' && Array.isArray(trackedEntries.value)
          ? trackedEntries.value
          : [];

      setOpportunities(finalItems);
      setAiRecommendationsById(recMap);
      setSavedIds(
        trackedList.map((entry) => entry?.opportunityId).filter(Boolean)
      );
      setAppliedIds(
        trackedList
          .filter((entry) => entry?.status === 'Applied')
          .map((entry) => entry?.opportunityId)
          .filter(Boolean)
      );

      const profileData = profile.status === 'fulfilled' ? profile.value : null;
      setStudentSkills(
        Array.isArray(profileData?.skills)
          ? profileData.skills.map((s) => String(s).toLowerCase())
          : []
      );
    } catch (err) {
      console.error('Failed to load opportunity feed:', err);
      setError(err?.message || 'Failed to load opportunities. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [activeUser?.uid]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      await loadFeed();
    })();
    return () => {
      mounted = false;
    };
  }, [loadFeed]);

  // Reset pagination when active filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    searchQuery,
    viewTab,
    categoryFilter,
    remoteOnly,
    deadlineBefore,
    onlyMatched,
    includeExpired,
    sortBy,
  ]);

  const handleToggleSave = async (opp) => {
    if (!activeUser?.uid || !opp?.id) return;
    setFeedbackBanner('');
    setFeedbackIsError(false);

    try {
      const currentlySaved = savedIds.includes(opp.id);
      if (currentlySaved) {
        await unsaveOpportunityForStudent(opp.id);
        setSavedIds((prev) => prev.filter((id) => id !== opp.id));
        setFeedbackBanner('Removed from Saved Opportunities.');
      } else {
        await saveOpportunityForStudent(opp.id, opp);
        setSavedIds((prev) => [...new Set([...prev, opp.id])]);
        setFeedbackBanner('Saved to Saved Opportunities.');
      }
    } catch (err) {
      console.error('Failed to update saved opportunity:', err);
      setFeedbackIsError(true);
      setFeedbackBanner(
        err?.response?.data?.error || 'Could not update saved state. Please try again.'
      );
      setTimeout(() => {
        setFeedbackBanner('');
        setFeedbackIsError(false);
      }, 3500);
    }
  };

  const handleApply = async (opp) => {
    if (isRecordExpired(opp)) return;
    setFeedbackBanner('');
    setFeedbackIsError(false);

    try {
      let targetUrl = null;
      if (typeof getOpportunityApplicationUrl === 'function' && opp?.id) {
        try {
          targetUrl = await getOpportunityApplicationUrl(opp.id);
        } catch {
          targetUrl = null;
        }
      }
      if (!targetUrl) {
        targetUrl = getSafeExternalUrl(opp);
      }
      if (!targetUrl) {
        throw new Error('This opportunity has no application link.');
      }

      if (activeUser?.uid && opp?.id) {
        try {
          if (!savedIds.includes(opp.id)) {
            await saveOpportunityForStudent(opp.id, opp);
            setSavedIds((prev) => [...new Set([...prev, opp.id])]);
          }
          await updateTrackedApplicationStatus(opp.id, 'Applied');
        } catch {
          // Non-blocking if external link opens
        }
      }

      setAppliedIds((prev) => [...new Set([...prev, opp.id])]);
      setFeedbackIsError(false);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedbackIsError(true);
      setFeedbackBanner(
        err?.response?.data?.error || err?.message || 'Unable to open the application link.'
      );
    }
  };

  const visiblePool = useMemo(() => {
    return includeExpired ? opportunities : opportunities.filter((opp) => !opp.isExpired);
  }, [opportunities, includeExpired]);

  const availableOpportunityIds = useMemo(() => {
    return new Set(visiblePool.map((opp) => String(opp.id)));
  }, [visiblePool]);

  const visibleSavedCount = useMemo(() => {
    return savedIds.filter((id) => availableOpportunityIds.has(String(id))).length;
  }, [savedIds, availableOpportunityIds]);

  const enrichedOpportunities = useMemo(() => {
    return visiblePool.map((opp) => {
      const reqSkills =
        Array.isArray(opp.requiredSkills) && opp.requiredSkills.length > 0
          ? opp.requiredSkills
          : Array.isArray(opp.skills)
          ? opp.skills
          : [];
      const fallbackMatched = reqSkills
        .map((s) => String(s).toLowerCase())
        .filter((s) => studentSkills.includes(s));

      const aiRec = aiRecommendationsById[String(opp.id)] || null;
      const aiMatched = Array.isArray(aiRec?.matchedSkills)
        ? aiRec.matchedSkills.map((s) => String(s).toLowerCase())
        : [];
      const matchedSkills = aiMatched.length > 0 ? aiMatched : fallbackMatched;

      return {
        ...opp,
        skills: reqSkills,
        matchedSkills,
        aiFitScore: typeof aiRec?.fitScore === 'number' ? aiRec.fitScore : null,
        aiMatchedSkills: Array.isArray(aiRec?.matchedSkills) ? aiRec.matchedSkills : [],
        aiSkillGaps: Array.isArray(aiRec?.skillGaps) ? aiRec.skillGaps : [],
        aiExplanation: typeof aiRec?.explanation === 'string' ? aiRec.explanation : '',
      };
    });
  }, [visiblePool, studentSkills, aiRecommendationsById]);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cutoffMs = deadlineBefore
      ? new Date(`${deadlineBefore}T23:59:59.999`).getTime()
      : null;

    return enrichedOpportunities
      .filter((opp) => {
        if (viewTab === 'saved' && !savedIds.includes(opp.id)) return false;
        if (
          categoryFilter !== 'all' &&
          (opp.category || opp.opportunityType || '').toLowerCase() !== categoryFilter
        ) {
          return false;
        }
        if (remoteOnly && !opp.isRemote) return false;
        if (cutoffMs !== null && !Number.isNaN(cutoffMs)) {
          const oppDeadlineMs = getDeadlineTimestamp(opp);
          if (!Number.isFinite(oppDeadlineMs) || oppDeadlineMs > cutoffMs) {
            return false;
          }
        }
        if (onlyMatched && opp.matchedSkills.length === 0) return false;
        if (!q) return true;

        const skillPool =
          Array.isArray(opp.requiredSkills) && opp.requiredSkills.length > 0
            ? opp.requiredSkills
            : opp.skills || [];

        return (
          (opp.title || '').toLowerCase().includes(q) ||
          (opp.organization || opp.organizationName || opp.orgName || '').toLowerCase().includes(q) ||
          (opp.description || '').toLowerCase().includes(q) ||
          (opp.eligibility || '').toLowerCase().includes(q) ||
          (opp.location || '').toLowerCase().includes(q) ||
          (opp.source?.sourceName || '').toLowerCase().includes(q) ||
          skillPool.some((skill) => String(skill).toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recommended') {
          const scoreA = a.aiFitScore ?? a.matchedSkills.length * 20;
          const scoreB = b.aiFitScore ?? b.matchedSkills.length * 20;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return b.matchedSkills.length - a.matchedSkills.length;
        }
        if (sortBy === 'deadline') return getDeadlineTimestamp(a) - getDeadlineTimestamp(b);
        if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });
  }, [
    enrichedOpportunities,
    viewTab,
    categoryFilter,
    remoteOnly,
    deadlineBefore,
    savedIds,
    onlyMatched,
    searchQuery,
    sortBy,
  ]);

  const paginatedOpportunities = useMemo(() => {
    return filteredOpportunities.slice(0, visibleCount);
  }, [filteredOpportunities, visibleCount]);

  const filterTabs = [
    { id: 'all', label: 'All Opportunities', count: visiblePool.length },
    { id: 'saved', label: 'Saved', count: visibleSavedCount },
  ];

  const resetAllFilters = () => {
    setSearchQuery('');
    setViewTab('all');
    setCategoryFilter('all');
    setRemoteOnly(false);
    setDeadlineBefore('');
    setOnlyMatched(false);
    setIncludeExpired(false);
    setSortBy('recommended');
    setVisibleCount(PAGE_SIZE);
  };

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
              <Link
                to="/student/saved-opportunities"
                className="sd-focusable"
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--blue-border)',
                  backgroundColor: 'var(--blue-light)',
                  color: 'var(--blue-dark)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Saved & Tracked ({savedIds.length})
              </Link>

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

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--white)',
                  color: 'var(--dark-gray)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                <span>Deadline by:</span>
                <input
                  type="date"
                  aria-label="Filter by deadline on or before date"
                  value={deadlineBefore}
                  onChange={(e) => setDeadlineBefore(e.target.value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--dark-gray)',
                    fontSize: '12px',
                    fontFamily: 'inherit',
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setRemoteOnly((prev) => !prev)}
                className="sd-focusable"
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: `1px solid ${remoteOnly ? 'var(--blue)' : 'var(--border)'}`,
                  backgroundColor: remoteOnly ? 'var(--blue-light)' : 'var(--white)',
                  color: remoteOnly ? 'var(--blue-dark)' : 'var(--dark-gray)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {remoteOnly ? '✓ Remote Only' : 'Remote Only'}
              </button>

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

              <button
                type="button"
                onClick={() => setIncludeExpired((prev) => !prev)}
                className="sd-focusable"
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: `1px solid ${includeExpired ? '#FCA5A5' : 'var(--border)'}`,
                  backgroundColor: includeExpired ? '#FEF2F2' : 'var(--white)',
                  color: includeExpired ? '#B91C1C' : 'var(--dark-gray)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {includeExpired ? '✓ Including Expired' : 'Show Expired'}
              </button>
            </div>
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
          searchPlaceholder="Search internships, fellowships, organizations, eligibility, location, or skills..."
          tabs={filterTabs}
          activeTab={viewTab}
          onTabChange={setViewTab}
          sortOptions={[
            { value: 'recommended', label: 'Best Skill Match' },
            { value: 'deadline', label: 'Soonest Deadline' },
            { value: 'title', label: 'Title (A–Z)' },
          ]}
          sortValue={sortBy}
          onSortChange={setSortBy}
        />

        {loading ? (
          <SubPageGridSkeleton count={6} />
        ) : error ? (
          <div
            role="alert"
            className="sd-card"
            style={{
              padding: '32px 24px',
              textAlign: 'center',
              borderColor: '#FECACA',
              backgroundColor: '#FEF2F2',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#991B1B' }}>
              Unable to load opportunities
            </h2>
            <p
              style={{
                margin: '8px auto 18px auto',
                fontSize: '13px',
                color: '#7F1D1D',
                maxWidth: '460px',
              }}
            >
              {error}
            </p>
            <button
              type="button"
              onClick={loadFeed}
              className="sd-focusable"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#B91C1C',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry Loading
            </button>
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <SubPageEmptyState
            title={
              visiblePool.length === 0
                ? 'No opportunities available right now'
                : 'No opportunities match your filters'
            }
            description={
              visiblePool.length === 0
                ? 'Verified university societies and approved organizations have not posted active openings yet. Check back soon or start your own project team.'
                : 'Try clearing your search query, resetting the category dropdown, or turning off active filters.'
            }
            primaryAction={
              visiblePool.length === 0
                ? { label: 'Create a Project Post', to: '/student/projects' }
                : {
                    label: 'Clear All Filters',
                    onClick: resetAllFilters,
                  }
            }
            secondaryAction={{ label: 'Back to Dashboard', to: '/student-dashboard' }}
          />
        ) : (
          <>
            <section
              aria-label="Opportunities list"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '18px',
              }}
            >
              {paginatedOpportunities.map((opp) => (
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

            {/* Pagination Controls */}
            <div
              style={{
                marginTop: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '12.5px', color: 'var(--gray)', fontWeight: 600 }}>
                Showing {paginatedOpportunities.length} of {filteredOpportunities.length} opportunit
                {filteredOpportunities.length === 1 ? 'y' : 'ies'}
              </span>

              <div style={{ display: 'flex', gap: '10px' }}>
                {visibleCount < filteredOpportunities.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="sd-focusable"
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--white)',
                      color: 'var(--dark-gray)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Load More Opportunities
                  </button>
                )}
                {visibleCount > PAGE_SIZE && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(PAGE_SIZE)}
                    className="sd-focusable"
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--off-white)',
                      color: 'var(--gray)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Show Less
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}


