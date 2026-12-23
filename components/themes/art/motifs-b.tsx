import type { ReactNode } from 'react';

/** Drawings for the spice, bakehouse, coast and café designs (paints as in motifs-a.tsx). */
export const MOTIFS_B: Record<string, ReactNode> = {
  starAnise: (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 45} 50 50)`}>
          <path className="al fk" d="M50 50 Q42 30 50 8 Q58 30 50 50 Z" />
          <ellipse className="al fb" cx="50" cy="30" rx="3.2" ry="5" />
        </g>
      ))}
      <circle className="al fa" cx="50" cy="50" r="7" />
    </>
  ),
  cardamom: (
    <>
      <path className="al fg" d="M50 8 Q76 30 70 66 Q64 92 50 94 Q36 92 30 66 Q24 30 50 8 Z" />
      <path className="al" d="M50 12 Q44 50 50 92" />
      <path className="ht" d="M38 36 Q42 60 40 80 M62 36 Q58 60 60 80" />
      <path className="fd" d="M60 22 Q74 44 68 70 Q64 86 54 92 Q70 60 60 22 Z" />
      <path className="sh" d="M38 30 Q34 44 36 56" />
    </>
  ),
  cinnamon: (
    <>
      {[30, 50, 70].map((x, i) => (
        <g key={x} transform={`rotate(${-12 + i * 12} ${x} 50)`}>
          <rect className="al fk" x={x - 8} y="10" width="16" height="80" rx="5" />
          <path className="al fd" d={`M${x - 8} 15 Q${x} 9 ${x + 8} 15`} />
          <path className="ht" d={`M${x - 3} 22 V84`} />
          <path className="sh" d={`M${x - 4} 24 V48`} />
        </g>
      ))}
      <path className="al fa" d="M16 52 Q50 62 84 52 L84 60 Q50 70 16 60 Z" />
    </>
  ),
  paisley: (
    <>
      <path className="al fa" d="M40 92 Q14 88 14 62 Q14 36 40 30 Q66 24 70 6 Q86 26 82 54 Q78 88 40 92 Z" />
      <path className="al fb" d="M42 80 Q26 78 26 62 Q26 46 42 42 Q58 38 64 26 Q72 40 70 56 Q68 78 42 80 Z" />
      <circle className="al fa" cx="44" cy="62" r="8" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} className="fa" cx={30 + i * 6} cy={i % 2 ? 50 : 72} r="1.8" />
      ))}
    </>
  ),
  sprig: (
    <>
      <path className="al" d="M30 94 Q40 60 70 10" />
      {[
        [38, 74, -30],
        [46, 58, -20],
        [55, 42, -15],
        [63, 28, -8],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <path className="al fg" d={`M${x} ${y} q-18 -2 -24 -14 q16 -2 24 14 Z`} transform={`rotate(${r} ${x} ${y})`} />
          <path className="al fg" d={`M${x} ${y} q18 -10 26 -4 q-12 12 -26 4 Z`} transform={`rotate(${r} ${x} ${y})`} />
        </g>
      ))}
      <ellipse className="al fa" cx="72" cy="12" rx="5" ry="6" />
    </>
  ),
  loaf: (
    <>
      <ellipse className="fd" cx="50" cy="88" rx="40" ry="5" opacity="0.3" />
      <path className="al fk" d="M8 70 Q6 38 50 34 Q94 38 92 70 Q90 86 50 86 Q10 86 8 70 Z" />
      <path className="fd" d="M74 40 Q92 50 90 70 Q86 84 66 86 Q84 70 74 40 Z" />
      <path className="al fb" d="M24 52 Q34 44 44 50 M42 46 Q52 38 62 44 M60 50 Q70 42 80 50" />
      <path className="ht" d="M20 72 L24 76 M32 74 L36 78 M44 74 L48 78 M56 74 L60 78" />
      <path className="sh" d="M18 58 Q22 46 34 42" />
    </>
  ),
  wheat: (
    <>
      <path className="al" d="M50 96 Q50 60 52 14" />
      {[0, 1, 2, 3, 4].map((i) => {
        const y = 26 + i * 11;
        return (
          <g key={i}>
            <path className="al fk" d={`M51 ${y + 6} q-14 -2 -14 -14 q12 2 14 14 Z`} />
            <path className="al fk" d={`M51 ${y + 6} q14 -2 14 -14 q-12 2 -14 14 Z`} />
          </g>
        );
      })}
      <path className="al fk" d="M52 22 q-6 -8 0 -16 q6 8 0 16 Z" />
      <path className="al fg" d="M50 80 Q36 74 30 60 Q44 64 50 76" />
    </>
  ),
  boat: (
    <>
      <path className="al fk" d="M6 62 Q20 80 50 80 Q80 80 94 62 Q70 70 50 70 Q30 70 6 62 Z" />
      <path className="al fb" d="M22 64 Q24 40 50 38 Q76 40 78 64 Q64 68 50 68 Q36 68 22 64 Z" />
      <path className="al" d="M30 64 Q31 50 36 44 M42 66 V40 M58 66 V40 M70 64 Q69 50 64 44" />
      <path className="ht" d="M26 52 Q50 44 74 52" />
      <path className="al fp am-bob" d="M0 88 Q12 82 25 88 Q38 94 50 88 Q62 82 75 88 Q88 94 100 88" />
    </>
  ),
  palm: (
    <>
      <path className="al fk" d="M48 96 Q44 64 56 36 L62 38 Q52 64 56 96 Z" />
      <path className="ht" d="M48 86 H56 M47 76 H55 M48 66 H56 M50 56 H58 M53 46 H60" />
      <g className="am-sway">
        <path className="al fg" d="M58 36 Q40 14 14 22 Q36 26 58 36 Z" />
        <path className="al fg" d="M58 36 Q34 32 22 52 Q42 40 58 36 Z" />
        <path className="al fg" d="M58 36 Q70 12 94 16 Q74 22 58 36 Z" />
        <path className="al fg" d="M58 36 Q84 34 90 56 Q76 40 58 36 Z" />
        <path className="al fg" d="M58 36 Q58 14 72 4 Q64 20 58 36 Z" />
        <circle className="al fk" cx="56" cy="40" r="4" />
        <circle className="al fk" cx="63" cy="41" r="4" />
      </g>
    </>
  ),
  wave: (
    <>
      <path className="al fp" d="M4 64 Q16 30 44 34 Q66 38 60 56 Q54 66 44 60 Q38 54 46 48 Q30 46 26 64 Q22 80 4 80 Z" />
      <path className="al fc" d="M30 82 Q50 70 70 78 Q86 84 96 74 V92 H30 Z" />
      <path className="ht" d="M12 70 Q20 50 36 44 M36 86 Q52 78 70 84" />
      <path className="sh" d="M18 52 Q26 40 38 38" />
    </>
  ),
  coffeeCup: (
    <>
      <ellipse className="fd" cx="50" cy="90" rx="36" ry="5" opacity="0.3" />
      <path className="al fc" d="M72 50 Q90 50 88 64 Q86 76 70 74" />
      <path className="al fa" d="M18 40 H78 L72 82 Q70 88 64 88 H32 Q26 88 24 82 Z" />
      <path className="al fb" d="M21 52 H75 L72 70 H24 Z" />
      <ellipse className="al fk" cx="48" cy="40" rx="30" ry="6" />
      <path className="al fc" d="M40 40 Q48 34 56 40 Q48 44 40 40 Z" />
      <path className="al am-steam" d="M36 30 Q30 22 36 14 Q42 6 36 -2" />
      <path className="al am-steam am-late" d="M58 30 Q52 22 58 14 Q64 6 58 -2" />
      <path className="sh" d="M26 58 Q27 70 30 78" />
    </>
  ),
  bean: (
    <>
      <ellipse className="al fk" cx="50" cy="50" rx="26" ry="36" transform="rotate(24 50 50)" />
      <path className="fd" d="M64 20 Q84 40 72 72 Q64 86 52 86 Q76 60 64 20 Z" />
      <path className="al" d="M40 18 Q58 40 44 56 Q32 70 56 84" transform="rotate(10 50 50)" />
      <path className="sh" d="M34 36 Q34 26 42 20" />
    </>
  ),
};
