import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/authContext';
import {
  getStudentFirestoreDoc,
  saveStudentOnboarding,
} from '../../../services/studentService';
import {
  DEGREE_OPTIONS,
  SEMESTER_OPTIONS,
  UNIVERSITY_OPTIONS,
} from '../../../utils/constants';
import {
  calculateStudentProfileCompletion,
  validateStudentOnboarding,
} from '../../../utils/formValidation';
import Spinner from '../../../components/ui/Spinner';
import Navbar from '../../../components/layout/Navbar';
import SkillTagInput from '../components/SkillTagInput';
import InterestSelector from '../components/InterestSelector';

const AVAILABILITY_OPTIONS = [
  'Open to Hackathons & Team Projects',
  'Part-Time Collaborations (5–10 hrs/week)',
  'Research & Thesis Collaboration',
  'Open-Source & Weekend Sprints',
  'Currently Exploring Only',
];

export default function StudentOnboarding() {
  const navigate = useNavigate();
  const { user, currentUser, updateStudentProfileState } = useAuth();
  const activeUser = user || currentUser;

  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    photoUrl: '',
    university: '',
    customUniversity: '',
    degree: '',
    customDegree: '',
    semester: '',
    graduationYear: new Date().getFullYear() + 1,
    skills: [],
    interests: [],
    careerGoals: '',
    experience: '',
    projectsSummary: '',
    certifications: '',
    availability: '',
    bio: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  });

  useEffect(() => {
    let isMounted = true;

    async function hydrateProfile() {
      if (!activeUser?.uid) {
        setInitialLoading(false);
        return;
      }

      try {
        const existing = await getStudentFirestoreDoc(activeUser.uid);
        if (!isMounted) return;

        if (existing) {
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
            university: matchedUni,
            customUniversity: matchedUni === 'Other' ? existing.university : '',
            degree: matchedDegree,
            customDegree: matchedDegree === 'Other' ? existing.degree : '',
            semester: existing.semester || '',
            graduationYear: existing.graduationYear || prev.graduationYear,
            skills: Array.isArray(existing.skills) ? existing.skills : [],
            interests: Array.isArray(existing.interests) ? existing.interests : [],
            careerGoals: existing.careerGoals || '',
            experience: existing.experience || '',
            projectsSummary: existing.projectsSummary || '',
            certifications: existing.certifications || '',
            availability: existing.availability || '',
            bio: existing.bio || '',
            githubUrl: existing.links?.github || '',
            linkedinUrl: existing.links?.linkedin || '',
            portfolioUrl: existing.links?.portfolio || '',
          }));
        } else if (activeUser.displayName) {
          setFormData((prev) => ({ ...prev, fullName: activeUser.displayName }));
        }
      } catch (err) {
        console.error('Failed to load existing student profile:', err);
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    }

    hydrateProfile();
    return () => {
      isMounted = false;
    };
  }, [activeUser?.uid, activeUser?.displayName]);

  const buildNormalizedPayload = (state) => ({
    ...state,
    university: state.university === 'Other' ? state.customUniversity : state.university,
    degree: state.degree === 'Other' ? state.customDegree : state.degree,
  });

  const liveCompletion = calculateStudentProfileCompletion(buildNormalizedPayload(formData));

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextState = { ...formData, [name]: value };
    setFormData(nextState);
    setSubmitError('');

    if (submittedOnce) {
      setFieldErrors(validateStudentOnboarding(buildNormalizedPayload(nextState)));
    }
  };

  const handleSkillsChange = (nextSkills) => {
    const nextState = { ...formData, skills: nextSkills };
    setFormData(nextState);
    if (submittedOnce) {
      setFieldErrors(validateStudentOnboarding(buildNormalizedPayload(nextState)));
    }
  };

  const handleInterestsChange = (nextInterests) => {
    setFormData((prev) => ({ ...prev, interests: nextInterests }));
  };

  const handleSaveDraft = async () => {
    if (saving || savingDraft) return;
    if (!activeUser?.uid) {
      setSubmitError('Session expired. Please sign in again.');
      return;
    }

    setSavingDraft(true);
    setSubmitError('');
    try {
      const normalizedPayload = buildNormalizedPayload(formData);
      const saved = await saveStudentOnboarding(activeUser.uid, normalizedPayload, {
        isComplete: false,
      });
      updateStudentProfileState(saved);
      sessionStorage.setItem('skipOnboardingRedirect', 'true');
      navigate('/student-dashboard', { replace: true });
    } catch (err) {
      console.error('Draft save failed:', err);
      setSubmitError(err.message || 'Could not save draft. Please try again.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || savingDraft) return;

    setSubmittedOnce(true);
    setSubmitError('');

    const normalizedPayload = buildNormalizedPayload(formData);
    const errors = validateStudentOnboarding(normalizedPayload);
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    if (!activeUser?.uid) {
      setSubmitError('Session expired. Please sign in again.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveStudentOnboarding(activeUser.uid, normalizedPayload, {
        isComplete: true,
      });
      updateStudentProfileState(saved);
      sessionStorage.removeItem('skipOnboardingRedirect');
      navigate('/student-dashboard', { replace: true });
    } catch (err) {
      console.error('Onboarding save failed:', err);
      setSubmitError(
        err?.code === 'permission-denied'
          ? 'Permission denied while saving profile. Ensure all required fields are valid.'
          : err.message || 'Could not save your profile. Please try again.'
      );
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

  return (
    <>
      <Navbar />
      <div className="onboarding-page">
        <div className="onboarding-container">
          {/* Top Brand Bar */}
          <div className="onboarding-topbar">
            <Link to="/" className="logo">
              <div className="logo-mark">C</div>
              <div className="logo-name">
                Collab<span>Net</span>
              </div>
            </Link>
            <span className="section-label" style={{ marginBottom: 0 }}>
              STUDENT PROFILE SETUP · {liveCompletion}% COMPLETE
            </span>
          </div>

          {/* Page Title */}
          <div className="onboarding-header">
            <h1>
              Complete Your Academic &amp; <span>Skill Profile</span>
            </h1>
            <p>
              Your skills, domains, and background power CollabNet&apos;s AI Team Matcher,
              Career Roadmap, and Portfolio Generator.
            </p>
          </div>

          {submitError && (
            <div role="alert" className="onboarding-alert-error">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="onboarding-form">
            {/* CARD 1: Academic & Identity Details */}
            <section className="onboarding-card">
              <div className="onboarding-card-header">
                <div>
                  <span className="onboarding-step-badge">Step 01</span>
                  <h2>Identity &amp; Academic Details</h2>
                  <p>Tell peers and collaborators where and what you are studying.</p>
                </div>
              </div>

              <div className="onboarding-grid-2">
                {/* 1. Full Name */}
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

                {/* 2. Profile Picture URL (Optional) */}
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

                {/* 3. University Name */}
                <div className="form-group">
                  <label htmlFor="university">
                    University Name <span className="onboarding-required">*</span>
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
                      placeholder="Enter your university name"
                      value={formData.customUniversity}
                      onChange={handleChange}
                      style={{ marginTop: '8px' }}
                    />
                  )}
                  {fieldErrors.university && (
                    <small className="field-error">{fieldErrors.university}</small>
                  )}
                </div>

                {/* 4. Degree / Program */}
                <div className="form-group">
                  <label htmlFor="degree">
                    Degree / Program <span className="onboarding-required">*</span>
                  </label>
                  <select
                    id="degree"
                    name="degree"
                    value={formData.degree}
                    onChange={handleChange}
                    className={fieldErrors.degree ? 'field-invalid' : ''}
                  >
                    <option value="">Select degree / program</option>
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

                {/* 5. Current Semester / Year */}
                <div className="form-group">
                  <label htmlFor="semester">
                    Current Semester / Year <span className="onboarding-required">*</span>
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

                {/* 6. Graduation Year */}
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
                    placeholder="e.g., 2027"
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

            {/* CARD 2: Skills, Goals & Portfolio Background */}
            <section className="onboarding-card">
              <div className="onboarding-card-header">
                <div>
                  <span className="onboarding-step-badge">Step 02</span>
                  <h2>Skills, Goals &amp; Collaboration Preferences</h2>
                  <p>Add at least 3 technical skills to unlock AI teammate recommendations.</p>
                </div>
              </div>

              <div className="onboarding-stack">
                {/* Technical Skills */}
                <SkillTagInput
                  skills={formData.skills}
                  onChange={handleSkillsChange}
                  error={fieldErrors.skills}
                />

                {/* Fields of Interest / Domains */}
                <InterestSelector
                  selected={formData.interests}
                  onChange={handleInterestsChange}
                />

                {/* Short Introduction / Bio */}
                <div className="form-group">
                  <div className="onboarding-label-row">
                    <label htmlFor="bio">Short Introduction / Bio</label>
                    <span
                      className={`onboarding-counter ${
                        formData.bio.length > 250 ? 'is-error' : ''
                      }`}
                    >
                      {formData.bio.length} / 250
                    </span>
                  </div>
                  <textarea
                    id="bio"
                    name="bio"
                    rows={2}
                    style={{ minHeight: '78px' }}
                    maxLength={250}
                    placeholder="CS student passionate about building real-world AI tools."
                    value={formData.bio}
                    onChange={handleChange}
                    className={fieldErrors.bio ? 'field-invalid' : ''}
                  />
                  {fieldErrors.bio && <small className="field-error">{fieldErrors.bio}</small>}
                </div>

                {/* Career Goals & Availability */}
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
                    <label htmlFor="availability">Availability &amp; Collaboration Preference</label>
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
                </div>

                {/* Experience Summary */}
                <div className="form-group">
                  <label htmlFor="experience">Experience Summary</label>
                  <textarea
                    id="experience"
                    name="experience"
                    rows={2}
                    maxLength={1500}
                    placeholder="Briefly describe past internships, hackathons, or society leadership roles..."
                    value={formData.experience}
                    onChange={handleChange}
                    className={fieldErrors.experience ? 'field-invalid' : ''}
                  />
                  {fieldErrors.experience && (
                    <small className="field-error">{fieldErrors.experience}</small>
                  )}
                </div>

                {/* Projects & Certifications */}
                <div className="onboarding-grid-2">
                  <div className="form-group">
                    <label htmlFor="projectsSummary">Notable Projects</label>
                    <textarea
                      id="projectsSummary"
                      name="projectsSummary"
                      rows={2}
                      maxLength={1200}
                      placeholder="List key academic or personal builds (e.g., CollabNet, OS Scheduler)..."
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
                      placeholder="e.g., AWS Cloud Practitioner, Hackathon Winner, Dean's List..."
                      value={formData.certifications}
                      onChange={handleChange}
                      className={fieldErrors.certifications ? 'field-invalid' : ''}
                    />
                    {fieldErrors.certifications && (
                      <small className="field-error">{fieldErrors.certifications}</small>
                    )}
                  </div>
                </div>

                {/* External Links */}
                <div className="onboarding-grid-3">
                  <div className="form-group">
                    <label htmlFor="githubUrl">GitHub Profile URL</label>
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
                    <label htmlFor="linkedinUrl">LinkedIn URL</label>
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
                    <label htmlFor="portfolioUrl">Portfolio Website</label>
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
              </div>
            </section>

            {/* Submit Footer */}
            <div className="onboarding-actions">
              <span className="onboarding-actions-note">
                You can update your skills and profile details anytime from your dashboard.
              </span>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={saving || savingDraft}
                  className="btn"
                >
                  {savingDraft ? 'Saving Draft...' : 'Save & Continue Later'}
                </button>
                <button
                  type="submit"
                  disabled={saving || savingDraft}
                  className="btn btn-primary onboarding-submit-btn"
                >
                  {saving && <Spinner size="small" inline label="Saving profile" />}
                  {saving ? 'Saving Profile...' : 'Save & Continue to Dashboard'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}