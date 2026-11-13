
/**
 * Loading Spinner Component
 * Displays an animated circular loader for page-level and inline async states.
 */
export default function Spinner({ size = 'medium', inline = false, label = null }) {
  // Dimension presets based on size prop
  const dimensions = {
    small: 'w-4 h-4 border-2',
    medium: 'w-8 h-8 border-3',
    large: 'w-12 h-12 border-4',
  }[size] || 'w-8 h-8 border-3';

  const indicator = (
    <div
      className={`${dimensions} border-blue-200 border-t-blue-600 rounded-full animate-spin`}
      role="status"
      aria-label={label || 'Loading'}
    />
  );

  if (inline) {
    return <span className="inline-flex shrink-0 items-center">{indicator}</span>;
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 p-4">
      {indicator}
      {label && <span className="text-sm text-slate-600">{label}</span>}
    </div>
  );
}