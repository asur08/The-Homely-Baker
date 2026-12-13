'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';

/**
 * Progressive-enhancement IntersectionObserver + MutationObserver for `.reveal` elements on platform pages.
 * Re-scans on route changes and DOM additions so client-side navigation never leaves elements hidden.
 */
export function ScrollRevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reveal-ready', '1');

    const reduced = prefersReducedMotion() || typeof IntersectionObserver === 'undefined';

    const io = reduced
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              entry.target.setAttribute('data-revealed', 'true');
              io?.unobserve(entry.target);
            }
          },
          { threshold: 0.1, rootMargin: '0px 0px -36px 0px' },
        );

    const scan = (scope: ParentNode = document) => {
      const nodes = scope.querySelectorAll<HTMLElement>(".reveal:not([data-revealed='true'])");
      for (const el of nodes) {
        if (reduced) {
          el.setAttribute('data-revealed', 'true');
        } else {
          io?.observe(el);
        }
      }
    };

    scan();

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver((mutations) => {
            for (const mutation of mutations) {
              for (const node of mutation.addedNodes) {
                if (!(node instanceof HTMLElement)) continue;
                if (node.classList.contains('reveal') && node.getAttribute('data-revealed') !== 'true') {
                  if (reduced) {
                    node.setAttribute('data-revealed', 'true');
                  } else {
                    io?.observe(node);
                  }
                }
                scan(node);
              }
            }
          })
        : null;

    mo?.observe(document.body, { childList: true, subtree: true });

    return () => {
      io?.disconnect();
      mo?.disconnect();
      root.removeAttribute('data-reveal-ready');
    };
  }, [pathname]);

  return null;
}
