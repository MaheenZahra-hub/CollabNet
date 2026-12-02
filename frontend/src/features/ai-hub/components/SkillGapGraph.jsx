export default function SkillGapGraph({
  skills = [],
  studentSkills = [],
  recommendations = [],
}) {
  const normalizedSkills = Array.isArray(skills) ? skills : [];
  const ownedList = Array.isArray(studentSkills)
    ? studentSkills.filter((s) => typeof s === 'string' && s.trim())
    : [];

  const gapSet = new Set();
  if (Array.isArray(recommendations)) {
    for (const rec of recommendations) {
      if (Array.isArray(rec?.skillGaps)) {
        for (const gap of rec.skillGaps) {
          if (typeof gap === 'string' && gap.trim()) {
            gapSet.add(gap.trim());
          }
        }
      }
    }
  }

  const totalBenchmarked = normalizedSkills.length;
  const acquiredCount = normalizedSkills.filter((item) => Boolean(item?.acquired)).length;
  const readinessPercent =
    totalBenchmarked > 0 ? Math.round((acquiredCount / totalBenchmarked) * 100) : 0;
  const recommendationGaps = Array.from(gapSet);

  return (
    <div
      style={{
        padding: '14px',
        borderRadius: '12px',
        backgroundColor: 'var(--off-white)',
        border: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '6px',
          }}
        >
          <span style={{ color: 'var(--dark-gray)' }}>Track Skill Readiness</span>
          <span style={{ color: 'var(--blue)' }}>
            {acquiredCount}/{totalBenchmarked} ({readinessPercent}%)
          </span>
        </div>

        <div
          style={{
            width: '100%',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: 'var(--blue-light)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${readinessPercent}%`,
              height: '100%',
              borderRadius: '999px',
              backgroundColor: 'var(--blue)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {ownedList.length > 0 && (
        <div>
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
            CURRENT PROFILE SKILLS ({ownedList.length})
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {ownedList.map((skill) => (
              <span
                key={skill}
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: '#ECFDF5',
                  color: '#047857',
                }}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {recommendationGaps.length > 0 && (
        <div>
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
            QUIZ SKILL GAPS ({recommendationGaps.length})
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {recommendationGaps.map((gap) => (
              <span
                key={gap}
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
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
  );
}