# Theme Archetypes, Playful Motion & Gift-Box Celebration Design

## Intent & Problem

The recent 12-theme redesign homogenized shop storefronts onto near-identical off-white paper grounds, narrow `2px–12px` radii, identical `1px` hairlines, and damped motion physics. Shops look like subtle color swaps of a single template, and interactive transitions (hover physics, scroll reveals, page changes, and post-order celebration) feel muted.

This design replaces the 12 subtle presets with **7 radically distinct Theme Archetypes**—each owning its own ground polarity, border and shadow grammar, radius/pill geometry, typography voice, header/card chrome, and motion feel—while restoring playful micro-interactions, snappy page/scroll transitions, and a signature **"Packed & Ribbon-Wrapped Gift Box"** celebration on checkout completion.

## Goals

1. **7 Unmistakable Theme Archetypes** (`maison`, `velvet`, `malabar`, `verbena`, `roastery`, `sunday`, `candy`) where no two share the same ground tone, border/shadow grammar, typography pairing, header chrome, or motion personality.
2. **Lossless Backward Compatibility**: Existing tenant configs, preview cookies, and stored `shops.config` rows using any previous preset ID normalize cleanly to their closest canonical archetype.
3. **Distinct Chrome & Interaction Physics**: Storefront headers, cards, and buttons respond structurally to `data-chrome` (floating pills, hard-offset sticker shadows, double-rule heritage frames, borderless tonal blocks, and hairline satin sheen).
4. **Restored Motion & Playfulness**:
   - Lively `MOTION_FEELS` separation across `formal`, `semi-formal`, and `playful` moods.
   - Reliable `.reveal` scroll choreography across platform pages (`/`, `/themes`, `/explore`).
   - Snappy `~0.72s` 3D box-fold transitions (`PageTransition.tsx`) and directional page enters (`PageEnter.tsx`) across both Pro and Lite shells.
5. **Post-Order Gift Box Celebration (`OrderGiftAnimation`)**: A `~1.35s` inline SVG + GSAP sequence in `SuccessView.tsx` showing treats dropping into a box, flaps folding shut, theme-accent ribbon wrapping + bow tying, and the shop's monogram sealing down—with `prefers-reduced-motion` instant state and zero blocking of `"Confirm on WhatsApp"` or `"Track & Pay via UPI"`.

## Constraints

- Strict adherence to `AGENTS.md`: integer paise pricing, multi-tenant isolation by `shopSlug`, `>= 4.5:1` WCAG contrast across all tokens, `transform`/`opacity`/`clip-path` motion only, and full `prefers-reduced-motion` support.
- Strict TDD (`RED -> GREEN -> verify -> commit`) per task, followed by `npm test && npm run typecheck && npm run lint && npm run build`.
