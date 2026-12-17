import type { CSSProperties } from 'react';
import { particleField, type ParticleKind } from '@/lib/theme-art';

/**
 * Small things drifting through a stage: petals and leaves sway down, sprinkles and spice tumble,
 * rain streaks, steam rises, gold and stars twinkle in place. Pure CSS (theme-art.css); they rest
 * under reduced motion and when the visitor pauses motion.
 */
export function ArtParticles({ kind, count = 18, seed = 7 }: { kind: ParticleKind; count?: number; seed?: number }) {
  return (
    <div className="art-particles" data-kind={kind} aria-hidden="true">
      {particleField(count, seed).map((p, i) => (
        <span
          key={i}
          className="ap"
          style={
            {
              '--x': `${p.x}%`,
              '--y': `${p.y}%`,
              '--s': p.size,
              '--d': `${p.duration}s`,
              '--dl': `${p.delay}s`,
              '--r': `${p.turn}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
