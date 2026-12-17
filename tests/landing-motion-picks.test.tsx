// @vitest-environment jsdom
// Landing motion picks: headline words, the steps line, smooth answers, the folding header and the design row.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => cleanup());

async function renderPage() {
  const { default: PlatformPage } = await import('@/app/(platform)/page');
  return render(<PlatformPage />);
}

describe('hero headline words', () => {
  it('brings the headline in word by word without changing what it says', async () => {
    const { container } = await renderPage();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Fresh from home ovens, into one link');
    const words = Array.from(h1.querySelectorAll<HTMLElement>('.bk-word'));
    expect(words.map((w) => w.textContent)).toEqual(['Fresh', 'from', 'home', 'ovens,', 'into', 'one', 'link']);
    expect(words.map((w) => w.style.getPropertyValue('--bk-i'))).toEqual(['0', '1', '2', '3', '4', '5', '6']);
    // The cake still stands in for the "o" in "home".
    expect(words[2].querySelector('svg')).toBeTruthy();
    expect(container.querySelector('h1.bk-in')).toBeNull();
  });
});

describe('FAQ answers', () => {
  it('keeps closed answers out of reach and opens one at a time', async () => {
    await renderPage();
    const first = screen.getByRole('button', { name: 'Do my customers need to download an app?' });
    const second = screen.getByRole('button', { name: 'Do you take a cut of my orders?' });
    const panel = (b: HTMLElement) => document.getElementById(b.getAttribute('aria-controls')!)!;

    expect(panel(first).hasAttribute('inert')).toBe(true);
    expect(panel(first).getAttribute('aria-hidden')).toBe('true');

    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(panel(first).hasAttribute('inert')).toBe(false);
    expect(panel(first).hasAttribute('data-open')).toBe(true);

    fireEvent.click(second);
    expect(panel(first).hasAttribute('inert')).toBe(true);
    expect(panel(second).hasAttribute('data-open')).toBe(true);
  });
});

describe('design row', () => {
  it('shows all twelve designs as slides and follows the macaron tray', async () => {
    await renderPage();
    const row = screen.getByRole('region', { name: 'The twelve shop designs' });
    const slides = within(row).getAllByRole('group');
    expect(slides).toHaveLength(12);
    expect(slides[0].getAttribute('aria-label')).toMatch(/, 1 of 12$/);

    fireEvent.click(screen.getByRole('button', { name: 'Damask Rose, Playful' }));
    expect(within(row).getByText(/^Damask Rose · \d+ of 12$/)).toBeTruthy();
    const active = slides.find((s) => s.hasAttribute('data-active'))!;
    expect(active.getAttribute('aria-label')).toMatch(/^Damask Rose,/);
  });

  it('steps through the designs with the arrow buttons and loops round', async () => {
    await renderPage();
    const row = screen.getByRole('region', { name: 'The twelve shop designs' });
    const count = () => within(row).getByText(/ of 12$/).textContent!;
    const start = Number(count().match(/(\d+) of 12/)![1]);
    fireEvent.click(within(row).getByRole('button', { name: 'Next design' }));
    expect(count()).toMatch(new RegExp(`${(start % 12) + 1} of 12$`));
    fireEvent.click(within(row).getByRole('button', { name: 'Previous design' }));
    fireEvent.click(within(row).getByRole('button', { name: 'Previous design' }));
    expect(count()).toMatch(new RegExp(`${((start - 2 + 12) % 12) + 1} of 12$`));
  });
});

describe('steps and header', () => {
  it('keeps the three steps as an ordered list with their labels', async () => {
    const { container } = await renderPage();
    const steps = container.querySelectorAll('ol > li.bk-step');
    expect(steps).toHaveLength(3);
    expect(Array.from(steps).map((li) => li.querySelector('.bk-step-num')!.textContent)).toEqual(['step 1', 'step 2', 'step 3']);
  });

  it('gives the header a folding bar', async () => {
    const { container } = await renderPage();
    expect(container.querySelector('header.bk-nav > .bk-nav-bar')).toBeTruthy();
  });

  it('only moves things when motion is welcome', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    const picks = css.slice(css.indexOf('/* ---- Motion picks'));
    const [still, moving] = picks.split('@media (prefers-reduced-motion: no-preference)');
    expect(still).not.toMatch(/animation:\s*bk-|transition:/);
    expect(moving).toMatch(/animation: bk-word/);
  });
});
