'use client';

import { useEffect, useRef } from 'react';
import { alertText, newOrders } from '@/lib/order-alerts';
import type { Order } from '@/lib/types';

let audio: AudioContext | null = null;

/** Shares one AudioContext; browsers only let it play after a tap (see AlertsToggle). */
export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
  audio ??= new window.AudioContext();
  return audio;
}

/** A short two-note chime made with Web Audio, so no sound file is needed. */
export function playChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  [880, 1320].forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.18;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.4);
  });
}

function notify(title: string, body: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, tag: body });
  } catch {
    // Some phones only allow notifications from a service worker; the chime still plays.
  }
}

interface AlertOptions {
  chime: boolean;
  shopName: string;
  /** False until the first real load, so orders already there never alert. Default true. */
  ready?: boolean;
}

/** Chimes (when the shop's chime setting is on) and notifies for each order not seen before. */
export function useOrderAlerts(orders: Order[], { chime, shopName, ready = true }: AlertOptions) {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!ready) return;
    const fresh = newOrders(seen.current, orders);
    seen.current = new Set([...(seen.current ?? []), ...orders.map((o) => o.id)]);
    if (fresh.length === 0) return;
    if (chime) playChime();
    fresh.forEach((o) => notify(shopName, alertText(o)));
  }, [orders, chime, shopName, ready]);
}
