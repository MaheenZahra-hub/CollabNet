import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../../config/firebase';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';

export default function StudentSettings() {
  const { user, currentUser, studentProfile } = useAuth();
  const activeUser = user || currentUser;

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [publicProfile, setPublicProfile] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState({ type: '', message: '' });

  const handleSavePreferences = (e) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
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

  return (
    <div className="sd-shell">
      <Navbar />

      <main className="sd-main">
        {/* Header */}
        <section className="sd-hero" aria-label="Workspace settings header">
          <div className="sd-hero-body">
            <div className="sd-hero-date">
              <span>ACCOUNT &amp; WORKSPACE PREFERENCES</span>
            </div>
            <h1 className="sd-hero-title">Settings</h1>
            <p className="sd-hero-sub">
              Manage your notification preferences, discovery visibility, and institutional account details.
            </p>
          </div>
          <div className="sd-hero-actions">
            <Link to="/student/profile" className="sd-hero-cta-primary sd-focusable">
              <span>Edit Academic Profile</span>
            </Link>
          </div>
        </section>

        {savedNotice && (
          <div
            role="status"
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#047857',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            Workspace preferences saved.
          </div>
        )}

        <div className="sd-grid">
          {/* Left Column: Preferences Form */}
          <div className="sd-col-left">
            <form
              onSubmit={handleSavePreferences}
              className="sd-card"
              style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                  Notifications &amp; Discovery
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: '#64748B' }}>
                  Control how teammates and project leads can reach you on CollabNet.
                </p>
              </div>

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
                    Discoverable in Teammate Search
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                    Allow verified university peers to view your skill tags and send team invites.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={publicProfile}
                  onChange={(e) => setPublicProfile(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: '#4F46E5', cursor: 'pointer' }}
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
                  style={{ width: '18px', height: '18px', accentColor: '#4F46E5', cursor: 'pointer' }}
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
                  style={{ width: '18px', height: '18px', accentColor: '#4F46E5', cursor: 'pointer' }}
                />
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button
                  type="submit"
                  className="sd-focusable"
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: 'var(--blue)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save Preferences
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Account & Security Summary */}
          <aside className="sd-col-right" aria-label="Account summary">
            <section
              className="sd-card"
              style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>
                Account &amp; Security
              </h2>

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
                  Institutional Email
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
      </main>

      <Footer />
    </div>
  );
}