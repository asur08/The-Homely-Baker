// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { THEME_ART, artFor, particleField } from '@/lib/theme-art';
import { THEME_DESIGNS, THEME_IDS } from '@/lib/themes';
import { ArtThemeProvider } from '@/components/themes/art/ArtContext';
import { ArtStage } from '@/components/themes/art/ArtStage';
import { ArtRow } from '@/components/themes/art/ArtRow';
import { ArtDivider, dividerMask } from '@/components/themes/art/ArtDivider';
import { ArtRibbon } from '@/components/themes/art/ArtRibbon';
import { DRAWN_MOTIFS } from '@/components/themes/art/Motif';
import { ThemeSample } from '@/components/themes/ThemeSample';
import { ThemePicker } from '@/components/themes/ThemePicker';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.artPaused;
});

describe('each shop design has its own drawings', () => {
  it('every design has art, and every drawing it names is drawn', () => {
    for (const id of THEME_IDS) {
      const art = THEME_ART[id];
      expect(art, id).toBeTruthy();
      for (const motif of art.motifs) expect(DRAWN_MOTIFS, `${id}: ${motif}`).toContain(motif);
    }
  });

  it('no two designs share an ornament or what drifts through the hero', () => {
    expect(new Set(THEME_IDS.map((id) => THEME_ART[id].divider)).size).toBe(12);
    expect(new Set(THEME_IDS.map((id) => THEME_ART[id].particles)).size).toBe(12);
    expect(new Set(THEME_IDS.map((id) => THEME_ART[id].motifs[0])).size).toBeGreaterThanOrEqual(11);
  });

  it('formal designs are finely inked and calm, warm-craft ones bold and bouncy', () => {
    for (const id of THEME_IDS) {
      const { mood } = THEME_DESIGNS[id];
      const { line, energy } = THEME_ART[id];
      if (mood === 'formal') expect([line, energy], id).toEqual(['fine', 'calm']);
      if (mood === 'playful') expect([line, energy], id).toEqual(['bold', 'bouncy']);
    }
  });

  it('unknown ids fall back like designFor does', () => {
    expect(artFor('nope')).toBe(THEME_ART.verbena);
  });

  it('the particle spread is the same every time (server and browser agree)', () => {
    const a = particleField(12, 5);
    expect(particleField(12, 5)).toEqual(a);
    for (const p of a) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(100);
      expect(p.delay).toBeLessThanOrEqual(0);
    }
  });

  it('every ornament has a mask picture', () => {
    for (const id of THEME_IDS) {
      const mask = dividerMask(THEME_ART[id].divider);
      expect(mask.image).toMatch(/^url\("data:image\/svg\+xml,/);
      expect(mask.width).toBeGreaterThan(0);
    }
  });
});

describe('drawings on the shop pages', () => {
  it('draws nothing outside a shop', () => {
    const { container } = render(
      <>
        <ArtStage />
        <ArtDivider />
        <ArtRow />
      </>,
    );
    expect(container.innerHTML).toBe('');
  });

  it('the hero stage shows the design’s four drawings, hidden from screen readers', () => {
    render(
      <ArtThemeProvider id="monsoon">
        <ArtStage />
      </ArtThemeProvider>,
    );
    const stage = screen.getByTestId('art-stage');
    expect(stage.getAttribute('aria-hidden')).toBe('true');
    const drawn = [...stage.querySelectorAll('[data-motif]')].map((n) => n.getAttribute('data-motif'));
    expect(drawn).toEqual([...THEME_ART.monsoon.motifs]);
    expect(stage.querySelector('[data-kind="rain"]')).toBeTruthy();
  });

  it('the divider uses the design’s ornament', () => {
    render(
      <ArtThemeProvider id="butter">
        <ArtDivider />
      </ArtThemeProvider>,
    );
    expect(screen.getByTestId('art-divider').getAttribute('data-kind')).toBe('drip');
  });

  it('the ribbon lists the shop’s bakes and has a pause button that remembers the choice', () => {
    render(
      <ArtThemeProvider id="rosewater">
        <ArtRibbon slug="eroor-demo" names={['Plum cake', 'Brownie box']} />
      </ArtThemeProvider>,
    );
    expect(screen.getByRole('region', { name: 'Our bakes' }).textContent).toContain('Plum cake');
    const button = screen.getByRole('button', { name: 'Pause motion' });
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Play motion' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset.artPaused).toBe('');
    expect(window.localStorage.getItem('motion:eroor-demo')).toBe('paused');
    fireEvent.click(screen.getByRole('button', { name: 'Play motion' }));
    expect(document.documentElement.dataset.artPaused).toBeUndefined();
    expect(window.localStorage.getItem('motion:eroor-demo')).toBeNull();
  });

  it('the ribbon stays away when the shop has no bakes to name', () => {
    render(
      <ArtThemeProvider id="rosewater">
        <ArtRibbon slug="eroor-demo" names={[]} />
      </ArtThemeProvider>,
    );
    expect(screen.queryByTestId('art-ribbon')).toBeNull();
  });

  it('design previews draw that design’s centrepiece', () => {
    const { container } = render(<ThemeSample design={THEME_DESIGNS.matcha} />);
    expect(container.querySelector('[data-motif="matchaBowl"]')).toBeTruthy();
  });

  it('the sign-up and Settings picker still offers all twelve, each with its own drawings', () => {
    const picked: string[] = [];
    const { container } = render(<ThemePicker value="maison" onChange={(id) => picked.push(id)} />);
    expect(screen.getAllByRole('radio')).toHaveLength(12);
    expect(container.querySelectorAll('[data-motif]').length).toBeGreaterThanOrEqual(12 * 2);
    fireEvent.click(screen.getByRole('radio', { name: /Kyoto Matcha/ }));
    expect(picked).toEqual(['matcha']);
  });
});
