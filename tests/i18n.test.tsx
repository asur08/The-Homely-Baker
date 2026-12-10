// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { en, ml } from '@/lib/i18n/dictionary';
import { LANG_COOKIE, langCookie, parseLang } from '@/lib/i18n/lang';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { MenuClient } from '@/components/menu/MenuClient';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

vi.mock('next/navigation', () => ({ usePathname: () => '/s/eroor-demo/menu' }));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  document.cookie = `${LANG_COOKIE}=; Max-Age=0; Path=/`;
});

describe('Malayalam and English', () => {
  it('every English word has a Malayalam one, and none are empty', () => {
    expect(Object.keys(ml).sort()).toEqual(Object.keys(en).sort());
    for (const value of Object.values(ml)) expect(value.trim()).not.toBe('');
  });

  it('parseLang falls back to English', () => {
    expect(parseLang('ml')).toBe('ml');
    expect(parseLang('en')).toBe('en');
    expect(parseLang('fr')).toBe('en');
    expect(parseLang(undefined)).toBe('en');
    expect(langCookie('ml')).toBe('lang=ml; Path=/; Max-Age=31536000; SameSite=Lax');
  });

  it('the toggle switches words without a reload, remembers the choice and keeps prices in ₹', async () => {
    render(
      <LanguageProvider initialLang="en">
        <LanguageToggle />
        <MenuClient shop={config} products={products.filter((p) => p.active)} />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(en.checkOut).length).toBeGreaterThan(0);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'മലയാളം' })));
    expect(screen.getAllByText(ml.checkOut).length).toBeGreaterThan(0);
    expect(screen.queryAllByText(en.checkOut)).toHaveLength(0);
    expect(document.cookie).toContain('lang=ml');
    expect(document.documentElement.lang).toBe('ml');
    expect(document.body.textContent).toContain('₹');
    expect(screen.getByRole('button', { name: 'English' })).toBeTruthy();
  });

  it('starts in Malayalam when the cookie said so', () => {
    render(
      <LanguageProvider initialLang="ml">
        <MenuClient shop={config} products={products.filter((p) => p.active)} />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(ml.checkOut).length).toBeGreaterThan(0);
  });
});
