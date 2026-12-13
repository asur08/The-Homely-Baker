'use client';

import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';

/**
 * Progressive-enhancement IntersectionObserver for `.reveal` elements on platform pages.
 * Marks `[data-reveal-ready]` on the document root and flips each visible `.reveal` to `[data-revealed="true"]`.
 */
export function ScrollRevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reveal-ready', '1');

    const targets = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (targets.length === 0) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      for (const el of targets) {
        el.setAttribute('data-revealed', 'true');
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-revealed', 'true');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' },
    );

    for (const el of targets) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
