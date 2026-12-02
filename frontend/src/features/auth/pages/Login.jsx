import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Spinner from "../../../components/ui/Spinner";
import { useAuth } from "../../../context/authContext";
import { getMyOrganizationApplication } from "../../../services/orgService";
import {
  normalizeEmail,
  validateEmail,
  validateLoginPassword,
} from "../../../utils/formValidation";

const normalizeStatus = (status) =>
  typeof status === "string"
    ? status
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_")
    : "";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, refreshUserClaims } = useAuth();

  const from = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ""}${location.state.from.hash || ""}`
    : null;

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = (name, value) => {
    if (name === "email") return validateEmail(value);
    if (name === "password") return validateLoginPassword(value);
    return "";
  };

  const validateForm = (values = formData) => ({
    email: validateEmail(values.email),
    password: validateLoginPassword(values.password),
  });

  const formErrors = validateForm();
  const formIsValid = !formErrors.email && !formErrors.password;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");

    if (touched[name]) {
      setFieldErrors((previous) => ({
        ...previous,
        [name]: validateField(name, value),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const normalizedValue = name === "email" ? normalizeEmail(value) : value;

    if (normalizedValue !== value) {
      setFormData((previous) => ({
        ...previous,
        [name]: normalizedValue,
      }));
    }

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: validateField(name, normalizedValue),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const nextErrors = validateForm();
    setTouched({ email: true, password: true });
    setFieldErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);

    try {
      const loginRole = await login(
        normalizeEmail(formData.email),
        formData.password,
        rememberMe,
      );

      // Refresh Firebase before checking the verification status.
      const refreshedAccount = await refreshUserClaims();

      if (!refreshedAccount.emailVerified) {
        navigate("/verify-email", { replace: true });
        return;
      }

      const role = refreshedAccount.role || loginRole;

      if (role === "admin") {
        navigate(from || "/admin-dashboard", { replace: true });
      } else if (role === "organization") {
        try {
          const application = await getMyOrganizationApplication();
          const status = normalizeStatus(application?.data?.status);

          if (status === "approved") {
            const isOrgTarget =
              from && (from.startsWith("/org") || from === "/register-org");

            navigate(isOrgTarget ? from : "/org-dashboard", {
              replace: true,
            });
          } else if (status === "pending") {
            navigate("/pending-approval", { replace: true });
          } else if (status === "needs_changes" || status === "rejected") {
            navigate("/register-org", { replace: true });
          } else if (status === "suspended") {
            setError(
              "Your organization account is suspended. Contact an administrator for assistance.",
            );
          } else {
            navigate("/register-org", { replace: true });
          }
        } catch (applicationError) {
          if (applicationError.status === 404) {
            navigate("/register-org", { replace: true });
          } else {
            throw new Error(
              "You are signed in, but your organization application status could not be checked. Please retry.",
              { cause: applicationError },
            );
          }
        }
      } else if (role === "student") {
        const isStudentTarget =
          from && !from.startsWith("/org") && !from.startsWith("/admin");

        navigate(isStudentTarget ? from : "/student-dashboard", {
          replace: true,
        });
      } else {
        try {
          const application = await getMyOrganizationApplication();
          const status = normalizeStatus(application?.data?.status);

          if (status === "approved") {
            navigate("/org-dashboard", { replace: true });
          } else if (status === "pending") {
            navigate("/pending-approval", { replace: true });
          } else if (status === "needs_changes" || status === "rejected") {
            navigate("/register-org", { replace: true });
          } else if (status === "suspended") {
            setError(
              "Your organization account is suspended. Contact an administrator for assistance.",
            );
          } else {
            navigate("/register-org", { replace: true });
          }
        } catch (applicationError) {
          if (applicationError.status === 404) {
            navigate("/register-org", { replace: true });
          } else {
            throw new Error(
              "You are signed in, but your application status could not be checked. Please retry.",
              { cause: applicationError },
            );
          }
        }
      }
    } catch (err) {
      console.error("Login error:", err);

      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
      ) {
        setError("Invalid email or password.");
      } else {
        setError(err.message || "Failed to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left visual branding panel */}
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">
            Collab<span>Net</span>
          </div>
        </Link>

        <div className="auth-intro-content">
          <span className="section-label">ACCOUNT SIGN IN</span>
          <h1>
            Welcome <span>back.</span>
          </h1>
          <p>
            Log in to continue building projects, finding collaborators, and
            managing your roadmap on CollabNet.
          </p>
        </div>

        <div className="auth-footer">
          © 2026 CollabNet. All rights reserved.
        </div>
      </div>

      {/* Right form input panel */}
      <div className="auth-form-section">
        <div className="auth-form-container">
          <Link className="auth-back-link" to="/auth">
            ← Back to account options
          </Link>

          <div className="auth-heading">
            <h2>Welcome back</h2>
            <p>Enter your details below to access your account</p>
          </div>

          {error && (
            <div
              className="form-error"
              role="alert"
              style={{ marginBottom: "16px" }}
            >
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="email">University Email</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="name@university.edu"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldErrors.email ? "field-invalid" : ""}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "login-email-error" : undefined
                }
              />

              {fieldErrors.email && (
                <small id="login-email-error" className="field-error">
                  {fieldErrors.email}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={fieldErrors.password ? "field-invalid" : ""}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password
                      ? "login-password-error"
                      : "login-password-guidance"
                  }
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  👁
                </button>
              </div>

              {fieldErrors.password ? (
                <small id="login-password-error" className="field-error">
                  {fieldErrors.password}
                </small>
              ) : (
                <small id="login-password-guidance" className="form-hint">
                  Enter the password associated with your account.
                </small>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "0.95rem",
                  color: "#475569",
                }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                Remember Me
              </label>

              <Link
                to="/forgot-password"
                style={{
                  fontSize: "0.95rem",
                  color: "#2563eb",
                  textDecoration: "none",
                }}
              >
                Forgot Password?
              </Link>
            </div>

            {!formIsValid && (
              <p className="form-hint">
                Enter a valid email and password to continue.
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading || !formIsValid}
            >
              {loading && <Spinner size="small" inline label="Signing in" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="auth-switch">
            New to CollabNet? <Link to="/auth">Choose an account type</Link>
            <br />
            <Link to="/register-student">Student registration</Link>
            {" · "}
            <Link to="/register-org">Organization registration</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
