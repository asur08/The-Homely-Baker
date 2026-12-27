'use client';

import { useState } from 'react';
import { logOut } from '@/lib/push-client';

/** "Log out": turns this phone's order alerts off, then signs out with a POST. */
export function LogoutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void logOut();
      }}
    >
      Log out
    </button>
  );
}
