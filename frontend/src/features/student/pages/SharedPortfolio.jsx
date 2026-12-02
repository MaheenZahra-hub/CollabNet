import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import Spinner from '../../../components/ui/Spinner';
import SubPageEmptyState from '../components/SubPageEmptyState';
import { getSharedPortfolioByUid } from '../../../services/studentService';

export default function SharedPortfolio() {
  const { uid } = useParams();
  const [portfolioData, setPortfolioData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadShared() {
      if (!uid) {
        setErrorMsg('Invalid portfolio link.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg('');
        const data = await getSharedPortfolioByUid(uid);
        if (!mounted) return;
        if (!data) {
          setErrorMsg('This portfolio is private or unavailable.');
        } else {
          setPortfolioData(data);
        }
      } catch (err) {
        if (!mounted) return;
        const status = err?.response?.status;
        if (status === 404 || status === 403) {
          setErrorMsg('This portfolio is private or the link is no longer available.');
        } else {
          setErrorMsg('Could not load this portfolio right now. Please try again later.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadShared();
    return () => {
      mounted = false;
    };
  }, [uid]);

  const getInitials = (name) => {
    if (!name) return 'CN';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const items = Array.isArray(portfolioData?.items) ? portfolioData.items : [];
  const skills = Array.isArray(portfolioData?.skills) ? portfolioData.skills : [];
  const interests = Array.isArray(portfolioData?.interests) ? portfolioData.interests : [];
  const links = portfolioData?.links || {};

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        {loading ? (
          <div style={{ padding: '64px 0', display: 'flex', justifyContent: 'center' }}>
            <Spinner size="large" label="Loading portfolio..." />
          </div>
        ) : errorMsg || !portfolioData ? (
          <section className="sd-card" style={{ padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <SubPageEmptyState
              title="Portfolio Unavailable"
              description={errorMsg || 'This portfolio is private or does not exist.'}
            />
            <div>
              <Link
                to="/"
                className="sd-focusable"
                style={{
                  display: 'inline-block',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--blue)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Back to Home
              </Link>
            </div>
          </section>
        ) : (
          <div className="sd-grid">
            <div className="sd-col-left" style={{ minWidth: 0 }}>
              <section className="sd-card" style={{ padding: '26px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '18px',
                      background: 'linear-gradient(135deg, var(--blue), var(--blue-dark))',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '22px',
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(portfolioData.fullName)}
                  </div>

                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--black)', wordBreak: 'break-word' }}>
                        {portfolioData.portfolio?.title || `${portfolioData.fullName}'s Portfolio`}
                      </h1>
                      <span className="sd-badge sd-badge-blue">Public Portfolio</span>
                    </div>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13.5px', fontWeight: 600, color: 'var(--blue)' }}>
                      {portfolioData.fullName}
                      {portfolioData.degree ? ` • ${portfolioData.degree}` : ''}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--gray)' }}>
                      {[
                        portfolioData.university,
                        portfolioData.semester,
                        portfolioData.graduationYear ? `Class of ${portfolioData.graduationYear}` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </div>
                </div>

                {(portfolioData.portfolio?.summary || portfolioData.bio) && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F1F5F9' }}>
                    <h2
                      style={{
                        margin: '0 0 6px 0',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: 'var(--gray)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Summary
                    </h2>
                    <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--dark-gray)', lineHeight: 1.65, wordBreak: 'break-word' }}>
                      {portfolioData.portfolio?.summary || portfolioData.bio}
                    </p>
                  </div>
                )}
              </section>

              <section style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h2 style={{ margin: 0, fontSize: '16.5px', fontWeight: 800 }}>
                  Portfolio Showcase ({items.length})
                </h2>

                {items.length === 0 ? (
                  <SubPageEmptyState
                    title="No public showcase items"
                    description="This student has not published showcase items yet."
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {items.map((item) => (
                      <article
                        key={item.id}
                        className="sd-card"
                        style={{
                          padding: '20px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '12px',
                          minWidth: 0,
                        }}
                      >
                        <div>
                          <span className="sd-badge sd-badge-blue" style={{ marginBottom: '10px' }}>
                            {item.category || 'Showcase'}
                          </span>
                          <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, wordBreak: 'break-word' }}>
                            {item.title}
                          </h3>
                          <p style={{ margin: '6px 0 12px 0', fontSize: '12.5px', color: 'var(--gray)', lineHeight: 1.6, wordBreak: 'break-word' }}>
                            {item.description}
                          </p>
                          {Array.isArray(item.techStack) && item.techStack.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {item.techStack.map((tech) => (
                                <span
                                  key={tech}
                                  style={{
                                    padding: '3px 9px',
                                    borderRadius: '999px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    backgroundColor: 'var(--blue-light)',
                                    color: 'var(--blue-dark)',
                                  }}
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {(item.repoUrl || item.liveUrl) && (
                          <div
                            style={{
                              paddingTop: '12px',
                              borderTop: '1px solid #F1F5F9',
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '14px',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--blue)',
                            }}
                          >
                            {item.repoUrl && (
                              <a href={item.repoUrl} target="_blank" rel="noreferrer">
                                GitHub Repo ↗
                              </a>
                            )}
                            {item.liveUrl && (
                              <a href={item.liveUrl} target="_blank" rel="noreferrer">
                                Live Demo ↗
                              </a>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <aside className="sd-col-right" style={{ minWidth: 0 }}>
              <section className="sd-card" style={{ padding: '22px' }}>
                <h2 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700 }}>
                  Technical Skills ({skills.length})
                </h2>
                {skills.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 700,
                          backgroundColor: 'var(--blue-light)',
                          color: 'var(--blue-dark)',
                          border: '1px solid var(--blue-border)',
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--gray)' }}>
                    No skills listed.
                  </p>
                )}
              </section>

              {interests.length > 0 && (
                <section className="sd-card" style={{ padding: '22px' }}>
                  <h2 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700 }}>
                    Domains of Interest
                  </h2>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {interests.map((interest) => (
                      <span key={interest} className="sd-badge sd-badge-slate">
                        {interest}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {(links.github || links.linkedin || links.portfolio) && (
                <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 700 }}>
                    Links
                  </h2>
                  {[
                    { label: 'GitHub', url: links.github },
                    { label: 'LinkedIn', url: links.linkedin },
                    { label: 'Portfolio Website', url: links.portfolio },
                  ]
                    .filter((entry) => entry.url)
                    .map((entry) => (
                      <a
                        key={entry.label}
                        href={entry.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          backgroundColor: 'var(--off-white)',
                          border: '1px solid var(--border)',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--blue)',
                        }}
                      >
                        <span>{entry.label}</span>
                        <span>↗</span>
                      </a>
                    ))}
                </section>
              )}
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}