// @vitest-environment jsdom
// Design audit F5: in the demo, "Start free" and "Log in" led to a one-line dead end.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SignupWizard } from '@/components/signup/SignupWizard';
import SignupPage from '@/app/(platform)/signup/page';
import LoginPage from '@/app/(platform)/login/page';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: push, refresh: vi.fn() }),
  usePathname: () => '/signup',
}));

// Sign-up keeps answers in localStorage; start every test from an empty browser.
beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  push.mockReset();
  vi.unstubAllGlobals();
});

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));

describe('F5 demo sign-up and login', () => {
  it('walks every sign-up step with sample details and never calls the server', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<SignupWizard demo />);

    expect(screen.getByText(/nothing you type is saved/i)).toBeTruthy();
    // Sample details are filled in, and the link counts as free without asking the server.
    expect((screen.getByLabelText(/shop name/i) as HTMLInputElement).value).not.toBe('');
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy());
    for (let i = 0; i < 6; i += 1) {
      await waitFor(() => expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false));
      next();
    }
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Finish' })));

    expect(screen.getByText(/this is a demo: nothing was saved/i)).toBeTruthy();
    const kitchen = screen.getByRole('link', { name: /open the demo kitchen/i });
    expect(kitchen.getAttribute('href')).toBe('/s/candy-demo/kitchen');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('the sign-up page runs the demo walkthrough in demo mode', async () => {
    vi.stubGlobal('fetch', vi.fn());
    render(await SignupPage({}));
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
    expect(screen.queryByText(/needs live mode/i)).toBeNull();
  });

  it('the login page lets a demo visitor go straight in', async () => {
    render(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText(/in the demo you can go straight in/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /open the demo kitchen/i }).getAttribute('href')).toBe('/s/candy-demo/kitchen');
  });
});
