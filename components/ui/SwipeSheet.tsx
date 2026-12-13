'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { usePageScrollLock } from '@/components/site/SmoothScrollProvider';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import { cn } from '@/lib/utils';

interface SwipeSheetProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: ReactNode;
  subtitle?: ReactNode;
  closeLabel?: string;
  maxWidthClass?: string;
  children: ReactNode;
  footer?: ReactNode;
}

const DECELERATION = 0.998;
const DISMISS_DISTANCE_PX = 110;
const DISMISS_VELOCITY_PX_PER_MS = 0.45;

/** Apple-style exponential momentum projection (WWDC Designing Fluid Interfaces). */
function project(velocityPxPerSec: number, decelerationRate = DECELERATION): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Progressive rubber-band damping when dragging past the natural top boundary. */
function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Accessible mobile swipe-to-dismiss bottom sheet & centered desktop dialog.
 * Tracks 1:1 with pointer capture, preserves grab offset, rubber-bands at top boundary,
 * and projects release velocity to decide commit vs snap-back (/apple-design + /emil-design-eng).
 */
export function SwipeSheet({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  closeLabel = 'Close dialog',
  maxWidthClass = 'max-w-lg',
  children,
  footer,
}: SwipeSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  } | null>(null);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  usePageScrollLock(open);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setIsDragging(false);
      dragState.current = null;
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 640) return;
    if (prefersReducedMotion()) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea')) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const now = performance.now();
    dragState.current = {
      active: true,
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: now,
      velocityY: 0,
    };
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (!state || !state.active || event.pointerId !== state.pointerId) return;

    const now = performance.now();
    const dt = Math.max(now - state.lastTime, 1);
    state.velocityY = (event.clientY - state.lastY) / dt;
    state.lastY = event.clientY;
    state.lastTime = now;

    const delta = event.clientY - state.startY;
    const height = sheetRef.current?.offsetHeight || 480;
    const offset = delta < 0 ? -rubberband(Math.abs(delta), height) : delta;
    setDragY(offset);
  }, []);

  const finishDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = dragState.current;
      if (!state || !state.active || event.pointerId !== state.pointerId) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      const delta = event.clientY - state.startY;
      const velocityPxPerSec = state.velocityY * 1000;
      const projected = Math.max(0, delta) + project(Math.max(0, velocityPxPerSec));
      const shouldDismiss =
        delta > DISMISS_DISTANCE_PX ||
        state.velocityY > DISMISS_VELOCITY_PX_PER_MS ||
        projected > 220;

      dragState.current = null;
      setIsDragging(false);

      if (shouldDismiss) {
        setDragY(0);
        onClose();
      } else {
        setDragY(0);
      }
    },
    [onClose],
  );

  if (!open) return null;

  return (
    <div
      className="motion-scrim fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent
        style={
          dragY !== 0 || isDragging
            ? {
                transform: `translateY(${dragY}px)`,
                transition: isDragging ? 'none' : 'transform 260ms var(--ease-drawer)',
              }
            : {
                transition: 'transform 260ms var(--ease-drawer)',
              }
        }
        className={cn(
          'motion-sheet flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-[var(--radius-modal)] border border-ink/15 bg-cream shadow-[var(--shadow-warm)] sm:rounded-[var(--radius-modal)]',
          maxWidthClass,
        )}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="touch-none select-none border-b border-ink/10 px-5 pt-2.5 pb-4 sm:px-6 sm:pt-5"
        >
          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-ink/20 sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                {title}
              </h2>
              {subtitle && <div className="mt-1 text-sm text-ink/75">{subtitle}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="hit-area inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-ink/15 text-ink transition-colors hover:bg-butter"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">{children}</div>

        {footer && (
          <div className="border-t border-ink/10 bg-cream px-5 py-3.5 sm:px-6">{footer}</div>
        )}
      </div>
    </div>
  );
}
