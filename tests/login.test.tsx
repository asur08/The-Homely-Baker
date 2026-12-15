// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { parseLoginTarget, type OtpAuth } from '@/lib/auth/otp';
import { safeNextPath } from '@/lib/auth/access';
import { LoginForm } from '@/components/auth/LoginForm';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push, refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  push.mockReset();
});

describe('parseLoginTarget', () => {
  it('reads an Indian mobile number', () => {
    expect(parseLoginTarget('098470 12345')).toEqual({ kind: 'phone', phone: '+919847012345' });
  });
  it('reads an email address', () => {
    expect(parseLoginTarget('Baker@Example.com ')).toEqual({ kind: 'email', email: 'baker@example.com' });
  });
  it('rejects anything else', () => {
    expect(parseLoginTarget('12345')).toBeNull();
  });
});

describe('safeNextPath', () => {
  it('keeps a local path', () => expect(safeNextPath('/s/a/kitchen')).toBe('/s/a/kitchen'));
  it('drops another site', () => expect(safeNextPath('https://evil.example')).toBeNull());
  it('drops a protocol-relative link', () => expect(safeNextPath('//evil.example')).toBeNull());
  it('drops a backslash trick', () => expect(safeNextPath('/\\evil.example')).toBeNull());
  it('handles nothing', () => expect(safeNextPath(undefined)).toBeNull());
});

function fakeAuth(slugs: string[], verifyFails = false): OtpAuth {
  return {
    sendCode: vi.fn(async () => {}),
    verifyCode: vi.fn(async () => {
      if (verifyFails) throw new Error('bad code');
    }),
    myShopSlugs: vi.fn(async () => slugs),
  };
}

async function loginWith(auth: OtpAuth, next: string | null = null) {
  render(<LoginForm auth={auth} next={next} />);
  fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'Baker@Example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /send code/i }));
  await waitFor(() => expect(auth.sendCode).toHaveBeenCalledWith({ kind: 'email', email: 'baker@example.com' }));
  fireEvent.change(await screen.findByLabelText(/code/i, { selector: 'input[name="code"]' }), {
    target: { value: '123456' },
  });
  fireEvent.click(screen.getByRole('button', { name: /log in/i }));
  await waitFor(() => expect(auth.verifyCode).toHaveBeenCalledWith({ kind: 'email', email: 'baker@example.com' }, '123456'));
}

describe('LoginForm', () => {
  it('sends a code, verifies it and opens the baker kitchen', async () => {
    const auth = fakeAuth(['candy-demo']);
    await loginWith(auth);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/candy-demo/kitchen'));
  });
  it('sends a new baker to sign-up', async () => {
    await loginWith(fakeAuth([]));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/signup'));
  });
  it('prefers a safe next path', async () => {
    await loginWith(fakeAuth(['candy-demo']), '/s/other/kitchen');
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/other/kitchen'));
  });
  it('asks for an email while phone codes are off', async () => {
    const auth = fakeAuth(['candy-demo']);
    render(<LoginForm auth={auth} next={null} />);
    const input = screen.getByLabelText(/^email$/i);
    fireEvent.change(input, { target: { value: '98470 12345' } });
    // The browser's own email check would stop this first; submit directly to test our own guard.
    fireEvent.submit(input.closest('form')!);
    expect(await screen.findByText('Enter your email address.')).toBeTruthy();
    expect(auth.sendCode).not.toHaveBeenCalled();
  });
  it('explains a failed code', async () => {
    await loginWith(fakeAuth(['candy-demo'], true));
    expect(await screen.findByText("That code didn't work. Check it or ask for a new one.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
