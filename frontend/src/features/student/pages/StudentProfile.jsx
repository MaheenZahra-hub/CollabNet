import { Component, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/authContext';
import { useNotification } from '../../../context/notificationContext';
import {
  getStudentFirestoreDoc,
  updateStudentProfile,
} from '../../../services/studentService';
import {
  DEGREE_OPTIONS,
  SEMESTER_OPTIONS,
  UNIVERSITY_OPTIONS,
} from '../../../utils/constants';
import {
  calculateStudentProfileCompletion,
  validateStudentProfile,
} from '../../../utils/formValidation';
import Spinner from '../../../components/ui/Spinner';
import Navbar from '../../../components/layout/Navbar';
import SkillTagInput from '../components/SkillTagInput';

const AVAILABILITY_OPTIONS = [
  'Open to Hackathons & Team Projects',
  'Part-Time Collaborations (5–10 hrs/week)',
  'Research & Thesis Collaboration',
  'Open-Source & Weekend Sprints',
  'Currently Exploring Only',
];

class ProfileErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while rendering the profile page.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="onboarding-alert-error" style={{ margin: '24px' }}>
          <strong>Unable to load profile:</strong> {this.state.message}
        </div>
      );
    }
    return this.props.children;
  }
}

function StudentAvatar({ photoUrl, name, size = 60 }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const initials = (name || 'Student')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '16px',
          objectFit: 'cover',
          border: '1px solid #cbd5e1',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '16px',
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: '20px',
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

function TagChipField({ id, label, placeholder, items, onChange }) {
  const [inputVal, setInputVal] = useState('');

  const addTag = (raw) => {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean || clean.length > 40) return;
    if (items.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setInputVal('');
      return;
    }
    if (items.length >= 20) return;
    onChange([...items, clean]);
    setInputVal('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputVal);
    } else if (e.key === 'Backspace' && !inputVal && items.length > 0) {
      onChange(items.slice(0, -1));
    }
  };

  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '8px 12px',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        {items.map((tag) => (
          <span
            key={tag}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #bfdbfe',
            }}
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(items.filter((t) => t !== tag))}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#1d4ed8',
                cursor: 'pointer',
                fontWeight: 700,
                padding: 0,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={inputVal}
          placeholder={placeholder}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => addTag(inputVal)}
          style={{
            border: 'none',
            outline: 'none',
            flex: '1 1 160px',
            minWidth: '140px',
            padding: '4px 0',
          }}
        />
      </div>
    </div>
  );
}

function ReadOnlyChips({ items, emptyText }) {
  if (!Array.isArray(items) || items.length === 0) {
    return <p style={{ margin: 0, fontSize: '13px', color: '#64748b', fontStyle: 'italic' }}>{emptyText}</p>;
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {items.map((item) => (
        <span
          key={item}
          style={{
            padding: '5px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            border: '1px solid #bfdbfe',
          }}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function SaveConfirmationModal({ isOpen, saving, onCancel, onConfirm }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-save-title"
      aria-describedby="confirm-save-desc"
      onClick={() => {
        if (!saving) onCancel();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 10000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.18)',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <div
            aria-hidden="true"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
          </div>
          <h2
            id="confirm-save-title"
            style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}
          >
            Save Profile Changes?
          </h2>
        </div>

        <p
          id="confirm-save-desc"
          style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}
        >
          Are you sure you want to update your student profile? Your updated academic details, skills, and links will immediately reflect across your dashboard and AI teammate discovery.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn btn-outline"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className="btn btn-primary"
          >
            {saving && <Spinner size="small" inline label="Saving profile" />}
            {saving ? 'Saving...' : 'Confirm & Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

function StudentProfileContent() {
  const { user, currentUser, studentProfile, updateStudentProfileState } = useAuth();
  const { showNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const activeUser = user || currentUser;

  const isEditRoute = location.pathname === '/profile/edit' || location.search.includes('edit=true');
  const [isEditing, setIsEditing] = useState(isEditRoute);

  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [profileDoc, setProfileDoc] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    photoUrl: '',
    headline: '',
    bio: '',
    university: '',
    customUniversity: '',
    degree: '',
    customDegree: '',
    semester: '',
    graduationYear: new Date().getFullYear() + 1,
    skills: [],
    tools: [],
    softSkills: [],
    interests: [],
    careerGoals: '',
    experience: '',
    projectsSummary: '',
    certifications: '',
    availability: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    alternateEmail: '',
    phone: '',
  });

  useEffect(() => {
    setIsEditing(location.pathname === '/profile/edit' || location.search.includes('edit=true'));
  }, [location.pathname, location.search]);

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      if (!activeUser?.uid) {
        setInitialLoading(false);
        return;
      }

      try {
        const existing = studentProfile || (await getStudentFirestoreDoc(activeUser.uid));
        if (!isMounted) return;

        if (existing) {
          setProfileDoc(existing);
          const matchedUni = UNIVERSITY_OPTIONS.includes(existing.university)
            ? existing.university
            : existing.university
            ? 'Other'
            : '';
          const matchedDegree = DEGREE_OPTIONS.includes(existing.degree)
            ? existing.degree
            : existing.degree
            ? 'Other'
            : '';

          setFormData((prev) => ({
            ...prev,
            fullName: existing.fullName || existing.name || activeUser.displayName || '',
            photoUrl: existing.photoUrl || '',
            headline: existing.headline || '',
            bio: existing.bio || '',
            university: matchedUni,
            customUniversity: matchedUni === 'Other' ? existing.university : '',
            degree: matchedDegree,
            customDegree: matchedDegree === 'Other' ? existing.degree : '',
            semester: existing.semester || '',
            graduationYear: existing.graduationYear || prev.graduationYear,
            skills: Array.isArray(existing.skills) ? existing.skills : [],
            tools: Array.isArray(existing.tools) ? existing.tools : [],
            softSkills: Array.isArray(existing.softSkills) ? existing.softSkills : [],
            interests: Array.isArray(existing.interests) ? existing.interests : [],
            careerGoals: existing.careerGoals || '',
            experience: existing.experience || '',
            projectsSummary: existing.projectsSummary || '',
            certifications: existing.certifications || '',
            availability: existing.availability || '',
            githubUrl: existing.links?.github || '',
            linkedinUrl: existing.links?.linkedin || '',
            portfolioUrl: existing.links?.portfolio || '',
            alternateEmail: existing.alternateEmail || '',
            phone: existing.phone || '',
          }));
        } else if (activeUser.displayName) {
          setFormData((prev) => ({ ...prev, fullName: activeUser.displayName }));
        }
      } catch (err) {
        console.error('Failed to hydrate student profile:', err);
        if (isMounted) {
          setSubmitError('Could not load your profile details. Please refresh.');
        }
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [activeUser?.uid, activeUser?.displayName, studentProfile]);

  const buildNormalizedPayload = (state) => ({
    ...state,
    university: state.university === 'Other' ? state.customUniversity : state.university,
    degree: state.degree === 'Other' ? state.customDegree : state.degree,
  });

  const startEditing = () => {
    setSubmitError('');
    setFieldErrors({});
    setSubmittedOnce(false);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setSubmitError('');
    setFieldErrors({});
    setSubmittedOnce(false);
    setShowConfirmModal(false);
    setPendingPayload(null);
    setIsEditing(false);
    if (location.pathname === '/profile/edit' || location.search.includes('edit=true')) {
      navigate('/student/profile', { replace: true });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextState = { ...formData, [name]: value };
    setFormData(nextState);
    setSubmitError('');

    if (submittedOnce) {
      setFieldErrors(validateStudentProfile(buildNormalizedPayload(nextState)));
    }
  };

  const handleSkillsChange = (nextSkills) => {
    const nextState = { ...formData, skills: nextSkills };
    setFormData(nextState);
    if (submittedOnce) {
      setFieldErrors(validateStudentProfile(buildNormalizedPayload(nextState)));
    }
  };

  // Step 1: Validate inputs and open confirmation popup
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (saving) return;

    setSubmittedOnce(true);
    setSubmitError('');

    const normalizedPayload = buildNormalizedPayload(formData);
    const errors = validateStudentProfile(normalizedPayload);
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      setSubmitError('Please fix the highlighted fields before saving.');
      return;
    }

    if (!activeUser?.uid) {
      setSubmitError('Session expired. Please sign in again.');
      return;
    }

    setPendingPayload(normalizedPayload);
    setShowConfirmModal(true);
  };

  // Step 2: Persist updates once user confirms in popup
  const handleConfirmSave = async () => {
    if (saving || !pendingPayload || !activeUser?.uid) return;

    setSaving(true);
    setSubmitError('');
    try {
      const savedProfile = await updateStudentProfile(activeUser.uid, pendingPayload);
      setProfileDoc(savedProfile);
      updateStudentProfileState(savedProfile);
      setShowConfirmModal(false);
      setPendingPayload(null);
      showNotification('Profile updated successfully!', 'success');
      setIsEditing(false);
      if (location.pathname === '/profile/edit' || location.search.includes('edit=true')) {
        navigate('/student/profile', { replace: true });
      }
    } catch (err) {
      console.error('Profile update failed:', err);
      setShowConfirmModal(false);
      const errorMsg =
        err?.code === 'permission-denied'
          ? 'Permission denied while updating profile. Verify your institutional account permissions.'
          : err.message || 'Network error while updating profile. Your changes are still here—please try again.';
      setSubmitError(errorMsg);
      showNotification('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="onboarding-loading-screen">
        <Spinner size="large" label="Loading your profile..." />
      </div>
    );
  }

  const displayProfile = profileDoc || studentProfile || {};
  const displayName = displayProfile.fullName || displayProfile.name || activeUser?.displayName || 'Student';
  const displayUniversity = displayProfile.university || 'Not specified';
  const displayDegree = displayProfile.degree || 'Not specified';
  const displaySemester = displayProfile.semester || 'Not specified';
  const displayGradYear = displayProfile.graduationYear || 'Not specified';
  const links = displayProfile.links || {};
  const completionPercent = calculateStudentProfileCompletion(displayProfile);

  return (
    <>
      <Navbar />
      <SaveConfirmationModal
        isOpen={showConfirmModal}
        saving={saving}
        onCancel={() => {
          if (!saving) setShowConfirmModal(false);
        }}
        onConfirm={handleConfirmSave}
      />

      <div className="onboarding-page">
        <div className="onboarding-container">
          <div className="onboarding-topbar">
            <Link to="/student/dashboard" className="section-label" style={{ marginBottom: 0, textDecoration: 'none' }}>
              ← BACK TO DASHBOARD
            </Link>
            <span className="section-label" style={{ marginBottom: 0 }}>
              {isEditing ? 'EDIT STUDENT PROFILE' : 'MY STUDENT PROFILE'}
            </span>
          </div>

          {!isEditing ? (
            /* ================= READ-ONLY PROFILE VIEW ================= */
            <div className="onboarding-form">
              <section className="onboarding-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <StudentAvatar photoUrl={displayProfile.photoUrl} name={displayName} size={60} />
                    <div>
                      <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>
                        {displayName}
                      </h1>
                      {displayProfile.headline && (
                        <p style={{ margin: '4px 0 0 0', fontSize: '14px', fontWeight: 600, color: '#2563eb' }}>
                          {displayProfile.headline}
                        </p>
                      )}
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                        {activeUser?.email} · Profile {completionPercent}% Complete
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={startEditing}
                    className="btn btn-primary"
                  >
                    Edit Profile
                  </button>
                </div>

                {displayProfile.bio && (
                  <p style={{ margin: '18px 0 0 0', fontSize: '14px', color: '#334155', lineHeight: 1.6 }}>
                    {displayProfile.bio}
                  </p>
                )}
              </section>

              <section className="onboarding-card">
                <div className="onboarding-card-header">
                  <div>
                    <span className="onboarding-step-badge">Academic Details</span>
                    <h2>Education &amp; Program</h2>
                  </div>
                </div>
                <div className="onboarding-grid-2">
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>INSTITUTION / COLLEGE</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginTop: '4px' }}>
                      {displayUniversity}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>DEGREE PROGRAM</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginTop: '4px' }}>
                      {displayDegree}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>CURRENT SEMESTER</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginTop: '4px' }}>
                      {displaySemester}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>GRADUATION YEAR</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginTop: '4px' }}>
                      {displayGradYear}
                    </div>
                  </div>
                </div>
              </section>

              <section className="onboarding-card">
                <div className="onboarding-card-header">
                  <div>
                    <span className="onboarding-step-badge">Skills &amp; Domain</span>
                    <h2>Technical Stack &amp; Strengths</h2>
                  </div>
                </div>
                <div className="onboarding-stack">
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', marginBottom: '8px' }}>
                      CORE TECHNICAL SKILLS
                    </div>
                    <ReadOnlyChips items={displayProfile.skills} emptyText="No technical skills added yet." />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', marginBottom: '8px' }}>
                      TOOLS &amp; PLATFORMS
                    </div>
                    <ReadOnlyChips items={displayProfile.tools} emptyText="No tools listed yet." />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', marginBottom: '8px' }}>
                      SOFT SKILLS
                    </div>
                    <ReadOnlyChips items={displayProfile.softSkills} emptyText="No soft skills listed yet." />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', marginBottom: '8px' }}>
                      DOMAINS OF INTEREST
                    </div>
                    <ReadOnlyChips items={displayProfile.interests} emptyText="No domains selected yet." />
                  </div>
                </div>
              </section>

              <section className="onboarding-card">
                <div className="onboarding-card-header">
                  <div>
                    <span className="onboarding-step-badge">Career &amp; Background</span>
                    <h2>Goals, Experience &amp; Achievements</h2>
                  </div>
                </div>
                <div className="onboarding-grid-2">
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>CAREER GOALS</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px', lineHeight: 1.5 }}>
                      {displayProfile.careerGoals || (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>Not specified</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>COLLABORATION PREFERENCE</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px', lineHeight: 1.5 }}>
                      {displayProfile.availability || (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>Not specified</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>EXPERIENCE SUMMARY</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px', lineHeight: 1.5 }}>
                      {displayProfile.experience || (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>No experience added yet</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>NOTABLE PROJECTS</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px', lineHeight: 1.5 }}>
                      {displayProfile.projectsSummary || (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>No projects listed yet</span>
                      )}
                    </div>
                  </div>
                  <div className="onboarding-col-span-2">
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>CERTIFICATIONS &amp; ACHIEVEMENTS</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px', lineHeight: 1.5 }}>
                      {displayProfile.certifications || (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>No certifications added yet</span>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="onboarding-card">
                <div className="onboarding-card-header">
                  <div>
                    <span className="onboarding-step-badge">Links &amp; Contact</span>
                    <h2>Social Profiles &amp; Contact Preferences</h2>
                  </div>
                </div>
                <div className="onboarding-grid-2">
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>GITHUB</div>
                    <div style={{ fontSize: '13.5px', marginTop: '4px' }}>
                      {links.github ? (
                        <a href={links.github} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>
                          {links.github}
                        </a>
                      ) : (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>Not added</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>LINKEDIN</div>
                    <div style={{ fontSize: '13.5px', marginTop: '4px' }}>
                      {links.linkedin ? (
                        <a href={links.linkedin} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>
                          {links.linkedin}
                        </a>
                      ) : (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>Not added</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>PORTFOLIO / WEBSITE</div>
                    <div style={{ fontSize: '13.5px', marginTop: '4px' }}>
                      {links.portfolio ? (
                        <a href={links.portfolio} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>
                          {links.portfolio}
                        </a>
                      ) : (
                        <span style={{ color: '#64748b', fontStyle: 'italic' }}>Not added</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>ALTERNATE EMAIL &amp; PHONE</div>
                    <div style={{ fontSize: '13.5px', color: '#0f172a', marginTop: '4px' }}>
                      {displayProfile.alternateEmail || displayProfile.phone
                        ? [displayProfile.alternateEmail, displayProfile.phone].filter(Boolean).join(' · ')
                        : 'Not provided'}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : (
            /* ================= EDIT PROFILE FORM CARD ================= */
            <>
              <div className="onboarding-header">
                <h1>
                  Edit Your <span>Student Profile</span>
                </h1>
                <p>
                  Update your academic details, technical stack, and portfolio links. Changes save directly to your profile.
                </p>
              </div>

              {submitError && (
                <div role="alert" className="onboarding-alert-error">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleFormSubmit} noValidate className="onboarding-form">
                {/* 1. Personal Info */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">01 · Personal Info</span>
                      <h2>Identity &amp; Bio</h2>
                      <p>Primary account email ({activeUser?.email || 'signed-in account'}) is linked to your university login.</p>
                    </div>
                  </div>

                  <div className="onboarding-grid-2">
                    <div className="form-group">
                      <label htmlFor="fullName">
                        Full Name <span className="onboarding-required">*</span>
                      </label>
                      <input
                        id="fullName"
                        name="fullName"
                        type="text"
                        placeholder="e.g., Maheen Zahra"
                        value={formData.fullName}
                        onChange={handleChange}
                        maxLength={100}
                        className={fieldErrors.fullName ? 'field-invalid' : ''}
                      />
                      {fieldErrors.fullName && (
                        <small className="field-error">{fieldErrors.fullName}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="photoUrl">Profile Picture URL (optional)</label>
                      <input
                        id="photoUrl"
                        name="photoUrl"
                        type="url"
                        placeholder="https://example.com/avatar.jpg"
                        value={formData.photoUrl}
                        onChange={handleChange}
                        className={fieldErrors.photoUrl ? 'field-invalid' : ''}
                      />
                      {fieldErrors.photoUrl && (
                        <small className="field-error">{fieldErrors.photoUrl}</small>
                      )}
                    </div>

                    <div className="form-group onboarding-col-span-2">
                      <label htmlFor="headline">Headline / Title</label>
                      <input
                        id="headline"
                        name="headline"
                        type="text"
                        placeholder="e.g., Full-Stack React & AI Engineering Student"
                        value={formData.headline}
                        onChange={handleChange}
                        maxLength={120}
                        className={fieldErrors.headline ? 'field-invalid' : ''}
                      />
                      {fieldErrors.headline && (
                        <small className="field-error">{fieldErrors.headline}</small>
                      )}
                    </div>

                    <div className="form-group onboarding-col-span-2">
                      <div className="onboarding-label-row">
                        <label htmlFor="bio">Bio</label>
                        <span className={`onboarding-counter ${formData.bio.length > 250 ? 'is-error' : ''}`}>
                          {formData.bio.length} / 250
                        </span>
                      </div>
                      <textarea
                        id="bio"
                        name="bio"
                        rows={3}
                        maxLength={250}
                        placeholder="Tell teammates about your interests, coursework, or what you want to build..."
                        value={formData.bio}
                        onChange={handleChange}
                        className={fieldErrors.bio ? 'field-invalid' : ''}
                      />
                      {fieldErrors.bio && <small className="field-error">{fieldErrors.bio}</small>}
                    </div>
                  </div>
                </section>

                {/* 2. Academic Details */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">02 · Academic Details</span>
                      <h2>Institution &amp; Program</h2>
                    </div>
                  </div>

                  <div className="onboarding-grid-2">
                    <div className="form-group">
                      <label htmlFor="university">
                        Institution / College <span className="onboarding-required">*</span>
                      </label>
                      <select
                        id="university"
                        name="university"
                        value={formData.university}
                        onChange={handleChange}
                        className={fieldErrors.university ? 'field-invalid' : ''}
                      >
                        <option value="">Select university</option>
                        {UNIVERSITY_OPTIONS.map((uni) => (
                          <option key={uni} value={uni}>
                            {uni}
                          </option>
                        ))}
                      </select>
                      {formData.university === 'Other' && (
                        <input
                          type="text"
                          name="customUniversity"
                          placeholder="Enter your institution name"
                          value={formData.customUniversity}
                          onChange={handleChange}
                          style={{ marginTop: '8px' }}
                        />
                      )}
                      {fieldErrors.university && (
                        <small className="field-error">{fieldErrors.university}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="degree">
                        Degree Program <span className="onboarding-required">*</span>
                      </label>
                      <select
                        id="degree"
                        name="degree"
                        value={formData.degree}
                        onChange={handleChange}
                        className={fieldErrors.degree ? 'field-invalid' : ''}
                      >
                        <option value="">Select degree program</option>
                        {DEGREE_OPTIONS.map((deg) => (
                          <option key={deg} value={deg}>
                            {deg}
                          </option>
                        ))}
                      </select>
                      {formData.degree === 'Other' && (
                        <input
                          type="text"
                          name="customDegree"
                          placeholder="e.g., BS Computer Science"
                          value={formData.customDegree}
                          onChange={handleChange}
                          style={{ marginTop: '8px' }}
                        />
                      )}
                      {fieldErrors.degree && (
                        <small className="field-error">{fieldErrors.degree}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="semester">
                        Current Semester <span className="onboarding-required">*</span>
                      </label>
                      <select
                        id="semester"
                        name="semester"
                        value={formData.semester}
                        onChange={handleChange}
                        className={fieldErrors.semester ? 'field-invalid' : ''}
                      >
                        <option value="">Select current semester</option>
                        {SEMESTER_OPTIONS.map((sem) => (
                          <option key={sem} value={sem}>
                            {sem}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.semester && (
                        <small className="field-error">{fieldErrors.semester}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="graduationYear">
                        Graduation Year <span className="onboarding-required">*</span>
                      </label>
                      <input
                        id="graduationYear"
                        name="graduationYear"
                        type="number"
                        min={new Date().getFullYear() - 1}
                        max={new Date().getFullYear() + 8}
                        value={formData.graduationYear}
                        onChange={handleChange}
                        className={fieldErrors.graduationYear ? 'field-invalid' : ''}
                      />
                      {fieldErrors.graduationYear && (
                        <small className="field-error">{fieldErrors.graduationYear}</small>
                      )}
                    </div>
                  </div>
                </section>

                {/* 3. Skills & Domain */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">03 · Skills &amp; Domain</span>
                      <h2>Technical Skills, Tools &amp; Soft Skills</h2>
                      <p>Press Enter or comma to add tags.</p>
                    </div>
                  </div>

                  <div className="onboarding-stack">
                    <SkillTagInput
                      skills={formData.skills}
                      onChange={handleSkillsChange}
                      error={fieldErrors.skills}
                    />

                    <TagChipField
                      id="tools"
                      label="Tools & Platforms"
                      placeholder="e.g., Git, Figma, Docker, Firebase (press Enter)"
                      items={formData.tools}
                      onChange={(nextTools) => setFormData((prev) => ({ ...prev, tools: nextTools }))}
                    />

                    <TagChipField
                      id="softSkills"
                      label="Soft Skills"
                      placeholder="e.g., Team Leadership, Agile Scrum, Technical Writing (press Enter)"
                      items={formData.softSkills}
                      onChange={(nextSoft) => setFormData((prev) => ({ ...prev, softSkills: nextSoft }))}
                    />
                  </div>
                </section>

                {/* 4. Career Goals, Experience & Achievements */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">04 · Career &amp; Background</span>
                      <h2>Goals, Experience &amp; Achievements</h2>
                    </div>
                  </div>

                  <div className="onboarding-grid-2">
                    <div className="form-group">
                      <label htmlFor="careerGoals">Career Goals</label>
                      <input
                        id="careerGoals"
                        name="careerGoals"
                        type="text"
                        maxLength={600}
                        placeholder="e.g., Full-Stack Engineer or Applied AI Researcher"
                        value={formData.careerGoals}
                        onChange={handleChange}
                        className={fieldErrors.careerGoals ? 'field-invalid' : ''}
                      />
                      {fieldErrors.careerGoals && (
                        <small className="field-error">{fieldErrors.careerGoals}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="availability">Collaboration Preference</label>
                      <select
                        id="availability"
                        name="availability"
                        value={formData.availability}
                        onChange={handleChange}
                      >
                        <option value="">Select collaboration preference</option>
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group onboarding-col-span-2">
                      <label htmlFor="experience">Experience Summary</label>
                      <textarea
                        id="experience"
                        name="experience"
                        rows={2}
                        maxLength={1500}
                        placeholder="Internships, hackathons, research, or leadership roles..."
                        value={formData.experience}
                        onChange={handleChange}
                        className={fieldErrors.experience ? 'field-invalid' : ''}
                      />
                      {fieldErrors.experience && (
                        <small className="field-error">{fieldErrors.experience}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="projectsSummary">Notable Projects</label>
                      <textarea
                        id="projectsSummary"
                        name="projectsSummary"
                        rows={2}
                        maxLength={1200}
                        placeholder="Key academic or personal builds..."
                        value={formData.projectsSummary}
                        onChange={handleChange}
                        className={fieldErrors.projectsSummary ? 'field-invalid' : ''}
                      />
                      {fieldErrors.projectsSummary && (
                        <small className="field-error">{fieldErrors.projectsSummary}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="certifications">Certifications &amp; Achievements</label>
                      <textarea
                        id="certifications"
                        name="certifications"
                        rows={2}
                        maxLength={1000}
                        placeholder="Certifications, awards, or honors..."
                        value={formData.certifications}
                        onChange={handleChange}
                        className={fieldErrors.certifications ? 'field-invalid' : ''}
                      />
                      {fieldErrors.certifications && (
                        <small className="field-error">{fieldErrors.certifications}</small>
                      )}
                    </div>
                  </div>
                </section>

                {/* 5. Links & Socials */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">05 · Links &amp; Socials</span>
                      <h2>Developer &amp; Portfolio Links</h2>
                    </div>
                  </div>

                  <div className="onboarding-grid-3">
                    <div className="form-group">
                      <label htmlFor="githubUrl">GitHub</label>
                      <input
                        id="githubUrl"
                        name="githubUrl"
                        type="url"
                        placeholder="https://github.com/username"
                        value={formData.githubUrl}
                        onChange={handleChange}
                        className={fieldErrors.githubUrl ? 'field-invalid' : ''}
                      />
                      {fieldErrors.githubUrl && (
                        <small className="field-error">{fieldErrors.githubUrl}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="linkedinUrl">LinkedIn</label>
                      <input
                        id="linkedinUrl"
                        name="linkedinUrl"
                        type="url"
                        placeholder="https://linkedin.com/in/username"
                        value={formData.linkedinUrl}
                        onChange={handleChange}
                        className={fieldErrors.linkedinUrl ? 'field-invalid' : ''}
                      />
                      {fieldErrors.linkedinUrl && (
                        <small className="field-error">{fieldErrors.linkedinUrl}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="portfolioUrl">Portfolio / Website URL</label>
                      <input
                        id="portfolioUrl"
                        name="portfolioUrl"
                        type="url"
                        placeholder="https://yourportfolio.dev"
                        value={formData.portfolioUrl}
                        onChange={handleChange}
                        className={fieldErrors.portfolioUrl ? 'field-invalid' : ''}
                      />
                      {fieldErrors.portfolioUrl && (
                        <small className="field-error">{fieldErrors.portfolioUrl}</small>
                      )}
                    </div>
                  </div>
                </section>

                {/* 6. Contact Preferences */}
                <section className="onboarding-card">
                  <div className="onboarding-card-header">
                    <div>
                      <span className="onboarding-step-badge">06 · Contact Preferences</span>
                      <h2>Optional Contact Details</h2>
                    </div>
                  </div>

                  <div className="onboarding-grid-2">
                    <div className="form-group">
                      <label htmlFor="alternateEmail">Alternate Email</label>
                      <input
                        id="alternateEmail"
                        name="alternateEmail"
                        type="email"
                        placeholder="personal@example.com"
                        value={formData.alternateEmail}
                        onChange={handleChange}
                        className={fieldErrors.alternateEmail ? 'field-invalid' : ''}
                      />
                      {fieldErrors.alternateEmail && (
                        <small className="field-error">{fieldErrors.alternateEmail}</small>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="phone">Phone (optional)</label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="+92 300 1234567"
                        value={formData.phone}
                        onChange={handleChange}
                        className={fieldErrors.phone ? 'field-invalid' : ''}
                      />
                      {fieldErrors.phone && (
                        <small className="field-error">{fieldErrors.phone}</small>
                      )}
                    </div>
                  </div>
                </section>

                <div className="onboarding-actions">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="btn"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn-primary onboarding-submit-btn"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default function StudentProfile() {
  return (
    <ProfileErrorBoundary>
      <StudentProfileContent />
    </ProfileErrorBoundary>
  );
}