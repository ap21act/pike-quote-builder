import React from 'react';

/** Simple outline icons for the swatch shapes. */
export function ShapeIcon({ iconKey, className = 'w-4 h-4' }: { iconKey: string; className?: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 } as const;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {iconKey === 'Circle' && <circle cx="12" cy="12" r="8" {...common} />}
      {iconKey === 'Oval' && <ellipse cx="12" cy="12" rx="9" ry="6" {...common} />}
      {iconKey === 'Triangle' && <path d="M12 4 20.5 19.5h-17Z" {...common} strokeLinejoin="round" />}
      {iconKey !== 'Circle' && iconKey !== 'Oval' && iconKey !== 'Triangle' && (
        <rect x="4" y="5" width="16" height="14" rx="1.5" {...common} />
      )}
    </svg>
  );
}
