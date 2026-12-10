import Link from 'next/link';

/** Shown while a demo shop is previewed in another design from the /themes gallery. */
export function ThemePreviewBar({ name }: { name: string }) {
  return (
    <div
      role="status"
      className="fixed bottom-24 left-3 z-[60] flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-tile)] bg-ink px-4 py-2 text-xs text-cream shadow-[var(--shadow-warm)] md:bottom-4"
    >
      <span>Previewing the {name} design</span>
      <Link href="/themes" className="font-semibold underline underline-offset-2">
        See all designs
      </Link>
      <Link href="/themes/try/off" prefetch={false} className="font-semibold underline underline-offset-2">
        Stop preview
      </Link>
    </div>
  );
}
