'use client';

import { EASE_POP, ensureGsapRegistered, gsap } from '@/lib/anim/gsap';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import { endTrayFlight, startTrayFlight } from '@/lib/anim/use-bump';
import type { Product } from '@/lib/types';

export interface RollToBoxOptions {
  sourceEl: HTMLElement | null;
  product: Product;
  targetSlotIndex?: number;
  onLanded?: () => void;
}

function playLandingBurst(targetEl: HTMLElement, boxEl: HTMLElement | null): void {
  const rect = targetEl.getBoundingClientRect();
  if (rect.width > 0) {
    const ring = document.createElement('div');
    ring.setAttribute('aria-hidden', 'true');
    ring.style.position = 'fixed';
    ring.style.left = `${rect.left + rect.width / 2}px`;
    ring.style.top = `${rect.top + rect.height / 2}px`;
    ring.style.width = `${rect.width}px`;
    ring.style.height = `${rect.height}px`;
    ring.style.transform = 'translate(-50%, -50%) scale(0.7)';
    ring.style.borderRadius = '9999px';
    ring.style.border = '2px solid currentColor';
    ring.style.opacity = '0.75';
    ring.style.pointerEvents = 'none';
    ring.style.zIndex = '94';
    ring.className = 'text-accent';
    document.body.appendChild(ring);

    gsap.to(ring, {
      scale: 1.55,
      opacity: 0,
      duration: 0.42,
      ease: 'power2.out',
      onComplete: () => ring.remove(),
    });
  }

  gsap.fromTo(
    targetEl,
    { scale: 1.2 },
    { scale: 1, duration: 0.38, ease: EASE_POP, clearProps: 'transform' },
  );

  if (boxEl) {
    gsap.fromTo(
      boxEl,
      { y: 3 },
      { y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform' },
    );
  }
}

function resolveTargetElement(
  mode: 'box' | 'tray',
  targetSlotIndex?: number,
): HTMLElement | null {
  if (mode === 'box') {
    if (typeof targetSlotIndex === 'number') {
      const exactSlot = document.querySelector<HTMLElement>(
        `[data-box-slot-index="${targetSlotIndex}"]`,
      );
      if (exactSlot && exactSlot.getBoundingClientRect().width > 0) {
        return exactSlot;
      }
    }
    const emptySlot = document.querySelector<HTMLElement>('[data-tray-slot-empty="true"]');
    if (emptySlot && emptySlot.getBoundingClientRect().width > 0) {
      return emptySlot;
    }
    const mobileSlot = document.querySelector<HTMLElement>('[data-mobile-box-slot]');
    if (mobileSlot && mobileSlot.getBoundingClientRect().width > 0) {
      return mobileSlot;
    }
  }

  for (const selector of [
    '[data-testid="tray-panel"]',
    '[data-testid="mobile-tray-bar"]',
    '[data-testid="header-tray-count"]',
  ]) {
    const candidate = document.querySelector<HTMLElement>(selector);
    if (candidate && candidate.getBoundingClientRect().width > 0) {
      return candidate;
    }
  }
  return null;
}

function runCurvedFlight(
  sourceEl: HTMLElement,
  product: Product,
  mode: 'box' | 'tray',
  targetSlotIndex?: number,
  onLanded?: () => void,
): void {
  const targetEl = resolveTargetElement(mode, targetSlotIndex);
  const srcRect = sourceEl.getBoundingClientRect();
  if (!targetEl || srcRect.width === 0) {
    onLanded?.();
    return;
  }

  const dstRect = targetEl.getBoundingClientRect();
  if (dstRect.width === 0) {
    onLanded?.();
    return;
  }

  const startWidth = Math.min(Math.max(srcRect.width, 64), 112);
  const startHeight = Math.min(Math.max(srcRect.height, 64), 112);
  const startLeft = srcRect.left + (srcRect.width - startWidth) / 2;
  const startTop = srcRect.top + (srcRect.height - startHeight) / 2;

  const clone = document.createElement('div');
  clone.setAttribute('aria-hidden', 'true');
  clone.style.position = 'fixed';
  clone.style.left = `${startLeft}px`;
  clone.style.top = `${startTop}px`;
  clone.style.width = `${startWidth}px`;
  clone.style.height = `${startHeight}px`;
  clone.style.zIndex = '95';
  clone.style.pointerEvents = 'none';
  clone.style.willChange = 'transform, opacity';

  if (product.image) {
    clone.style.backgroundColor = 'transparent';
    clone.style.filter = 'drop-shadow(0 18px 22px rgba(42, 26, 20, 0.30))';
    const img = document.createElement('img');
    img.src = product.image;
    img.alt = '';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'contain';
    clone.appendChild(img);
  } else {
    clone.style.borderRadius = '9999px';
    clone.style.backgroundColor = product.bg;
    clone.style.boxShadow = '0 16px 30px -10px rgba(42, 26, 20, 0.35)';
  }

  document.body.appendChild(clone);

  const dx = dstRect.left + dstRect.width / 2 - (startLeft + startWidth / 2);
  const dy = dstRect.top + dstRect.height / 2 - (startTop + startHeight / 2);
  const arcPeakY = Math.min(-45, dy * 0.4 - 88);
  const targetScale = Math.max(0.42, Math.min(0.85, (dstRect.width * 0.86) / startWidth));
  const spinDeg =
    product.shape === 'round'
      ? dx <= 0
        ? -540
        : 540
      : dx <= 0
        ? -360
        : 360;

  const boxContainer = targetEl.closest<HTMLElement>('[data-testid="box-builder"]');

  startTrayFlight();
  gsap.to(clone, {
    duration: 0.6,
    ease: 'power2.inOut',
    scale: targetScale,
    rotation: spinDeg,
    motionPath: {
      path: [
        { x: 0, y: 0 },
        { x: dx * 0.44, y: arcPeakY },
        { x: dx, y: dy },
      ],
      curviness: 1.4,
    },
    onComplete: () => {
      clone.remove();
      endTrayFlight();
      onLanded?.();
      requestAnimationFrame(() => {
        const landedTarget = resolveTargetElement(mode, targetSlotIndex) ?? targetEl;
        playLandingBurst(landedTarget, boxContainer);
      });
    },
  });
}

/**
 * Rolls a transparent product cut-out along a curved arc directly into a target box slot.
 */
export function launchRollToBox({
  sourceEl,
  product,
  targetSlotIndex,
  onLanded,
}: RollToBoxOptions): void {
  if (
    !sourceEl ||
    typeof document === 'undefined' ||
    prefersReducedMotion() ||
    typeof sourceEl.getBoundingClientRect !== 'function' ||
    !ensureGsapRegistered()
  ) {
    onLanded?.();
    return;
  }

  requestAnimationFrame(() => {
    runCurvedFlight(sourceEl, product, 'box', targetSlotIndex, onLanded);
  });
}

/**
 * Animates a cloned product cut-out along an arc into the box or tray target.
 */
export function launchFlyToTray(
  sourceEl: HTMLElement | null,
  product: Product,
  mode: 'box' | 'tray',
): void {
  if (
    !sourceEl ||
    typeof document === 'undefined' ||
    prefersReducedMotion() ||
    typeof sourceEl.getBoundingClientRect !== 'function' ||
    !ensureGsapRegistered()
  ) {
    return;
  }

  runCurvedFlight(sourceEl, product, mode);
}
