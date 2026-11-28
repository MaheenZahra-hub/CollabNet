import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../../config/firebase';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import Spinner from '../../../components/ui/Spinner';
import { useAuth } from '../../../context/authContext';
import {
  DEFAULT_STUDENT_PRIVACY,
  getStudentPrivacySettings,
  updateStudentPrivacySettings,
} from '../../../services/studentService';

const VISIBILITY_OPTIONS = [
  {
    value: 'edu_only',
    title: 'University Peers Only (.edu / Verified Students)',
    description: 'Visible to verified university students across CollabNet. Hidden from external accounts.',
  },
  {
    value: 'public',
    title: 'All Platform Users (Students & Organizations)',
    description: 'Visible to verified students as well as campus clubs, recruiters, and event organizers.',
  },
  {
    value: 'private',
    title: 'Private (Only Me)',
    description: 'Completely hidden from teammate discovery and public profile queries. Only you can view your profile.',
  },
];

export default function StudentSettings() {
  const { user, currentUser, studentProfile, updateStudentProfileState } = useAuth();
  const activeUser = user || currentUser;

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [saving, setSaving] = useState(false);

  const [privacy, setPrivacy] = useState(() => ({
    ...DEFAULT_STUDENT_PRIVACY,
    ...(studentProfile?.privacy || {}),
  }));
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);

  const [feedbackBanner, setFeedbackBanner] = useState({ type: '', message: '' });

  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      if (!activeUser?.uid) {
        setLoadingSettings(false);
        return;
      }

      try {
        const res = await getStudentPrivacySettings(activeUser.uid);
        if (!mounted) return;

        if (res?.data?.privacy) {
          setPrivacy({ ...DEFAULT_STUDENT_PRIVACY, ...res.data.privacy });
        }
        if (res?.data?.notifications) {
          setEmailNotifications(Boolean(res.data.notifications.emailNotifications));
          setMatchAlerts(Boolean(res.data.notifications.matchAlerts));
        }
      } catch (err) {
        console.error('Failed to load privacy settings:', err);
        if (mounted && studentProfile?.privacy) {
          setPrivacy({ ...DEFAULT_STUDENT_PRIVACY, ...studentProfile.privacy });
        }
      } finally {
        if (mounted) setLoadingSettings(false);
      }
    }

    loadSettings();
    return () => {
      mounted = false;
    };
  }, [activeUser?.uid, studentProfile?.privacy]);

  const handleVisibilityChange = (nextVisibility) => {
    setPrivacy((prev) => ({
      ...prev,
      profileVisibility: nextVisibility,
      discoverable: nextVisibility === 'private' ? false : prev.discoverable,
    }));
  };

  const handleTogglePrivacyField = (key) => {
    setPrivacy((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    if (!activeUser?.uid || saving) return;

    setSaving(true);
    setFeedbackBanner({ type: '', message: '' });

    try {
      const response = await updateStudentPrivacySettings(activeUser.uid, {
        ...privacy,
        emailNotifications,
        matchAlerts,
      });

      const savedPrivacy = response?.data?.privacy || privacy;
      setPrivacy(savedPrivacy);

      if (studentProfile && typeof updateStudentProfileState === 'function') {
        updateStudentProfileState({
          ...studentProfile,
          privacy: savedPrivacy,
        });
      }

      setFeedbackBanner({
        type: 'success',
        message: 'Privacy and workspace preferences saved.',
      });
      setTimeout(() => setFeedbackBanner({ type: '', message: '' }), 4000);
    } catch (err) {
      console.error('Failed to save privacy preferences:', err);
      setFeedbackBanner({
        type: 'error',
        message: err?.message || 'Could not save privacy preferences. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!activeUser?.email || resetLoading) return;

    setResetLoading(true);
    setResetFeedback({ type: '', message: '' });

    try {
      await sendPasswordResetEmail(auth, activeUser.email);
      setResetFeedback({
        type: 'success',
        message: `Password reset link sent to ${activeUser.email}. Check your inbox.`,
      });
    } catch (err) {
      console.error('Password reset error:', err);
      setResetFeedback({
        type: 'error',
        message: err?.message || 'Could not send password reset email. Please try again.',
      });
    } finally {
      setResetLoading(false);
    }
  };

  const isPrivateMode = privacy.profileVisibility === 'private';

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        {/* Header */}
        <section className="sd-hero" aria-label="Workspace settings header">
          <div className="sd-hero-body">
            <div className="sd-hero-date">
              <span>PRIVACY, VISIBILITY &amp; WORKSPACE PREFERENCES</span>
            </div>
            <h1 className="sd-hero-title">Settings</h1>
            <p className="sd-hero-sub">
              Control who can view your student profile, which profile sections are shared, and your notification preferences.
            </p>
          </div>
          <div className="sd-hero-actions">
            <Link to="/student/profile" className="sd-hero-cta-primary sd-focusable">
              <span>Edit Academic Profile</span>
            </Link>
          </div>
        </section>

        {feedbackBanner.message && (
          <div
            role="status"
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: feedbackBanner.type === 'success' ? '#ECFDF5' : '#FFF1F2',
              border: `1px solid ${feedbackBanner.type === 'success' ? '#A7F3D0' : '#FECDD3'}`,
              color: feedbackBanner.type === 'success' ? '#047857' : '#9F1239',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {feedbackBanner.message}
          </div>
        )}

        {loadingSettings ? (
          <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
            <Spinner size="large" label="Loading privacy settings..." />
          </div>
        ) : (
          <div className="sd-grid">
            {/* Left Column: Privacy & Preferences Form */}
            <div className="sd-col-left">
              <form
                onSubmit={handleSavePreferences}
                className="sd-card"
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '22px' }}
              >
                {/* Section 1: Audience Visibility */}
                <div>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                    Profile Visibility Audience
                  </h2>
                  <p style={{ margin: '4px 0 14px 0', fontSize: '12.5px', color: '#64748B' }}>
                    Choose who is authorized to access your profile across CollabNet. Your primary institutional email is always kept private.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {VISIBILITY_OPTIONS.map((option) => {
                      const selected = privacy.profileVisibility === option.value;
                      return (
                        <label
                          key={option.value}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '12px',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            backgroundColor: selected ? '#EFF6FF' : 'var(--off-white)',
                            border: `1px solid ${selected ? '#93C5FD' : 'var(--border)'}`,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="profileVisibility"
                            value={option.value}
                            checked={selected}
                            onChange={() => handleVisibilityChange(option.value)}
                            style={{ marginTop: '3px', accentColor: '#2563EB', cursor: 'pointer' }}
                          />
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                              {option.title}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                              {option.description}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Discovery & Granular Field Controls */}
                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '18px' }}>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                    Discovery &amp; Field-Level Controls
                  </h2>
                  <p style={{ margin: '4px 0 14px 0', fontSize: '12.5px', color: '#64748B' }}>
                    Fine-tune which profile sections are included when authorized users view your profile.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        opacity: isPrivateMode ? 0.6 : 1,
                        cursor: isPrivateMode ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Appear in Teammate Discovery
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          {isPrivateMode
                            ? 'Automatically disabled while your profile visibility is set to Private.'
                            : 'Allow eligible peers to find you in Teammate Discovery and send team invites.'}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={isPrivateMode}
                        checked={isPrivateMode ? false : privacy.discoverable}
                        onChange={() => handleTogglePrivacyField('discoverable')}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        opacity: isPrivateMode ? 0.6 : 1,
                        cursor: isPrivateMode ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Show Semester &amp; Graduation Year
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Share your current academic semester and expected graduation year alongside your degree.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={isPrivateMode}
                        checked={privacy.showAcademicDetails}
                        onChange={() => handleTogglePrivacyField('showAcademicDetails')}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        opacity: isPrivateMode ? 0.6 : 1,
                        cursor: isPrivateMode ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Show Experience, Projects &amp; Career Goals
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Display your experience summary, notable projects, certifications, and collaboration availability.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={isPrivateMode}
                        checked={privacy.showCareerDetails}
                        onChange={() => handleTogglePrivacyField('showCareerDetails')}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        opacity: isPrivateMode ? 0.6 : 1,
                        cursor: isPrivateMode ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Show GitHub, LinkedIn &amp; Portfolio Links
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Allow authorized viewers to open your external developer and portfolio links.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={isPrivateMode}
                        checked={privacy.showSocialLinks}
                        onChange={() => handleTogglePrivacyField('showSocialLinks')}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        opacity: isPrivateMode ? 0.6 : 1,
                        cursor: isPrivateMode ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Share Optional Contact Info (Alternate Email &amp; Phone)
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Off by default. Your primary institutional email is never exposed publicly.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={isPrivateMode}
                        checked={privacy.showContactInfo}
                        onChange={() => handleTogglePrivacyField('showContactInfo')}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB' }}
                      />
                    </label>
                  </div>
                </div>

                {/* Section 3: Notifications */}
                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '18px' }}>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                    Notifications
                  </h2>
                  <p style={{ margin: '4px 0 14px 0', fontSize: '12.5px', color: '#64748B' }}>
                    Manage team invite and opportunity alerts.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Team Invitation &amp; Request Alerts
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Get notified when a student invites you to join a hackathon or project team.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={matchAlerts}
                        onChange={(e) => setMatchAlerts(e.target.checked)}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB', cursor: 'pointer' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--off-white)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                          Weekly Opportunity Digest
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                          Receive curated campus roles and open builds matching your skill stack.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailNotifications}
                        onChange={(e) => setEmailNotifications(e.target.checked)}
                        style={{ width: '18px', height: '18px', accentColor: '#2563EB', cursor: 'pointer' }}
                      />
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
                  <button
                    type="submit"
                    disabled={saving}
                    className="sd-focusable"
                    style={{
                      padding: '10px 22px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'var(--blue)',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.75 : 1,
                    }}
                  >
                    {saving ? 'Saving Preferences...' : 'Save Privacy & Preferences'}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Account & Privacy Summary */}
            <aside className="sd-col-right" aria-label="Account summary">
              <section
                className="sd-card"
                style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                  Account &amp; Privacy Status
                </h2>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Current Profile Visibility
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1D4ED8', marginTop: '2px' }}>
                    {privacy.profileVisibility === 'private'
                      ? 'Private (Hidden from Discovery)'
                      : privacy.profileVisibility === 'public'
                        ? 'Public (Students & Organizations)'
                        : 'University Peers Only (.edu)'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Full Name
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', marginTop: '2px' }}>
                    {studentProfile?.fullName || activeUser?.displayName || 'Student'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Institutional Email (Always Private)
                  </div>
                  <div style={{ fontSize: '13px', color: '#334155', marginTop: '2px', wordBreak: 'break-all' }}>
                    {activeUser?.email || 'Not available'}
                  </div>
                </div>

                {resetFeedback.message && (
                  <div
                    role="status"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      lineHeight: 1.5,
                      backgroundColor: resetFeedback.type === 'success' ? '#ECFDF5' : '#FFF1F2',
                      border: `1px solid ${resetFeedback.type === 'success' ? '#A7F3D0' : '#FECDD3'}`,
                      color: resetFeedback.type === 'success' ? '#047857' : '#9F1239',
                    }}
                  >
                    {resetFeedback.message}
                  </div>
                )}

                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid #F1F5F9',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={resetLoading || !activeUser?.email}
                    className="sd-focusable"
                    style={{
                      width: '100%',
                      padding: '9px 14px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--off-white)',
                      border: '1px solid #CBD5E1',
                      color: '#334155',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: resetLoading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {resetLoading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                  </button>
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