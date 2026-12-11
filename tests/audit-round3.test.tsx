// @vitest-environment jsdom
// UX audit, round 3 ("made for Kerala bakers"): one look, a person to talk to, the product in the
// hero, Malayalam shown off, and no theme fonts until they're needed.
import React from 'react';
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    prefetch: _p,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    prefetch?: boolean;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/s/eroor-demo/menu' }));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function renderLanding() {
  const { default: PlatformPage } = await import('@/app/(platform)/page');
  return render(<PlatformPage />);
}

describe('V1–V3: the Wada No. 263 colours, one look across our own pages', () => {
  const css = readFileSync('app/globals.css', 'utf8');

  it('uses Slate, Burnt Sienna, Pinkish Cinnamon, Turquoise Green and Paper', () => {
    for (const hex of ['#34454c', '#ae5224', '#eeb480', '#b5decc', '#fbf6ef']) expect(css.toLowerCase()).toContain(hex);
    expect(css.toLowerCase()).not.toContain('#ffd447');
  });

  it('draws a Slate focus ring with a gap on every platform page (A1)', () => {
    expect(css).toMatch(
      /\[data-platform\] :focus-visible \{\s*outline: 2px solid var\(--color-sign\);\s*outline-offset: 2px;/,
    );
  });

  it('wraps every platform page in the shared look', () => {
    const layout = readFileSync('app/(platform)/layout.tsx', 'utf8');
    expect(layout).toContain('data-platform');
    expect(layout).toContain('baloo-chettan-2-800-latin.woff2');
  });

  it('keeps its fonts in the repo so the build never waits on Google Fonts', () => {
    const layout = readFileSync('app/(platform)/layout.tsx', 'utf8');
    expect(layout).not.toContain('next/font/google');
    for (const f of [
      'baloo-chettan-2-800-latin',
      'baloo-chettan-2-800-malayalam',
      'noto-sans-malayalam-latin',
      'noto-sans-malayalam-malayalam',
    ]) {
      expect(existsSync(`app/(platform)/fonts/${f}.woff2`)).toBe(true);
    }
  });
});

describe('L1: a person to talk to', () => {
  it('offers WhatsApp in the header, after the questions and in the footer', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_WHATSAPP', '+91 90000 00000');
    await renderLanding();
    const links = screen.getAllByRole('link', { name: /WhatsApp/ });
    expect(links).toHaveLength(3);
    for (const link of links) expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919000000000/);
  });

  it('shows a marked placeholder until the number is set, never a broken link', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_WHATSAPP', '');
    await renderLanding();
    expect(screen.queryAllByRole('link', { name: /WhatsApp/ })).toHaveLength(0);
    expect(document.querySelectorAll('[data-placeholder="whatsapp"]').length).toBe(3);
  });
});

describe('L4 and L5: the product in the hero', () => {
  it('shows both chat bubbles at once and the order page before the new order', async () => {
    await renderLanding();
    const chat = screen.getByTestId('hero-chat');
    const bubbles = chat.querySelectorAll('[data-bubble]');
    expect(bubbles).toHaveLength(2);
    bubbles.forEach((b) => expect(b.className).not.toMatch(/hero-step/));
    const phone = chat.querySelector('img');
    expect(phone?.getAttribute('alt')).toMatch(/order page/i);
  });
});

describe('L11: Malayalam shown off', () => {
  it('shows the order page in Malayalam on the landing page', async () => {
    await renderLanding();
    expect(screen.getByAltText(/in Malayalam/)).toBeTruthy();
  });

  it('keeps the Malayalam switch in view on phones', async () => {
    const { Header } = await import('@/components/site/Header');
    const { config } = await import('@/tenants/eroor-demo/config');
    render(<Header shop={config} />);
    const toggle = screen.getByRole('button', { name: 'മലയാളം' });
    expect(toggle.className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });
});

describe('Speed: theme fonts only when the jars are near', () => {
  it('draws the jars in a plain face until the shelf scrolls into view', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const { DesignShelf } = await import('@/components/landing/DesignShelf');
    render(<DesignShelf canTry />);
    const faces = [...document.querySelectorAll<HTMLElement>('[data-jar-face]')].map((el) => el.style.fontFamily);
    expect(faces.length).toBe(10);
    for (const face of faces) expect(face).not.toMatch(/--font-/);
  });
});
