import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import {
  getStudentFirestoreDoc,
  getStudentPortfolioItems,
  addStudentPortfolioItem,
  deleteStudentPortfolioItem,
} from '../../../services/studentService';
import { fetchStudentPortfolio } from '../../../models/studentEcosystemService';
import { getStudentProjects } from '../../../services/teamService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';
import PortfolioItemModal from '../components/PortfolioItemModal';

const BUILDER_PATH = '/ai-hub/portfolio-builder';
const PROFILE_PATH = '/student/profile';
const SETTINGS_PATH = '/student/settings';

export default function StudentPortfolio() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [profile, setProfile] = useState(null);
  const [savedPortfolio, setSavedPortfolio] = useState(null);
  const [portfolioItems, setPortfolioItems] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadPortfolio = async (uid, isMountedRef = { current: true }) => {
    if (!uid) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');
      const [docData, portfolioDoc, itemsList, projectList] = await Promise.all([
        getStudentFirestoreDoc(uid).catch(() => null),
        fetchStudentPortfolio(uid).catch(() => null),
        getStudentPortfolioItems(uid).catch(() => []),
        getStudentProjects(uid).catch(() => []),
      ]);
      if (!isMountedRef.current) return;
      setProfile(docData);
      setSavedPortfolio(portfolioDoc);
      setPortfolioItems(Array.isArray(itemsList) ? itemsList : []);
      setProjects(Array.isArray(projectList) ? projectList : []);
    } catch (err) {
      console.error('Failed to load student portfolio:', err);
      if (isMountedRef.current) {
        setErrorMessage('Unable to load your portfolio right now. Please try again.');
      }
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    const mountedRef = { current: true };
    loadPortfolio(activeUser?.uid, mountedRef);
    return () => {
      mountedRef.current = false;
    };
  }, [activeUser?.uid]);

  const handleAddPortfolioItem = async (newItem) => {
    if (!activeUser?.uid) return;
    const saved = await addStudentPortfolioItem(activeUser.uid, newItem);
    setPortfolioItems((prev) => [saved, ...prev]);
  };

  const handleRemovePortfolioItem = async (itemId) => {
    if (!activeUser?.uid) return;
    try {
      await deleteStudentPortfolioItem(activeUser.uid, itemId);
      setPortfolioItems((prev) => prev.filter((item) => item.id !== itemId));
    } catch (err) {
      console.error('Failed to remove portfolio item:', err);
      setErrorMessage('Could not remove portfolio item. Please try again.');
    }
  };

  const privacy = profile?.privacy || {};
  const isPortfolioPublic = Boolean(privacy.portfolioPublic);
  const isShareEnabled = Boolean(privacy.portfolioPublic && privacy.portfolioShareEnabled);
  const shareUrl = activeUser?.uid
    ? `${window.location.origin}/portfolio/${activeUser.uid}`
    : '';

  const handleCopyLink = async () => {
    if (!shareUrl || !isShareEnabled) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const fullName = profile?.fullName || profile?.name || activeUser?.displayName || 'Student';
  const skills = Array.isArray(profile?.skills) ? profile.skills : [];
  const interests = Array.isArray(profile?.interests) ? profile.interests : [];
  const links = profile?.links || {};

  const included = savedPortfolio?.includedSections || {
    education: true,
    skills: true,
    experience: true,
    certifications: true,
    achievements: true,
    projects: true,
  };
  const sections = savedPortfolio?.sections || {};
  const builderEducation = included.education && Array.isArray(sections.education) ? sections.education : [];
  const builderSkills = included.skills && Array.isArray(sections.skills) ? sections.skills : [];
  const builderExperience = included.experience && Array.isArray(sections.experience) ? sections.experience : [];
  const builderCertifications =
    included.certifications && Array.isArray(sections.certifications) ? sections.certifications : [];
  const builderAchievements =
    included.achievements && Array.isArray(sections.achievements) ? sections.achievements : [];
  const builderProjects = included.projects && Array.isArray(sections.projects) ? sections.projects : [];

  const getInitials = (name) => {
    if (!name) return 'CN';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="PUBLIC SHOWCASE & PORTFOLIO"
          currentPage="My Portfolio"
          title={savedPortfolio?.title || 'Student Portfolio'}
          description="Your customized portfolio sections, technical stack, external links, and project showcase."
          actions={
            <>
              <button
                type="button"
                onClick={() => setIsPreview((prev) => !prev)}
                className="sd-focusable"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--blue-border)',
                  backgroundColor: isPreview ? 'var(--blue)' : '#FFFFFF',
                  color: isPreview ? '#FFFFFF' : 'var(--blue-dark)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isPreview ? 'Exit Preview' : 'Preview'}
              </button>

              {isShareEnabled && (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="sd-focusable"
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--black)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copiedLink ? 'Link Copied' : 'Copy Share Link'}
                </button>
              )}

              {!isPreview && (
                <>
                  <Link
                    to={BUILDER_PATH}
                    className="sd-focusable"
                    style={{
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      backgroundColor: '#FFFFFF',
                      color: 'var(--black)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                    }}
                  >
                    Build Portfolio
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="sd-focusable"
                    style={{
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: '1px solid var(--blue-border)',
                      backgroundColor: 'var(--blue-light)',
                      color: 'var(--blue-dark)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Portfolio Item
                  </button>
                </>
              )}

              <Link
                to={SETTINGS_PATH}
                className="sd-focusable"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--black)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Visibility Settings
              </Link>

              <Link
                to={PROFILE_PATH}
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--blue)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                My Profile
              </Link>
            </>
          }
        />

        {isPreview && (
          <div
            role="status"
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#EFF6FF',
              border: '1px solid #93C5FD',
              color: '#1E3A8A',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <span>
              Viewer Preview Mode — showing saved portfolio content ({isPortfolioPublic ? 'Public' : 'Private'}).
            </span>
            <Link to={SETTINGS_PATH} style={{ color: 'var(--blue)', fontWeight: 700 }}>
              Manage Visibility &amp; Sharing in Settings →
            </Link>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              color: '#9F1239',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => loadPortfolio(activeUser?.uid)}
              style={{
                border: '1px solid #FDA4AF',
                backgroundColor: '#FFFFFF',
                color: '#9F1239',
                borderRadius: '8px',
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <SubPageGridSkeleton count={3} />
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
                    {getInitials(fullName)}
                  </div>

                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: 'var(--black)', wordBreak: 'break-word' }}>
                        {fullName}
                      </h2>
                      <span className="sd-badge sd-badge-blue">Verified Student</span>
                      <span className="sd-badge sd-badge-slate">
                        {isPortfolioPublic ? 'Public Portfolio' : 'Private Portfolio'}
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13.5px', fontWeight: 600, color: 'var(--blue)' }}>
                      {profile?.degree || 'Bachelor of Science in Computer Science'}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--gray)' }}>
                      {profile?.university || 'University'} • {profile?.semester || 'Current Semester'} • Class of{' '}
                      {profile?.graduationYear || '2027'}
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F1F5F9' }}>
                  <h3
                    style={{
                      margin: '0 0 6px 0',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      color: 'var(--gray)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    Portfolio Summary
                  </h3>
                  <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--dark-gray)', lineHeight: 1.65, wordBreak: 'break-word' }}>
                    {savedPortfolio?.summary ||
                      profile?.bio ||
                      'No summary added yet. Click "Build Portfolio" to customize and save your portfolio.'}
                  </p>
                </div>
              </section>

              {(builderEducation.length > 0 ||
                builderSkills.length > 0 ||
                builderExperience.length > 0 ||
                builderCertifications.length > 0 ||
                builderAchievements.length > 0 ||
                builderProjects.length > 0) && (
                <section className="sd-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <h2 style={{ margin: 0, fontSize: '16.5px', fontWeight: 800 }}>
                    Saved Portfolio Sections
                  </h2>

                  {builderEducation.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Education
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {builderEducation.map((edu) => (
                          <div key={edu.id} style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--off-white)', border: '1px solid var(--border)', fontSize: '13px' }}>
                            <strong>{edu.degree || 'Degree'}</strong>
                            {edu.institution ? ` — ${edu.institution}` : ''}
                            {(edu.field || edu.endYear) && (
                              <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '2px' }}>
                                {[edu.field, edu.endYear].filter(Boolean).join(' • ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {builderSkills.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Portfolio Skills
                      </h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                        {builderSkills.map((sk) => (
                          <span
                            key={sk.id}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '12px',
                              fontWeight: 700,
                              backgroundColor: 'var(--blue-light)',
                              color: 'var(--blue-dark)',
                            }}
                          >
                            {sk.name}{sk.level ? ` (${sk.level})` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {builderExperience.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Experience
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {builderExperience.map((exp) => (
                          <div key={exp.id} style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--off-white)', border: '1px solid var(--border)', fontSize: '13px' }}>
                            <strong>{exp.role}</strong>
                            {exp.organization ? ` • ${exp.organization}` : ''}
                            {exp.description && (
                              <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                                {exp.description}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {builderCertifications.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Certifications
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {builderCertifications.map((cert) => (
                          <div key={cert.id} style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--off-white)', border: '1px solid var(--border)', fontSize: '13px' }}>
                            <strong>{cert.title}</strong>
                            {cert.issuer ? ` — ${cert.issuer}` : ''}
                            {cert.date ? ` (${cert.date})` : ''}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {builderAchievements.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Achievements
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {builderAchievements.map((ach) => (
                          <div key={ach.id} style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--off-white)', border: '1px solid var(--border)', fontSize: '13px' }}>
                            <strong>{ach.title}</strong>
                            {ach.issuerOrEvent ? ` — ${ach.issuerOrEvent}` : ''}
                            {ach.description && (
                              <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                                {ach.description}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {builderProjects.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: 'var(--gray)', textTransform: 'uppercase' }}>
                        Projects
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {builderProjects.map((proj) => (
                          <div key={proj.id} style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--off-white)', border: '1px solid var(--border)', fontSize: '13px' }}>
                            <strong>{proj.title}</strong>
                            {proj.role ? ` • ${proj.role}` : ''}
                            {proj.description && (
                              <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                                {proj.description}
                              </div>
                            )}
                            {Array.isArray(proj.techStack) && proj.techStack.length > 0 && (
                              <div style={{ fontSize: '11.5px', color: 'var(--blue)', marginTop: '4px' }}>
                                {proj.techStack.join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}

              <section aria-labelledby="portfolio-showcase-heading" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h2 id="portfolio-showcase-heading" style={{ margin: 0, fontSize: '16.5px', fontWeight: 800 }}>
                  Portfolio Showcase ({portfolioItems.length})
                </h2>

                {portfolioItems.length === 0 ? (
                  <SubPageEmptyState
                    title="No portfolio showcase items yet"
                    description={
                      isPreview
                        ? 'No showcase items have been added to this portfolio yet.'
                        : "Use '+ Add Portfolio Item' in the header to add completed projects, hackathon demos, or UI/UX case studies."
                    }
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {portfolioItems.map((item) => (
                      <article
                        key={item.id}
                        className="sd-card sd-card-hover"
                        style={{
                          padding: '20px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '14px',
                          minWidth: 0,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span className="sd-badge sd-badge-blue">{item.category || 'Showcase'}</span>
                            {!isPreview && (
                              <button
                                type="button"
                                onClick={() => handleRemovePortfolioItem(item.id)}
                                aria-label={`Remove ${item.title}`}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: 'var(--gray)',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, wordBreak: 'break-word' }}>{item.title}</h3>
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

              {projects.length > 0 && (
                <section aria-labelledby="active-builds-heading" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h2 id="active-builds-heading" style={{ margin: 0, fontSize: '16.5px', fontWeight: 800 }}>
                      Active Workspace Builds ({projects.length})
                    </h2>
                    {!isPreview && (
                      <Link to="/student/projects" style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--blue)' }}>
                        Manage Projects →
                      </Link>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {projects.map((proj) => (
                      <article key={proj.id} className="sd-card" style={{ padding: '20px', minWidth: 0 }}>
                        <span className="sd-badge sd-badge-slate" style={{ marginBottom: '8px' }}>
                          {proj.status || 'Active'}
                        </span>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, wordBreak: 'break-word' }}>{proj.title}</h3>
                        <p style={{ margin: '6px 0 0 0', fontSize: '12.5px', color: 'var(--gray)', lineHeight: 1.6, wordBreak: 'break-word' }}>
                          {proj.description}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="sd-col-right" aria-label="Skills and external links" style={{ minWidth: 0 }}>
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
                    No skills added yet. Update your profile to list your tech stack.
                  </p>
                )}
              </section>

              <section className="sd-card" style={{ padding: '22px' }}>
                <h2 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700 }}>
                  Domains of Interest
                </h2>
                {interests.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {interests.map((interest) => (
                      <span key={interest} className="sd-badge sd-badge-slate">
                        {interest}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--gray)' }}>
                    No domain preferences selected yet.
                  </p>
                )}
              </section>

              <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h2 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 700 }}>
                  External Profiles
                </h2>

                {[
                  { label: 'GitHub', url: links.github },
                  { label: 'LinkedIn', url: links.linkedin },
                  { label: 'Portfolio Website', url: links.portfolio },
                ].map((item) =>
                  item.url ? (
                    <a
                      key={item.label}
                      href={item.url}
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
                      <span>{item.label}</span>
                      <span>↗</span>
                    </a>
                  ) : (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px dashed var(--border)',
                        fontSize: '12.5px',
                        color: 'var(--light-gray)',
                      }}
                    >
                      <span>{item.label}</span>
                      <span>Not linked</span>
                    </div>
                  )
                )}
              </section>
            </aside>
          </div>
        )}
      </main>

      {!isPreview && (
        <PortfolioItemModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleAddPortfolioItem}
        />
      )}

      <Footer />
    </div>
  );
}