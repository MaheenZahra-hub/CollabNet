import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';
import {
  getStudentProfile,
  getStudentFirestoreDoc,
} from '../../../services/studentService';
import {
  fetchStudentPortfolio,
  saveStudentPortfolio,
} from '../../../models/studentEcosystemService';
import {
  PORTFOLIO_SECTION_KEYS,
  buildPortfolioFromProfile,
} from '../../../models/studentModels';
import {
  generatePortfolioBioDraft,
  generatePortfolioProjectDescriptionDraft,
} from '../../../services/aiService';
import SubPageHeader from '../../student/components/SubPageHeader';
import { SubPageGridSkeleton } from '../../student/components/SubPageEmptyState';

const PORTFOLIO_VIEW_PATH = '/student/portfolio';
const PROFILE_EDIT_PATH = '/student/profile';

const SECTION_LABELS = {
  education: 'Education',
  skills: 'Skills',
  experience: 'Experience',
  certifications: 'Certifications',
  achievements: 'Achievements',
  projects: 'Projects',
};

const EMPTY_DRAFTS = {
  education: { institution: '', degree: '', field: '', startYear: '', endYear: '' },
  skills: { name: '', level: '' },
  experience: { role: '', organization: '', duration: '', description: '' },
  certifications: { title: '', issuer: '', date: '', credentialUrl: '' },
  achievements: { title: '', issuerOrEvent: '', date: '', description: '' },
  projects: { title: '', role: '', description: '', techStackText: '', link: '' },
};

const makeItemId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export default function PortfolioBuilder() {
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [newItems, setNewItems] = useState(EMPTY_DRAFTS);
  const [editingKey, setEditingKey] = useState('');
  const [editingDraft, setEditingDraft] = useState(null);

  // Draft generation states (kept strictly in local state until student saves portfolio)
  const [generatingBio, setGeneratingBio] = useState(false);
  const [hasBioDraft, setHasBioDraft] = useState(false);
  const [generatingProjectKey, setGeneratingProjectKey] = useState('');
  const [generatedProjectKeys, setGeneratedProjectKeys] = useState({});

  useEffect(() => {
    let mounted = true;

    async function loadPortfolioData() {
      if (!activeUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage('');

        let profileDoc = null;
        try {
          const res = await getStudentProfile(activeUser.uid);
          profileDoc = res?.data || null;
        } catch {
          profileDoc = await getStudentFirestoreDoc(activeUser.uid).catch(() => null);
        }

        const savedPortfolio = await fetchStudentPortfolio(activeUser.uid).catch(() => null);

        if (!mounted) return;
        setProfile(profileDoc);
        setPortfolio(buildPortfolioFromProfile(activeUser.uid, profileDoc, savedPortfolio));
      } catch (err) {
        console.error('Failed to load portfolio data:', err);
        if (mounted) {
          setErrorMessage(err?.message || 'Could not load profile or portfolio data.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadPortfolioData();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid]);

  const activeSections = useMemo(
    () =>
      portfolio?.sections || {
        education: [],
        skills: [],
        experience: [],
        certifications: [],
        achievements: [],
        projects: [],
      },
    [portfolio?.sections]
  );

  const includedSections = useMemo(
    () =>
      portfolio?.includedSections || {
        education: true,
        skills: true,
        experience: true,
        certifications: true,
        achievements: true,
        projects: true,
      },
    [portfolio?.includedSections]
  );

  const handleToggleSection = (sectionKey) => {
    setStatusMessage('');
    setPortfolio((prev) => {
      if (!prev) return prev;
      const current = Boolean(prev.includedSections?.[sectionKey]);
      return {
        ...prev,
        includedSections: {
          ...prev.includedSections,
          [sectionKey]: !current,
        },
      };
    });
  };

  const handleReimportFromProfile = () => {
    if (!activeUser?.uid || !portfolio) return;
    setStatusMessage('');
    setErrorMessage('');
    const freshFromProfile = buildPortfolioFromProfile(activeUser.uid, profile, null);
    setPortfolio((prev) => ({
      ...prev,
      title: freshFromProfile.title,
      summary: freshFromProfile.summary,
      tagline: freshFromProfile.tagline,
      sections: freshFromProfile.sections,
    }));
    setStatusMessage('Imported available details from your student profile. Save to persist.');
  };

  const handleGenerateBioDraft = async () => {
    if (!portfolio || generatingBio) return;
    setErrorMessage('');
    setStatusMessage('');
    setGeneratingBio(true);

    try {
      const skillNames = [
        ...(Array.isArray(profile?.skills) ? profile.skills : []),
        ...((portfolio.sections?.skills || []).map((s) => s?.name).filter(Boolean)),
      ];
      const highlightNotes = [
        ...((portfolio.sections?.experience || [])
          .map((e) => [e?.role, e?.organization, e?.description].filter(Boolean).join(' - '))
          .filter(Boolean)),
        ...((portfolio.sections?.achievements || [])
          .map((a) => [a?.title, a?.issuerOrEvent].filter(Boolean).join(' - '))
          .filter(Boolean)),
      ];

      const result = await generatePortfolioBioDraft({
        fullName: profile?.fullName || profile?.name || activeUser?.displayName || '',
        degree: profile?.degree || '',
        university: profile?.university || '',
        semester: profile?.semester || '',
        graduationYear: profile?.graduationYear || '',
        skills: skillNames,
        interests: Array.isArray(profile?.interests) ? profile.interests : [],
        highlights: highlightNotes,
      });

      if (!result?.draft) {
        throw new Error('No bio draft was returned.');
      }

      setPortfolio((prev) => ({
        ...prev,
        summary: result.draft,
      }));
      setHasBioDraft(true);

      const warningText = Array.isArray(result.warnings) && result.warnings[0]
        ? ` ${result.warnings[0]}`
        : '';
      setStatusMessage(
        `Bio draft generated. Review or edit it, then click Save Portfolio to keep changes.${warningText}`
      );
    } catch (err) {
      console.error('Failed to generate bio draft:', err);
      setErrorMessage(err?.message || 'Could not generate bio draft.');
    } finally {
      setGeneratingBio(false);
    }
  };

  const handleGenerateProjectDescDraft = async ({
    key,
    title,
    role = '',
    techStack = [],
    existingDescription = '',
    onApplyDraft,
  }) => {
    if (generatingProjectKey) return;
    const trimmedTitle = String(title || '').trim();
    if (!trimmedTitle) {
      setErrorMessage('Enter a project title first before generating a description.');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setGeneratingProjectKey(key);

    try {
      const facts = [];
      if (role) facts.push(`Role: ${role}`);
      if (existingDescription.trim()) facts.push(`Notes: ${existingDescription.trim()}`);

      const result = await generatePortfolioProjectDescriptionDraft({
        title: trimmedTitle,
        role,
        techStack,
        facts,
        existingDescription,
      });

      if (!result?.draft) {
        throw new Error('No project description draft was returned.');
      }

      onApplyDraft(result.draft);
      setGeneratedProjectKeys((prev) => ({ ...prev, [key]: true }));

      const warningText = Array.isArray(result.warnings) && result.warnings[0]
        ? ` ${result.warnings[0]}`
        : '';
      setStatusMessage(
        `Project description draft generated. Edit as needed and click Save Portfolio to save.${warningText}`
      );
    } catch (err) {
      console.error('Failed to generate project description draft:', err);
      setErrorMessage(err?.message || 'Could not generate project description draft.');
    } finally {
      setGeneratingProjectKey('');
    }
  };

  const handleAddItem = (sectionKey) => {
    if (!portfolio) return;
    setErrorMessage('');
    setStatusMessage('');

    const draft = newItems[sectionKey];
    let createdItem = null;

    if (sectionKey === 'education') {
      if (!draft.institution.trim() && !draft.degree.trim()) {
        setErrorMessage('Enter at least an institution or degree for Education.');
        return;
      }
      createdItem = {
        id: makeItemId('edu'),
        institution: draft.institution.trim(),
        degree: draft.degree.trim(),
        field: draft.field.trim(),
        startYear: draft.startYear.trim(),
        endYear: draft.endYear.trim(),
        source: 'custom',
      };
    } else if (sectionKey === 'skills') {
      if (!draft.name.trim()) {
        setErrorMessage('Enter a skill name before adding.');
        return;
      }
      createdItem = {
        id: makeItemId('skill'),
        name: draft.name.trim(),
        level: draft.level.trim(),
        source: 'custom',
      };
    } else if (sectionKey === 'experience') {
      if (!draft.role.trim() && !draft.description.trim()) {
        setErrorMessage('Enter a role or description for Experience.');
        return;
      }
      createdItem = {
        id: makeItemId('exp'),
        role: draft.role.trim() || 'Experience Entry',
        organization: draft.organization.trim(),
        duration: draft.duration.trim(),
        description: draft.description.trim(),
        source: 'custom',
      };
    } else if (sectionKey === 'certifications') {
      if (!draft.title.trim()) {
        setErrorMessage('Enter a certification title before adding.');
        return;
      }
      createdItem = {
        id: makeItemId('cert'),
        title: draft.title.trim(),
        issuer: draft.issuer.trim(),
        date: draft.date.trim(),
        credentialUrl: draft.credentialUrl.trim(),
        source: 'custom',
      };
    } else if (sectionKey === 'achievements') {
      if (!draft.title.trim()) {
        setErrorMessage('Enter an achievement title before adding.');
        return;
      }
      createdItem = {
        id: makeItemId('ach'),
        title: draft.title.trim(),
        issuerOrEvent: draft.issuerOrEvent.trim(),
        date: draft.date.trim(),
        description: draft.description.trim(),
        source: 'custom',
      };
    } else if (sectionKey === 'projects') {
      if (!draft.title.trim()) {
        setErrorMessage('Enter a project title before adding.');
        return;
      }
      const techStack = (draft.techStackText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      createdItem = {
        id: makeItemId('proj'),
        title: draft.title.trim(),
        role: draft.role.trim(),
        description: draft.description.trim(),
        techStack,
        link: draft.link.trim(),
        source: 'custom',
      };
    }

    if (!createdItem) return;

    setPortfolio((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: [...(prev.sections?.[sectionKey] || []), createdItem],
      },
    }));

    setNewItems((prev) => ({
      ...prev,
      [sectionKey]: { ...EMPTY_DRAFTS[sectionKey] },
    }));
    if (sectionKey === 'projects') {
      setGeneratedProjectKeys((prev) => {
        const next = { ...prev };
        delete next.new;
        return next;
      });
    }
  };

  const startEditing = (sectionKey, item) => {
    setEditingKey(`${sectionKey}:${item.id}`);
    if (sectionKey === 'projects') {
      setEditingDraft({
        ...item,
        techStackText: Array.isArray(item.techStack) ? item.techStack.join(', ') : '',
      });
    } else {
      setEditingDraft({ ...item });
    }
  };

  const cancelEditing = () => {
    setEditingKey('');
    setEditingDraft(null);
  };

  const saveEditedItem = (sectionKey, itemId) => {
    if (!editingDraft) return;

    let updatedItem = { ...editingDraft };
    if (sectionKey === 'projects') {
      const techStack = (editingDraft.techStackText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const { techStackText: _ignored, ...rest } = editingDraft;
      updatedItem = { ...rest, techStack };
    }

    setPortfolio((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: (prev.sections?.[sectionKey] || []).map((entry) =>
          entry.id === itemId ? updatedItem : entry
        ),
      },
    }));

    cancelEditing();
  };

  const removeItem = (sectionKey, itemId) => {
    setPortfolio((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: (prev.sections?.[sectionKey] || []).filter((entry) => entry.id !== itemId),
      },
    }));
    if (editingKey === `${sectionKey}:${itemId}`) {
      cancelEditing();
    }
  };

  const handleSavePortfolio = async (e) => {
    e.preventDefault();
    if (!activeUser?.uid || !portfolio) return;

    setSaving(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const saved = await saveStudentPortfolio(activeUser.uid, {
        ...portfolio,
        title: (portfolio.title || '').trim() || 'My Portfolio',
        summary: (portfolio.summary || '').trim(),
        tagline: (portfolio.tagline || '').trim(),
      });
      setPortfolio(buildPortfolioFromProfile(activeUser.uid, profile, saved));
      setStatusMessage('Portfolio saved to your account without modifying your student profile.');
    } catch (err) {
      console.error('Failed to save portfolio:', err);
      setErrorMessage(err?.message || 'Could not save portfolio. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderSectionItems = (sectionKey) => {
    const items = activeSections[sectionKey] || [];
    if (items.length === 0) {
      return (
        <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--gray)' }}>
          No {SECTION_LABELS[sectionKey].toLowerCase()} items yet. Add one below.
        </p>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {items.map((item) => {
          const isEditing = editingKey === `${sectionKey}:${item.id}`;

          if (isEditing && editingDraft) {
            const editGenKey = `edit:${item.id}`;
            const isGeneratingEditDesc = generatingProjectKey === editGenKey;
            const editTechStack = (editingDraft.techStackText || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean);

            return (
              <div
                key={item.id}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--off-white)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {sectionKey === 'education' && (
                  <>
                    <input
                      type="text"
                      placeholder="Institution"
                      value={editingDraft.institution || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, institution: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Degree"
                      value={editingDraft.degree || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, degree: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Field / Semester"
                      value={editingDraft.field || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, field: e.target.value }))
                      }
                    />
                  </>
                )}

                {sectionKey === 'skills' && (
                  <>
                    <input
                      type="text"
                      placeholder="Skill name"
                      value={editingDraft.name || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, name: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Proficiency (optional)"
                      value={editingDraft.level || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, level: e.target.value }))
                      }
                    />
                  </>
                )}

                {sectionKey === 'experience' && (
                  <>
                    <input
                      type="text"
                      placeholder="Role"
                      value={editingDraft.role || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, role: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Organization"
                      value={editingDraft.organization || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, organization: e.target.value }))
                      }
                    />
                    <textarea
                      rows={2}
                      placeholder="Description"
                      value={editingDraft.description || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, description: e.target.value }))
                      }
                    />
                  </>
                )}

                {sectionKey === 'certifications' && (
                  <>
                    <input
                      type="text"
                      placeholder="Certification title"
                      value={editingDraft.title || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, title: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Issuer"
                      value={editingDraft.issuer || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, issuer: e.target.value }))
                      }
                    />
                  </>
                )}

                {sectionKey === 'achievements' && (
                  <>
                    <input
                      type="text"
                      placeholder="Achievement title"
                      value={editingDraft.title || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, title: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Event / Issuer"
                      value={editingDraft.issuerOrEvent || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, issuerOrEvent: e.target.value }))
                      }
                    />
                    <textarea
                      rows={2}
                      placeholder="Details"
                      value={editingDraft.description || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, description: e.target.value }))
                      }
                    />
                  </>
                )}

                {sectionKey === 'projects' && (
                  <>
                    <input
                      type="text"
                      placeholder="Project title"
                      value={editingDraft.title || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, title: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Role"
                      value={editingDraft.role || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, role: e.target.value }))
                      }
                    />
                    <textarea
                      rows={2}
                      placeholder="Description"
                      value={editingDraft.description || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, description: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Tech stack (comma-separated)"
                      value={editingDraft.techStackText || ''}
                      onChange={(e) =>
                        setEditingDraft((d) => ({ ...d, techStackText: e.target.value }))
                      }
                    />
                    <div>
                      <button
                        type="button"
                        disabled={isGeneratingEditDesc}
                        onClick={() =>
                          handleGenerateProjectDescDraft({
                            key: editGenKey,
                            title: editingDraft.title,
                            role: editingDraft.role,
                            techStack: editTechStack,
                            existingDescription: editingDraft.description,
                            onApplyDraft: (draftText) =>
                              setEditingDraft((d) => ({ ...d, description: draftText })),
                          })
                        }
                        className="btn btn-outline"
                        style={{ padding: '5px 11px', fontSize: '12px', cursor: 'pointer' }}
                      >
                        {isGeneratingEditDesc
                          ? 'Generating...'
                          : generatedProjectKeys[editGenKey]
                          ? 'Regenerate Description'
                          : 'Generate Description'}
                      </button>
                    </div>
                  </>
                )}

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEditedItem(sectionKey, item.id)}
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    Apply Edit
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--off-white)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <div style={{ fontSize: '13px', color: 'var(--dark-gray)' }}>
                {sectionKey === 'education' && (
                  <>
                    <strong>{item.degree || 'Degree'}</strong>
                    {item.institution ? ` — ${item.institution}` : ''}
                    {(item.field || item.endYear) && (
                      <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '2px' }}>
                        {[item.field, item.endYear].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </>
                )}

                {sectionKey === 'skills' && (
                  <>
                    <strong>{item.name}</strong>
                    {item.level ? ` (${item.level})` : ''}
                  </>
                )}

                {sectionKey === 'experience' && (
                  <>
                    <strong>{item.role}</strong>
                    {item.organization ? ` • ${item.organization}` : ''}
                    {item.description && (
                      <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                        {item.description}
                      </div>
                    )}
                  </>
                )}

                {sectionKey === 'certifications' && (
                  <>
                    <strong>{item.title}</strong>
                    {item.issuer ? ` — ${item.issuer}` : ''}
                    {item.date ? ` (${item.date})` : ''}
                  </>
                )}

                {sectionKey === 'achievements' && (
                  <>
                    <strong>{item.title}</strong>
                    {item.issuerOrEvent ? ` — ${item.issuerOrEvent}` : ''}
                    {item.description && (
                      <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                        {item.description}
                      </div>
                    )}
                  </>
                )}

                {sectionKey === 'projects' && (
                  <>
                    <strong>{item.title}</strong>
                    {item.role ? ` • ${item.role}` : ''}
                    {item.description && (
                      <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '3px' }}>
                        {item.description}
                      </div>
                    )}
                    {Array.isArray(item.techStack) && item.techStack.length > 0 && (
                      <div style={{ fontSize: '11.5px', color: 'var(--blue)', marginTop: '4px' }}>
                        {item.techStack.join(', ')}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => startEditing(sectionKey, item)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--blue)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(sectionKey, item.id)}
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
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderAddForm = (sectionKey) => {
    const draft = newItems[sectionKey];
    const updateDraft = (field, val) =>
      setNewItems((prev) => ({
        ...prev,
        [sectionKey]: { ...prev[sectionKey], [field]: val },
      }));

    const isGeneratingNewProject = generatingProjectKey === 'new';
    const newProjectTechStack = (draft?.techStackText || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    return (
      <div
        style={{
          marginTop: '12px',
          paddingTop: '12px',
          borderTop: '1px solid #F1F5F9',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {sectionKey === 'education' && (
          <div className="onboarding-grid-2">
            <input
              type="text"
              placeholder="Institution"
              value={draft.institution}
              onChange={(e) => updateDraft('institution', e.target.value)}
            />
            <input
              type="text"
              placeholder="Degree"
              value={draft.degree}
              onChange={(e) => updateDraft('degree', e.target.value)}
            />
          </div>
        )}

        {sectionKey === 'skills' && (
          <div className="onboarding-grid-2">
            <input
              type="text"
              placeholder="Add skill (e.g., React, Python)"
              value={draft.name}
              onChange={(e) => updateDraft('name', e.target.value)}
            />
            <input
              type="text"
              placeholder="Level (optional, e.g., Intermediate)"
              value={draft.level}
              onChange={(e) => updateDraft('level', e.target.value)}
            />
          </div>
        )}

        {sectionKey === 'experience' && (
          <>
            <div className="onboarding-grid-2">
              <input
                type="text"
                placeholder="Role / Title"
                value={draft.role}
                onChange={(e) => updateDraft('role', e.target.value)}
              />
              <input
                type="text"
                placeholder="Organization"
                value={draft.organization}
                onChange={(e) => updateDraft('organization', e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="Summary or responsibilities"
              value={draft.description}
              onChange={(e) => updateDraft('description', e.target.value)}
            />
          </>
        )}

        {sectionKey === 'certifications' && (
          <div className="onboarding-grid-2">
            <input
              type="text"
              placeholder="Certification title"
              value={draft.title}
              onChange={(e) => updateDraft('title', e.target.value)}
            />
            <input
              type="text"
              placeholder="Issuer / Date"
              value={draft.issuer}
              onChange={(e) => updateDraft('issuer', e.target.value)}
            />
          </div>
        )}

        {sectionKey === 'achievements' && (
          <div className="onboarding-grid-2">
            <input
              type="text"
              placeholder="Achievement / Award title"
              value={draft.title}
              onChange={(e) => updateDraft('title', e.target.value)}
            />
            <input
              type="text"
              placeholder="Event or details"
              value={draft.issuerOrEvent}
              onChange={(e) => updateDraft('issuerOrEvent', e.target.value)}
            />
          </div>
        )}

        {sectionKey === 'projects' && (
          <>
            <div className="onboarding-grid-2">
              <input
                type="text"
                placeholder="Project title"
                value={draft.title}
                onChange={(e) => updateDraft('title', e.target.value)}
              />
              <input
                type="text"
                placeholder="Tech stack (comma-separated)"
                value={draft.techStackText}
                onChange={(e) => updateDraft('techStackText', e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="Short project description"
              value={draft.description}
              onChange={(e) => updateDraft('description', e.target.value)}
            />
          </>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => handleAddItem(sectionKey)}
            className="btn btn-outline"
            style={{ padding: '7px 14px', fontSize: '12px', cursor: 'pointer' }}
          >
            + Add {SECTION_LABELS[sectionKey]}
          </button>

          {sectionKey === 'projects' && (
            <button
              type="button"
              disabled={isGeneratingNewProject}
              onClick={() =>
                handleGenerateProjectDescDraft({
                  key: 'new',
                  title: draft.title,
                  role: draft.role,
                  techStack: newProjectTechStack,
                  existingDescription: draft.description,
                  onApplyDraft: (draftText) => updateDraft('description', draftText),
                })
              }
              className="btn btn-outline"
              style={{ padding: '7px 14px', fontSize: '12px', cursor: 'pointer' }}
            >
              {isGeneratingNewProject
                ? 'Generating...'
                : generatedProjectKeys.new
                ? 'Regenerate Description'
                : 'Generate Description'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        <SubPageHeader
          sectionLabel="PORTFOLIO WORKSPACE"
          currentPage="Portfolio Builder"
          title="Create & Customize Portfolio"
          description="Build your portfolio from your student profile, select included sections, and save changes without altering your profile."
          actions={
            <Link
              to={PORTFOLIO_VIEW_PATH}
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
              View Portfolio
            </Link>
          }
        />

        {statusMessage && (
          <div
            role="status"
            style={{
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: 'var(--blue-light)',
              border: '1px solid var(--blue-border)',
              color: 'var(--blue-dark)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            style={{
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              color: '#9F1239',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {errorMessage}
          </div>
        )}

        {loading || !portfolio ? (
          <SubPageGridSkeleton count={2} />
        ) : (
          <form onSubmit={handleSavePortfolio} className="sd-grid">
            <div className="sd-col-left">
              <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Portfolio Overview</h2>
                  <button
                    type="button"
                    onClick={handleReimportFromProfile}
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }}
                  >
                    Import from Profile
                  </button>
                </div>

                <div className="form-group">
                  <label htmlFor="pf-doc-title">Portfolio Title</label>
                  <input
                    id="pf-doc-title"
                    type="text"
                    value={portfolio.title || ''}
                    onChange={(e) =>
                      setPortfolio((prev) => ({ ...prev, title: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <label htmlFor="pf-doc-summary" style={{ margin: 0 }}>
                      Portfolio Summary
                    </label>
                    <button
                      type="button"
                      disabled={generatingBio}
                      onClick={handleGenerateBioDraft}
                      className="btn btn-outline"
                      style={{ padding: '5px 11px', fontSize: '12px', cursor: 'pointer' }}
                    >
                      {generatingBio
                        ? 'Generating...'
                        : hasBioDraft
                        ? 'Regenerate Bio'
                        : 'Generate Bio'}
                    </button>
                  </div>
                  <textarea
                    id="pf-doc-summary"
                    rows={3}
                    value={portfolio.summary || ''}
                    onChange={(e) =>
                      setPortfolio((prev) => ({ ...prev, summary: e.target.value }))
                    }
                  />
                </div>
              </section>

              {PORTFOLIO_SECTION_KEYS.map((sectionKey) => {
                const isIncluded = Boolean(includedSections[sectionKey]);
                return (
                  <section
                    key={sectionKey}
                    className="sd-card"
                    style={{
                      padding: '22px',
                      opacity: isIncluded ? 1 : 0.72,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '12px',
                        gap: '12px',
                      }}
                    >
                      <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
                        {SECTION_LABELS[sectionKey]} ({(activeSections[sectionKey] || []).length})
                      </h2>

                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--blue-dark)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isIncluded}
                          onChange={() => handleToggleSection(sectionKey)}
                        />
                        Include Section
                      </label>
                    </div>

                    {renderSectionItems(sectionKey)}
                    {renderAddForm(sectionKey)}
                  </section>
                );
              })}
            </div>

            <aside className="sd-col-right">
              <section className="sd-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
                  Included Sections
                </h2>

                {PORTFOLIO_SECTION_KEYS.map((sectionKey) => (
                  <label
                    key={sectionKey}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                      color: 'var(--dark-gray)',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{SECTION_LABELS[sectionKey]}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(includedSections[sectionKey])}
                      onChange={() => handleToggleSection(sectionKey)}
                    />
                  </label>
                ))}

                <div style={{ marginTop: '8px', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn-primary"
                    style={{ width: '100%', cursor: 'pointer' }}
                  >
                    {saving ? 'Saving Portfolio...' : 'Save Portfolio'}
                  </button>
                  <Link
                    to={PROFILE_EDIT_PATH}
                    className="btn btn-outline"
                    style={{ width: '100%', textAlign: 'center' }}
                  >
                    Edit Source Profile
                  </Link>
                </div>
              </section>
            </aside>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
