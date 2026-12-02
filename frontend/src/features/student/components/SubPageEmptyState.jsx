import { Link } from 'react-router-dom';

export function SubPageGridSkeleton({ count = 4 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading items"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
        gap: '18px',
      }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sd-skeleton" style={{ height: '210px' }} />
      ))}
    </div>
  );
}

export default function SubPageEmptyState({
  title,
  description,
  primaryAction,
  secondaryAction,
  icon,
}) {
  return (
    <div
      className="sd-card"
      style={{
        textAlign: 'center',
        padding: '48px 24px',
        backgroundColor: 'var(--white)',
        borderStyle: 'dashed',
        borderColor: '#CBD5E1',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: '50px',
          height: '50px',
          backgroundColor: 'var(--blue-light)',
          borderRadius: '14px',
          border: '1px solid var(--blue-border)',
          color: 'var(--blue)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px auto',
        }}
      >
        {icon || (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            <line x1="12" y1="11" x2="12" y2="17" />
            <line x1="9" y1="14" x2="15" y2="14" />
          </svg>
        )}
      </div>

      <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--black)' }}>
        {title}
      </h2>
      <p
        style={{
          margin: '8px auto 22px auto',
          fontSize: '13px',
          color: 'var(--gray)',
          maxWidth: '430px',
          lineHeight: 1.6,
        }}
      >
        {description}
      </p>

      {(primaryAction || secondaryAction) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
          {primaryAction &&
            (primaryAction.to ? (
              <Link
                to={primaryAction.to}
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--blue)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                {primaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: 'var(--blue)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {primaryAction.label}
              </button>
            ))}

          {secondaryAction &&
            (secondaryAction.to ? (
              <Link
                to={secondaryAction.to}
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--white)',
                  border: '1px solid #CBD5E1',
                  color: 'var(--dark-gray)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                {secondaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="sd-focusable"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--white)',
                  border: '1px solid #CBD5E1',
                  color: 'var(--dark-gray)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {secondaryAction.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}