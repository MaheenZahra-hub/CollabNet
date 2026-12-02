import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import {
  getStudentFirestoreDoc,
  getStudentPortfolioItems,
} from '../../../services/studentService';
import { getStudentProjects } from '../../../services/teamService';
import SubPageHeader from '../../student/components/SubPageHeader';
import { SubPageGridSkeleton } from '../../student/components/SubPageEmptyState';

export default function PortfolioBuilder() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [profile, setProfile] = useState(null);
  const [portfolioItems, setPortfolioItems] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [targetRole, setTargetRole] = useState('Full-Stack Software Engineering Intern');
  const [tone, setTone] = useState('concise'); // 'concise' | 'detailed'
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadWorkspaceData() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const [docData, itemsList, projectList] = await Promise.all([
          getStudentFirestoreDoc(activeUser.uid),
          getStudentPortfolioItems(activeUser.uid),
          getStudentProjects(activeUser.uid),
        ]);
        if (!mounted) return;
        setProfile(docData);
        setPortfolioItems(itemsList);
        setProjects(projectList);
      } catch (err) {
        console.error('Failed to load portfolio builder data:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadWorkspaceData();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const fullName = profile?.fullName || profile?.name || activeUser?.displayName || 'Student Developer';
  const skills = useMemo(() => (Array.isArray(profile?.skills) ? profile.skills : []), [profile?.skills]);
  const allShowcases = useMemo(() => {
    const fromShowcase = portfolioItems.map((item) => ({
      title: item.title,
      category: item.category || 'Project',
      description: item.description,
      stack: item.techStack || [],
      link: item.liveUrl || item.repoUrl || '',
    }));
    const fromProjects = projects.map((proj) => ({
      title: proj.title,
      category: proj.domain || 'Team Build',
      description: proj.description,
      stack: proj.skillsNeeded || [],
      link: '',
    }));
    return [...fromShowcase, ...fromProjects];
  }, [portfolioItems, projects]);

  const generatedMarkdown = useMemo(() => {
    const degreeLine = `${profile?.degree || 'BS Computer Science'} • ${profile?.university || 'University'} (Class of ${profile?.graduationYear || '2027'})`;
    const intro =
      tone === 'concise'
        ? `${fullName} is a ${degreeLine} candidate targeting ${targetRole} roles, experienced in ${skills.slice(0, 5).join(', ') || 'modern software development'}.`
        : `${fullName} is pursuing a ${degreeLine} and preparing for ${targetRole} opportunities. ${profile?.bio || ''} ${profile?.experience || ''}`.trim();

    const projectsBlock =
      allShowcases.length > 0
        ? allShowcases
            .map(
              (p) =>
                `- **${p.title}** (${p.category}): ${p.description}${
                  p.stack.length ? ` | *Stack:* ${p.stack.join(', ')}` : ''
                }${p.link ? ` | [Link](${p.link})` : ''}`
            )
            .join('\n')
        : '- Add projects in My Projects or My Profile to auto-populate bullet points here.';

    return [
      `# ${fullName}`,
      `**Target Role:** ${targetRole}`,
      `**Education:** ${degreeLine}`,
      '',
      `## Professional Summary`,
      intro,
      '',
      `## Technical Skills`,
      skills.length > 0 ? skills.join(' • ') : 'Update your profile skills to populate this section.',
      '',
      `## Featured Projects`,
      projectsBlock,
    ].join('\n');
  }, [fullName, profile, targetRole, tone, skills, allShowcases]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="AI HUB • SHOWCASE GENERATOR"
          currentPage="AI Portfolio Builder"
          title="AI Portfolio & README Builder"
          description="Transform your verified academic profile, skill tags, and CollabNet builds into a ready-to-share portfolio summary."
          actions={
            <Link
              to="/student/profile"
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
              View Public Portfolio
            </Link>
          }
        />

        {loading ? (
          <SubPageGridSkeleton count={2} />
        ) : (
          <div className="sd-grid">
            {/* Left Column: Live Generated Portfolio Preview */}
            <div className="sd-col-left">
              <section className="sd-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span className="sd-badge sd-badge-blue">Live Preview</span>
                    <h2 style={{ margin: '6px 0 0 0', fontSize: '17px', fontWeight: 800 }}>
                      Generated Portfolio Markdown
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="btn btn-primary"
                    style={{ cursor: 'pointer' }}
                  >
                    {copied ? '✓ Copied to Clipboard' : 'Copy Markdown'}
                  </button>
                </div>

                <pre
                  style={{
                    margin: 0,
                    padding: '18px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--off-white)',
                    border: '1px solid var(--border)',
                    color: 'var(--black)',
                    fontSize: '12.5px',
                    lineHeight: 1.65,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  }}
                >
                  {generatedMarkdown}
                </pre>
              </section>
            </div>

            {/* Right Column: Configuration & Indexed Profile Sources */}
            <aside className="sd-col-right" aria-label="Portfolio generator settings">
              <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
                  Customize Output
                </h2>

                <div className="form-group">
                  <label htmlFor="pb-role">Target Role Headline</label>
                  <input
                    id="pb-role"
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g., Frontend Engineer, AI Researcher"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="pb-tone">Summary Style</label>
                  <select
                    id="pb-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                  >
                    <option value="concise">Concise (Recruiter / GitHub README)</option>
                    <option value="detailed">Detailed (Include Full Bio &amp; Experience)</option>
                  </select>
                </div>
              </section>

              <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
                  Indexed Profile Sources
                </h2>
                <div style={{ fontSize: '12.5px', color: 'var(--gray)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Verified Skills:</span>
                    <strong style={{ color: 'var(--black)' }}>{skills.length}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Portfolio Items:</span>
                    <strong style={{ color: 'var(--black)' }}>{portfolioItems.length}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Active Builds:</span>
                    <strong style={{ color: 'var(--black)' }}>{projects.length}</strong>
                  </div>
                </div>

                <div style={{ marginTop: '8px', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <Link to="/student/profile" className="btn btn-outline" style={{ width: '100%', textAlign: 'center' }}>
                    + Add Showcase Item
                  </Link>
                  <Link to="/student-onboarding" className="btn btn-outline" style={{ width: '100%', textAlign: 'center' }}>
                    Edit Academic Details
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}