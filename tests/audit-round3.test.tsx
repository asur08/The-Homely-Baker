// @vitest-environment jsdom
// UX audit, round 3 ("made for Kerala bakers"): one look, a person to talk to, the product in the
// hero, English-only storefront, and no theme fonts until they're needed.
import React from 'react';
import { readFileSync } from 'node:fs';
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

describe('V1–V3: Ecru, Espresso & Burnished Brass editorial tokens across platform pages', () => {
  const css = readFileSync('app/globals.css', 'utf8');

  it('uses Espresso Ink, Terracotta Bordeaux, Sandstone, Olive and Ecru Linen Paper', () => {
    for (const hex of ['#181310', '#7d3222', '#ede6d8', '#2d5a3f', '#f6f2ea']) expect(css.toLowerCase()).toContain(hex);
    expect(css.toLowerCase()).not.toContain('#ffd447');
  });

  it('draws a Slate focus ring with a gap on every platform page (A1)', () => {
    expect(css).toMatch(
      /\[data-platform\] :focus-visible \{\s*outline: 2px solid var\(--color-sign\);\s*outline-offset: 2px;/,
    );
  });

  it('wraps every platform page in the shared look with Editorial Atelier typography', () => {
    const layout = readFileSync('app/(platform)/layout.tsx', 'utf8');
    expect(layout).toContain('data-platform');
    expect(layout).toContain('Cormorant_Garamond');
    expect(layout).toContain('Plus_Jakarta_Sans');
    expect(layout).toContain('JetBrains_Mono');
  });

  it('uses only Cormorant_Garamond, Plus_Jakarta_Sans, and JetBrains_Mono in the platform layout without Malayalam local fonts', () => {
    const layout = readFileSync('app/(platform)/layout.tsx', 'utf8');
    expect(layout).not.toContain('localFont');
    expect(layout).not.toContain('baloo-chettan-2-800-malayalam');
    expect(layout).not.toContain('noto-sans-malayalam-malayalam');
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

  it('links to the support form until the WhatsApp number is set, never a placeholder', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_WHATSAPP', '');
    await renderLanding();
    expect(screen.queryAllByRole('link', { name: /WhatsApp/ })).toHaveLength(0);
    expect(document.querySelectorAll('[data-placeholder="whatsapp"]').length).toBe(0);
    const supportLinks = document.querySelectorAll('a[href="/report?from=/"]');
    expect(supportLinks.length).toBe(4);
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

describe('English-only storefront and landing page', () => {
  it('contains no Malayalam toggle card on the landing page', async () => {
    await renderLanding();
    expect(screen.queryByAltText(/in Malayalam/)).toBeNull();
    expect(screen.queryByText(/മലയാളം/)).toBeNull();
  });

  it('renders no language toggle in the storefront header', async () => {
    const { Header } = await import('@/components/site/Header');
    const { config } = await import('@/tenants/eroor-demo/config');
    render(<Header shop={config} />);
    expect(screen.queryByRole('button', { name: 'മലയാളം' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'English' })).toBeNull();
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
    expect(faces.length).toBe(12);
    for (const face of faces) expect(face).not.toMatch(/--font-/);
  });
});
