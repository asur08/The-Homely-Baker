import type { ReactNode } from 'react';

/**
 * Drawings for the patisserie designs, on a 100 x 100 grid. Class names pick the paint (see
 * theme-art.css): `al` outline, `fa` accent, `fp` primary, `fb` butter, `fc` cream, `fd` shade,
 * `fk` crust, `fg` leaf, `sh` a white shine (bold style only), `ht` hatching (fine and ink only).
 * Parts that move on their own carry an `am-*` class.
 */
export const MOTIFS_A: Record<string, ReactNode> = {
  tieredCake: (
    <>
      <path className="al fc" d="M12 86 H88 L82 92 H18 Z" />
      <rect className="al fp" x="20" y="62" width="60" height="24" rx="3" />
      <path className="fd" d="M68 62 H77 Q80 62 80 65 V83 Q80 86 77 86 H68 Z" />
      <path className="al fc" d="M20 66 Q27 74 35 66 Q42 74 50 66 Q57 74 65 66 Q72 74 80 66" />
      <rect className="al fb" x="29" y="41" width="42" height="21" rx="3" />
      <path className="al fc" d="M29 45 Q36 52 43 45 Q50 52 57 45 Q64 52 71 45" />
      <rect className="al fp" x="37" y="24" width="26" height="17" rx="3" />
      <path className="al fa" d="M45 24 Q44 15 50 12 Q56 15 55 24" />
      <circle className="al fa" cx="50" cy="10" r="3" />
      <path className="ht" d="M24 76 V82 M30 76 V82 M36 76 V82 M33 54 V58 M39 54 V58" />
      <path className="sh" d="M24 70 Q24 66 28 66" />
      <circle className="fa" cx="38" cy="78" r="2" />
      <circle className="fa" cx="50" cy="78" r="2" />
      <circle className="fa" cx="62" cy="78" r="2" />
    </>
  ),
  laurel: (
    <>
      <path className="al" d="M50 92 Q18 76 22 30" />
      <path className="al" d="M50 92 Q82 76 78 30" />
      {[0, 1, 2, 3, 4].map((i) => {
        const y = 78 - i * 11;
        const xl = 26 + (i === 0 ? 10 : i === 1 ? 4 : i === 2 ? 1 : 0);
        return (
          <g key={i}>
            <path className="al fg" d={`M${xl} ${y} q-12 -4 -14 -14 q12 2 14 14 Z`} />
            <path className="al fg" d={`M${100 - xl} ${y} q12 -4 14 -14 q-12 2 -14 14 Z`} />
          </g>
        );
      })}
      <path className="al fa" d="M42 90 Q50 84 58 90 L54 98 L50 93 L46 98 Z" />
    </>
  ),
  bow: (
    <>
      <path className="al fa" d="M50 46 Q30 22 16 32 Q8 44 22 54 Q36 60 50 50 Z" />
      <path className="al fa" d="M50 46 Q70 22 84 32 Q92 44 78 54 Q64 60 50 50 Z" />
      <path className="fd" d="M84 32 Q92 44 78 54 Q74 46 84 32 Z" />
      <path className="al fa" d="M46 52 L32 86 L40 82 L44 90 L50 56 Z" />
      <path className="al fa" d="M54 52 L68 86 L60 82 L56 90 L50 56 Z" />
      <rect className="al fa" x="43" y="42" width="14" height="13" rx="4" />
      <path className="sh" d="M22 38 Q28 32 36 36" />
      <path className="ht" d="M24 44 Q32 40 40 44 M60 44 Q68 40 76 44" />
    </>
  ),
  sparkle: (
    <path
      className="al fa am-twinkle"
      d="M50 8 C53 38 62 47 92 50 C62 53 53 62 50 92 C47 62 38 53 8 50 C38 47 47 38 50 8 Z"
    />
  ),
  truffle: (
    <>
      <ellipse className="fd" cx="50" cy="90" rx="34" ry="5" opacity="0.35" />
      <path className="al fa" d="M14 66 Q14 30 50 28 Q86 30 86 66 Q86 86 50 86 Q14 86 14 66 Z" />
      <path className="fd" d="M70 36 Q86 48 84 68 Q80 82 62 85 Q78 70 70 36 Z" />
      <path className="al" d="M22 50 Q30 42 38 52 Q46 60 54 48 Q62 38 70 50 Q76 58 80 50" />
      <path className="al fb" d="M38 32 Q44 22 50 26 Q56 20 62 32 Q56 30 50 34 Q44 30 38 32 Z" />
      <path className="sh" d="M24 56 Q26 44 36 38" />
      <path className="ht" d="M30 70 L36 76 M40 72 L46 78 M50 72 L56 78" />
    </>
  ),
  sunburst: (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (Math.PI * (i + 0.5)) / 9;
        const x = 50 - Math.cos(a) * 44;
        const y = 80 - Math.sin(a) * 44;
        return <path key={i} className="al" d={`M50 80 L${x.toFixed(1)} ${y.toFixed(1)}`} />;
      })}
      <path className="al fa" d="M26 80 A24 24 0 0 1 74 80 Z" />
      <path className="al fb" d="M38 80 A12 12 0 0 1 62 80 Z" />
      <path className="al" d="M8 80 H92" />
    </>
  ),
  teacup: (
    <>
      <ellipse className="al fc" cx="50" cy="82" rx="40" ry="9" />
      <ellipse className="ht" cx="50" cy="82" rx="30" ry="5" />
      <path className="al fc" d="M70 52 Q88 50 86 62 Q84 72 66 72" />
      <path className="al fc" d="M18 44 H74 Q74 80 46 80 Q18 80 18 44 Z" />
      <path className="al fp" d="M22 56 Q46 62 70 56 Q68 66 60 72 Q46 78 30 72 Q24 66 22 56 Z" />
      <ellipse className="al fb" cx="46" cy="44" rx="28" ry="6" />
      <circle className="fa" cx="34" cy="64" r="2.2" />
      <circle className="fa" cx="46" cy="67" r="2.2" />
      <circle className="fa" cx="58" cy="64" r="2.2" />
      <path className="al am-steam" d="M36 34 Q30 26 36 18 Q42 10 36 2" />
      <path className="al am-steam am-late" d="M54 34 Q48 26 54 18 Q60 10 54 2" />
      <path className="sh" d="M24 50 Q24 60 28 66" />
    </>
  ),
  eclair: (
    <>
      <rect className="al fk" x="8" y="44" width="84" height="28" rx="14" />
      <path className="al fa" d="M12 50 Q12 38 26 38 H74 Q88 38 88 50 Q84 56 80 52 Q76 58 70 52 Q64 58 58 52 Q52 58 46 52 Q40 58 34 52 Q28 58 22 52 Q16 56 12 50 Z" />
      <path className="al fc" d="M14 62 H86" />
      <path className="sh" d="M24 42 H50" />
      <path className="ht" d="M22 66 L26 70 M34 66 L38 70 M46 66 L50 70 M58 66 L62 70" />
      <circle className="fb" cx="40" cy="44" r="2" />
      <circle className="fb" cx="62" cy="44" r="2" />
    </>
  ),
  chinaPlate: (
    <>
      <path
        className="al fc"
        d="M50 6 Q58 2 62 9 Q71 6 73 14 Q82 13 82 22 Q91 24 88 32 Q96 37 91 45 Q97 52 91 58 Q95 66 88 70 Q90 79 81 80 Q80 89 72 87 Q68 95 60 91 Q53 98 47 92 Q39 96 36 88 Q27 90 25 82 Q16 82 16 73 Q8 70 11 62 Q4 56 9 49 Q4 41 11 36 Q8 27 17 25 Q17 16 26 15 Q28 6 37 9 Q42 2 50 6 Z"
      />
      <circle className="al fp" cx="50" cy="50" r="28" />
      <path className="al fa" d="M50 30 Q58 42 50 50 Q42 42 50 30 Z M70 50 Q58 58 50 50 Q58 42 70 50 Z M50 70 Q42 58 50 50 Q58 58 50 70 Z M30 50 Q42 42 50 50 Q42 58 30 50 Z" />
      <circle className="al fc" cx="50" cy="50" r="4" />
      <circle className="ht" cx="50" cy="50" r="36" />
    </>
  ),
  macaron: (
    <>
      <path className="al fa" d="M14 66 H86 Q86 86 50 86 Q14 86 14 66 Z" />
      <rect className="al fc" x="16" y="54" width="68" height="13" rx="6" />
      <path className="al fa" d="M14 52 Q14 22 50 22 Q86 22 86 52 Z" />
      <path className="fd" d="M68 28 Q84 36 84 50 L70 50 Q72 38 68 28 Z" />
      <path className="al" d="M16 52 Q22 56 28 52 Q34 56 40 52 Q46 56 52 52 Q58 56 64 52 Q70 56 76 52 Q82 56 84 52" />
      <path className="sh" d="M26 40 Q30 30 42 28" />
    </>
  ),
  heart: (
    <>
      <path className="al fa" d="M50 86 C20 66 10 50 14 34 C18 20 38 16 50 32 C62 16 82 20 86 34 C90 50 80 66 50 86 Z" />
      <path className="fd" d="M80 30 Q90 48 70 66 Q80 46 80 30 Z" />
      <path className="sh" d="M24 36 Q28 26 38 26" />
    </>
  ),
  rose: (
    <>
      <path className="al fg" d="M50 60 Q48 80 52 96" />
      <path className="al fg" d="M51 78 Q66 70 74 76 Q64 86 51 82 Z" />
      <path className="al fg" d="M50 84 Q36 76 28 82 Q38 92 50 88 Z" />
      <path className="al fa" d="M50 64 Q22 62 24 38 Q26 22 40 24 Q46 12 60 16 Q76 20 76 36 Q78 60 50 64 Z" />
      <path className="fd" d="M66 22 Q80 34 72 52 Q66 60 56 62 Q72 46 66 22 Z" />
      <path className="al" d="M40 24 Q36 40 50 44 Q64 40 60 16" />
      <path className="al" d="M44 34 Q46 28 52 28 Q58 30 54 36" />
      <path className="sh" d="M30 40 Q30 32 36 30" />
    </>
  ),
};
