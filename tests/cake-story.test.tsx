// @vitest-environment jsdom
// Hero cake story: a cake gets made as you scroll while its order ticket walks the five kitchen steps.
import React, { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { formatInr } from '@/lib/format';
import { BEAD_AT, CHAPTERS, beadsLit } from '@/components/landing/cake-story/steps';
import { OrderTicket } from '@/components/landing/cake-story/OrderTicket';
import { CakeArt } from '@/components/landing/cake-story/CakeArt';
import { CakeStory } from '@/components/landing/cake-story/CakeStory';

afterEach(() => cleanup());

describe('cake story timing', () => {
  it('lights one more bead at each order step', () => {
    expect(BEAD_AT).toEqual([0, 0.12, 0.3, 0.6, 0.95]);
    expect([0, 0.11, 0.12, 0.3, 0.59, 0.6, 0.94, 0.95, 1].map(beadsLit)).toEqual([1, 1, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('clamps progress outside 0 to 1', () => {
    expect(beadsLit(-0.5)).toBe(1);
    expect(beadsLit(3)).toBe(5);
    expect(beadsLit(Number.NaN)).toBe(1);
  });

  it('splits the scroll into five back-to-back chapters', () => {
    expect(CHAPTERS.map((c) => [c.name, c.from, c.to])).toEqual([
      ['pour', 0, 0.2],
      ['bake', 0.2, 0.45],
      ['ganache', 0.45, 0.7],
      ['toppings', 0.7, 0.9],
      ['box', 0.9, 1],
    ]);
  });
});

describe('order ticket', () => {
  it('shows the cake order and the kitchen board step names', () => {
    render(<OrderTicket lit={3} />);
    const t = screen.getByTestId('cake-ticket');
    for (const s of [
      'Chocolate truffle cake',
      '1 kg',
      'Happy Birthday Ammu',
      formatInr(65000),
      'New',
      'Confirmed',
      'Baking',
      'Ready',
      'Handed over',
    ])
      expect(t.textContent).toContain(s);
    expect(t.getAttribute('data-lit')).toBe('3');
    expect(t.querySelectorAll('[data-bead][data-on]')).toHaveLength(3);
  });
});

describe('cake drawings', () => {
  it('draws every part the story moves, back to front', () => {
    const { container } = render(<CakeArt />);
    const parts = [...container.querySelectorAll('[data-part]')].map((el) => el.getAttribute('data-part'));
    expect(parts).toEqual([
      'tin',
      'oven',
      'oven-glow',
      'batter-stream',
      'bowl',
      'whisk',
      'stand',
      'sponge',
      'ganache',
      'drips',
      'toppings',
      'topper',
      'jug',
      'box',
      'ribbon',
      'burst',
    ]);
  });

  it('shows the finished boxed cake by default, with the earlier steps hidden', () => {
    const { container } = render(<CakeArt />);
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`)!;
    for (const name of ['bowl', 'whisk', 'batter-stream', 'tin', 'oven', 'oven-glow', 'jug', 'burst'])
      expect(part(name).getAttribute('opacity')).toBe('0');
    for (const name of ['stand', 'sponge', 'ganache', 'drips', 'toppings', 'topper', 'box', 'ribbon'])
      expect(part(name).getAttribute('opacity')).toBeNull();
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('cake story scene', () => {
  it('shows the finished still when motion is not allowed', () => {
    render(<CakeStory trackRef={createRef<HTMLElement>()} />);
    const figure = screen.getByRole('img', {
      name: 'A chocolate truffle cake being made while its order moves from new to handed over',
    });
    expect(screen.getByTestId('cake-ticket').getAttribute('data-lit')).toBe('5');
    expect(figure.hasAttribute('data-idle')).toBe(false);
  });

  it('never pins with GSAP', () => {
    expect(readFileSync('components/landing/cake-story/CakeStory.tsx', 'utf8')).not.toMatch(/\bpin\s*:/);
  });
});
