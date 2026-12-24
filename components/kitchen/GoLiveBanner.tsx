'use client';

import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { goLiveMessage } from '@/lib/go-live';
import type { GoLiveView } from '@/components/kitchen/use-go-live';

/**
 * Top of every kitchen tab while the shop is not live (or its FSSAI number runs out soon): what
 * is left to do, and a button to the FSSAI card when the baker has something to send.
 */
export function GoLiveBanner({ view, onOpenFssai }: { view: GoLiveView; onOpenFssai: () => void }) {
  if (!view.loaded) return null;
  const message = goLiveMessage(view.state, view.check);
  if (!message) return null;
  const waiting = message.action === null;
  const Icon = waiting ? ShieldCheck : ShieldAlert;

  return (
    <div
      role="status"
      data-testid="go-live-banner"
      data-stage={view.state.stage}
      className={`rounded-[28px] p-5 sm:p-6 print:hidden ${waiting ? 'bg-[#DFF0E7] text-[#1F5A3E]' : 'bg-butter text-ink'}`}
    >
      <p className="flex items-center gap-2 font-bold">
        <Icon className="h-5 w-5 flex-none" aria-hidden="true" />
        {message.title}
      </p>
      <p className="mt-1.5 text-sm">{message.body}</p>
      {message.action && (
        <button type="button" className="k-btn k-honey mt-3 min-h-11 px-4 text-sm" onClick={onOpenFssai}>
          {message.action}
        </button>
      )}
    </div>
  );
}
