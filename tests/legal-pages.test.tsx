// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import TermsPage from '@/app/(platform)/terms/page';
import PrivacyPage from '@/app/(platform)/privacy/page';
import sitemap from '@/app/sitemap';
import { LegalLinks } from '@/components/legal/LegalPage';
import { resolveHostRoute } from '@/lib/host-routing';

afterEach(cleanup);

describe('Terms and Privacy pages', () => {
  it('Terms explain who sells the food and the fair-use rules', () => {
    render(<TermsPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Who does what' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Fair use' })).toBeTruthy();
    expect(screen.getByText(/lawyer should check/i)).toBeTruthy();
  });

  it('Privacy says what we keep, who sees it and that raw addresses are never stored', () => {
    render(<PrivacyPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeTruthy();
    expect(screen.getByText(/never store the address itself/i)).toBeTruthy();
    expect(screen.getByText(/Other\s+bakers cannot/i)).toBeTruthy();
  });

  it('LegalLinks point at both pages', () => {
    render(<LegalLinks lead="By placing this order you agree to the" />);
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms');
    expect(screen.getByRole('link', { name: 'Privacy Policy' }).getAttribute('href')).toBe('/privacy');
  });

  it('personal shop links send /terms and /privacy to the main site', () => {
    for (const path of ['/terms', '/privacy']) {
      expect(
        resolveHostRoute({ host: 'amma.thehomelybaker.com', pathname: path, search: '', rootDomain: 'thehomelybaker.com' }),
      ).toEqual({ kind: 'redirect', url: `https://thehomelybaker.com${path}` });
    }
  });

  it('are listed in the sitemap', async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith('/terms'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/privacy'))).toBe(true);
  });
});
