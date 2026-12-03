import { useNavigate } from 'react-router-dom';

export default function ComingSoonCard({
  eyebrow = 'FUTURE ENHANCEMENT',
  title = 'Coming Soon',
  description = 'This page is scheduled for a future update and is not active yet.',
  dashboardPath = '/student/dashboard',
}) {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '55vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div
        className="sd-card"
        style={{
          maxWidth: '460px',
          width: '100%',
          padding: '28px 24px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <span
          className="sd-badge sd-badge-blue"
          style={{ fontSize: '11px', letterSpacing: '0.04em' }}
        >
          {eyebrow}
        </span>

        <h1
          style={{
            margin: 0,
            fontSize: '20px',
            fontWeight: 800,
            color: 'var(--black)',
          }}
        >
          {title} — Coming Soon
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: '13.5px',
            color: 'var(--gray)',
            lineHeight: 1.6,
          }}
        >
          {description}
        </p>

        <div style={{ marginTop: '8px' }}>
          <button
            type="button"
            onClick={() => navigate(dashboardPath)}
            className="sd-focusable"
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'var(--blue)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}