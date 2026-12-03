import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function InviteMemberModal({
  isOpen,
  onClose,
  onSubmit,
  defaultTeamName = '',
  recipient = null,
  recipients = [],
  recipientsLoading = false,
  recipientsError = '',
}) {
  const [teamName, setTeamName] = useState(defaultTeamName);
  const [recipientUid, setRecipientUid] = useState('');
  const [role, setRole] = useState('Frontend Developer');
  const [message, setMessage] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const selectedRecipient = recipient
      || recipients.find((student) => (student.uid || student.id) === recipientUid);
    const selectedUid = selectedRecipient?.uid || selectedRecipient?.id;
    if (!selectedUid) {
      setSubmitError('Select a discoverable student to invite.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await onSubmit({
        teamName: teamName.trim() || 'CollabNet Build Team',
        toUid: selectedUid,
        toName: selectedRecipient.fullName || selectedRecipient.name || 'Student',
        role: role.trim() || 'Contributor',
        message: message.trim(),
      });
      setMessage('');
      onClose();
    } catch (error) {
      setSubmitError(error.message || 'The invitation could not be sent.');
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
            <label htmlFor="invite-recipient">Discoverable student *</label>
            {recipient ? (
              <input
                id="invite-recipient"
                type="text"
                value={recipient.fullName || recipient.name || 'Student'}
                readOnly
              />
            ) : (
              <select
                id="invite-recipient"
                required
                value={recipientUid}
                onChange={(e) => setRecipientUid(e.target.value)}
                disabled={recipientsLoading || recipients.length === 0}
              >
                <option value="">
                  {recipientsLoading ? 'Loading students...' : 'Select a student'}
                </option>
                {recipients.map((student) => {
                  const uid = student.uid || student.id;
                  return (
                    <option key={uid} value={uid}>
                      {student.fullName || student.name || 'Student'}
                      {student.university ? ` — ${student.university}` : ''}
                    </option>
                  );
                })}
              </select>
            )}
            {recipientsError && <p role="alert">{recipientsError}</p>}
            {!recipient && !recipientsLoading && recipients.length === 0 && !recipientsError && (
              <p>
                No discoverable students are available. <Link to="/student/discovery">Find teammates</Link>.
              </p>
            )}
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
              disabled={submitting || (!recipient && recipients.length === 0)}
              className="btn btn-primary"
              style={{ cursor: 'pointer' }}
            >
              {submitting ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
          {submitError && <p role="alert">{submitError}</p>}
        </form>
      </div>
    </div>
  );
}