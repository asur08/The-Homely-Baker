// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseOtpAuth, signInWithGoogle, type OtpAuth } from '@/lib/auth/otp';
import { needsSessionRefresh } from '@/lib/auth/middleware-session';
import { resolveHostRoute } from '@/lib/host-routing';
import { slugProblem } from '@/lib/slug';
import { LoginForm } from '@/components/auth/LoginForm';
import { handleAuthCallback } from '@/lib/auth/callback';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push, refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  push.mockReset();
});

describe('signInWithGoogle', () => {
  it('passes /auth/callback with safe next path to Supabase PKCE OAuth', async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: {}, error: null }));
    const supabase = { auth: { signInWithOAuth } } as unknown as SupabaseClient;

    await signInWithGoogle(supabase, '/signup');
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=%2Fsignup` },
    });
  });

  it('drops unsafe next paths and omits query parameter when null', async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: {}, error: null }));
    const supabase = { auth: { signInWithOAuth } } as unknown as SupabaseClient;

    await signInWithGoogle(supabase, 'https://evil.example/steal');
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  });

  it('throws when Supabase returns an OAuth error', async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: {}, error: new Error('oauth disabled') }));
    const supabase = { auth: { signInWithOAuth } } as unknown as SupabaseClient;

    await expect(signInWithGoogle(supabase, null)).rejects.toThrow('oauth disabled');
  });

  it('wires signInWithGoogle into createSupabaseOtpAuth', async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: {}, error: null }));
    const supabase = { auth: { signInWithOAuth } } as unknown as SupabaseClient;
    const auth = createSupabaseOtpAuth(supabase);

    await auth.signInWithGoogle?.('/s/eroor-demo/kitchen');
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=%2Fs%2Feroor-demo%2Fkitchen` },
    });
  });
});

describe('LoginForm with Google CTA and OTP fallback', () => {
  function fakeAuth(overrides: Partial<OtpAuth> = {}): OtpAuth {
    return {
      sendCode: vi.fn(async () => {}),
      verifyCode: vi.fn(async () => {}),
      myShopSlugs: vi.fn(async () => []),
      signInWithGoogle: vi.fn(async () => {}),
      ...overrides,
    };
  }

  it('renders Continue with Google above the OTP fallback and calls signInWithGoogle', async () => {
    const auth = fakeAuth();
    render(<LoginForm auth={auth} next="/signup" />);

    const googleButton = screen.getByRole('button', { name: /continue with google/i });
    expect(screen.getByText(/or use a one-time code/i)).toBeTruthy();
    expect(screen.getByLabelText(/phone number or email/i)).toBeTruthy();

    fireEvent.click(googleButton);
    await waitFor(() => expect(auth.signInWithGoogle).toHaveBeenCalledWith('/signup'));
  });

  it('shows a helpful error if Google sign-in fails to start', async () => {
    const auth = fakeAuth({
      signInWithGoogle: vi.fn(async () => {
        throw new Error('network error');
      }),
    });
    render(<LoginForm auth={auth} next={null} />);

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});

describe('handleAuthCallback', () => {
  it('redirects to /login?error=oauth when code is missing or exchange fails', async () => {
    const noCode = await handleAuthCallback({
      code: null,
      next: null,
      origin: 'https://thehomelybaker.com',
      exchangeCode: vi.fn(),
      getMyShopSlugs: vi.fn(async () => []),
    });
    expect(noCode).toBe('https://thehomelybaker.com/login?error=oauth');

    const failed = await handleAuthCallback({
      code: 'bad-code',
      next: '/signup',
      origin: 'https://thehomelybaker.com',
      exchangeCode: vi.fn(async () => {
        throw new Error('invalid code');
      }),
      getMyShopSlugs: vi.fn(async () => []),
    });
    expect(failed).toBe('https://thehomelybaker.com/login?error=oauth');
  });

  it('prefers a safe next path, otherwise routes to first owned kitchen or /signup', async () => {
    const toNext = await handleAuthCallback({
      code: 'ok',
      next: '/s/other/kitchen',
      origin: 'https://thehomelybaker.com',
      exchangeCode: vi.fn(async () => {}),
      getMyShopSlugs: vi.fn(async () => ['eroor-demo']),
    });
    expect(toNext).toBe('https://thehomelybaker.com/s/other/kitchen');

    const toKitchen = await handleAuthCallback({
      code: 'ok',
      next: 'https://evil.example',
      origin: 'https://thehomelybaker.com',
      exchangeCode: vi.fn(async () => {}),
      getMyShopSlugs: vi.fn(async () => ['eroor-demo']),
    });
    expect(toKitchen).toBe('https://thehomelybaker.com/s/eroor-demo/kitchen');

    const toSignup = await handleAuthCallback({
      code: 'ok',
      next: null,
      origin: 'https://thehomelybaker.com',
      exchangeCode: vi.fn(async () => {}),
      getMyShopSlugs: vi.fn(async () => []),
    });
    expect(toSignup).toBe('https://thehomelybaker.com/signup');
  });
});

describe('session refresh, reserved slugs, and host routing for auth & explore', () => {
  it('refreshes sessions on /explore as well as /login, /signup, and kitchens', () => {
    expect(needsSessionRefresh('/explore')).toBe(true);
    expect(needsSessionRefresh('/login')).toBe(true);
    expect(needsSessionRefresh('/signup')).toBe(true);
    expect(needsSessionRefresh('/s/amma/kitchen')).toBe(true);
  });

  it('reserves explore slug and routes subdomain /explore and /auth/callback to root domain', () => {
    expect(slugProblem('explore')).toBe('reserved');
    expect(
      resolveHostRoute({
        host: 'amma.thehomelybaker.com',
        pathname: '/explore',
        search: '?area=eroor',
        rootDomain: 'thehomelybaker.com',
        protocol: 'https:',
      }),
    ).toEqual({ kind: 'redirect', url: 'https://thehomelybaker.com/explore?area=eroor' });
    expect(
      resolveHostRoute({
        host: 'amma.thehomelybaker.com',
        pathname: '/auth/callback',
        search: '?code=123',
        rootDomain: 'thehomelybaker.com',
        protocol: 'https:',
      }),
    ).toEqual({ kind: 'redirect', url: 'https://thehomelybaker.com/auth/callback?code=123' });
  });
});
