import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import { fetchOpportunityRecommendations } from '../../../services/aiService';

export default function OpportunityEngine() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [recommendations, setRecommendations] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      if (!activeUser?.uid) {
        setRecommendations([]);
        setMeta(null);
        return;
      }

      const data = await fetchOpportunityRecommendations({ limit: 12 });
      const list = Array.isArray(data?.recommendations)
        ? data.recommendations
        : Array.isArray(data)
        ? data
        : [];

      setRecommendations(list);
      setMeta(data?.meta || null);
    } catch (err) {
      setError(
        err?.message || 'Unable to load opportunity recommendations right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeUser?.uid]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadRecommendations();
    })();
    return () => {
      active = false;
    };
  }, [loadRecommendations]);

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: 'var(--blue)',
              }}
            >
              AI OPPORTUNITY ENGINE
            </p>
            <h1
              style={{
                margin: '4px 0 6px 0',
                fontSize: '24px',
                fontWeight: 800,
                color: 'var(--black)',
              }}
            >
              Recommended Opportunities
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--gray)' }}>
              Personalized matches grounded in verified opportunities, your profile, and skill gaps.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={loadRecommendations}
              className="sd-focusable"
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--dark-gray)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Refresh Matches
            </button>
            <Link
              to="/student/opportunities"
              className="sd-focusable"
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid var(--blue-border)',
                backgroundColor: 'var(--blue-light)',
                color: 'var(--blue-dark)',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Browse Full Feed
            </Link>
          </div>
        </div>

        {meta?.profileIncomplete && (
          <div
            role="status"
            style={{
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              color: '#92400E',
              fontSize: '12.5px',
              marginBottom: '16px',
            }}
          >
            Your profile has limited skills, interests, or career goals. Complete your profile for sharper match scores.
          </div>
        )}

        {loading ? (
          <div className="sd-card" style={{ padding: '24px', fontSize: '13px', color: 'var(--gray)' }}>
            Loading personalized opportunity recommendations...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="sd-card"
            style={{
              padding: '24px',
              borderColor: '#FECACA',
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
            }}
          >
            <p style={{ margin: '0 0 12px 0', fontWeight: 700 }}>{error}</p>
            <button
              type="button"
              onClick={loadRecommendations}
              className="sd-focusable"
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#B91C1C',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="sd-card" style={{ padding: '28px', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 700 }}>
              No matching opportunities right now
            </h2>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--gray)' }}>
              No verified active opportunities are available at the moment. Check back soon or explore all opportunities.
            </p>
            <Link
              to="/student/opportunities"
              className="sd-focusable"
              style={{
                display: 'inline-block',
                padding: '9px 16px',
                borderRadius: '10px',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              View All Opportunities
            </Link>
          </div>
        ) : (
          <section
            aria-label="Recommended opportunities"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '18px',
            }}
          >
            {recommendations.map((rec) => {
              const oppId = String(rec.opportunityId || rec.id || '');
              const score =
                typeof rec.fitScore === 'number' && !Number.isNaN(rec.fitScore)
                  ? Math.max(0, Math.min(100, Math.round(rec.fitScore)))
                  : null;
              const matched = Array.isArray(rec.matchedSkills) ? rec.matchedSkills : [];
              const gaps = Array.isArray(rec.skillGaps) ? rec.skillGaps : [];
              const applyHref = rec.applicationUrl || rec.sourceUrl || '';

              return (
                <article
                  key={oppId}
                  className="sd-card"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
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
                      <h2
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 700,
                          color: 'var(--black)',
                        }}
                      >
                        {oppId ? (
                          <Link
                            to={`/student/opportunities/${encodeURIComponent(oppId)}`}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                          >
                            {rec.title || 'Opportunity'}
                          </Link>
                        ) : (
                          rec.title || 'Opportunity'
                        )}
                      </h2>

                      {score !== null && (
                        <span className="sd-badge sd-badge-blue" style={{ flexShrink: 0 }}>
                          {score}% Fit
                        </span>
                      )}
                    </div>

                    {rec.organization && (
                      <p
                        style={{
                          margin: '4px 0 0 0',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: 'var(--blue)',
                        }}
                      >
                        {rec.organization}
                      </p>
                    )}

                    {rec.explanation && (
                      <p
                        style={{
                          margin: '10px 0 0 0',
                          fontSize: '13px',
                          color: 'var(--dark-gray)',
                          lineHeight: 1.5,
                        }}
                      >
                        {rec.explanation}
                      </p>
                    )}

                    {matched.length > 0 && (
                      <div style={{ marginTop: '10px', fontSize: '12px', color: '#047857' }}>
                        <strong>Matched skills:</strong> {matched.join(', ')}
                      </div>
                    )}

                    {gaps.length > 0 && (
                      <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--gray)' }}>
                        <strong>Skill gaps:</strong> {gaps.join(', ')}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      paddingTop: '12px',
                      borderTop: '1px solid #F1F5F9',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ color: 'var(--gray)' }}>
                      {rec.deadline
                        ? `Deadline: ${new Date(rec.deadline).toLocaleDateString()}`
                        : 'No deadline specified'}
                    </span>

                    {applyHref && (
                      <a
                        href={applyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontWeight: 700,
                          color: 'var(--blue)',
                          textDecoration: 'none',
                        }}
                      >
                        Open link →
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}