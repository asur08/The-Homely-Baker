'use client';

import { EASE_POP, ensureGsapRegistered, gsap } from '@/lib/anim/gsap';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import type { Product } from '@/lib/types';

/**
 * Animates a cloned product cut-out along an arc into the next box slot or tray target.
 */
export function launchFlyToTray(
  sourceEl: HTMLElement | null,
  product: Product,
  mode: 'box' | 'tray',
): void {
  if (!sourceEl || typeof document === 'undefined' || prefersReducedMotion()) return;
  if (typeof sourceEl.getBoundingClientRect !== 'function') return;

  if (!ensureGsapRegistered()) return;

  const targetEl =
    (mode === 'box'
      ? document.querySelector<HTMLElement>('[data-tray-slot-empty="true"]')
      : null) ??
    document.querySelector<HTMLElement>('[data-testid="tray-panel"]') ??
    document.querySelector<HTMLElement>('[data-testid="mobile-tray-bar"]') ??
    document.querySelector<HTMLElement>('[data-testid="header-tray-count"]');

  if (!targetEl) return;

  const srcRect = sourceEl.getBoundingClientRect();
  const dstRect = targetEl.getBoundingClientRect();
  if (srcRect.width === 0 || dstRect.width === 0) return;

  const clone = document.createElement('div');
  clone.setAttribute('aria-hidden', 'true');
  clone.style.position = 'fixed';
  clone.style.left = `${srcRect.left}px`;
  clone.style.top = `${srcRect.top}px`;
  clone.style.width = `${Math.min(srcRect.width, 110)}px`;
  clone.style.height = `${Math.min(srcRect.height, 110)}px`;
  clone.style.zIndex = '95';
  clone.style.pointerEvents = 'none';
  clone.style.borderRadius = '9999px';
  clone.style.overflow = 'hidden';
  clone.style.backgroundColor = product.bg;
  clone.style.boxShadow = '0 16px 30px -10px rgba(36, 51, 44, 0.35)';

  if (product.image) {
    const img = document.createElement('img');
    img.src = product.image;
    img.alt = '';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'contain';
    clone.appendChild(img);
  }

  document.body.appendChild(clone);

  const dx = dstRect.left + dstRect.width / 2 - (srcRect.left + Math.min(srcRect.width, 110) / 2);
  const dy = dstRect.top + dstRect.height / 2 - (srcRect.top + Math.min(srcRect.height, 110) / 2);
  const arcPeak = Math.min(-60, dy * 0.5 - 70);

  gsap.to(clone, {
    duration: 0.62,
    ease: 'power2.inOut',
    scale: 0.38,
    opacity: 0.9,
    rotation: product.shape === 'round' ? 240 : 14,
    motionPath: {
      path: [
        { x: 0, y: 0 },
        { x: dx * 0.5, y: arcPeak },
        { x: dx, y: dy },
      ],
      curviness: 1.35,
    },
    onComplete: () => {
      clone.remove();
      gsap.fromTo(
        targetEl,
        { scale: 0.94 },
        { scale: 1, duration: 0.32, ease: EASE_POP, clearProps: 'transform' },
      );
    },
  });
}
