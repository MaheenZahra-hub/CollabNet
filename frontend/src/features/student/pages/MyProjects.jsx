import { useState, useEffect, useMemo } from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import ComingSoonCard from '../../../components/ui/ComingSoonCard';
import { useAuth } from '../../../context/authContext';
import {
  getStudentProjects,
  createStudentProject,
  updateStudentProject,
  deleteStudentProject,
} from '../../../services/teamService';
import SubPageHeader from '../components/SubPageHeader';
import SubPageFilterBar from '../components/SubPageFilterBar';
import SubPageEmptyState, { SubPageGridSkeleton } from '../components/SubPageEmptyState';

const SHOW_COMING_SOON = true;

export default function MyProjects() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formState, setFormState] = useState({
    title: '',
    domain: 'Web & Full-Stack',
    status: 'Recruiting',
    openRoles: 2,
    skillsText: '',
    description: '',
  });

  useEffect(() => {
    if (SHOW_COMING_SOON) {
      setLoading(false);
      return;
    }

    let mounted = true;
    async function fetchProjects() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const list = await getStudentProjects(activeUser.uid);
        if (mounted) setProjects(list);
      } catch (err) {
        console.error('Failed to fetch student projects:', err);
        if (mounted) setError('Could not load your projects right now.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchProjects();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .filter((proj) => {
        const matchesStatus =
          statusFilter === 'all' || (proj.status || '').toLowerCase() === statusFilter;
        const matchesSearch =
          !q ||
          (proj.title || '').toLowerCase().includes(q) ||
          (proj.description || '').toLowerCase().includes(q) ||
          (proj.domain || '').toLowerCase().includes(q) ||
          (proj.skillsNeeded || []).some((s) => s.toLowerCase().includes(q));
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'roles') return (b.openRoles || 0) - (a.openRoles || 0);
        return 0;
      });
  }, [projects, searchQuery, statusFilter, sortBy]);

  if (SHOW_COMING_SOON) {
    return (
      <div className="sd-shell">
        <Navbar />
        <main className="sd-main">
          <ComingSoonCard
            eyebrow="PROJECT WORKSPACE"
            title="Projects"
            description="Project workspace features are scheduled for a future update. Your existing project logic is preserved for when it is ready."
          />
        </main>
        <Footer />
      </div>
    );
  }

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!formState.title.trim() || !activeUser?.uid) return;

    setCreating(true);
    setError('');
    try {
      const skillsNeeded = formState.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await createStudentProject(activeUser.uid, {
        ownerName: activeUser.displayName || 'Student',
        title: formState.title,
        domain: formState.domain,
        status: formState.status,
        openRoles: formState.openRoles,
        skillsNeeded,
        description: formState.description,
      });

      setProjects((prev) => [created, ...prev]);
      setFormState({
        title: '',
        domain: 'Web & Full-Stack',
        status: 'Recruiting',
        openRoles: 2,
        skillsText: '',
        description: '',
      });
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create project:', err);
      setError('Could not create project post. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (project) => {
    const nextStatus = project.status === 'Completed' ? 'Recruiting' : 'Completed';
    try {
      await updateStudentProject(project.id, { status: nextStatus });
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
      );
    } catch (err) {
      console.error('Failed to update project status:', err);
    }
  };

  const handleDelete = async (projectId) => {
    try {
      await deleteStudentProject(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All Projects', count: projects.length },
    {
      id: 'recruiting',
      label: 'Recruiting',
      count: projects.filter((p) => (p.status || '').toLowerCase() === 'recruiting').length,
    },
    {
      id: 'active',
      label: 'In Progress',
      count: projects.filter((p) => (p.status || '').toLowerCase() === 'active').length,
    },
    {
      id: 'completed',
      label: 'Completed',
      count: projects.filter((p) => (p.status || '').toLowerCase() === 'completed').length,
    },
  ];

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="PROJECT WORKSPACE"
          currentPage="My Projects"
          title="My Projects & Build Posts"
          description="Create project pitches, specify required tech stacks, and manage your active university builds."
          actions={
            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="sd-focusable"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <span>{showCreateForm ? 'Close Form' : '+ New Project Post'}</span>
            </button>
          }
        />

        {error && (
          <div
            role="alert"
            style={{
              padding: '13px 18px',
              borderRadius: '12px',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              color: '#9F1239',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {showCreateForm && (
          <section className="sd-card" style={{ padding: '24px' }} aria-label="Create project post">
            <h2 style={{ margin: '0 0 16px 0', fontSize: '17px', fontWeight: 800 }}>
              Publish a New Project Post
            </h2>
            <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="onboarding-grid-2">
                <div className="form-group">
                  <label htmlFor="proj-title">Project Title *</label>
                  <input
                    id="proj-title"
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                    placeholder="e.g., Smart Campus Study Group Matcher"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="proj-domain">Domain</label>
                  <select
                    id="proj-domain"
                    value={formState.domain}
                    onChange={(e) => setFormState((s) => ({ ...s, domain: e.target.value }))}
                  >
                    <option value="Web & Full-Stack">Web &amp; Full-Stack</option>
                    <option value="Artificial Intelligence">Artificial Intelligence</option>
                    <option value="Mobile App Development">Mobile App Development</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                    <option value="UI/UX & Product Design">UI/UX &amp; Product Design</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="proj-status">Status</label>
                  <select
                    id="proj-status"
                    value={formState.status}
                    onChange={(e) => setFormState((s) => ({ ...s, status: e.target.value }))}
                  >
                    <option value="Recruiting">Recruiting Teammates</option>
                    <option value="Active">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="proj-roles">Open Roles Needed</label>
                  <input
                    id="proj-roles"
                    type="number"
                    min={1}
                    max={10}
                    value={formState.openRoles}
                    onChange={(e) => setFormState((s) => ({ ...s, openRoles: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="proj-skills">Required Skills (comma-separated)</label>
                <input
                  id="proj-skills"
                  type="text"
                  value={formState.skillsText}
                  onChange={(e) => setFormState((s) => ({ ...s, skillsText: e.target.value }))}
                  placeholder="React, Node.js, Firebase, Figma"
                />
              </div>

              <div className="form-group">
                <label htmlFor="proj-desc">Project Summary &amp; Goals *</label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  required
                  style={{ minHeight: '92px' }}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  placeholder="Describe what you are building, target milestones, and who you are looking to collaborate with..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="btn btn-outline"
                  style={{ cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn btn-primary"
                  style={{ cursor: 'pointer' }}
                >
                  {creating ? 'Publishing...' : 'Publish Project'}
                </button>
              </div>
            </form>
          </section>
        )}

        <SubPageFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search projects by title, domain, or skill..."
          tabs={filterTabs}
          activeTab={statusFilter}
          onTabChange={setStatusFilter}
          sortOptions={[
            { value: 'newest', label: 'Newest First' },
            { value: 'title', label: 'Title (A–Z)' },
            { value: 'roles', label: 'Most Open Roles' },
          ]}
          sortValue={sortBy}
          onSortChange={setSortBy}
        />

        {loading ? (
          <SubPageGridSkeleton count={4} />
        ) : filteredProjects.length === 0 ? (
          <SubPageEmptyState
            title={projects.length === 0 ? 'No project posts yet' : 'No projects match your filters'}
            description={
              projects.length === 0
                ? 'Launch your first project post to attract student developers and designers, or browse teammates ready to collaborate.'
                : 'Try clearing your search term or switching the status filter above.'
            }
            primaryAction={
              projects.length === 0
                ? { label: '+ Create First Project', onClick: () => setShowCreateForm(true) }
                : {
                    label: 'Reset Filters',
                    onClick: () => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    },
                  }
            }
            secondaryAction={{ label: 'Find Teammates', to: '/student/discovery' }}
          />
        ) : (
          <section
            aria-label="Student projects list"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
              gap: '18px',
            }}
          >
            {filteredProjects.map((project) => (
              <article
                key={project.id}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <span className="sd-badge sd-badge-blue">{project.status || 'Recruiting'}</span>
                    <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--gray)' }}>
                      {project.openRoles || 1} open role{(project.openRoles || 1) > 1 ? 's' : ''}
                    </span>
                  </div>

                  <h2 style={{ margin: 0, fontSize: '16.5px', fontWeight: 700, color: 'var(--black)' }}>
                    {project.title}
                  </h2>
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', fontWeight: 600, color: 'var(--blue)' }}>
                    {project.domain || 'Software Project'}
                  </p>
                  <p style={{ margin: '10px 0 0 0', fontSize: '13px', color: 'var(--gray)', lineHeight: 1.6 }}>
                    {project.description}
                  </p>

                  {Array.isArray(project.skillsNeeded) && project.skillsNeeded.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '14px' }}>
                      {project.skillsNeeded.map((skill) => (
                        <span
                          key={skill}
                          style={{
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 600,
                            backgroundColor: 'var(--blue-light)',
                            color: 'var(--blue-dark)',
                            border: '1px solid var(--blue-border)',
                          }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid #F1F5F9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(project)}
                    className="sd-focusable"
                    style={{
                      padding: '8px 13px',
                      borderRadius: '9px',
                      border: '1px solid var(--blue-border)',
                      backgroundColor: 'var(--blue-light)',
                      color: 'var(--blue-dark)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {project.status === 'Completed' ? 'Reopen Recruiting' : 'Mark Completed'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(project.id)}
                    className="sd-focusable"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '9px',
                      border: '1px solid #FECACA',
                      backgroundColor: '#FFF1F2',
                      color: '#B91C1C',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}