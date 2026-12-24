'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { getAudioContext } from '@/components/kitchen/useOrderAlerts';
import { subscribePhone } from '@/lib/push-client';

type AlertState = 'unsupported' | NotificationPermission;

const readState = (): AlertState =>
  typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;

/**
 * "Turn on order alerts": browsers need a tap before they allow notifications and sound. With a
 * shop slug and push keys set, the phone is also saved so orders ring when the kitchen is closed.
 */
export function AlertsToggle({ slug }: { slug?: string }) {
  const [state, setState] = useState<AlertState>('default');

  useEffect(() => {
    const now = readState();
    setState(now);
    // Re-save quietly on each visit, so a phone whose subscription changed keeps ringing.
    if (now === 'granted' && slug) void subscribePhone(slug);
  }, [slug]);

  const turnOn = async () => {
    void getAudioContext()?.resume();
    if (typeof Notification === 'undefined') return;
    const permission = await Notification.requestPermission();
    setState(permission);
    if (permission === 'granted' && slug) void subscribePhone(slug);
  };

  if (state === 'granted') {
    return (
      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
        <Bell className="h-3.5 w-3.5" /> Order alerts on
      </p>
    );
  }
  if (state === 'denied' || state === 'unsupported') {
    return (
      <p className="inline-flex items-center gap-1.5 text-sm text-ink/70">
        <BellOff className="h-3.5 w-3.5" />
        {state === 'denied'
          ? 'Alerts are blocked. Allow notifications for this site in your browser settings.'
          : 'This browser cannot show alerts. Keep this page open to hear the chime.'}
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() => void turnOn()}
      className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-butter px-3 py-1.5 text-sm font-semibold text-ink hover:bg-primary"
    >
      <Bell className="h-3.5 w-3.5" /> Turn on order alerts
    </button>
  );
}
