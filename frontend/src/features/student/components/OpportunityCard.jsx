import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function toDateObj(value) {
  if (!value) return null;
  const date = typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateDisplay(value, { includeTime = false } = {}) {
  const date = toDateObj(value);
  if (!date) return value ? String(value) : '';
  return includeTime
    ? date.toLocaleString()
    : date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
}

function checkIsExpired(opportunity) {
  if (typeof opportunity?.isExpired === 'boolean') return opportunity.isExpired;
  const rawDeadline = opportunity?.applicationDeadline || opportunity?.deadline;
  const parsed = toDateObj(rawDeadline);
  return parsed ? parsed.getTime() < Date.now() : false;
}

export default function OpportunityCard({
  opportunity = {},
  isSaved = false,
  isApplied = false,
  matchedSkills = [],
  onToggleSave,
  onApply,
}) {
  const navigate = useNavigate();
  const [detailsOpen, setDetailsOpen] = useState(false);

  const {
    id,
    title,
    organization,
    organizationName,
    orgName,
    category,
    opportunityType,
    deadline,
    applicationDeadline,
    startDate,
    eventDate,
    endDate,
    location = '',
    locationType = '',
    isRemote = false,
    eligibility = '',
    eligibleUniversities = [],
    participantLimit,
    contactName,
    contactEmail,
    contactPhone,
    type,
    applicationMethod = 'external',
    applicationUrl,
    applyUrl,
    description,
    skills = [],
    requiredSkills = [],
    preferredSkills = [],
    source,
    verificationStatus,
  } = opportunity;

  const isExpired = checkIsExpired(opportunity);
  const displayTitle = title?.trim() || 'Untitled Opportunity';
  const displayOrg =
    organization?.trim() ||
    organizationName?.trim() ||
    orgName?.trim() ||
    'Verified Organization';
  const displayCategory = category?.trim() || opportunityType?.trim() || 'Opportunity';

  const required =
    Array.isArray(requiredSkills) && requiredSkills.length > 0
      ? requiredSkills
      : Array.isArray(skills)
      ? skills
      : [];
  const universities = Array.isArray(eligibleUniversities) ? eligibleUniversities : [];
  const preferred = Array.isArray(preferredSkills) ? preferredSkills : [];

  const rawDeadline = applicationDeadline || deadline;
  const formattedDeadline = rawDeadline ? formatDateDisplay(rawDeadline) : 'No deadline specified';
  const formattedStart = formatDateDisplay(startDate || eventDate, { includeTime: true });
  const formattedEnd = formatDateDisplay(endDate, { includeTime: true });

  const formattedLocationType = locationType
    ? locationType.charAt(0).toUpperCase() + locationType.slice(1)
    : '';
  const baseLocation = location?.trim() || '';
  let displayLocation = 'Location not specified';
  if (baseLocation || formattedLocationType) {
    displayLocation = baseLocation
      ? `${formattedLocationType ? `${formattedLocationType} · ` : ''}${baseLocation}`
      : formattedLocationType;
  }
  if (isRemote && !displayLocation.toLowerCase().includes('remote')) {
    displayLocation = `${displayLocation} (Remote)`;
  }

  const hasApplyUrl = Boolean(applicationUrl || applyUrl);
  const canApply = !isExpired && applicationMethod !== 'internal' && hasApplyUrl;

  const sourceLabel = source?.sourceName?.trim() || null;
  const showVerifiedBadge = verificationStatus === 'verified' && !isExpired;
  const detailPath = id ? `/student/opportunities/${encodeURIComponent(id)}` : null;

  const handleCardClick = (e) => {
    if (!detailPath) return;
    if (e.target.closest('button, a')) return;
    navigate(detailPath);
  };

  return (
    <article
      onClick={handleCardClick}
      className="sd-card sd-card-hover"
      style={{
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px',
        cursor: detailPath ? 'pointer' : 'default',
        opacity: isExpired ? 0.9 : 1,
      }}
    >
      <div>
        {/* Category & Status Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span className="sd-badge sd-badge-blue">{displayCategory}</span>
            {showVerifiedBadge && (
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '10.5px',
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
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '10.5px',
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

          {matchedSkills.length > 0 && (
            <span
              style={{
                padding: '3px 9px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
              }}
            >
              {matchedSkills.length} Skill Match{matchedSkills.length > 1 ? 'es' : ''}
            </span>
          )}
        </div>

        <h3
          style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--black)',
            lineHeight: 1.35,
          }}
        >
          {detailPath ? (
            <Link to={detailPath} style={{ color: 'inherit', textDecoration: 'none' }}>
              {displayTitle}
            </Link>
          ) : (
            displayTitle
          )}
        </h3>

        <p
          style={{
            margin: '4px 0 0 0',
            fontSize: '12.5px',
            fontWeight: 600,
            color: 'var(--blue)',
          }}
        >
          {displayOrg}
        </p>

        {description && (
          <p
            style={{
              margin: '10px 0 0 0',
              fontSize: '13px',
              color: 'var(--gray)',
              lineHeight: 1.6,
              display: '-webkit-box',
              WebkitLineClamp: detailsOpen ? 'unset' : 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {description}
          </p>
        )}

        {eligibility && (
          <p
            style={{
              margin: '8px 0 0 0',
              fontSize: '12px',
              color: 'var(--dark-gray)',
              lineHeight: 1.45,
            }}
          >
            <strong>Eligibility:</strong> {eligibility}
          </p>
        )}

        {/* Required Skills */}
        {required.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
            {required.map((skill) => {
              const isMatch = matchedSkills.includes(String(skill).toLowerCase());
              return (
                <span
                  key={skill}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: isMatch ? 'var(--blue-light)' : 'var(--off-white)',
                    color: isMatch ? 'var(--blue-dark)' : 'var(--dark-gray)',
                    border: `1px solid ${isMatch ? 'var(--blue-border)' : 'var(--border)'}`,
                  }}
                >
                  {skill}
                </span>
              );
            })}
          </div>
        )}

        {/* Expandable Inline Details */}
        {detailsOpen && (
          <section
            aria-label={`${displayTitle} details`}
            style={{
              display: 'grid',
              gap: '9px',
              marginTop: '16px',
              padding: '14px',
              borderRadius: '10px',
              background: 'var(--off-white)',
              color: 'var(--dark-gray)',
              fontSize: '12.5px',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
            }}
          >
            {type && <p style={{ margin: 0 }}><strong>Type:</strong> {type}</p>}
            {eligibility && <p style={{ margin: 0 }}><strong>Eligibility:</strong> {eligibility}</p>}
            {universities.length > 0 && (
              <p style={{ margin: 0 }}><strong>Eligible universities:</strong> {universities.join(', ')}</p>
            )}
            {preferred.length > 0 && (
              <p style={{ margin: 0 }}><strong>Preferred skills:</strong> {preferred.join(', ')}</p>
            )}
            {formattedStart && <p style={{ margin: 0 }}><strong>Starts:</strong> {formattedStart}</p>}
            {formattedEnd && <p style={{ margin: 0 }}><strong>Ends:</strong> {formattedEnd}</p>}
            {participantLimit && (
              <p style={{ margin: 0 }}><strong>Participant limit:</strong> {participantLimit}</p>
            )}
            {contactName && <p style={{ margin: 0 }}><strong>Contact:</strong> {contactName}</p>}
            {contactEmail && <p style={{ margin: 0 }}><strong>Email:</strong> {contactEmail}</p>}
            {contactPhone && <p style={{ margin: 0 }}><strong>Phone:</strong> {contactPhone}</p>}
            {applicationMethod === 'internal' && (
              <p role="note" style={{ margin: 0 }}>
                Internal applications are not currently available.
              </p>
            )}
          </section>
        )}
      </div>

      {/* Metadata + Actions */}
      <div
        style={{
          paddingTop: '14px',
          borderTop: '1px solid #F1F5F9',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11.5px',
            color: isExpired ? '#B91C1C' : 'var(--gray)',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span>{displayLocation}</span>
          <span>Deadline: {formattedDeadline}</span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            color: 'var(--gray)',
            gap: '8px',
          }}
        >
          <span>
            {sourceLabel ? (
              <>
                Source: <strong>{sourceLabel}</strong>
              </>
            ) : (
              'Source: Not specified'
            )}
          </span>
          {detailPath && (
            <Link
              to={detailPath}
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--blue)',
                textDecoration: 'none',
              }}
            >
              Full Page →
            </Link>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApply?.(opportunity);
            }}
            disabled={!canApply || isApplied}
            className="sd-focusable"
            style={{
              flex: 1,
              minWidth: '140px',
              padding: '9px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: !canApply || isApplied ? '#E2E8F0' : 'var(--blue)',
              color: !canApply || isApplied ? '#475569' : '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: !canApply || isApplied ? 'default' : 'pointer',
            }}
          >
            {isExpired
              ? 'Expired'
              : isApplied
              ? 'Interest Submitted'
              : applicationMethod === 'internal'
              ? 'Internal unavailable'
              : hasApplyUrl
              ? 'Open application'
              : 'Application unavailable'}
          </button>

          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={(e) => {
              e.stopPropagation();
              setDetailsOpen((open) => !open);
            }}
            className="sd-focusable"
            style={{
              padding: '9px 13px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              backgroundColor: detailsOpen ? 'var(--blue-light)' : 'var(--white)',
              color: detailsOpen ? 'var(--blue-dark)' : 'var(--dark-gray)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {detailsOpen ? 'Hide details' : 'Quick details'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave?.(opportunity);
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save opportunity'}
            className="sd-focusable"
            style={{
              padding: '9px 13px',
              borderRadius: '10px',
              border: `1px solid ${isSaved ? 'var(--blue-border)' : 'var(--border)'}`,
              backgroundColor: isSaved ? 'var(--blue-light)' : 'var(--white)',
              color: isSaved ? 'var(--blue)' : 'var(--dark-gray)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </article>
  );
}