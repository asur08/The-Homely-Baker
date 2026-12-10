'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { getAudioContext } from '@/components/kitchen/useOrderAlerts';

type AlertState = 'unsupported' | NotificationPermission;

const readState = (): AlertState =>
  typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;

/** "Turn on order alerts": browsers need a tap before they allow notifications and sound. */
export function AlertsToggle() {
  const [state, setState] = useState<AlertState>('default');

  useEffect(() => setState(readState()), []);

  const turnOn = async () => {
    void getAudioContext()?.resume();
    if (typeof Notification === 'undefined') return;
    setState(await Notification.requestPermission());
  };

  if (state === 'granted') {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
        <Bell className="h-3.5 w-3.5" /> Order alerts on
      </p>
    );
  }
  if (state === 'denied' || state === 'unsupported') {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs text-ink/70">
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
      className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-butter px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary"
    >
      <Bell className="h-3.5 w-3.5" /> Turn on order alerts
    </button>
  );
}
