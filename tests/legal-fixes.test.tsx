// @vitest-environment jsdom
// Legal check of 19 Dec 2026: contact and grievance page, fuller Privacy and Terms, a policy
// for every new shop, no unchecked star ratings, and a way to stop birthday reminders.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ContactPage from '@/app/(platform)/contact/page';
import TermsPage from '@/app/(platform)/terms/page';
import PrivacyPage from '@/app/(platform)/privacy/page';
import sitemap from '@/app/sitemap';
import { resolveHostRoute } from '@/lib/host-routing';
import { operatorDetail, GRIEVANCE_ACK_HOURS, GRIEVANCE_RESOLVE_DAYS } from '@/lib/brand';
import { reminderMessage } from '@/lib/occasions';
import { PolicyPicker } from '@/components/signup/PolicyPicker';
import { POLICY_PRESETS } from '@/lib/schemas';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

afterEach(cleanup);

describe('Contact and complaints page', () => {
  it('names who runs the site and the grievance officer, with reply times', () => {
    render(<ContactPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Contact and complaints' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Grievance officer' })).toBeTruthy();
    expect(screen.getByText(new RegExp(`within ${GRIEVANCE_ACK_HOURS} hours`))).toBeTruthy();
    expect(screen.getByText(new RegExp(`${GRIEVANCE_RESOLVE_DAYS} days`))).toBeTruthy();
    expect(screen.getByText(/Data Protection Board of India/)).toBeTruthy();
  });

  it('shows a clear marker until the owner fills in a detail', () => {
    expect(operatorDetail('')).toBe('to be added');
    expect(operatorDetail('  Common Man Ventures ')).toBe('Common Man Ventures');
  });

  it('is on the main site and in the sitemap', () => {
    expect(
      resolveHostRoute({ host: 'amma.thehomelybaker.com', pathname: '/contact', search: '', rootDomain: 'thehomelybaker.com' }),
    ).toEqual({ kind: 'redirect', url: 'https://thehomelybaker.com/contact' });
    expect(sitemap().some((entry) => entry.url.endsWith('/contact'))).toBe(true);
  });
});

describe('Privacy and Terms after the legal check', () => {
  it('Privacy names every outside service and the right to complain', () => {
    render(<PrivacyPage />);
    for (const name of ['Supabase:', 'Vercel:', 'Google:', 'Resend:', 'Meta (WhatsApp):', 'GitHub:']) {
      expect(screen.getByText(name)).toBeTruthy();
    }
    expect(screen.getByRole('heading', { name: 'Your rights' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'If something goes wrong' })).toBeTruthy();
    expect(screen.getByText(/Data Protection Board of India/)).toBeTruthy();
  });

  it('Terms ask for 18 or older, list what may not be posted and link to complaints', () => {
    render(<TermsPage />);
    expect(screen.getByText(/18 or older/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'What you may post' })).toBeTruthy();
    expect(screen.getByText(/free for every baker till 31 March 2027/)).toBeTruthy();
    expect(screen.queryByText(/The pilot is free/)).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Contact and complaints' }).length).toBeGreaterThan(0);
  });
});

describe('Every new shop has a cancellation policy', () => {
  it('the picker no longer offers "No policy for now"', () => {
    render(<PolicyPicker choice={0} custom="" onChange={() => undefined} />);
    expect(screen.queryByText('No policy for now')).toBeNull();
    expect(screen.getByLabelText(POLICY_PRESETS[0])).toBeTruthy();
  });
});

describe('Birthday reminders', () => {
  it('tell the customer how to stop them', () => {
    const text = reminderMessage('Amma Cakes', {
      customerName: 'Asha Menon',
      personName: 'Riya',
      kind: 'birthday',
      date: '2025-12-24',
    });
    expect(text).toMatch(/Reply STOP and we won't remind you again\./);
  });
});

describe('Footer parent line', () => {
  it('says the site is a Common Man Venture, with its quote', async () => {
    const { WarmFooter } = await import('@/components/landing/WarmFooter');
    const { PARENT_LINE, PARENT_QUOTE } = await import('@/lib/brand');
    render(<WarmFooter cta={false} />);
    expect(screen.getByText(PARENT_LINE)).toBeTruthy();
    expect(screen.getByText(PARENT_QUOTE)).toBeTruthy();
  });
});
