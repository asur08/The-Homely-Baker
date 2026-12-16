import type { ThemeDesign } from '@/lib/themes';
import { THEME_FONTS } from '@/lib/themes';

const MOOD_LABEL = { formal: 'Formal', 'semi-formal': 'Semi-formal', playful: 'Playful' } as const;

/**
 * One shop design as a little drawn shop front in its own colours, corners and display font,
 * with its name and one line about it underneath. The drawing is decoration; the words carry the meaning.
 * `fonts` waits until the shelf is near the screen before asking for each design's own typeface.
 */
export function DesignPreview({ design, fonts }: { design: ThemeDesign; fonts: boolean }) {
  const t = design.tokens;
  const tile = design.radius.tile + 6;
  return (
    <div className="flex h-full flex-col gap-4 rounded-[30px] bg-white p-3 shadow-[0_22px_44px_-24px_rgba(59,34,24,0.45)]">
      <div
        aria-hidden="true"
        className="flex flex-col gap-3 p-4"
        style={{ background: t.cream, color: t.ink, borderRadius: Math.max(18, design.radius.card + 14) }}
      >
        <div className="flex items-center justify-between gap-3">
          <span
            className="truncate text-[22px] leading-none"
            style={{
              fontFamily: fonts ? THEME_FONTS[design.displayFont] : 'Georgia, serif',
              fontWeight: design.displayWeight ?? 600,
            }}
          >
            Your bakery
          </span>
          <span className="h-6 w-14 shrink-0" style={{ background: t.accent, borderRadius: design.radius.button + 8 }} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1].map((k) => (
            <div key={k} className="flex flex-col gap-2 p-2.5" style={{ background: t.butter, borderRadius: tile }}>
              <span className="h-14 w-full" style={{ background: t.primary, borderRadius: Math.max(6, tile - 4) }} />
              <span className="h-1.5 w-3/4 rounded-full opacity-70" style={{ background: t.ink }} />
              <span className="h-1.5 w-1/3 rounded-full" style={{ background: t.accent }} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1 px-2 pb-2">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-bake text-xl font-bold text-bk-ink">{design.name}</span>
          <span className="text-xs font-extrabold tracking-wide text-bk-cocoa uppercase">{MOOD_LABEL[design.mood]}</span>
        </p>
        <p className="text-[15px] leading-[1.55] text-bk-cocoa">{design.description}</p>
      </div>
    </div>
  );
}
