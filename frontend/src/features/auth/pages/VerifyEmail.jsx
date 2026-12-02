import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../context/authContext";
import { sendVerificationEmail } from "../../../services/authService";
import { getMyOrganizationApplication } from "../../../services/orgService";
import Spinner from "../../../components/ui/Spinner";

const normalizeStatus = (status) =>
  typeof status === "string"
    ? status
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_")
    : "";

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, userRole, emailVerified, refreshUserClaims, logout } =
    useAuth();

  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleResend = async () => {
    if (sending) return;

    setSending(true);
    setMessage("");
    setError("");

    try {
      await sendVerificationEmail();
      setMessage(
        "Verification email sent. Please check your inbox and spam folder.",
      );
    } catch (err) {
      console.error("Verification email error:", err);

      if (err.code === "auth/too-many-requests") {
        setError("Too many requests. Please wait before trying again.");
      } else if (err.code === "auth/network-request-failed") {
        setError(
          "Network error. Check your internet connection and try again.",
        );
      } else {
        setError(err.message || "Could not send the verification email.");
      }
    } finally {
      setSending(false);
    }
  };

  const handleVerified = async () => {
    if (checking) return;

    setChecking(true);
    setMessage("");
    setError("");

    try {
      const result = await refreshUserClaims();

      if (!result.emailVerified) {
        setMessage(
          "Your email is not verified yet. Open the verification link in your inbox, then try again.",
        );
        return;
      }

      const role = result.role || userRole;

      if (role === "admin") {
        navigate("/admin-dashboard", { replace: true });
        return;
      }

      if (role === "student") {
        const nextRoute =
          location.state?.next === "/student-onboarding"
            ? "/student-onboarding"
            : "/student-dashboard";

        navigate(nextRoute, { replace: true });
        return;
      }

      if (role === "organization") {
        try {
          const application = await getMyOrganizationApplication();
          const status = normalizeStatus(application?.data?.status);

          if (status === "approved") {
            navigate("/org-dashboard", { replace: true });
          } else if (
            status === "pending" ||
            status === "needs_changes" ||
            status === "rejected"
          ) {
            navigate("/register-org", { replace: true });
          } else if (status === "suspended") {
            setError(
              "Your organization account is suspended. Contact an administrator.",
            );
          } else {
            navigate("/register-org", { replace: true });
          }
        } catch (applicationError) {
          if (applicationError.status === 404) {
            navigate("/register-org", { replace: true });
          } else {
            throw applicationError;
          }
        }

        return;
      }

      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Verification check error:", err);
      setError(
        err.message ||
          "Could not check your verification status. Please try again.",
      );
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Could not log out. Please try again.");
      setLoggingOut(false);
    }
  };

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-form-section">
          <div className="auth-form-container">
            <h2>Sign in required</h2>
            <p>Please sign in to verify your email address.</p>
            <Link to="/login" className="btn btn-primary">
              Go to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-intro">
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">
            Collab<span>Net</span>
          </div>
        </Link>

        <div className="auth-intro-content">
          <span className="section-label">ACCOUNT SECURITY</span>
          <h1>
            One more <span>step.</span>
          </h1>
          <p>
            Verify your email address to unlock your CollabNet account and
            access your workspace.
          </p>
        </div>

        <div className="auth-footer">
          © 2026 CollabNet. All rights reserved.
        </div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-heading">
            <h2>Verify your email</h2>
            <p>
              We've sent a verification link to the email address associated
              with your account.
            </p>
          </div>

          <div className="form-group">
            <label>Your email address</label>
            <div className="form-hint" style={{ wordBreak: "break-word" }}>
              {user.email}
            </div>
          </div>

          {emailVerified && (
            <div className="form-hint" role="status">
              Your email is verified. You can continue to your account.
            </div>
          )}

          {message && (
            <div
              className="form-hint"
              role="status"
              style={{ marginBottom: "16px" }}
            >
              {message}
            </div>
          )}

          {error && (
            <div
              className="form-error"
              role="alert"
              style={{ marginBottom: "16px" }}
            >
              {error}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary auth-submit"
            onClick={handleVerified}
            disabled={checking}
          >
            {checking && <Spinner size="small" inline label="Checking" />}
            {checking ? "Checking verification..." : "I've verified my email"}
          </button>

          <button
            type="button"
            className="btn auth-submit"
            onClick={handleResend}
            disabled={sending}
            style={{ marginTop: "12px" }}
          >
            {sending && <Spinner size="small" inline label="Sending" />}
            {sending ? "Sending email..." : "Resend verification email"}
          </button>

          <p className="form-hint" style={{ marginTop: "20px" }}>
            Check your inbox and spam folder. After opening the verification
            link, return here and click the verification button above.
          </p>

          <div className="auth-switch">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn"
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
