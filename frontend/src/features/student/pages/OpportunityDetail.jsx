import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import Spinner from '../../../components/ui/Spinner';
import SubPageHeader from '../components/SubPageHeader';
import SubPageEmptyState from '../components/SubPageEmptyState';
import { useAuth } from '../../../context/authContext';
import { getSavedOpportunityIds, toggleSaveOpportunity } from '../../../services/eventService';
import { fetchOpportunityById } from '../../../services/opportunityService';

function getSafeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function checkExpired(opp) {
  if (!opp) return false;
  if (typeof opp.isExpired === 'boolean') return opp.isExpired;
  if (!opp.deadline) return false;
  const parsed = Date.parse(opp.deadline);
  return !Number.isNaN(parsed) && parsed < Date.now();
}

function formatDateValue(value) {
  if (!value) return 'Not specified';
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return String(value);
  return new Date(parsed).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function OpportunityDetail() {
  const { id } = useParams();
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [opportunity, setOpportunity] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [oppData, savedIds] = await Promise.all([
        fetchOpportunityById(id),
        activeUser?.uid ? getSavedOpportunityIds(activeUser.uid).catch(() => []) : Promise.resolve([]),
      ]);

      setOpportunity(oppData || null);
      setIsSaved(Array.isArray(savedIds) ? savedIds.includes(id) : false);
    } catch (err) {
      console.error('Failed to load opportunity detail:', err);
      setError(err?.message || 'Unable to load opportunity details.');
    } finally {
      setLoading(false);
    }
  }, [id, activeUser?.uid]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleToggleSave = async () => {
    if (!activeUser?.uid || !opportunity) return;
    try {
      const nextState = await toggleSaveOpportunity(activeUser.uid, opportunity, isSaved);
      setIsSaved(Boolean(nextState));
    } catch (err) {
      console.error('Failed to toggle save:', err);
    }
  };

  const isExpired = checkExpired(opportunity);
  const title = opportunity?.title?.trim() || 'Untitled Opportunity';
  const provider =
    opportunity?.organization?.trim() ||
    opportunity?.organizationName?.trim() ||
    opportunity?.orgName?.trim() ||
    'Not specified';
  const category =
    opportunity?.category?.trim() || opportunity?.opportunityType?.trim() || 'General';
  const eligibilityText = Array.isArray(opportunity?.eligibility)
    ? opportunity.eligibility.filter(Boolean).join(', ') || 'Not specified'
    : opportunity?.eligibility?.trim() || 'Not specified';
  const deadlineText = formatDateValue(opportunity?.deadline);
  const locationText = opportunity?.isRemote
    ? `${opportunity?.location?.trim() || 'Remote'} (Remote)`
    : opportunity?.location?.trim() || 'Not specified';

  const skillsList =
    Array.isArray(opportunity?.skills) && opportunity.skills.length > 0
      ? opportunity.skills
      : Array.isArray(opportunity?.requiredSkills)
      ? opportunity.requiredSkills
      : [];

  const sourceObj = opportunity?.source && typeof opportunity.source === 'object' ? opportunity.source : null;
  const sourceName =
    sourceObj?.sourceName?.trim() ||
    (typeof opportunity?.source === 'string' && opportunity.source.trim()) ||
    'Not specified';
  const sourceType = sourceObj?.sourceType?.trim() || null;
  const safeSourceUrl = getSafeUrl(sourceObj?.sourceUrl || opportunity?.sourceUrl);
  const safeApplicationUrl = getSafeUrl(
    opportunity?.applicationUrl || opportunity?.applyUrl || opportunity?.externalUrl
  );

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="OPPORTUNITY DETAILS"
          currentPage={loading ? 'Loading...' : title}
          title={loading ? 'Loading Opportunity...' : title}
          description={provider !== 'Not specified' ? `Provided by ${provider}` : undefined}
          actions={
            <Link
              to="/student/opportunities"
              className="sd-focusable"
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--dark-gray)',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              ← Back to Opportunities
            </Link>
          }
        />

        {loading ? (
          <div className="sd-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <Spinner />
            <p style={{ marginTop: '12px', fontSize: '13px', color: 'var(--gray)' }}>
              Loading opportunity details...
            </p>
          </div>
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
              Error loading opportunity
            </h2>
            <p style={{ margin: '8px auto 18px auto', fontSize: '13px', color: '#7F1D1D', maxWidth: '460px' }}>
              {error}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={loadDetail}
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
                Retry
              </button>
              <Link
                to="/student/opportunities"
                className="sd-focusable"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid #FCA5A5',
                  backgroundColor: '#FFFFFF',
                  color: '#991B1B',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Return to Feed
              </Link>
            </div>
          </div>
        ) : !opportunity ? (
          <SubPageEmptyState
            title="Opportunity not found"
            description="This opportunity may have been removed, unpublished, or the link may be invalid."
            primaryAction={{ label: 'Browse Opportunities', to: '/student/opportunities' }}
            secondaryAction={{ label: 'Back to Dashboard', to: '/student-dashboard' }}
          />
        ) : (
          <article className="sd-card" style={{ padding: '26px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {/* Expired Warning Banner */}
            {isExpired && (
              <div
                role="status"
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#991B1B',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                Expired — The application deadline for this opportunity has passed.
              </div>
            )}

            {/* Badges & Provider */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="sd-badge sd-badge-blue">{category}</span>
                {opportunity.verificationStatus === 'verified' && !isExpired && (
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#EFF6FF',
                      color: '#1D4ED8',
                      border: '1px solid #BFDBFE',
                    }}
                  >
                    Verified
                  </span>
                )}
                {isExpired && (
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#FEF2F2',
                      color: '#B91C1C',
                      border: '1px solid #FECACA',
                    }}
                  >
                    Expired
                  </span>
                )}
              </div>

              {activeUser?.uid && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className="sd-focusable"
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: `1px solid ${isSaved ? 'var(--blue-border)' : 'var(--border)'}`,
                    backgroundColor: isSaved ? 'var(--blue-light)' : 'var(--white)',
                    color: isSaved ? 'var(--blue)' : 'var(--dark-gray)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isSaved ? 'Saved' : 'Save Opportunity'}
                </button>
              )}
            </div>

            {/* Key Metadata Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '14px',
                padding: '16px',
                borderRadius: '12px',
                backgroundColor: 'var(--off-white)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                  Provider / Organization
                </div>
                <div style={{ marginTop: '4px', fontSize: '13.5px', fontWeight: 700, color: 'var(--black)' }}>
                  {provider}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                  Application Deadline
                </div>
                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: isExpired ? '#B91C1C' : 'var(--black)',
                  }}
                >
                  {deadlineText} {isExpired ? '(Expired)' : ''}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                  Eligibility
                </div>
                <div style={{ marginTop: '4px', fontSize: '13px', color: 'var(--dark-gray)' }}>
                  {eligibilityText}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                  Location
                </div>
                <div style={{ marginTop: '4px', fontSize: '13px', color: 'var(--dark-gray)' }}>
                  {locationText}
                </div>
              </div>
            </div>

            {/* Overview / Description */}
            <section>
              <h2 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: 700, color: 'var(--black)' }}>
                Overview & Details
              </h2>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--dark-gray)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {opportunity?.description?.trim() || 'No detailed description provided.'}
              </p>
            </section>

            {/* Skills */}
            {skillsList.length > 0 && (
              <section>
                <h2 style={{ margin: '0 0 10px 0', fontSize: '15px', fontWeight: 700, color: 'var(--black)' }}>
                  Relevant / Required Skills
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {skillsList.map((skill) => (
                    <span
                      key={skill}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: 'var(--off-white)',
                        color: 'var(--dark-gray)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Source Attribution */}
            <section
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                backgroundColor: '#FFFFFF',
              }}
            >
              <h2 style={{ margin: '0 0 6px 0', fontSize: '14px', fontWeight: 700, color: 'var(--black)' }}>
                Source Information
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--dark-gray)' }}>
                <strong>Source:</strong> {sourceName}
                {sourceType ? ` (${sourceType})` : ''}
              </p>
              {safeSourceUrl && (
                <p style={{ margin: '6px 0 0 0', fontSize: '12.5px' }}>
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--blue)', fontWeight: 600 }}
                  >
                    View Source Reference ↗
                  </a>
                </p>
              )}
            </section>

            {/* External Application Link Action */}
            <div
              style={{
                paddingTop: '14px',
                borderTop: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              {safeApplicationUrl ? (
                <a
                  href={safeApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sd-focusable"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '11px 20px',
                    borderRadius: '10px',
                    backgroundColor: isExpired ? '#94A3B8' : 'var(--blue)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  {isExpired ? 'View External Posting (Deadline Passed) ↗' : 'Apply on External Site ↗'}
                </a>
              ) : (
                <span style={{ fontSize: '12.5px', color: 'var(--gray)', fontWeight: 600 }}>
                  External application link not available for this listing.
                </span>
              )}

              <Link
                to="/student/opportunities"
                style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--dark-gray)' }}
              >
                ← All Opportunities
              </Link>
            </div>
          </article>
        )}
      </main>

      <Footer />
    </div>
  );
}