'use client';

import { useCallback, useEffect, useState } from 'react';

const key = (slug: string) => `motion:${slug}`;

/**
 * The visitor's "pause motion" choice for one shop, kept in localStorage and shown on <html> as
 * data-art-paused so every drawing, drift and ribbon on the page rests at once.
 */
export function useArtPause(slug: string): [boolean, () => void] {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    try {
      setPaused(window.localStorage.getItem(key(slug)) === 'paused');
    } catch {
      // Storage blocked: motion stays on, the button still works for this visit.
    }
  }, [slug]);

  useEffect(() => {
    const root = document.documentElement;
    if (paused) root.dataset.artPaused = '';
    else delete root.dataset.artPaused;
    return () => {
      delete root.dataset.artPaused;
    };
  }, [paused]);

  const toggle = useCallback(() => {
    setPaused((was) => {
      const next = !was;
      try {
        if (next) window.localStorage.setItem(key(slug), 'paused');
        else window.localStorage.removeItem(key(slug));
      } catch {
        // ignore
      }
      return next;
    });
  }, [slug]);

  return [paused, toggle];
}
