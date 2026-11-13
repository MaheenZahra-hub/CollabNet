import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { validateStudentOnboarding } from '../../../utils/formValidation';
import Spinner from '../../../components/ui/Spinner';
import SkillTagInput from '../components/SkillTagInput';
import InterestSelector from '../components/InterestSelector';

export default function StudentOnboarding() {
  const navigate = useNavigate();
  const { user, currentUser } = useAuth();
  const activeUser = user || currentUser;

  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    university: '',
    customUniversity: '',
    degree: '',
    customDegree: '',
    semester: '',
    graduationYear: new Date().getFullYear() + 1,
    skills: [],
    interests: [],
    experience: '',
    bio: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  });

  // Hydrate existing Firestore student profile if present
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
            university: matchedUni,
            customUniversity: matchedUni === 'Other' ? existing.university : '',
            degree: matchedDegree,
            customDegree: matchedDegree === 'Other' ? existing.degree : '',
            semester: existing.semester || '',
            graduationYear: existing.graduationYear || prev.graduationYear,
            skills: Array.isArray(existing.skills) ? existing.skills : [],
            interests: Array.isArray(existing.interests) ? existing.interests : [],
            experience: existing.experience || '',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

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
      await saveStudentOnboarding(activeUser.uid, normalizedPayload);
      navigate('/student-dashboard', { replace: true });
    } catch (err) {
      console.error('Onboarding save failed:', err);
      setSubmitError(
        err?.code === 'permission-denied'
          ? 'Permission denied while saving profile. Ensure you meet all required fields.'
          : err.message || 'Could not save your profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Spinner size="large" label="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300">
          Student Profile Setup
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
          Complete Your Academic & Skill Profile
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Your skills, domains, and background power CollabNet&apos;s AI Team Matcher,
          Career Roadmap, and Portfolio Generator.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* SECTION 1: Academic Details */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl sm:p-8">
          <div className="mb-6 border-b border-slate-800 pb-4">
            <h2 className="text-lg font-semibold text-white">1. Academic Details</h2>
            <p className="text-xs text-slate-400">
              Tell peers and collaborators where and what you are studying.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* 1. Full Name */}
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-slate-200">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="e.g., Maheen Zahra"
                value={formData.fullName}
                onChange={handleChange}
                maxLength={100}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* 2. University Name */}
            <div>
              <label htmlFor="university" className="mb-1.5 block text-sm font-medium text-slate-200">
                University Name <span className="text-rose-400">*</span>
              </label>
              <select
                id="university"
                name="university"
                value={formData.university}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  className="mt-2.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              )}
              {fieldErrors.university && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.university}</p>
              )}
            </div>

            {/* 3. Degree / Program */}
            <div>
              <label htmlFor="degree" className="mb-1.5 block text-sm font-medium text-slate-200">
                Degree / Program <span className="text-rose-400">*</span>
              </label>
              <select
                id="degree"
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  className="mt-2.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              )}
              {fieldErrors.degree && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.degree}</p>
              )}
            </div>

            {/* 4. Current Semester / Year */}
            <div>
              <label htmlFor="semester" className="mb-1.5 block text-sm font-medium text-slate-200">
                Current Semester / Year <span className="text-rose-400">*</span>
              </label>
              <select
                id="semester"
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Select current semester</option>
                {SEMESTER_OPTIONS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
              {fieldErrors.semester && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.semester}</p>
              )}
            </div>

            {/* 5. Graduation Year */}
            <div>
              <label
                htmlFor="graduationYear"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Graduation Year <span className="text-rose-400">*</span>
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
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.graduationYear && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.graduationYear}</p>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: Skills & Experience */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl sm:p-8">
          <div className="mb-6 border-b border-slate-800 pb-4">
            <h2 className="text-lg font-semibold text-white">2. Skills, Interests & Links</h2>
            <p className="text-xs text-slate-400">
              Add at least 3 technical skills to unlock AI teammate recommendations.
            </p>
          </div>

          <div className="space-y-6">
            {/* 6. Technical Skills */}
            <SkillTagInput
              skills={formData.skills}
              onChange={handleSkillsChange}
              error={fieldErrors.skills}
            />

            {/* 7. Fields of Interest / Domains */}
            <InterestSelector
              selected={formData.interests}
              onChange={handleInterestsChange}
            />

            {/* 8. Experience Level / Summary */}
            <div>
              <label
                htmlFor="experience"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Experience Level / Summary
              </label>
              <textarea
                id="experience"
                name="experience"
                rows={3}
                maxLength={1500}
                placeholder="Briefly describe past projects, internships, hackathons, or society leadership roles..."
                value={formData.experience}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.experience && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.experience}</p>
              )}
            </div>

            {/* 9. Short Bio (max 250 chars) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="bio" className="block text-sm font-medium text-slate-200">
                  Short Bio
                </label>
                <span
                  className={`text-xs ${
                    formData.bio.length > 250 ? 'text-rose-400' : 'text-slate-400'
                  }`}
                >
                  {formData.bio.length} / 250
                </span>
              </div>
              <textarea
                id="bio"
                name="bio"
                rows={2}
                maxLength={250}
                placeholder="CS student passionate about building real-world AI tools."
                value={formData.bio}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.bio && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.bio}</p>
              )}
            </div>

            {/* 10. External Links */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="githubUrl"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  GitHub Profile URL
                </label>
                <input
                  id="githubUrl"
                  name="githubUrl"
                  type="url"
                  placeholder="https://github.com/username"
                  value={formData.githubUrl}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.githubUrl && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.githubUrl}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="linkedinUrl"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  LinkedIn URL
                </label>
                <input
                  id="linkedinUrl"
                  name="linkedinUrl"
                  type="url"
                  placeholder="https://linkedin.com/in/username"
                  value={formData.linkedinUrl}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.linkedinUrl && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.linkedinUrl}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="portfolioUrl"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Portfolio Website
                </label>
                <input
                  id="portfolioUrl"
                  name="portfolioUrl"
                  type="url"
                  placeholder="https://yourportfolio.dev"
                  value={formData.portfolioUrl}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.portfolioUrl && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.portfolioUrl}</p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Submit Footer */}
        <div className="flex items-center justify-end gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <Spinner size="small" inline label="Saving profile" />}
            {saving ? 'Saving Profile...' : 'Save & Continue to Dashboard'}
          </button>
        </div>
      </form>
    </div>
  );
}