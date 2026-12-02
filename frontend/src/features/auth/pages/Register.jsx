/**
 * @file Register.jsx
 * @description Unified role-based registration and onboarding wizard for Student and Organization accounts.
 */

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Spinner from "../../../components/ui/Spinner";
import RoleToggle from "../components/RoleToggle";
import SkillTagInput from "../../student/components/SkillTagInput";
import { useAuth } from "../../../context/authContext";
import { useNotification } from "../../../context/notificationContext";
import { auth } from "../../../config/firebase";
import {
  registerStudent,
  sendVerificationEmail,
} from "../../../services/authService";
import { saveStudentOnboarding } from "../../../services/studentService";
import {
  registerOrganizationAccount,
  saveOrganizationProfile,
} from "../../../services/orgService";
import {
  DEGREE_OPTIONS,
  SEMESTER_OPTIONS,
  UNIVERSITY_OPTIONS,
} from "../../../utils/constants";
import {
  getPasswordStrength,
  normalizeEmail,
  normalizeText,
  normalizeUrl,
  validateEmail,
  validateGraduationYear,
  validateHttpUrl,
  validateInstitutionEmail,
  validateOptionalText,
  validateOrganizationName,
  validatePersonName,
  validateRegistrationPassword,
  validateRequiredText,
  validateSkillsList,
} from "../../../utils/formValidation";

const ORG_CATEGORIES = [
  "Tech Club",
  "Academic Society",
  "Cultural Society",
  "Sports Club",
  "NGO / Social Initiative",
  "Student Startup",
];

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, refreshUserClaims } = useAuth();
  const { showNotification } = useNotification();

  // Pre-select role if passed via query string (?role=student or ?role=organization)
  const initialRole = ["student", "organization"].includes(
    searchParams.get("role"),
  )
    ? searchParams.get("role")
    : "student";

  const [step, setStep] = useState(1); // 1: Credentials + Role Selection, 2: Role-Specific Onboarding
  const [role, setRole] = useState(initialRole);
  const [saving, setSaving] = useState(false);
  const [savingMessage, setSavingMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Step 1: Base credentials
  const [credentials, setCredentials] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });

  // Step 2A: Student profile fields
  const [studentForm, setStudentForm] = useState({
    fullName: "",
    university: "",
    customUniversity: "",
    degree: "",
    customDegree: "",
    semester: "",
    graduationYear: new Date().getFullYear() + 1,
    skills: [],
    bio: "",
  });

  // Step 2B: Organization profile fields
  const [orgForm, setOrgForm] = useState({
    organizationName: "",
    category: "",
    university: "",
    website: "",
    contactPersonName: "",
    contactPersonRole: "",
    city: "",
    country: "",
    about: "",
  });

  const passwordStrength = getPasswordStrength(credentials.password);

  // Validate Step 1 (Base credentials & role)
  const validateStepOne = () => {
    const errors = {};
    errors.role = ["student", "organization"].includes(role)
      ? ""
      : "Please select an account type.";

    errors.email =
      role === "student"
        ? validateInstitutionEmail(credentials.email)
        : validateEmail(credentials.email);

    errors.password = validateRegistrationPassword(credentials.password);
    errors.confirmPassword = !credentials.confirmPassword
      ? "Please confirm your password."
      : credentials.confirmPassword === credentials.password
        ? ""
        : "Passwords do not match.";

    errors.termsAccepted = credentials.termsAccepted
      ? ""
      : "You must accept the Terms of Service and Privacy Policy.";

    return errors;
  };

  // Validate Step 2 (Role-specific onboarding fields)
  const validateStepTwo = () => {
    const errors = {};

    if (role === "student") {
      const resolvedUni =
        studentForm.university === "Other"
          ? studentForm.customUniversity
          : studentForm.university;
      const resolvedDegree =
        studentForm.degree === "Other"
          ? studentForm.customDegree
          : studentForm.degree;

      errors.fullName = validatePersonName(studentForm.fullName);
      errors.university = validateRequiredText(
        resolvedUni,
        "University / College",
        2,
        120,
      );
      errors.degree = validateRequiredText(
        resolvedDegree,
        "Degree / Program",
        2,
        100,
      );
      errors.semester = validateRequiredText(
        studentForm.semester,
        "Current Semester",
        2,
        60,
      );
      errors.graduationYear = validateGraduationYear(
        studentForm.graduationYear,
      );
      errors.skills = validateSkillsList(studentForm.skills);
      if (studentForm.bio.trim().length > 250) {
        errors.bio = "Bio must be 250 characters or fewer.";
      }
    } else {
      errors.organizationName = validateOrganizationName(
        orgForm.organizationName,
      );
      errors.category = ORG_CATEGORIES.includes(orgForm.category)
        ? ""
        : "Please select an organization category.";
      errors.university = validateRequiredText(
        orgForm.university,
        "University / Operational Base",
        2,
        120,
      );
      errors.website = validateHttpUrl(
        normalizeUrl(orgForm.website),
        "Official Website",
      );
      errors.contactPersonName = validateRequiredText(
        orgForm.contactPersonName,
        "Point of Contact Name",
        2,
        100,
      );
      errors.contactPersonRole = validateRequiredText(
        orgForm.contactPersonRole,
        "Representative Role",
        2,
        100,
      );
      errors.city = validateOptionalText(orgForm.city, "City", 100);
      errors.country = validateOptionalText(orgForm.country, "Country", 100);
      errors.about = validateRequiredText(
        orgForm.about,
        "Mission / Overview",
        10,
        2000,
      );
    }

    return errors;
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setFieldErrors({});
    setFormError("");
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    setFormError("");
    const errors = validateStepOne();
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setStep(2);
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    setFormError("");
    const errors = validateStepTwo();
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const cleanEmail = normalizeEmail(credentials.email);
    setSaving(true);

    try {
      if (role === "student") {
        const resolvedUniversity =
          studentForm.university === "Other"
            ? normalizeText(studentForm.customUniversity)
            : normalizeText(studentForm.university);
        const resolvedDegree =
          studentForm.degree === "Other"
            ? normalizeText(studentForm.customDegree)
            : normalizeText(studentForm.degree);
        const cleanName = normalizeText(studentForm.fullName);

        setSavingMessage("Creating student account...");
        await registerStudent({
          name: cleanName,
          email: cleanEmail,
          password: credentials.password,
          university: resolvedUniversity,
          degree: resolvedDegree,
          semester: normalizeText(studentForm.semester),
          graduationYear: Number(studentForm.graduationYear),
          skills: studentForm.skills,
          bio: studentForm.bio.trim(),
        });

        setSavingMessage("Signing in...");
        await login(cleanEmail, credentials.password);
        await refreshUserClaims();

        const uid = auth.currentUser?.uid;
        if (uid) {
          setSavingMessage("Saving student profile...");
          await saveStudentOnboarding(uid, {
            fullName: cleanName,
            university: resolvedUniversity,
            degree: resolvedDegree,
            semester: normalizeText(studentForm.semester),
            graduationYear: Number(studentForm.graduationYear),
            skills: studentForm.skills,
            bio: studentForm.bio.trim(),
          });
        }

        setSavingMessage("Sending verification email...");
        await sendVerificationEmail();

        showNotification(
          "Your student profile is ready. Please verify your email to continue.",
          "success",
        );
        navigate("/verify-email", { replace: true });
      } else {
        setSavingMessage("Creating organization account...");
        await registerOrganizationAccount({
          email: cleanEmail,
          password: credentials.password,
        });

        setSavingMessage("Signing in...");
        const assignedRole = await login(cleanEmail, credentials.password);
        if (assignedRole !== "organization") {
          await refreshUserClaims();
        }

        setSavingMessage("Saving organization profile...");
        const response = await saveOrganizationProfile({
          organizationName: normalizeText(orgForm.organizationName),
          category: orgForm.category,
          university: normalizeText(orgForm.university),
          contactEmail: cleanEmail,
          contactPersonName: normalizeText(orgForm.contactPersonName),
          contactPersonRole: normalizeText(orgForm.contactPersonRole),
          city: normalizeText(orgForm.city),
          country: normalizeText(orgForm.country),
          website: normalizeUrl(orgForm.website),
          about: orgForm.about.trim(),
        });

        if (!response?.success) {
          throw new Error(
            response?.error || "Unable to save organization profile.",
          );
        }

        setSavingMessage("Sending verification email...");
        await sendVerificationEmail();

        showNotification(
          "Your organization profile is ready. Please verify your email to continue.",
          "success",
        );
        navigate("/verify-email", { replace: true });
      }
    } catch (err) {
      const message = err?.validationErrors?.length
        ? err.validationErrors.join(" ")
        : err?.message || "Registration failed. Please try again.";
      setFormError(message);
      showNotification(message, "error");
    } finally {
      setSaving(false);
      setSavingMessage("");
    }
  };

  return (
    <div className="auth-page">
      {/* Left branding panel */}
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">
            Collab<span>Net</span>
          </div>
        </Link>

        <div className="auth-intro-content">
          <span className="section-label">
            {step === 1
              ? "STEP 1 OF 2 · ACCOUNT SETUP"
              : role === "student"
                ? "STEP 2 OF 2 · STUDENT PROFILE"
                : "STEP 2 OF 2 · ORGANIZATION PROFILE"}
          </span>
          <h1>
            {role === "student" ? (
              <>
                Connect with your <span>campus builders.</span>
              </>
            ) : (
              <>
                Showcase your <span>organization.</span>
              </>
            )}
          </h1>
          <p>
            {role === "student"
              ? "Set up your academic profile and technical skills so AI matchmaking can pair you with the right teams."
              : "Create a verified organizational hub to publish events, hackathons, and student opportunities."}
          </p>
        </div>

        <div className="auth-footer">
          © 2026 CollabNet. All rights reserved.
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-form-section">
        <div className="auth-form-container" style={{ maxWidth: "640px" }}>
          {step === 1 ? (
            <Link className="auth-back-link" to="/auth">
              ← Back to account options
            </Link>
          ) : (
            <button
              type="button"
              className="auth-back-link"
              onClick={() => {
                setStep(1);
                setFieldErrors({});
                setFormError("");
              }}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
              }}
            >
              ← Back to account credentials
            </button>
          )}

          <div className="auth-heading">
            <h2>
              {step === 1
                ? "Create your CollabNet account"
                : role === "student"
                  ? "Complete your student profile"
                  : "Complete your organization profile"}
            </h2>
            <p>
              {step === 1
                ? "Choose your account type and enter your login credentials."
                : "Fill in your profile details to unlock your workspace dashboard."}
            </p>
          </div>

          {formError && (
            <div
              className="form-error"
              role="alert"
              style={{ marginBottom: "16px" }}
            >
              {formError}
            </div>
          )}

          {step === 1 ? (
            <form className="auth-form" onSubmit={handleNextStep} noValidate>
              <div className="form-group">
                <label>Account Type</label>
                <RoleToggle value={role} onChange={handleRoleSwitch} />
                {fieldErrors.role && (
                  <small className="field-error">{fieldErrors.role}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-email">
                  {role === "student"
                    ? "University Email"
                    : "Official Contact Email"}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  placeholder={
                    role === "student"
                      ? "name@university.edu"
                      : "contact@organization.org"
                  }
                  value={credentials.email}
                  onChange={(e) =>
                    setCredentials((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  className={fieldErrors.email ? "field-invalid" : ""}
                />
                {fieldErrors.email ? (
                  <small className="field-error">{fieldErrors.email}</small>
                ) : (
                  <small className="form-hint">
                    {role === "student"
                      ? "Use your official institutional email address."
                      : "This email will be used to sign in and manage your organization."}
                  </small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-password">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  placeholder="At least 8 characters, 1 number & 1 special character"
                  value={credentials.password}
                  onChange={(e) =>
                    setCredentials((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  className={fieldErrors.password ? "field-invalid" : ""}
                />
                {credentials.password && (
                  <small className="form-hint">
                    Strength: <strong>{passwordStrength.label}</strong>
                  </small>
                )}
                {fieldErrors.password && (
                  <small className="field-error">{fieldErrors.password}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm-password">Confirm Password</label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  placeholder="Re-enter your password"
                  value={credentials.confirmPassword}
                  onChange={(e) =>
                    setCredentials((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  className={fieldErrors.confirmPassword ? "field-invalid" : ""}
                />
                {fieldErrors.confirmPassword && (
                  <small className="field-error">
                    {fieldErrors.confirmPassword}
                  </small>
                )}
              </div>

              <div className="form-checkbox">
                <input
                  id="reg-terms"
                  type="checkbox"
                  checked={credentials.termsAccepted}
                  onChange={(e) =>
                    setCredentials((prev) => ({
                      ...prev,
                      termsAccepted: e.target.checked,
                    }))
                  }
                />
                <label htmlFor="reg-terms">
                  I agree to the Terms of Service and Privacy Policy.
                </label>
              </div>
              {fieldErrors.termsAccepted && (
                <small className="field-error">
                  {fieldErrors.termsAccepted}
                </small>
              )}

              <button type="submit" className="btn btn-primary auth-submit">
                Continue to {role === "student" ? "Student" : "Organization"}{" "}
                Profile →
              </button>
            </form>
          ) : role === "student" ? (
            /* STEP 2A: STUDENT ONBOARDING FORM */
            <form className="auth-form" onSubmit={handleFinalSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="st-fullName">Full Name *</label>
                <input
                  id="st-fullName"
                  type="text"
                  placeholder="e.g. Maheen Zahra"
                  value={studentForm.fullName}
                  onChange={(e) =>
                    setStudentForm((prev) => ({
                      ...prev,
                      fullName: e.target.value,
                    }))
                  }
                  className={fieldErrors.fullName ? "field-invalid" : ""}
                />
                {fieldErrors.fullName && (
                  <small className="field-error">{fieldErrors.fullName}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="st-university">University / College *</label>
                <select
                  id="st-university"
                  value={studentForm.university}
                  onChange={(e) =>
                    setStudentForm((prev) => ({
                      ...prev,
                      university: e.target.value,
                    }))
                  }
                  className={fieldErrors.university ? "field-invalid" : ""}
                >
                  <option value="">Select university</option>
                  {UNIVERSITY_OPTIONS.map((uni) => (
                    <option key={uni} value={uni}>
                      {uni}
                    </option>
                  ))}
                </select>
                {studentForm.university === "Other" && (
                  <input
                    type="text"
                    placeholder="Enter university name"
                    value={studentForm.customUniversity}
                    onChange={(e) =>
                      setStudentForm((prev) => ({
                        ...prev,
                        customUniversity: e.target.value,
                      }))
                    }
                    style={{ marginTop: "8px" }}
                  />
                )}
                {fieldErrors.university && (
                  <small className="field-error">
                    {fieldErrors.university}
                  </small>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="st-degree">Degree / Major *</label>
                  <select
                    id="st-degree"
                    value={studentForm.degree}
                    onChange={(e) =>
                      setStudentForm((prev) => ({
                        ...prev,
                        degree: e.target.value,
                      }))
                    }
                    className={fieldErrors.degree ? "field-invalid" : ""}
                  >
                    <option value="">Select degree</option>
                    {DEGREE_OPTIONS.map((deg) => (
                      <option key={deg} value={deg}>
                        {deg}
                      </option>
                    ))}
                  </select>
                  {studentForm.degree === "Other" && (
                    <input
                      type="text"
                      placeholder="e.g. BSCS"
                      value={studentForm.customDegree}
                      onChange={(e) =>
                        setStudentForm((prev) => ({
                          ...prev,
                          customDegree: e.target.value,
                        }))
                      }
                      style={{ marginTop: "8px" }}
                    />
                  )}
                  {fieldErrors.degree && (
                    <small className="field-error">{fieldErrors.degree}</small>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="st-semester">Current Semester *</label>
                  <select
                    id="st-semester"
                    value={studentForm.semester}
                    onChange={(e) =>
                      setStudentForm((prev) => ({
                        ...prev,
                        semester: e.target.value,
                      }))
                    }
                    className={fieldErrors.semester ? "field-invalid" : ""}
                  >
                    <option value="">Select semester</option>
                    {SEMESTER_OPTIONS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.semester && (
                    <small className="field-error">
                      {fieldErrors.semester}
                    </small>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="st-gradYear">Graduation Year *</label>
                <input
                  id="st-gradYear"
                  type="number"
                  value={studentForm.graduationYear}
                  onChange={(e) =>
                    setStudentForm((prev) => ({
                      ...prev,
                      graduationYear: e.target.value,
                    }))
                  }
                  className={fieldErrors.graduationYear ? "field-invalid" : ""}
                />
                {fieldErrors.graduationYear && (
                  <small className="field-error">
                    {fieldErrors.graduationYear}
                  </small>
                )}
              </div>

              <SkillTagInput
                skills={studentForm.skills}
                onChange={(nextSkills) =>
                  setStudentForm((prev) => ({ ...prev, skills: nextSkills }))
                }
                error={fieldErrors.skills}
              />

              <div className="form-group">
                <label htmlFor="st-bio">Short Bio (Optional)</label>
                <textarea
                  id="st-bio"
                  rows={3}
                  maxLength={250}
                  placeholder="Tell teammates about your interests and what you enjoy building..."
                  value={studentForm.bio}
                  onChange={(e) =>
                    setStudentForm((prev) => ({ ...prev, bio: e.target.value }))
                  }
                />
                {fieldErrors.bio && (
                  <small className="field-error">{fieldErrors.bio}</small>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={saving}
              >
                {saving && (
                  <Spinner
                    size="small"
                    inline
                    label={savingMessage || "Saving"}
                  />
                )}
                {saving
                  ? savingMessage
                  : "Create Student Account & Open Dashboard"}
              </button>
            </form>
          ) : (
            /* STEP 2B: ORGANIZATION ONBOARDING FORM */
            <form className="auth-form" onSubmit={handleFinalSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="org-name">Organization / Company Name *</label>
                <input
                  id="org-name"
                  type="text"
                  placeholder="e.g. ACM Student Chapter"
                  value={orgForm.organizationName}
                  onChange={(e) =>
                    setOrgForm((prev) => ({
                      ...prev,
                      organizationName: e.target.value,
                    }))
                  }
                  className={
                    fieldErrors.organizationName ? "field-invalid" : ""
                  }
                />
                {fieldErrors.organizationName && (
                  <small className="field-error">
                    {fieldErrors.organizationName}
                  </small>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="org-category">Organization Category *</label>
                  <select
                    id="org-category"
                    value={orgForm.category}
                    onChange={(e) =>
                      setOrgForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className={fieldErrors.category ? "field-invalid" : ""}
                  >
                    <option value="">Select category</option>
                    {ORG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <small className="field-error">
                      {fieldErrors.category}
                    </small>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="org-university">
                    University / Affiliation *
                  </label>
                  <input
                    id="org-university"
                    type="text"
                    placeholder="e.g. Kinnaird College for Women"
                    value={orgForm.university}
                    onChange={(e) =>
                      setOrgForm((prev) => ({
                        ...prev,
                        university: e.target.value,
                      }))
                    }
                    className={fieldErrors.university ? "field-invalid" : ""}
                  />
                  {fieldErrors.university && (
                    <small className="field-error">
                      {fieldErrors.university}
                    </small>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="org-poc-name">Point of Contact Name *</label>
                  <input
                    id="org-poc-name"
                    type="text"
                    placeholder="Representative full name"
                    value={orgForm.contactPersonName}
                    onChange={(e) =>
                      setOrgForm((prev) => ({
                        ...prev,
                        contactPersonName: e.target.value,
                      }))
                    }
                    className={
                      fieldErrors.contactPersonName ? "field-invalid" : ""
                    }
                  />
                  {fieldErrors.contactPersonName && (
                    <small className="field-error">
                      {fieldErrors.contactPersonName}
                    </small>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="org-poc-role">Point of Contact Role *</label>
                  <input
                    id="org-poc-role"
                    type="text"
                    placeholder="e.g. President / Operations Lead"
                    value={orgForm.contactPersonRole}
                    onChange={(e) =>
                      setOrgForm((prev) => ({
                        ...prev,
                        contactPersonRole: e.target.value,
                      }))
                    }
                    className={
                      fieldErrors.contactPersonRole ? "field-invalid" : ""
                    }
                  />
                  {fieldErrors.contactPersonRole && (
                    <small className="field-error">
                      {fieldErrors.contactPersonRole}
                    </small>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="org-city">City (Optional)</label>
                  <input
                    id="org-city"
                    type="text"
                    placeholder="e.g. Lahore"
                    value={orgForm.city}
                    onChange={(e) =>
                      setOrgForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="org-country">Country (Optional)</label>
                  <input
                    id="org-country"
                    type="text"
                    placeholder="e.g. Pakistan"
                    value={orgForm.country}
                    onChange={(e) =>
                      setOrgForm((prev) => ({
                        ...prev,
                        country: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="org-website">
                  Official Website / Verification Link (Optional)
                </label>
                <input
                  id="org-website"
                  type="url"
                  placeholder="https://example.org"
                  value={orgForm.website}
                  onChange={(e) =>
                    setOrgForm((prev) => ({ ...prev, website: e.target.value }))
                  }
                  className={fieldErrors.website ? "field-invalid" : ""}
                />
                {fieldErrors.website && (
                  <small className="field-error">{fieldErrors.website}</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="org-about">
                  Overview / Mission Statement *
                </label>
                <textarea
                  id="org-about"
                  rows={4}
                  maxLength={2000}
                  placeholder="Describe your organization's initiatives, mission, and student opportunities..."
                  value={orgForm.about}
                  onChange={(e) =>
                    setOrgForm((prev) => ({ ...prev, about: e.target.value }))
                  }
                  className={fieldErrors.about ? "field-invalid" : ""}
                />
                {fieldErrors.about && (
                  <small className="field-error">{fieldErrors.about}</small>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={saving}
              >
                {saving && (
                  <Spinner
                    size="small"
                    inline
                    label={savingMessage || "Saving"}
                  />
                )}
                {saving
                  ? savingMessage
                  : "Create Organization & Open Dashboard"}
              </button>
            </form>
          )}

          <div className="auth-switch">
            Already have an account? <Link to="/login">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
