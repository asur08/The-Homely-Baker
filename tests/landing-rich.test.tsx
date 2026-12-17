// @vitest-environment jsdom
// Richer landing (Dec 2026): floating bakes, the bake ribbon, the chat-to-order scroll story, the living
// order page and kitchen board, and the claim-your-link box. All of it rests with reduced motion.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { formatInr } from '@/lib/format';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => cleanup());

describe('richer landing page', () => {
  it('keeps every drawn bake decorative', async () => {
    const { Donut, Macaron, Croissant, Cookie, CakeWedge, Brownie } = await import('@/components/landing/Bakes');
    const { container } = render(
      <div>
        {[Donut, Macaron, Croissant, Cookie, CakeWedge, Brownie].map((Bake, i) => (
          <Bake key={i} />
        ))}
      </div>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(6);
    svgs.forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
  });

  it('names the bakes in a ribbon whose copy is hidden from screen readers', async () => {
    const { ProofStrip } = await import('@/components/landing/ProofStrip');
    const { container } = render(<ProofStrip />);
    const rows = container.querySelectorAll('.bk-ribbon-track > ul');
    expect(rows).toHaveLength(2);
    expect(rows[0].getAttribute('aria-hidden')).toBeNull();
    expect(rows[1].getAttribute('aria-hidden')).toBe('true');
    expect(rows[0].textContent).toContain('Birthday cakes');
  });

  it('tells the chat-to-order story as one picture and shows the finished order when still', async () => {
    const { ChatLosses } = await import('@/components/landing/ChatLosses');
    const { container } = render(<ChatLosses />);
    const story = screen.getByRole('img', { name: /fold into one shop link/ });
    expect(story.getAttribute('aria-label')).toContain(formatInr(65000));
    // jsdom has no matchMedia: the section stays a plain still picture with every detail ticked.
    expect(container.querySelector('section')!.hasAttribute('data-live')).toBe(false);
    expect(container.querySelectorAll('.bk-c2o-row[data-on]')).toHaveLength(4);
    expect(container.querySelector('.bk-c2o-stamp[data-on]')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Chats are lovely for chatting. Not for keeping orders.');
  });

  it('shows the finished order page and a full board before they play', async () => {
    const { OrderPhone, BoardPhone } = await import('@/components/landing/Phones');
    render(
      <>
        <OrderPhone />
        <BoardPhone />
      </>,
    );
    const order = screen.getByRole('img', { name: /order page on a phone/i });
    expect(order.textContent).toContain('Order sent to the baker');
    expect(order.textContent).toContain('Happy Birthday Ammu');
    expect(order.textContent).toContain(formatInr(155000));
    const board = screen.getByRole('img', { name: /kitchen board on a phone/i });
    expect(board.querySelectorAll('.bk-board-card')).toHaveLength(4);
    expect(board.textContent).toContain('New!');
  });

  it('writes the claimed link as the shop name is typed', async () => {
    const { ClaimLink } = await import('@/components/landing/ClaimLink');
    render(<ClaimLink live={false} />);
    const input = screen.getByLabelText(/shop.s name/i);
    fireEvent.change(input, { target: { value: "Amma's Kitchen" } });
    expect(screen.getByText('ammas-kitchen')).toBeTruthy();
    expect(input.closest('form')!.getAttribute('action')).toBe('/signup');
  });

  it('lets everything rest with reduced motion and plays only when wanted', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    const rich = css.slice(css.indexOf('Richer landing (Dec 2026)'));
    const playing = rich.slice(rich.indexOf('@media (prefers-reduced-motion: no-preference)'));
    for (const name of ['bk-float', 'bk-ribbon', 'bk-ring', 'bk-drop', 'bk-link-pulse']) {
      expect(playing).toContain(name);
    }
    // The story only pins and plays where the script turned it on (motion allowed, tall enough screen).
    expect(rich).toContain('.bk-c2o[data-live] .bk-c2o-pin');
    const chat = readFileSync('components/landing/ChatLosses.tsx', 'utf8');
    expect(chat).toContain("'(prefers-reduced-motion: no-preference) and (min-height: 600px)'");
    const ticker = readFileSync('lib/anim/use-ticker.ts', 'utf8');
    expect(ticker).toContain("'(prefers-reduced-motion: reduce)'");
    expect(ticker).toContain('visibilityState');
  });
});
