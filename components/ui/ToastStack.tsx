'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'info' | 'success' | 'accent';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, tone?: ToastTone) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, tone = 'info') => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    // One message at a time: a new one replaces the last instead of stacking over the menu.
    set({ toasts: [{ id, message, tone }] });
  },
  dismiss: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));

/** Pushes a transient notification onto the shop toast stack. */
export function pushToast(message: string, tone: ToastTone = 'info'): void {
  useToastStore.getState().push(message, tone);
}

/** Floating toast container styled with shop theme CSS variables. */
export function ToastStack() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((item) => setTimeout(() => dismiss(item.id), 2600));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 lg:top-auto lg:bottom-5 lg:max-w-sm"
    >
      {toasts.map((item) => {
        const toneClasses =
          item.tone === 'success'
            ? 'bg-success text-cream'
            : item.tone === 'accent'
              ? 'bg-accent text-cream'
              : 'bg-ink text-cream';

        return (
          <div
            key={item.id}
            role="status"
            className={`motion-rise pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-[var(--shadow-warm)] ${toneClasses}`}
          >
            {item.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <Info className="h-4 w-4 shrink-0" />
            )}
            <span className="flex-1">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="hit-area rounded-full p-1 opacity-80 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
