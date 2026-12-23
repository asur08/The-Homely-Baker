'use client';

import { useEffect, useRef } from 'react';
import { humanCheckSiteKey, onHumanCheckReset, setHumanCheckToken } from '@/lib/human-check-token';

type Turnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Turnstile did not load'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Cloudflare's "are you human" check, shown above an order, enquiry or report button. Most people
 * see a tick appear by itself. Renders nothing until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 */
export function HumanCheck() {
  const box = useRef<HTMLDivElement>(null);
  const siteKey = humanCheckSiteKey();

  useEffect(() => {
    if (!siteKey || !box.current) return;
    let widgetId: string | null = null;
    let alive = true;
    loadScript()
      .then(() => {
        if (!alive || !box.current || !window.turnstile) return;
        widgetId = window.turnstile.render(box.current, {
          sitekey: siteKey,
          size: 'flexible',
          callback: (t: string) => setHumanCheckToken(t),
          'expired-callback': () => setHumanCheckToken(null),
          'error-callback': () => setHumanCheckToken(null),
        });
      })
      .catch(() => {
        // The server lets requests through when Turnstile itself is down.
      });
    const stop = onHumanCheckReset(() => {
      if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
    });
    return () => {
      alive = false;
      stop();
      setHumanCheckToken(null);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey]);

  if (!siteKey) return null;
  return <div ref={box} data-testid="human-check" className="min-h-[65px]" />;
}
