import type { OrderStatus } from '@/lib/types';

/** The five kitchen steps an order walks through, in order. */
export const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'new', label: 'New' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'preparing', label: 'Baking' },
  { status: 'ready', label: 'Ready' },
  { status: 'handed', label: 'Handed over' },
];

/**
 * Five beads on a piping line: done steps filled in honey, the current one a size up in terracotta.
 * The line fills to the current step when the baker moves an order along. Hidden for cancelled orders.
 */
export function OrderSteps({ status }: { status: OrderStatus }) {
  const at = ORDER_STEPS.findIndex((s) => s.status === status);
  if (at < 0) return null;
  const current = ORDER_STEPS[at];

  return (
    <div data-testid="order-steps" className="px-1">
      <p className="sr-only">
        Step {at + 1} of {ORDER_STEPS.length}: {current.label}
      </p>
      <div aria-hidden="true" className="relative mx-2.5 h-5">
        <div className="absolute top-1/2 right-0 left-0 h-1.5 -translate-y-1/2 rounded-full bg-ink/10" />
        <div
          className="k-track-fill absolute top-1/2 right-0 left-0 h-1.5 rounded-full bg-[#E9B872]"
          style={{ transform: `translateY(-50%) scaleX(${at / (ORDER_STEPS.length - 1)})` }}
        />
        {ORDER_STEPS.map((step, i) => (
          <span
            key={step.status}
            data-on={i < at ? 'done' : i === at ? 'now' : 'todo'}
            className={`k-bead absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] ${
              i < at
                ? 'border-ink bg-[#F6D58E]'
                : i === at
                  ? 'border-ink bg-accent'
                  : 'border-ink/25 bg-cream'
            }`}
            style={{ left: `${(i / (ORDER_STEPS.length - 1)) * 100}%` }}
          />
        ))}
      </div>
      <div aria-hidden="true" className="relative mx-2.5 mt-1 hidden h-5 text-sm sm:block">
        {ORDER_STEPS.map((step, i) => (
          <span
            key={step.status}
            className={`absolute top-0 whitespace-nowrap ${
              i === 0 ? '-left-2.5' : i === ORDER_STEPS.length - 1 ? '-right-2.5' : '-translate-x-1/2'
            } ${i === at ? 'font-extrabold text-ink' : i < at ? 'font-semibold text-ink/70' : 'text-ink/60'}`}
            style={i === 0 || i === ORDER_STEPS.length - 1 ? undefined : { left: `${(i / (ORDER_STEPS.length - 1)) * 100}%` }}
          >
            {step.label}
          </span>
        ))}
      </div>
    </div>
  );
}
