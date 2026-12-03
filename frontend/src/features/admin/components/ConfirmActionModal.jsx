import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export default function ConfirmActionModal({
  open,
  title,
  description,
  tone = 'primary',
  requireReason = false,
  onConfirm,
  onClose,
}) {
  const closeRef = useRef(null);
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const handleKey = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);
  if (!open) return null;
  const trimmedReason = reason.trim();

  return (
    <div className="ad-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-modal-title">
        <button ref={closeRef} type="button" className="ad-modal-close" onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        <h2 id="ad-modal-title">{title}</h2>
        <p>{description}</p>
        <label className="ad-field">
          <span>{requireReason ? 'Reason (required)' : 'Reason or note (optional)'}</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            required={requireReason}
            aria-required={requireReason}
          />
        </label>
        <div className="ad-modal-actions">
          <button type="button" className="ad-btn ad-btn-secondary" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className={`ad-btn ad-btn-${tone}`}
            disabled={requireReason && !trimmedReason}
            onClick={() => onConfirm(requireReason ? trimmedReason : reason)}
          >
            Confirm
          </button>
        </div>
      </section>
    </div>
  );
}
