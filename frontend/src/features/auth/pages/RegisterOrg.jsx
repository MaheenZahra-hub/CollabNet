import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import OrganizationAvatar from '../../../components/ui/OrganizationAvatar';
import organizationAvatarOptions from '../../../components/ui/organizationAvatarOptions';
import Spinner from '../../../components/ui/Spinner';
import { useAuth } from '../../../context/authContext';
import { useNotification } from '../../../context/notificationContext';
import { auth } from '../../../config/firebase';
import {
  getMyOrganizationApplication,
  getOrganizationProfile,
  registerOrganizationAccount,
  saveOrganizationProfile,
  submitOrganizationApplication,
} from '../../../services/orgService';
import {
  normalizeEmail,
  normalizeText,
  getPasswordStrength,
  validateRegistrationPassword,
  validateEmail,
  validateHttpUrl,
  validateInstagram as validateInstagramHandle,
  validateOptionalText,
  validateOrganizationName,
  validateRequiredText,
  validateSocialUrl,
} from "../../../utils/formValidation";
const categoryOptions = [
  "Tech Club",
  "Academic Society",
  "Cultural Society",
  "Sports Club",
  "NGO / Social Initiative",
  "Student Startup",
];
const focusAreaOptions = [
  "Coding",
  "Workshops",
  "Community Service",
  "Research",
  "Entrepreneurship",
  "Mentorship",
  "Competitions",
  "Networking",
  "Design",
  "Innovation",
];
const isValidUrl = (value) => {
  return !validateHttpUrl(value, "URL");
};
const validatePhoneNumber = (value) => {
  const phone = value.trim();
  if (!phone) return "";
  if (phone.length > 40) return "Phone number must be 40 characters or fewer.";
  const digits = phone.replace(/\D/g, "");
  return /^[+]?[\d\s().-]+$/.test(phone) &&
    digits.length >= 7 &&
    digits.length <= 15
    ? ""
    : "Enter a valid phone number, including country code if applicable.";
};
const normalizeInstagram = (value) => {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("@") || /^[a-zA-Z0-9._]{1,30}$/.test(trimmed)) {
    return `@${trimmed.replace(/^@/, "")}`;
  }
  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase();
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (hostname !== "instagram.com" && !hostname.endsWith(".instagram.com"))
    ) {
      return "";
    }
    const path = url.pathname.replace(/^\/+|\/+$/g, "").replace(/^@/, "");
    return path ? `@${path.split("/")[0]}` : "";
  } catch {
    return "";
  }
};
const defaultForm = {
  organizationName: "",
  category: "",
  university: "",
  contactEmail: "",
  contactPersonName: "",
  contactPersonRole: "",
  contactPhone: "",
  tagline: "",
  about: "",
  objectives: "",
  industry: "",
  website: "",
  linkedin: "",
  instagram: "",
  portfolioUrl: "",
  githubUrl: "",
  verificationUrl: "",
  city: "",
  country: "",
  address: "",
  logoUrl: "",
  avatarIcon: "",
  focusAreas: [],
};
function ProfileField({
  name,
  label,
  value,
  onChange,
  onBlur,
  error,
  type = "text",
  placeholder,
  maxLength,
  multiline = false,
  rows = 3,
}) {
  const errorId = `${name}-error`;
  const Field = multiline ? "textarea" : "input";
  return (
    <div className="form-group">
      <label htmlFor={name}>{label} (Optional)</label>
      <Field
        id={name}
        name={name}
        type={multiline ? undefined : type}
        rows={multiline ? rows : undefined}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        maxLength={maxLength}
        className={error ? "field-invalid" : ""}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}

const profileToFormData = (profile = {}, accountEmail = "") => ({
  ...defaultForm,
  organizationName: profile.organizationName || "",
  category: profile.category || "",
  university: profile.university || "",
  contactEmail: profile.contactEmail || accountEmail || "",
  contactPersonName: profile.contactPersonName || "",
  contactPersonRole: profile.contactPersonRole || "",
  contactPhone: profile.contactPhone || "",
  tagline: profile.tagline || "",
  about: profile.about || "",
  objectives: profile.objectives || "",
  industry: profile.industry || "",
  website: profile.socialLinks?.website || profile.website || "",
  linkedin: profile.socialLinks?.linkedin || "",
  instagram: profile.socialLinks?.instagram || "",
  portfolioUrl: profile.socialLinks?.portfolioUrl || "",
  githubUrl: profile.socialLinks?.githubUrl || "",
  verificationUrl: profile.socialLinks?.verificationUrl || "",
  city: profile.city || "",
  country: profile.country || "",
  address: profile.address || "",
  logoUrl: profile.logoUrl || "",
  avatarIcon: profile.avatarIcon || "",
  focusAreas: Array.isArray(profile.focusAreas) ? profile.focusAreas : [],
});

export default function RegisterOrg() {
  const navigate = useNavigate();
  const location = useLocation();
  const isProfileRoute = location.pathname === "/org/profile";
  const { user, userRole, loading: authLoading, login, logout } = useAuth();
  const { showNotification } = useNotification();
  const [formData, setFormData] = useState(defaultForm);
  const [errors, setErrors] = useState({});
  const [accountPassword, setAccountPassword] = useState("");
  const [confirmAccountPassword, setConfirmAccountPassword] = useState("");
  const [showConfirmAccountPassword, setShowConfirmAccountPassword] =
    useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [profileLoadAttempt, setProfileLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savingMessage, setSavingMessage] = useState("");
  const [logoPreviewFailed, setLogoPreviewFailed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showAccountPassword, setShowAccountPassword] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState("not_submitted");
  const [changesRequestedReason, setChangesRequestedReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const creatingAccount = !user && !auth.currentUser;
  const nonOrganizationUserSignedIn = Boolean(
    (user || auth.currentUser) && userRole !== "organization",
  );
  const validateField = (
    name,
    value,
    values = formData,
    password = accountPassword,
  ) => {
    if (name === "organizationName") return validateOrganizationName(value);
    if (name === "category")
      return categoryOptions.includes(value)
        ? ""
        : "Select an organization category.";
    if (name === "university")
      return validateRequiredText(value, "University affiliation", 2, 120);
    if (name === "contactEmail") return validateEmail(value);
    if (name === "tagline") return validateOptionalText(value, "Tagline", 120);
    if (name === "about")
      return validateRequiredText(value, "About / mission", 10, 2000);
    if (name === "objectives")
      return validateOptionalText(value, "Objectives", 2000);
    if (name === "industry")
      return validateOptionalText(value, "Industry / domain", 120);
    if (name === "contactPersonName")
      return validateOptionalText(value, "Contact person name", 100);
    if (name === "contactPersonRole")
      return validateOptionalText(value, "Contact person role", 100);
    if (name === "contactPhone") return validatePhoneNumber(value);
    if (name === "city" || name === "country")
      return validateOptionalText(
        value,
        name === "city" ? "City" : "Country",
        100,
      );
    if (name === "address")
      return validateOptionalText(value, "Physical address", 300);
    if (
      [
        "website",
        "logoUrl",
        "portfolioUrl",
        "githubUrl",
        "verificationUrl",
      ].includes(name)
    ) {
      const labels = {
        website: "Website",
        logoUrl: "Logo URL",
        portfolioUrl: "Portfolio URL",
        githubUrl: "GitHub URL",
        verificationUrl: "Organization verification link",
      };
      return validateHttpUrl(value, labels[name]);
    }
    if (name === "linkedin")
      return validateSocialUrl(value, "LinkedIn URL", "linkedin.com");
    if (name === "instagram") return validateInstagramHandle(value);
    if (name === "accountPassword" && creatingAccount) {
      return validateRegistrationPassword(password);
    }

    if (name === "confirmAccountPassword" && creatingAccount) {
      if (!value) return "Please confirm your password.";
      return value === password ? "" : "Passwords do not match.";
    }
    if (name === "focusAreas") {
      const unique = new Set(values.focusAreas);
      return values.focusAreas.some(
        (area) => !focusAreaOptions.includes(area),
      ) || unique.size !== values.focusAreas.length
        ? "Select valid, unique focus areas."
        : "";
    }
    return "";
  };
  const validateForm = (values = formData, password = accountPassword) => {
    const fields = [
      "organizationName",
      "category",
      "university",
      "contactEmail",
      "tagline",
      "about",
      "objectives",
      "industry",
      "contactPersonName",
      "contactPersonRole",
      "contactPhone",
      "city",
      "country",
      "address",
      "website",
      "linkedin",
      "instagram",
      "portfolioUrl",
      "githubUrl",
      "verificationUrl",
      "logoUrl",
      "focusAreas",
    ];
    const errors = Object.fromEntries(
      fields.map((field) => [
        field,
        validateField(
          field,
          field === "focusAreas" ? values.focusAreas : values[field],
          values,
          password,
        ),
      ]),
    );
    if (creatingAccount) {
      errors.accountPassword = validateField(
        "accountPassword",
        password,
        values,
        password,
      );
      errors.confirmAccountPassword = !confirmAccountPassword
        ? "Please confirm your password."
        : confirmAccountPassword === password
          ? ""
          : "Passwords do not match.";
    }
    return errors;
  };
  const formErrors = validateForm();
  const formIsValid = !Object.values(formErrors).some(Boolean);
  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      if (authLoading) {
        return;
      }
      if (!user) {
        setApplicationStatus("not_submitted");
        setProfileLoadFailed(false);
        setLoadingProfile(false);
        return;
      }
      if (userRole !== "organization") {
        setApplicationStatus("not_submitted");
        setProfileLoadFailed(false);
        setFormData((previous) => ({
          ...previous,
          contactEmail: previous.contactEmail || user.email || "",
        }));
        setLoadingProfile(false);
        return;
      }
      setLoadingProfile(true);
      setProfileLoadFailed(false);
      try {
        let applicationStatus = '';
        try {
          const applicationResponse = await getMyOrganizationApplication();
          const applicationData = applicationResponse?.data || {};
          applicationStatus = String(applicationData.status || 'not_submitted')
            .trim()
            .toLowerCase();
          const applicationProfile = applicationData.profile;
          setApplicationStatus(applicationStatus);
          setChangesRequestedReason(applicationData.changesRequestedReason || "");
          if (applicationData.hasApplication && applicationStatus === 'pending') {
            navigate('/pending-approval', { replace: true });
            setLoadingProfile(false);
            return;
          }
          if (
            applicationProfile
            && ['pending', 'needs_changes', 'not_submitted'].includes(applicationStatus)
          ) {
            setFormData(profileToFormData(applicationProfile, user.email));
            setLoadingProfile(false);
            return;
          }
          if (applicationStatus === 'rejected') {
            setProfileLoadFailed(true);
            setErrors((previous) => ({
              ...previous,
              form: 'This organization application was rejected. Contact an administrator for assistance.',
            }));
            setLoadingProfile(false);
            return;
          }
          if (applicationStatus === 'suspended') {
            setProfileLoadFailed(true);
            setErrors((previous) => ({
              ...previous,
              form: 'This organization account is suspended. Contact an administrator for assistance.',
            }));
            setLoadingProfile(false);
            return;
          }
        } catch (applicationError) {
          if (applicationError?.status !== 404) {
            throw applicationError;
          }
        }

        if (applicationStatus !== 'approved') {
          setProfileLoadFailed(false);
          setFormData((previous) => ({
            ...previous,
            contactEmail: previous.contactEmail || user.email || '',
          }));
          setLoadingProfile(false);
          return;
        }

        const response = await getOrganizationProfile();
        if (active && response?.success && response.data) {
          setProfileLoadFailed(false);
          setErrors((previous) => ({ ...previous, form: "" }));
          setFormData(profileToFormData(response.data, user.email));
        }
      } catch (error) {
        if (active && error?.status === 404) {
          setProfileLoadFailed(false);
          setErrors((previous) => ({ ...previous, form: "" }));
          setFormData((previous) => ({
            ...previous,
            contactEmail: previous.contactEmail || user.email || "",
          }));
        } else if (active) {
          setProfileLoadFailed(true);
          console.error("Organization profile load error:", error);
          setErrors((previous) => ({
            ...previous,
            form: error.message || "Unable to load your organization profile.",
          }));
        }
      } finally {
        if (active) {
          setLoadingProfile(false);
        }
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [user, authLoading, userRole, profileLoadAttempt, navigate]);
  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...formData, [name]: value };
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
    if (name === "logoUrl") {
      setLogoPreviewFailed(false);
    }
    setErrors((previous) => ({ ...previous, form: "" }));
    if (touched[name]) {
      setFieldErrors((previous) => ({
        ...previous,
        [name]: validateField(name, value, nextValues),
      }));
    }
  };
  const handleBlur = (event) => {
    const { name, value } = event.target;
    const normalizedValue =
      name === "contactEmail"
        ? normalizeEmail(value)
        : ["organizationName", "university", "tagline"].includes(name)
          ? normalizeText(value)
          : value.trim();
    const nextValues = { ...formData, [name]: normalizedValue };
    if (normalizedValue !== value) {
      setFormData((previous) => ({ ...previous, [name]: normalizedValue }));
    }
    setTouched((previous) => ({ ...previous, [name]: true }));
    setFieldErrors((previous) => ({
      ...previous,
      [name]: validateField(name, normalizedValue, nextValues),
    }));
  };
  const handleAccountPasswordChange = (event) => {
    const { value } = event.target;
    setAccountPassword(value);
    setErrors((previous) => ({ ...previous, form: "" }));
    setFieldErrors((previous) => ({
      ...previous,
      ...(touched.accountPassword
        ? { accountPassword: validateRegistrationPassword(value) }
        : {}),
      ...(touched.confirmAccountPassword
        ? {
            confirmAccountPassword: !confirmAccountPassword
              ? "Please confirm your password."
              : confirmAccountPassword === value
                ? ""
                : "Passwords do not match.",
          }
        : {}),
    }));
  };
  const handleAccountPasswordBlur = () => {
    setTouched((previous) => ({ ...previous, accountPassword: true }));
    setFieldErrors((previous) => ({
      ...previous,
      accountPassword: validateRegistrationPassword(accountPassword),
    }));
  };
  const handleConfirmAccountPasswordChange = (event) => {
    const { value } = event.target;
    setConfirmAccountPassword(value);
    setErrors((previous) => ({ ...previous, form: "" }));
    if (touched.confirmAccountPassword || value.length > 0) {
      setFieldErrors((previous) => ({
        ...previous,
        confirmAccountPassword: !value
          ? "Please confirm your password."
          : value === accountPassword
            ? ""
            : "Passwords do not match.",
      }));
    }
  };
  const handleConfirmAccountPasswordBlur = () => {
    setTouched((previous) => ({ ...previous, confirmAccountPassword: true }));
    setFieldErrors((previous) => ({
      ...previous,
      confirmAccountPassword: !confirmAccountPassword
        ? "Please confirm your password."
        : confirmAccountPassword === accountPassword
          ? ""
          : "Passwords do not match.",
    }));
  };
  const toggleFocusArea = (area) => {
    const updated = formData.focusAreas.includes(area)
      ? formData.focusAreas.filter((item) => item !== area)
      : [...formData.focusAreas, area];
    setFormData((previous) => ({ ...previous, focusAreas: updated }));
    if (touched.focusAreas) {
      setFieldErrors((previous) => ({
        ...previous,
        focusAreas: validateField("focusAreas", updated, {
          ...formData,
          focusAreas: updated,
        }),
      }));
    }
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (userRole === "organization" && profileLoadFailed) {
      const message =
        "Reload your saved organization profile before saving changes.";
      setErrors((previous) => ({ ...previous, form: message }));
      showNotification(message, "error");
      return;
    }
    if ((user || auth.currentUser) && userRole !== "organization") {
      const message =
        "You are signed in with a non-organization account. Sign out before creating a new organization account.";
      setErrors((previous) => ({ ...previous, form: message }));
      showNotification(message, "error");
      return;
    }
    const nextErrors = validateForm();
    setFieldErrors(nextErrors);
    setTouched(
      Object.fromEntries(Object.keys(nextErrors).map((field) => [field, true])),
    );
    setAccountExists(false);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }
    if (!reviewing) {
      setReviewing(true);
      return;
    }

    const shouldCreateAccount = !auth.currentUser;
    setSavingMessage(
      shouldCreateAccount ? "Creating account..." : "Saving profile...",
    );
    setSaving(true);
    let registrationCreated = false;
    let signInCompleted = false;
    try {
      const payload = {
        organizationName: normalizeText(formData.organizationName),
        category: formData.category,
        university: normalizeText(formData.university),
        contactEmail: normalizeEmail(formData.contactEmail),
        contactPersonName: normalizeText(formData.contactPersonName),
        contactPersonRole: normalizeText(formData.contactPersonRole),
        contactPhone: formData.contactPhone.trim(),
        tagline: normalizeText(formData.tagline),
        about: formData.about.trim(),
        objectives: formData.objectives.trim(),
        industry: normalizeText(formData.industry),
        website: formData.website.trim(),
        linkedin: formData.linkedin.trim(),
        instagram: normalizeInstagram(formData.instagram),
        portfolioUrl: formData.portfolioUrl.trim(),
        githubUrl: formData.githubUrl.trim(),
        verificationUrl: formData.verificationUrl.trim(),
        city: normalizeText(formData.city),
        country: normalizeText(formData.country),
        address: formData.address.trim(),
        logoUrl: formData.logoUrl.trim(),
        avatarIcon: formData.avatarIcon,
        focusAreas: formData.focusAreas,
      };
    if (shouldCreateAccount && !auth.currentUser) {
  await registerOrganizationAccount({
    email: payload.contactEmail,
    password: accountPassword,
  });
  registrationCreated = true;

  setSavingMessage('Signing in...');
  const role = await login(payload.contactEmail, accountPassword);

  if (role !== 'organization') {
    throw new Error(
      'Organization account access could not be activated. Please sign in and try again.'
    );
  }

  signInCompleted = true;
  setSavingMessage('Saving profile...');
}

if (shouldCreateAccount) {
  const response = await submitOrganizationApplication(payload);

  if (!response?.success) {
    throw new Error(
      response?.error || 'Unable to submit organization application.'
    );
  }

  showNotification('Organization application submitted for review.', 'success');
  navigate('/pending-approval', { replace: true });
} else {
  const applicationResponse = await getMyOrganizationApplication();
  const status = String(applicationResponse?.data?.status || '')
    .trim()
    .toLowerCase();
  const hasApplication = applicationResponse?.data?.hasApplication !== false;

  if (status === 'pending' && hasApplication) {
    navigate('/pending-approval', { replace: true });
    return;
  }

  if (status === 'needs_changes') {
    const response = await submitOrganizationApplication(payload);

    if (!response?.success) {
      throw new Error(
        response?.error || 'Unable to update organization application.'
      );
    }

    showNotification(
      'Updated organization application submitted for review.',
      'success'
    );

    navigate('/pending-approval', { replace: true });
  } else if (status === 'approved') {
    const response = await saveOrganizationProfile(payload);

    if (!response?.success) {
      throw new Error(
        response?.error || 'Unable to save organization profile.'
      );
    }

    showNotification('Organization profile saved successfully.', 'success');
    navigate('/org-dashboard', { replace: true });
  } else if (!hasApplication || status === 'not_submitted') {
    const response = await submitOrganizationApplication(payload);

    if (!response?.success) {
      throw new Error(
        response?.error || 'Unable to submit organization application.'
      );
    }

    showNotification('Organization application submitted for review.', 'success');
    navigate('/pending-approval', { replace: true });
  } else if (status === 'rejected') {
    throw new Error(
      'This application was rejected. Contact an administrator before resubmitting.'
    );
        } else if (status === 'suspended') {
        throw new Error('This organization account is suspended.');
      } else {
        throw new Error('Your organization application status could not be verified.');
      }
    }
  } catch (error) {
      if (error?.status === 409 && [
        'ORGANIZATION_ALREADY_APPROVED',
        'ORGANIZATION_APPLICATION_PENDING',
        'ORGANIZATION_APPLICATION_PROCESSED',
      ].includes(error.code)) {
        navigate(
          error.code === 'ORGANIZATION_ALREADY_APPROVED'
            ? '/org-dashboard'
            : '/pending-approval',
          { replace: true },
        );
        return;
      }

      const emailAlreadyExists =
        error?.code === "auth/email-already-in-use"
        || (error?.status === 409 && !error?.code);
      const signInRecoveryNeeded = registrationCreated && !signInCompleted;
      const recoveryNeeded = emailAlreadyExists || signInRecoveryNeeded;
      const message = emailAlreadyExists
        ? "An account with this email already exists. Sign in if it is already an organization account, or use another email."
        : signInRecoveryNeeded
          ? "Your organization account was created, but automatic sign-in failed. Please sign in with the email and password you just used to complete your profile."
          : error?.validationErrors?.length
            ? error.validationErrors.join(" ")
            : error?.message || "Unable to save organization profile.";
      setAccountExists(recoveryNeeded);
      if (emailAlreadyExists) {
        setFieldErrors((previous) => ({
          ...previous,
          contactEmail:
            "This email already has an account. Sign in if it is an organization account, or use another email.",
        }));
        setTouched((previous) => ({ ...previous, contactEmail: true }));
      }
      setErrors((previous) => ({
        ...previous,
        form: message,
      }));
      showNotification(message, "error");
    } finally {
      setSaving(false);
      setSavingMessage("");
    }
  };
  const handleSignOutAndContinue = async () => {
    setSigningOut(true);
    try {
      await logout();
      setErrors({});
      showNotification(
        "You are signed out. Continue creating your organization account.",
        "success",
      );
      navigate("/register-org", { replace: true });
    } catch (error) {
      showNotification(
        error?.message || "Unable to sign out. Please try again.",
        "error",
      );
    } finally {
      setSigningOut(false);
    }
  };
  const reviewFields = [
    ["Organization name", formData.organizationName],
    ["Category", formData.category],
    ["University / institution", formData.university],
    ["Official contact email", formData.contactEmail],
    ["Contact person", formData.contactPersonName],
    ["Contact role", formData.contactPersonRole],
    ["Phone", formData.contactPhone],
    ["Website", formData.website],
    ["LinkedIn", formData.linkedin],
    ["Instagram", formData.instagram],
    ["Portfolio", formData.portfolioUrl],
    ["GitHub", formData.githubUrl],
    ["City", formData.city],
    ["Country", formData.country],
    ["Address", formData.address],
    ["Tagline", formData.tagline],
    ["About / mission", formData.about],
    ["Objectives", formData.objectives],
    ["Industry / domain", formData.industry],
    ["Focus areas", formData.focusAreas.join(", ")],
    ["Logo URL", formData.logoUrl],
    ["Verification evidence URL", formData.verificationUrl],
    ["Placeholder icon", formData.avatarIcon],
  ];
  return (
    <div className={isProfileRoute ? "section-container od-main org-profile-page" : "auth-page"}>
      {!isProfileRoute && (
        <div className="auth-intro">
          <Link to="/" className="logo">
            <div className="logo-mark">C</div>
            <div className="logo-name">
              Collab<span>Net</span>
            </div>
          </Link>
          <div className="auth-intro-content">
            <span className="section-label">ORGANIZATION REGISTRATION</span>
            <h1>
              Build your <span>campus identity.</span>
            </h1>
            <p>
              Create your organization account and share your profile with the
              campus community.
            </p>
          </div>
          <div className="auth-footer">
            Â© 2026 CollabNet. All rights reserved.
          </div>
        </div>
      )}
      <div className={isProfileRoute ? "org-profile-form-section" : "auth-form-section"}>
        <div
          className={isProfileRoute ? "org-profile-form" : "auth-form-container"}
          style={!isProfileRoute ? { maxWidth: "820px" } : undefined}
        >
          {!isProfileRoute && (
            <Link className="auth-back-link" to="/auth">
              â† Back to account options
            </Link>
          )}
          <div className="auth-heading">
            <h2>
              {userRole === "organization"
                ? isProfileRoute
                  ? "Edit your organization profile"
                  : "Complete your organization profile"
                : "Create an organization account"}
            </h2>
            <p>
              {userRole === "organization"
                ? "Share the essentials that help students understand and engage with your organization."
                : "Create your account and complete your organization profile to open your dashboard."}
            </p>
          </div>
          {profileLoadFailed && (
            <div
              className="form-error"
              role="alert"
              style={{ marginBottom: "16px" }}
            >
              {errors.form || "Unable to load your saved organization profile."}
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setProfileLoadAttempt((attempt) => attempt + 1)}
                disabled={loadingProfile || saving}
                style={{ display: "block", marginTop: "10px" }}
              >
                Retry loading profile
              </button>
            </div>
          )}
          {errors.form && !profileLoadFailed && (
            <div
              className="form-error"
              role="alert"
              style={{ marginBottom: "16px" }}
            >
              {errors.form}
              {accountExists && (
                <Link
                  to="/login"
                  style={{
                    display: "block",
                    marginTop: "8px",
                    color: "#2563eb",
                  }}
                >
                  Sign in to your account
                </Link>
              )}
            </div>
          )}
          {applicationStatus === "needs_changes" && changesRequestedReason && (
            <div className="form-error" role="status" style={{ marginBottom: "16px" }}>
              <strong>Administrator requested changes:</strong>{" "}
              {changesRequestedReason}
            </div>
          )}
          {authLoading || loadingProfile ? (
            <Spinner label="Loading organization profile..." />
          ) : nonOrganizationUserSignedIn && !saving ? (
            <div className="auth-form">
              <p role="status" style={{ marginBottom: "18px" }}>
                You are currently signed in
                {user.email ? ` as ${user.email}` : ""}. Sign out before
                creating a new organization account. Your current account will
                not be used or changed.
              </p>
              <button
                type="button"
                className="btn btn-primary auth-submit"
                onClick={handleSignOutAndContinue}
                disabled={signingOut}
              >
                {signingOut && (
                  <Spinner size="small" inline label="Signing out" />
                )}
                {signingOut ? "Signing Out..." : "Sign Out and Continue"}
              </button>
            </div>
          ) : reviewing ? (
            <section className="auth-form" aria-labelledby="organization-review-title">
              <h3 id="organization-review-title">Review your organization information</h3>
              <p>Check the details below before submitting. Use “Back to edit” to make corrections.</p>
              <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px 20px" }}>
                {reviewFields.map(([label, value]) => (
                  <div key={label}>
                    <dt style={{ fontWeight: 700 }}>{label}</dt>
                    <dd style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>{value || "Not provided"}</dd>
                  </div>
                ))}
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReviewing(false)}
                  disabled={saving}
                >
                  Back to edit
                </button>
                <button
                  type="button"
                  className="btn btn-primary auth-submit"
                  onClick={handleSubmit}
                  disabled={saving}
                >
                  {saving && <Spinner size="small" inline label={savingMessage || "Submitting"} />}
                  {saving
                    ? savingMessage
                    : applicationStatus === "approved"
                      ? "Save profile"
                      : "Submit application"}
                </button>
              </div>
            </section>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Organization identity
              </h3>
              <div className="form-group">
                <label htmlFor="organizationName">Organization Name</label>
                <input
                  id="organizationName"
                  name="organizationName"
                  type="text"
                  value={formData.organizationName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. ACM Student Chapter"
                  maxLength={80}
                  className={
                    fieldErrors.organizationName ? "field-invalid" : ""
                  }
                  aria-invalid={Boolean(fieldErrors.organizationName)}
                  aria-describedby={
                    fieldErrors.organizationName
                      ? "organization-name-error"
                      : undefined
                  }
                />
                {fieldErrors.organizationName && (
                  <small id="organization-name-error" className="field-error">
                    {fieldErrors.organizationName}
                  </small>
                )}
              </div>
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Organization information
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                  gap: "18px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="category">Organization Category</label>
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={fieldErrors.category ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.category)}
                    aria-describedby={
                      fieldErrors.category
                        ? "organization-category-error"
                        : undefined
                    }
                  >
                    <option value="">Select a category</option>
                    {categoryOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <small
                      id="organization-category-error"
                      className="field-error"
                    >
                      {fieldErrors.category}
                    </small>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="university">University Affiliation</label>
                  <input
                    id="university"
                    name="university"
                    type="text"
                    value={formData.university}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="FAST-NUCES"
                    maxLength={120}
                    className={fieldErrors.university ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.university)}
                    aria-describedby={
                      fieldErrors.university
                        ? "organization-university-error"
                        : undefined
                    }
                  />
                  {fieldErrors.university && (
                    <small
                      id="organization-university-error"
                      className="field-error"
                    >
                      {fieldErrors.university}
                    </small>
                  )}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="tagline">Tagline / Slogan</label>
                <input
                  id="tagline"
                  name="tagline"
                  type="text"
                  value={formData.tagline}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  maxLength={120}
                  placeholder="Empowering student builders through workshops, hackathons, and mentorship."
                  className={fieldErrors.tagline ? "field-invalid" : ""}
                  aria-invalid={Boolean(fieldErrors.tagline)}
                  aria-describedby={
                    fieldErrors.tagline
                      ? "organization-tagline-error"
                      : "organization-tagline-count"
                  }
                />
                <small id="organization-tagline-count" className="form-hint">
                  {formData.tagline.length}/120 characters
                </small>
                {fieldErrors.tagline && (
                  <small
                    id="organization-tagline-error"
                    className="field-error"
                  >
                    {fieldErrors.tagline}
                  </small>
                )}
              </div>
              <ProfileField
                name="industry"
                label="Industry / Domain"
                value={formData.industry}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.industry}
                placeholder="e.g. Software, healthcare, or sustainability"
                maxLength={120}
              />
              <div className="form-group">
                <label htmlFor="about">About / Mission</label>
                <textarea
                  id="about"
                  name="about"
                  rows="6"
                  value={formData.about}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Tell students about your mission, activities, benefits, and community impact."
                  maxLength={2000}
                  className={fieldErrors.about ? "field-invalid" : ""}
                  aria-invalid={Boolean(fieldErrors.about)}
                  aria-describedby={
                    fieldErrors.about
                      ? "organization-about-error"
                      : "organization-about-count"
                  }
                />
                <small id="organization-about-count" className="form-hint">
                  {formData.about.length}/2000 characters
                </small>
                {fieldErrors.about && (
                  <small id="organization-about-error" className="field-error">
                    {fieldErrors.about}
                  </small>
                )}
              </div>
              <ProfileField
                name="objectives"
                label="Organization Objectives"
                value={formData.objectives}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.objectives}
                placeholder="Describe the organization's objectives"
                maxLength={2000}
                multiline
                rows={4}
              />
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Point of contact
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                <ProfileField
                  name="contactPersonName"
                  label="Contact Person's Full Name"
                  value={formData.contactPersonName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.contactPersonName}
                  maxLength={100}
                />
                <ProfileField
                  name="contactPersonRole"
                  label="Official Role / Designation"
                  value={formData.contactPersonRole}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.contactPersonRole}
                  maxLength={100}
                />
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                <ProfileField
                  name="contactPhone"
                  label="Contact Phone Number"
                  type="tel"
                  value={formData.contactPhone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.contactPhone}
                  placeholder="+1 555 123 4567"
                  maxLength={40}
                />
                <div className="form-group">
                  <label htmlFor="contactEmail">Public Contact Email</label>
                  <input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    value={formData.contactEmail}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="contact@university.edu"
                    maxLength={254}
                    className={fieldErrors.contactEmail ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.contactEmail)}
                    aria-describedby={
                      fieldErrors.contactEmail
                        ? "organization-email-error"
                        : undefined
                    }
                  />
                  {fieldErrors.contactEmail && (
                    <small
                      id="organization-email-error"
                      className="field-error"
                    >
                      {fieldErrors.contactEmail}
                    </small>
                  )}
                </div>
              </div>
              {creatingAccount && (
                <>
                  <h3
                    className="section-label"
                    style={{ margin: "8px 0 -8px", fontSize: "12px" }}
                  >
                    Account access
                  </h3>
                  <div className="form-group">
                    <label htmlFor="accountPassword">Account Password</label>
                    <div className="password-wrapper">
                      <input
                        id="accountPassword"
                        name="accountPassword"
                        type={showAccountPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={accountPassword}
                        onChange={handleAccountPasswordChange}
                        onBlur={handleAccountPasswordBlur}
                        maxLength={4096}
                        className={
                          fieldErrors.accountPassword ? "field-invalid" : ""
                        }
                        aria-invalid={Boolean(fieldErrors.accountPassword)}
                        aria-describedby="organization-password-guidance"
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                          setShowAccountPassword((shown) => !shown)
                        }
                        aria-label={
                          showAccountPassword
                            ? "Hide account password"
                            : "Show account password"
                        }
                      >
                        ðŸ‘
                      </button>
                    </div>
                    {fieldErrors.accountPassword && (
                      <small
                        id="organization-password-error"
                        className="field-error"
                      >
                        {fieldErrors.accountPassword}
                      </small>
                    )}
                    {accountPassword &&
                      (() => {
                        const strength = getPasswordStrength(accountPassword);
                        const colors = {
                          weak: "#dc2626",
                          medium: "#d97706",
                          strong: "#16a34a",
                        };
                        const color = colors[strength.level] || "#6b7280";
                        const criteriaLabels = [
                          ["length", "At least 8 characters"],
                          ["number", "At least one number"],
                          ["special", "At least one special character"],
                          ["mixedCase", "Uppercase and lowercase letters"],
                        ];
                        return (
                          <div
                            id="organization-password-guidance"
                            style={{ marginTop: "8px" }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "6px",
                              }}
                            >
                              <small className="form-hint">
                                Password strength
                              </small>
                              <small style={{ color, fontWeight: 700 }}>
                                {strength.label}
                              </small>
                            </div>
                            <div
                              style={{
                                height: "6px",
                                background: "#e5e7eb",
                                borderRadius: "999px",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${(strength.score / 4) * 100}%`,
                                  height: "100%",
                                  background: color,
                                  transition:
                                    "width 0.2s ease, background 0.2s ease",
                                }}
                              />
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "repeat(auto-fit, minmax(190px, 1fr))",
                                gap: "5px 12px",
                                marginTop: "9px",
                              }}
                            >
                              {criteriaLabels.map(([key, label]) => (
                                <small
                                  key={key}
                                  style={{
                                    color: strength.criteria[key]
                                      ? "#16a34a"
                                      : "var(--gray)",
                                    fontSize: "12px",
                                  }}
                                >
                                  {strength.criteria[key] ? "âœ“" : "â—‹"} {label}
                                </small>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    {!accountPassword && !fieldErrors.accountPassword && (
                      <small
                        id="organization-password-guidance"
                        className="form-hint"
                      >
                        Use at least 8 characters, one number, and one special
                        character.
                      </small>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirmAccountPassword">
                      Confirm Password
                    </label>
                    <div className="password-wrapper">
                      <input
                        id="confirmAccountPassword"
                        name="confirmAccountPassword"
                        type={showConfirmAccountPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmAccountPassword}
                        onChange={handleConfirmAccountPasswordChange}
                        onBlur={handleConfirmAccountPasswordBlur}
                        maxLength={4096}
                        className={
                          fieldErrors.confirmAccountPassword
                            ? "field-invalid"
                            : ""
                        }
                        aria-invalid={Boolean(
                          fieldErrors.confirmAccountPassword,
                        )}
                        aria-describedby="organization-confirm-password-status"
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                          setShowConfirmAccountPassword((shown) => !shown)
                        }
                        aria-label={
                          showConfirmAccountPassword
                            ? "Hide confirmation password"
                            : "Show confirmation password"
                        }
                      >
                        ðŸ‘
                      </button>
                    </div>
                    {confirmAccountPassword &&
                    confirmAccountPassword !== accountPassword ? (
                      <small
                        id="organization-confirm-password-status"
                        className="field-error"
                      >
                        Passwords do not match.
                      </small>
                    ) : confirmAccountPassword &&
                      confirmAccountPassword === accountPassword ? (
                      <small
                        id="organization-confirm-password-status"
                        style={{ color: "#16a34a" }}
                      >
                        âœ“ Passwords match.
                      </small>
                    ) : fieldErrors.confirmAccountPassword ? (
                      <small
                        id="organization-confirm-password-status"
                        className="field-error"
                      >
                        {fieldErrors.confirmAccountPassword}
                      </small>
                    ) : (
                      <small
                        id="organization-confirm-password-status"
                        className="form-hint"
                      >
                        Re-enter your password to confirm it.
                      </small>
                    )}
                  </div>
                </>
              )}
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Location
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "18px",
                }}
              >
                <ProfileField
                  name="city"
                  label="City"
                  value={formData.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.city}
                  maxLength={100}
                />
                <ProfileField
                  name="country"
                  label="Country"
                  value={formData.country}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.country}
                  maxLength={100}
                />
              </div>
              <ProfileField
                name="address"
                label="Physical Address"
                value={formData.address}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.address}
                maxLength={300}
              />
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Online presence and registration
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                <ProfileField
                  name="portfolioUrl"
                  label="Portfolio URL"
                  type="url"
                  value={formData.portfolioUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.portfolioUrl}
                  placeholder="https://example.com/portfolio"
                  maxLength={2048}
                />
                <ProfileField
                  name="githubUrl"
                  label="GitHub URL"
                  type="url"
                  value={formData.githubUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.githubUrl}
                  placeholder="https://github.com/example"
                  maxLength={2048}
                />
              </div>
              <ProfileField
                name="verificationUrl"
                label="Organization Registration / Official Verification Link"
                type="url"
                value={formData.verificationUrl}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.verificationUrl}
                placeholder="https://university.edu/organizations/example"
                maxLength={2048}
              />
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Branding and focus areas
              </h3>
              <div className="form-group">
                <label htmlFor="logoUrl">
                  Organization Logo URL (Optional)
                </label>
                <input
                  id="logoUrl"
                  name="logoUrl"
                  type="url"
                  value={formData.logoUrl}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="https://example.com/logo.png"
                  disabled={saving}
                  maxLength={2048}
                  className={fieldErrors.logoUrl ? "field-invalid" : ""}
                  aria-invalid={Boolean(fieldErrors.logoUrl)}
                  aria-describedby={
                    fieldErrors.logoUrl ? "organization-logo-error" : undefined
                  }
                />
                {fieldErrors.logoUrl && (
                  <small id="organization-logo-error" className="field-error">
                    {fieldErrors.logoUrl}
                  </small>
                )}
                <label
                  htmlFor="avatarIcon"
                  style={{ display: "block", marginTop: "14px" }}
                >
                  Placeholder icon (Optional)
                </label>
                <select
                  id="avatarIcon"
                  name="avatarIcon"
                  value={formData.avatarIcon}
                  onChange={handleChange}
                  disabled={saving}
                >
                  <option value="">Use the default building icon</option>
                  {organizationAvatarOptions.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {(!formData.logoUrl.trim() ||
                  isValidUrl(formData.logoUrl.trim())) && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "12px",
                    }}
                  >
                    <OrganizationAvatar
                      imageUrl={formData.logoUrl.trim() || undefined}
                      iconName={formData.avatarIcon}
                      name={formData.organizationName || "Organization"}
                      size="medium"
                      onImageError={() => setLogoPreviewFailed(true)}
                    />
                    {formData.logoUrl.trim() && logoPreviewFailed && (
                      <small className="form-hint">
                        The logo could not be loaded; showing the selected
                        placeholder.
                      </small>
                    )}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Focus Areas (Optional)</label>
                <div
                  role="group"
                  aria-label="Focus areas"
                  aria-describedby={
                    fieldErrors.focusAreas
                      ? "organization-focus-areas-error"
                      : undefined
                  }
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "10px",
                  }}
                >
                  {focusAreaOptions.map((area) => {
                    const selected = formData.focusAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleFocusArea(area)}
                        style={{
                          border: selected
                            ? "1px solid #2563eb"
                            : "1px solid #d1d5db",
                          background: selected ? "#dbeafe" : "#ffffff",
                          color: "#111827",
                          padding: "8px 12px",
                          borderRadius: "999px",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.focusAreas && (
                  <small
                    id="organization-focus-areas-error"
                    className="field-error"
                  >
                    {fieldErrors.focusAreas}
                  </small>
                )}
              </div>
              <h3
                className="section-label"
                style={{ margin: "8px 0 -8px", fontSize: "12px" }}
              >
                Social profiles
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "18px",
                }}
              >
                <div className="form-group">
                  <label htmlFor="website">Official Website URL</label>
                  <input
                    id="website"
                    name="website"
                    type="url"
                    value={formData.website}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="https://example.com"
                    maxLength={2048}
                    className={fieldErrors.website ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.website)}
                    aria-describedby={
                      fieldErrors.website
                        ? "organization-website-error"
                        : undefined
                    }
                  />
                  {fieldErrors.website && (
                    <small
                      id="organization-website-error"
                      className="field-error"
                    >
                      {fieldErrors.website}
                    </small>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="linkedin">LinkedIn Page</label>
                  <input
                    id="linkedin"
                    name="linkedin"
                    type="url"
                    value={formData.linkedin}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="https://linkedin.com/company/example"
                    maxLength={2048}
                    className={fieldErrors.linkedin ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.linkedin)}
                    aria-describedby={
                      fieldErrors.linkedin
                        ? "organization-linkedin-error"
                        : undefined
                    }
                  />
                  {fieldErrors.linkedin && (
                    <small
                      id="organization-linkedin-error"
                      className="field-error"
                    >
                      {fieldErrors.linkedin}
                    </small>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="instagram">Instagram Handle / URL</label>
                  <input
                    id="instagram"
                    name="instagram"
                    type="text"
                    value={formData.instagram}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="@yourclub or https://instagram.com/yourclub"
                    maxLength={2048}
                    className={fieldErrors.instagram ? "field-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.instagram)}
                    aria-describedby={
                      fieldErrors.instagram
                        ? "organization-instagram-error"
                        : undefined
                    }
                  />
                  {fieldErrors.instagram && (
                    <small
                      id="organization-instagram-error"
                      className="field-error"
                    >
                      {fieldErrors.instagram}
                    </small>
                  )}
                </div>
              </div>
              {!formIsValid && (
                <p className="form-hint">
                  Complete all required fields correctly to continue.
                </p>
              )}
              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={saving || !formIsValid || profileLoadFailed}
              >
                {saving && (
                  <Spinner
                    size="small"
                    inline
                    label={savingMessage || "Saving profile"}
                  />
                )}
                {saving
                  ? savingMessage
                  : userRole === "organization"
                    ? "Review organization information"
                    : "Review and continue"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
