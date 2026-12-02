export default function AIRecommendationCard({ recommendation }) {
  if (!recommendation || typeof recommendation !== 'object') {
    return null;
  }

  const {
    domain = 'Recommended Domain',
    fitScore,
    matchExplanation = '',
    relevantStrengths = [],
    skillGaps = [],
    nextStep = '',
  } = recommendation;

  const safeScore =
    typeof fitScore === 'number' && !Number.isNaN(fitScore)
      ? Math.max(0, Math.min(100, Math.round(fitScore)))
      : null;

  const strengths = Array.isArray(relevantStrengths)
    ? relevantStrengths.filter((item) => typeof item === 'string' && item.trim())
    : [];

  const gaps = Array.isArray(skillGaps)
    ? skillGaps.filter((item) => typeof item === 'string' && item.trim())
    : [];

  return (
    <article
      className="sd-card"
      style={{
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px',
        border: '1px solid var(--border)',
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: 800,
              color: 'var(--black)',
              lineHeight: 1.35,
            }}
          >
            {domain}
          </h3>

          {safeScore !== null && (
            <span
              className="sd-badge sd-badge-blue"
              style={{ flexShrink: 0, fontWeight: 800 }}
            >
              {safeScore}% Fit
            </span>
          )}
        </div>

        {safeScore !== null && (
          <div style={{ marginTop: '10px' }}>
            <div
              style={{
                width: '100%',
                height: '6px',
                borderRadius: '999px',
                backgroundColor: 'var(--blue-light)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${safeScore}%`,
                  height: '100%',
                  borderRadius: '999px',
                  backgroundColor: 'var(--blue)',
                }}
              />
            </div>
          </div>
        )}

        {matchExplanation && (
          <p
            style={{
              margin: '12px 0 0 0',
              fontSize: '13px',
              color: 'var(--dark-gray)',
              lineHeight: 1.55,
            }}
          >
            {matchExplanation}
          </p>
        )}

        {strengths.length > 0 && (
          <div style={{ marginTop: '12px' }}>
            <span
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--gray)',
                letterSpacing: '0.03em',
                marginBottom: '6px',
              }}
            >
              RELEVANT STRENGTHS
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {strengths.map((item) => (
                <span
                  key={item}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    backgroundColor: '#ECFDF5',
                    color: '#047857',
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {gaps.length > 0 && (
          <div style={{ marginTop: '12px' }}>
            <span
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--gray)',
                letterSpacing: '0.03em',
                marginBottom: '6px',
              }}
            >
              SKILL GAPS TO BUILD
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {gaps.map((gap) => (
                <span
                  key={gap}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    backgroundColor: 'var(--blue-light)',
                    color: 'var(--blue-dark)',
                  }}
                >
                  {gap}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {nextStep && (
        <div
          style={{
            paddingTop: '12px',
            borderTop: '1px solid #F1F5F9',
            fontSize: '12.5px',
            lineHeight: 1.5,
            color: 'var(--dark-gray)',
          }}
        >
          <strong style={{ color: 'var(--black)' }}>Next Step: </strong>
          {nextStep}
        </div>
      )}
    </article>
  );
}