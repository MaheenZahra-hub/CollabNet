import React from 'react';

/**
 * Loading Spinner Component
 * Displays an animated circular loader while async operations (auth checks, AI responses) resolve.
 */
export default function Spinner({ size = 'medium' }) {
  // Dimension presets based on size prop
  const dimensions = {
    small: 'w-4 h-4 border-2',
    medium: 'w-8 h-8 border-3',
    large: 'w-12 h-12 border-4',
  }[size] || 'w-8 h-8 border-3';

  return (
    <div className="flex items-center justify-center p-4">
      {/* Animated rotating border */}
      <div
        className={`${dimensions} border-blue-200 border-t-blue-600 rounded-full animate-spin`}
        role="status"
        aria-label="Loading"
      />
    </div>
  );
}