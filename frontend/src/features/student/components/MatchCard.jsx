export default function MatchCard({
  item,
  variant = 'team', // 'team' | 'incoming' | 'outgoing'
  onAccept,
  onDecline,
  onOpenCharter,
  onInviteMember,
}) {
  const title = item.teamName || item.name || 'Collaboration Team';
  const subtitle =
    variant === 'incoming'
      ? `Invited by ${item.fromName || 'Peer'} • Role: ${item.role || 'Member'}`
      : variant === 'outgoing'
      ? `Sent to ${item.toName || item.toEmail} • Role: ${item.role || 'Member'}`
      : item.projectTitle || item.domain || 'Active Student Team';

  const members = Array.isArray(item.members) ? item.members : [];
  const skills = Array.isArray(item.skills) ? item.skills : [];

  return (
    <article
      className="sd-card sd-card-hover"
      style={{
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px',
      }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <span className="sd-badge sd-badge-blue">
            {variant === 'incoming'
              ? 'Incoming Invite'
              : variant === 'outgoing'
              ? item.status || 'Pending'
              : item.status || 'Active Team'}
          </span>
          {members.length > 0 && (
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--gray)' }}>
              {members.length} member{members.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--black)' }}>
          {title}
        </h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', fontWeight: 600, color: 'var(--blue)' }}>
          {subtitle}
        </p>

        {(item.description || item.message) && (
          <p style={{ margin: '10px 0 0 0', fontSize: '13px', color: 'var(--gray)', lineHeight: 1.6 }}>
            {item.description || item.message}
          </p>
        )}

        {skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' }}>
            {skills.map((skill) => (
              <span
                key={skill}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: 'var(--blue-light)',
                  color: 'var(--blue-dark)',
                  border: '1px solid var(--blue-border)',
                }}
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div
        style={{
          paddingTop: '14px',
          borderTop: '1px solid #F1F5F9',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        {variant === 'incoming' && (
          <>
            <button
              type="button"
              onClick={() => onAccept?.(item)}
              className="sd-focusable"
              style={{
                flex: 1,
                padding: '9px 14px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Accept Invite
            </button>
            <button
              type="button"
              onClick={() => onDecline?.(item)}
              className="sd-focusable"
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--dark-gray)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Decline
            </button>
          </>
        )}

        {variant === 'team' && (
          <>
            <button
              type="button"
              onClick={() => onOpenCharter?.(item)}
              className="sd-focusable"
              style={{
                flex: 1,
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid var(--blue-border)',
                backgroundColor: 'var(--blue-light)',
                color: 'var(--blue-dark)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Team Charter
            </button>
            <button
              type="button"
              onClick={() => onInviteMember?.(item)}
              className="sd-focusable"
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Invite
            </button>
          </>
        )}

        {variant === 'outgoing' && (
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--gray)' }}>
            Awaiting teammate response
          </span>
        )}
      </div>
    </article>
  );
}