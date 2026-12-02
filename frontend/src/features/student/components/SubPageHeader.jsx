import { Link } from 'react-router-dom';

export default function SubPageHeader({
  sectionLabel = 'STUDENT WORKSPACE',
  currentPage,
  title,
  description,
  actions,
}) {
  return (
    <header
      className="sd-card"
      style={{
        padding: '22px 26px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Breadcrumb Trail */}
      <nav
        aria-label="Breadcrumb"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '12px',
          fontWeight: 600,
          color: 'var(--gray)',
        }}
      >
        <Link
          to="/student-dashboard"
          className="sd-focusable"
          style={{
            color: 'var(--blue)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span>Dashboard</span>
        </Link>
        <span aria-hidden="true" style={{ color: 'var(--light-gray)' }}>/</span>
        <span style={{ color: 'var(--dark-gray)' }}>{currentPage}</span>
      </nav>

      {/* Title + Contextual Action Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <span
            style={{
              display: 'inline-block',
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--blue)',
              marginBottom: '4px',
            }}
          >
            {sectionLabel}
          </span>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(22px, 2.6vw, 27px)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--black)',
              lineHeight: 1.2,
            }}
          >
            {title}
          </h1>
          {description && (
            <p
              style={{
                margin: '6px 0 0 0',
                fontSize: '13.5px',
                color: 'var(--gray)',
                lineHeight: 1.6,
              }}
            >
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}