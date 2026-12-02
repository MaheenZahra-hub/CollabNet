import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../../config/firebase';
import { useAuth } from '../../../context/authContext';
import './OrgDashboard.css';

export default function OrganizationSettings() {
  const { user, logout } = useAuth();
  const [feedback, setFeedback] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const providers = auth.currentUser?.providerData?.map((provider) => provider.providerId) || [];

  const sendReset = async () => {
    if (!user?.email || !providers.includes('password')) {
      setFeedback('Password reset is unavailable for this sign-in provider.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, user.email);
      setFeedback(`Password reset link sent to ${user.email}.`);
    } catch (error) {
      setFeedback(error?.message || 'Unable to send password reset email.');
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      window.location.assign('/');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <main className="section-container od-main">
      <div className="od-stack">
        <header className="od-card od-card-head">
          <h1 className="od-card-title">Organization Settings</h1>
          <p className="od-card-sub">Account and authentication information.</p>
        </header>
        {feedback && <div className="od-card od-refresh-error" role="status"><p className="od-error-text" style={{ margin: '0!important' }}>{feedback}</p></div>}
        <section className="od-card" style={{ padding: 24 }}>
          <dl style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 14, margin: 0 }}>
            <dt style={{ fontWeight: 700 }}>Account email</dt><dd style={{ margin: 0 }}>{user?.email || 'Unavailable'}</dd>
            <dt style={{ fontWeight: 700 }}>Sign-in providers</dt><dd style={{ margin: 0 }}>{providers.length ? providers.join(', ') : 'Unavailable'}</dd>
            <dt style={{ fontWeight: 700 }}>Account ID</dt><dd style={{ margin: 0, overflowWrap: 'anywhere' }}>{user?.uid || 'Unavailable'}</dd>
          </dl>
          <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
            {providers.includes('password') && <button type="button" className="od-btn od-btn-primary" onClick={sendReset}>Send password reset</button>}
            <button type="button" className="od-btn" style={{ border: '1px solid #fecaca', color: '#991b1b' }} disabled={loggingOut} onClick={handleLogout}>
              {loggingOut ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
