// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SignupWizard } from '@/components/signup/SignupWizard';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }) }));

// Sign-up keeps answers in localStorage; start every test from an empty browser.
beforeEach(() => window.localStorage.clear());
afterEach(() => {
  window.localStorage.clear();
  cleanup();
  vi.unstubAllGlobals();
});

const previews = () => screen.getAllByTestId('live-shop-preview');
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));

describe('live shop preview in sign-up', () => {
  it('builds the shop as the baker types, step by step', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ available: true }))),
    );
    render(<SignupWizard />);
    const shop = within(previews()[0]);
    expect(shop.getByText('Your bakery')).toBeTruthy();
    expect(shop.getByText('Your first bake goes here')).toBeTruthy();

    type(/shop name/i, 'Amma Cakes');
    expect(shop.getByText('Amma Cakes')).toBeTruthy();
    expect(shop.getByText(/amma-cakes\./)).toBeTruthy();
    await waitFor(() => expect(shop.getByLabelText('Link is free')).toBeTruthy(), { timeout: 2000 });
    // The phone strip says what just appeared.
    await waitFor(() => expect(screen.getAllByText('Your link is ready').length).toBeGreaterThan(0));

    next();
    expect(shop.queryByText(/order on whatsapp/i)).toBeNull();
    type(/whatsapp number/i, '98470 12345');
    type(/upi id/i, 'placeholder.baker@upi');
    expect(shop.getByText(/order on whatsapp/i)).toBeTruthy();
    expect(shop.getByText('50% advance by UPI')).toBeTruthy();
  });

  it('repaints in the design the baker taps', () => {
    render(<SignupWizard demo />);
    expect(previews()[0].getAttribute('data-theme')).toBe('verbena');
    // The sample shop's details are filled in, so step to the look screen.
    for (let i = 0; i < 5; i += 1) next();
    fireEvent.click(screen.getByRole('radio', { name: /Porcelain Bleu/ }));
    expect(previews()[0].getAttribute('data-theme')).toBe('porcelain');
    expect(within(previews()[0]).getByText('Sample plum cake')).toBeTruthy();
  });

  it('opens the full preview from the phone strip and closes it again', () => {
    render(<SignupWizard demo />);
    fireEvent.click(screen.getByRole('button', { name: /see my shop/i }));
    const sheet = screen.getByRole('dialog', { name: /your shop, live/i });
    expect(within(sheet).getByTestId('live-shop-preview')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
