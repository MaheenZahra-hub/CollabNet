import { useState, useEffect } from 'react';

export default function TeamCharterModal({ isOpen, team, onClose, onSave }) {
  const [goals, setGoals] = useState('');
  const [communicationChannel, setCommunicationChannel] = useState('Discord / WhatsApp + GitHub');
  const [meetingCadence, setMeetingCadence] = useState('Twice weekly sprint check-ins');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (team?.charter) {
      setGoals(team.charter.goals || '');
      setCommunicationChannel(team.charter.communicationChannel || 'Discord / WhatsApp + GitHub');
      setMeetingCadence(team.charter.meetingCadence || 'Twice weekly sprint check-ins');
    } else {
      setGoals('');
    }
  }, [team]);

  if (!isOpen || !team) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave?.(team.id, { goals, communicationChannel, meetingCadence });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="charter-modal-title"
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
          maxWidth: '500px',
          padding: '26px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--blue)' }}>TEAM CHARTER</span>
            <h2 id="charter-modal-title" style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
              {team.teamName || 'Team Agreement'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close charter modal"
            style={{ border: 'none', background: 'transparent', fontSize: '20px', color: 'var(--gray)', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group">
            <label htmlFor="charter-goals">Shared Deliverables & Milestones</label>
            <textarea
              id="charter-goals"
              rows={3}
              style={{ minHeight: '90px' }}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="Define MVP scope, demo date, and division of responsibilities..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="charter-comm">Communication & Repo Workflow</label>
            <input
              id="charter-comm"
              type="text"
              value={communicationChannel}
              onChange={(e) => setCommunicationChannel(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="charter-cadence">Meeting Cadence</label>
            <input
              id="charter-cadence"
              type="text"
              value={meetingCadence}
              onChange={(e) => setMeetingCadence(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="btn btn-outline" style={{ cursor: 'pointer' }}>
              Close
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary" style={{ cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Save Charter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}