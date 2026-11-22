import { useState } from 'react';

export default function InviteMemberModal({ isOpen, onClose, onSubmit, defaultTeamName = '' }) {
  const [teamName, setTeamName] = useState(defaultTeamName);
  const [toName, setToName] = useState('');
  const [toEmail, setToEmail] = useState('');
  const [role, setRole] = useState('Frontend Developer');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!toEmail.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        teamName: teamName.trim() || 'CollabNet Build Team',
        toName: toName.trim() || toEmail.split('@')[0],
        toEmail: toEmail.trim(),
        role: role.trim() || 'Contributor',
        message: message.trim(),
      });
      setToName('');
      setToEmail('');
      setMessage('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="sd-card"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '26px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 id="invite-modal-title" style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
            Invite Teammate
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '20px',
              color: 'var(--gray)',
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group">
            <label htmlFor="invite-team">Team or Project Name</label>
            <input
              id="invite-team"
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g., Campus AI Assistant"
            />
          </div>

          <div className="form-group">
            <label htmlFor="invite-name">Teammate Name</label>
            <input
              id="invite-name"
              type="text"
              value={toName}
              onChange={(e) => setToName(e.target.value)}
              placeholder="e.g., Sara Ahmed"
            />
          </div>

          <div className="form-group">
            <label htmlFor="invite-email">University Email *</label>
            <input
              id="invite-email"
              type="email"
              required
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="student@university.edu.pk"
            />
          </div>

          <div className="form-group">
            <label htmlFor="invite-role">Role</label>
            <input
              id="invite-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g., UI/UX Designer, Backend Developer"
            />
          </div>

          <div className="form-group">
            <label htmlFor="invite-message">Collaboration Note</label>
            <textarea
              id="invite-message"
              rows={3}
              style={{ minHeight: '84px' }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share project goals, tech stack, and expected timeline..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline"
              style={{ cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ cursor: 'pointer' }}
            >
              {submitting ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}