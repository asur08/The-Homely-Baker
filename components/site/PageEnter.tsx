'use client';

import { useEffect, type ReactNode } from 'react';

// The first page a customer opens shows at once (no fade holding back the first paint);
// every page they move to after that fades in.
let firstPageShown = false;

/** Wraps each shop page (see app/s/[slug]/(site)/template.tsx) so moving between pages feels smooth. */
export function PageEnter({ children }: { children: ReactNode }) {
  const animate = firstPageShown;
  useEffect(() => {
    firstPageShown = true;
  }, []);
  return (
    <div data-testid="page-enter" className={animate ? 'motion-page' : undefined}>
      {children}
    </div>
  );
}
