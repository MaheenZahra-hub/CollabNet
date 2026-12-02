import { Link, useNavigate } from 'react-router-dom';

function checkIsExpired(opportunity) {
  if (typeof opportunity?.isExpired === 'boolean') return opportunity.isExpired;
  if (!opportunity?.deadline) return false;
  const parsed = Date.parse(opportunity.deadline);
  return !Number.isNaN(parsed) && parsed < Date.now();
}

function formatDeadline(deadline) {
  if (!deadline) return 'No deadline specified';
  const parsed = Date.parse(deadline);
  if (Number.isNaN(parsed)) return String(deadline);
  return new Date(parsed).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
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

  const {
    id,
    title,
    organization,
    organizationName,
    orgName,
    category,
    opportunityType,
    deadline,
    location,
    isRemote = false,
    eligibility = '',
    description,
    skills = [],
    requiredSkills = [],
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
  const displayCategory = category?.trim() || opportunityType?.trim() || 'General';
  const displaySkills =
    Array.isArray(skills) && skills.length > 0
      ? skills
      : Array.isArray(requiredSkills)
      ? requiredSkills
      : [];
  const baseLocation = location?.trim() || 'Location not specified';
  const displayLocation = isRemote ? `${baseLocation} (Remote)` : baseLocation;
  const sourceLabel = source?.sourceName?.trim() || null;
  const showVerifiedBadge = verificationStatus === 'verified' && !isExpired;
  const detailPath = id ? `/student/opportunities/${encodeURIComponent(id)}` : null;

  const handleCardClick = (e) => {
    if (!detailPath) return;
    // Ignore clicks on interactive children like buttons or links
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
            <Link
              to={detailPath}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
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
              WebkitLineClamp: 3,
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
        {displaySkills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
            {displaySkills.map((skill) => {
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
          <span>Deadline: {formatDeadline(deadline)}</span>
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
          <span>{sourceLabel ? <>Source: <strong>{sourceLabel}</strong></> : 'Source: Not specified'}</span>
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
              View Details →
            </Link>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApply?.(opportunity);
            }}
            disabled={isApplied || isExpired}
            className="sd-focusable"
            style={{
              flex: 1,
              padding: '9px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isApplied || isExpired ? '#E2E8F0' : 'var(--blue)',
              color: isApplied || isExpired ? '#475569' : '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: isApplied || isExpired ? 'default' : 'pointer',
            }}
          >
            {isExpired ? 'Expired' : isApplied ? 'Interest Submitted' : 'Apply / Express Interest'}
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