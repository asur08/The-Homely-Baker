// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { parseLoginTarget, type OtpAuth } from '@/lib/auth/otp';
import { safeNextPath } from '@/lib/auth/access';
import { LoginForm } from '@/components/auth/LoginForm';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push }) }));

afterEach(() => {
  cleanup();
  push.mockReset();
});

describe('parseLoginTarget', () => {
  it('reads an Indian mobile with spaces and a leading 0', () => {
    expect(parseLoginTarget('098470 12345')).toEqual({ kind: 'phone', phone: '+919847012345' });
  });
  it('reads and lowercases an email', () => {
    expect(parseLoginTarget('Baker@Example.com ')).toEqual({ kind: 'email', email: 'baker@example.com' });
  });
  it('rejects a short number', () => {
    expect(parseLoginTarget('12345')).toBeNull();
  });
});

describe('safeNextPath', () => {
  it('keeps a same-site path', () => expect(safeNextPath('/s/a/kitchen')).toBe('/s/a/kitchen'));
  it('drops a full URL', () => expect(safeNextPath('https://evil.example')).toBeNull());
  it('drops a protocol-relative URL', () => expect(safeNextPath('//evil.example')).toBeNull());
  it('drops a backslash trick', () => expect(safeNextPath('/\\evil.example')).toBeNull());
  it('drops nothing', () => expect(safeNextPath(undefined)).toBeNull());
});

function fakeAuth(slugs: string[], verifyFails = false): OtpAuth & { sendCode: ReturnType<typeof vi.fn>; verifyCode: ReturnType<typeof vi.fn> } {
  return {
    sendCode: vi.fn(async () => {}),
    verifyCode: vi.fn(async () => {
      if (verifyFails) throw new Error('bad code');
    }),
    myShopSlugs: vi.fn(async () => slugs),
  };
}

async function logIn(auth: OtpAuth, next: string | null = null) {
  render(<LoginForm auth={auth} next={next} />);
  fireEvent.change(screen.getByLabelText(/phone number or email/i), { target: { value: '98470 12345' } });
  fireEvent.click(screen.getByRole('button', { name: /send code/i }));
  const codeBox = await screen.findByLabelText(/code/i, { selector: 'input[inputmode="numeric"]' });
  fireEvent.change(codeBox, { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: /log in/i }));
}

describe('LoginForm', () => {
  it('sends a code, verifies it and opens the baker kitchen', async () => {
    const auth = fakeAuth(['candy-demo']);
    await logIn(auth);
    expect(auth.sendCode).toHaveBeenCalledWith({ kind: 'phone', phone: '+919847012345' });
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/candy-demo/kitchen'));
    expect(auth.verifyCode).toHaveBeenCalledWith({ kind: 'phone', phone: '+919847012345' }, '123456');
  });

  it('sends a baker with no shop to sign-up', async () => {
    await logIn(fakeAuth([]));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/signup'));
  });

  it('prefers a safe next path', async () => {
    await logIn(fakeAuth(['candy-demo']), '/s/candy-demo/kitchen?tab=menu');
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/candy-demo/kitchen?tab=menu'));
  });

  it('ignores an unsafe next path', async () => {
    await logIn(fakeAuth(['candy-demo']), 'https://evil.example');
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/candy-demo/kitchen'));
  });

  it('explains a failed code', async () => {
    await logIn(fakeAuth(['candy-demo'], true));
    expect(await screen.findByText("That code didn't work. Check it or ask for a new one.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
