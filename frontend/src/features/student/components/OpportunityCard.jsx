import { useState } from 'react';

const formatDate = (value) => {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : '';
};

export default function OpportunityCard({
  opportunity,
  isSaved = false,
  matchedSkills = [],
  onToggleSave,
  onApply,
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const {
    title,
    organization,
    orgName,
    category = 'Opportunity',
    location = '',
    locationType = '',
    description,
    skills,
    requiredSkills,
    preferredSkills = [],
    eligibility,
    eligibleUniversities = [],
    participantLimit,
    contactName,
    contactEmail,
    contactPhone,
    type,
    applicationMethod = 'external',
  } = opportunity;
  const required = Array.isArray(requiredSkills) ? requiredSkills : Array.isArray(skills) ? skills : [];
  const universities = Array.isArray(eligibleUniversities) ? eligibleUniversities : [];
  const deadline = formatDate(opportunity.applicationDeadline || opportunity.deadline);
  const startDate = formatDate(opportunity.startDate || opportunity.eventDate);
  const endDate = formatDate(opportunity.endDate);
  const canApply = applicationMethod !== 'internal'
    && Boolean(opportunity.applicationUrl || opportunity.applyUrl);
  const displayOrg = organization || orgName || 'Verified Organization';
  const formattedLocationType = locationType
    ? locationType.charAt(0).toUpperCase() + locationType.slice(1)
    : '';
  const displayLocation = location
    ? `${formattedLocationType ? `${formattedLocationType} · ` : ''}${location}`
    : formattedLocationType || 'Location not specified';

  return (
    <article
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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <span className="sd-badge sd-badge-blue">{category}</span>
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
          {title}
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

        {required.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
            {required.map((skill) => {
              const isMatch = matchedSkills.includes(skill.toLowerCase());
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

        {detailsOpen && (
          <section
            aria-label={`${title} details`}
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
            {type && <p><strong>Type:</strong> {type}</p>}
            {eligibility && <p><strong>Eligibility:</strong> {eligibility}</p>}
            {universities.length > 0 && (
              <p><strong>Eligible universities:</strong> {universities.join(', ')}</p>
            )}
            {Array.isArray(preferredSkills) && preferredSkills.length > 0 && (
              <p><strong>Preferred skills:</strong> {preferredSkills.join(', ')}</p>
            )}
            {startDate && <p><strong>Starts:</strong> {startDate}</p>}
            {endDate && <p><strong>Ends:</strong> {endDate}</p>}
            {participantLimit && <p><strong>Participant limit:</strong> {participantLimit}</p>}
            {contactName && <p><strong>Contact:</strong> {contactName}</p>}
            {contactEmail && <p><strong>Email:</strong> {contactEmail}</p>}
            {contactPhone && <p><strong>Phone:</strong> {contactPhone}</p>}
            {applicationMethod === 'internal' && (
              <p role="note">Internal applications are not currently available.</p>
            )}
          </section>
        )}
      </div>

      <div style={{ paddingTop: '14px', borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11.5px',
            color: 'var(--gray)',
            gap: '8px',
          }}
        >
          <span>{displayLocation}</span>
          {deadline && <span>Deadline: {deadline}</span>}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onApply?.(opportunity)}
            disabled={!canApply}
            className="sd-focusable"
            style={{
              flex: 1,
              padding: '9px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: canApply ? 'var(--blue)' : '#E2E8F0',
              color: canApply ? '#FFFFFF' : '#475569',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: canApply ? 'pointer' : 'not-allowed',
            }}
          >
            {applicationMethod === 'internal'
              ? 'Internal applications unavailable'
              : canApply ? 'Open application' : 'Application unavailable'}
          </button>

          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((open) => !open)}
            className="sd-focusable"
            style={{
              padding: '9px 13px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--white)',
              color: 'var(--dark-gray)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {detailsOpen ? 'Hide details' : 'View details'}
          </button>

          <button
            type="button"
            onClick={() => onToggleSave?.(opportunity)}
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
