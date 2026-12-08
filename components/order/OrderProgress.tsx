'use client';

import { useEffect, useState } from 'react';
import type { OrderStatus } from '@/lib/types';

const STEPS: { id: OrderStatus; label: string }[] = [
  { id: 'new', label: 'Placed' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Baking' },
  { id: 'ready', label: 'Ready' },
  { id: 'handed', label: 'Handed over' },
];

/**
 * Order tracker: a bar that fills from "Placed" to the current step, with a breathing dot on
 * the step the kitchen is on now. Starts empty and slides to the current step on first view.
 */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const stepIndex = Math.max(0, STEPS.findIndex((s) => s.id === status));
  const targetPct = (stepIndex / (STEPS.length - 1)) * 100;
  const [fillPct, setFillPct] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setFillPct(targetPct));
    return () => window.cancelAnimationFrame(raf);
  }, [targetPct]);

  const isDone = stepIndex === STEPS.length - 1;

  return (
    <div className="mt-5">
      <div className="relative mx-[10%] h-1.5 rounded-full bg-ink/15" aria-hidden="true">
        <div
          data-testid="order-progress-fill"
          style={{ width: `${fillPct}%` }}
          className="h-full rounded-full bg-success transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        />
      </div>

      <ol className="-mt-[11px] grid grid-cols-5">
        {STEPS.map((step, idx) => {
          const reached = idx <= stepIndex;
          const current = idx === stepIndex && !isDone;
          return (
            <li
              key={step.id}
              aria-current={idx === stepIndex ? 'step' : undefined}
              className="flex flex-col items-center gap-1.5 text-center"
            >
              <span className="relative flex h-4 w-4 items-center justify-center">
                {current && (
                  <span className="animate-step-pulse absolute inset-0 rounded-full bg-success motion-reduce:hidden" />
                )}
                <span
                  style={{ transitionDelay: `${idx * 180}ms` }}
                  className={`relative h-4 w-4 rounded-full border-2 transition-[background-color,border-color,scale] duration-300 motion-reduce:transition-none ${
                    reached
                      ? 'scale-100 border-success bg-success'
                      : 'scale-90 border-ink/20 bg-cream'
                  }`}
                />
              </span>
              <span
                className={`block text-[11px] font-medium ${
                  reached ? 'text-ink' : 'text-ink/45'
                } ${idx === stepIndex ? 'font-semibold' : ''}`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
