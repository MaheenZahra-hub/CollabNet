export default function StatusBadge({ status, disabled }) {
  if (disabled) return <span className="ad-badge ad-badge-red">Disabled</span>;
  const normalized = String(status || 'Unknown').replace(/_/g, ' ');
  const tone = ['approved', 'active', 'verified'].includes(normalized.toLowerCase())
    ? 'green'
    : ['pending', 'needs changes'].includes(normalized.toLowerCase().replace(/_/g, ' '))
      ? 'amber'
      : ['rejected', 'suspended'].includes(normalized.toLowerCase())
        ? 'red'
        : 'slate';
  return <span className={`ad-badge ad-badge-${tone}`}>{normalized}</span>;
}
