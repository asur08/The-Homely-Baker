// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ThemesPage from '@/app/(platform)/themes/page';
import { GET as tryTheme } from '@/app/(platform)/themes/try/[id]/route';
import { previewTheme } from '@/lib/theme-preview';
import { THEME_IDS } from '@/lib/themes';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} className={rest.className as string}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('shop design gallery', () => {
  it('shows all twelve designs with a Try it link in demo mode', () => {
    render(<ThemesPage />);
    for (const id of THEME_IDS) expect(screen.getByTestId(`theme-card-${id}`)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Try it' })).toHaveLength(12);
  });

  it('hides Try it in live mode', () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
    render(<ThemesPage />);
    expect(screen.queryAllByRole('link', { name: 'Try it' })).toHaveLength(0);
  });

  it('previewTheme accepts known designs in demo mode only', () => {
    expect(previewTheme('porcelain', { live: false })).toBe('porcelain');
    expect(previewTheme('porcelain', { live: true })).toBeNull();
    expect(previewTheme('nope', { live: false })).toBeNull();
    expect(previewTheme(undefined, { live: false })).toBeNull();
  });

  it('Try it sets the preview cookie and opens the demo shop; off clears it', async () => {
    const on = await tryTheme(new Request('http://localhost/themes/try/roastery'), { params: Promise.resolve({ id: 'roastery' }) });
    expect(on.headers.get('location')).toBe('http://localhost/s/eroor-demo');
    expect(on.headers.get('set-cookie')).toContain('preview_theme=roastery');
    const off = await tryTheme(new Request('http://localhost/themes/try/off'), { params: Promise.resolve({ id: 'off' }) });
    expect(off.headers.get('location')).toBe('http://localhost/themes');
    expect(off.headers.get('set-cookie')).toContain('preview_theme=;');
  });
});
