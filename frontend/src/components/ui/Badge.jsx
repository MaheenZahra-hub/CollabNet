import React from 'react';

/**
 * Badge Component
 * Renders compact status, skill, or department tags.
 * 
 * @param {React.ReactNode} children - Text or content inside badge
 * @param {('primary'|'secondary'|'accent'|'warning')} variant - Styling flavor
 */
export default function Badge({ children, variant = 'primary' }) {
  const variants = {
    primary: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
    secondary: 'bg-slate-100 text-slate-700 border-slate-200',
    accent: 'bg-teal-50 text-teal-700 border-teal-200/60',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/70',
  };

  const selectedVariant = variants[variant] || variants.primary;

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${selectedVariant} transition-colors`}
    >
      {children}
    </span>
  );
}