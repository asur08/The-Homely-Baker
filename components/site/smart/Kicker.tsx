import type { ReactNode } from 'react';

/** Small spaced capitals with a short line in front, e.g. "— THE MENU". */
export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`sm-kicker ${className}`}>
      <span aria-hidden className="sm-kicker-line" />
      {children}
    </p>
  );
}
