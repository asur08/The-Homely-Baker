'use client';

import { useEffect, useRef, useState } from 'react';

let flightsInAir = 0;

/** FlyToTray calls these around its flight, which ends in its own landing bounce. */
export function startTrayFlight(): void {
  flightsInAir += 1;
}
export function endTrayFlight(): void {
  flightsInAir = Math.max(0, flightsInAir - 1);
}
export function trayFlightActive(): boolean {
  return flightsInAir > 0;
}

/**
 * Counts how often `value` went up while `ready`, so a badge can replay its "added" bounce:
 * render it with `key={bump}` and, when bump > 0, the `motion-pop` class. Changes while not ready
 * (e.g. the saved tray appearing after the page starts) do not count. Tray badges pass
 * `skipDuringFlight`: while a flying item is on its way, it bounces the badge on landing itself.
 */
export function useBump(value: number, ready = true, skipDuringFlight = false): number {
  const [bump, setBump] = useState(0);
  const prev = useRef(value);
  const wasReady = useRef(ready);

  useEffect(() => {
    if (ready && wasReady.current && value > prev.current && !(skipDuringFlight && trayFlightActive())) {
      setBump((n) => n + 1);
    }
    prev.current = value;
    wasReady.current = ready;
  }, [value, ready, skipDuringFlight]);

  return bump;
}
