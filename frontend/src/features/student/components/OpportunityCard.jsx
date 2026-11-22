export default function OpportunityCard({
  opportunity,
  isSaved = false,
  isApplied = false,
  matchedSkills = [],
  onToggleSave,
  onApply,
}) {
  const {
    title,
    organization,
    orgName,
    category = 'Opportunity',
    deadline,
    location = 'Remote / Campus',
    description,
    skills = [],
  } = opportunity;

  const displayOrg = organization || orgName || 'Verified Organization';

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
        {/* Category & Match Badges */}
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
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {description}
          </p>
        )}

        {/* Required Skills */}
        {Array.isArray(skills) && skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
            {skills.map((skill) => {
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
      </div>

      {/* Metadata + Actions */}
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
          <span>{location}</span>
          {deadline && <span>Deadline: {deadline}</span>}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => onApply?.(opportunity)}
            disabled={isApplied}
            className="sd-focusable"
            style={{
              flex: 1,
              padding: '9px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isApplied ? '#E2E8F0' : 'var(--blue)',
              color: isApplied ? '#475569' : '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: isApplied ? 'default' : 'pointer',
            }}
          >
            {isApplied ? 'Interest Submitted' : 'Apply / Express Interest'}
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