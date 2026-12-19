// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { sampleWizardState } from '@/components/signup/wizard-state';
import {
  clearSignupDraft,
  loadSignupDraft,
  saveSignupDraft,
  SIGNUP_DRAFT_KEY,
} from '@/components/signup/signup-draft';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { CodeBoxes } from '@/components/auth/CodeBoxes';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push, refresh: vi.fn() }) }));

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  push.mockReset();
  vi.unstubAllGlobals();
});

const ready = () => ({ ...sampleWizardState(), slugStatus: 'free' as const });

describe('signup draft kept in the browser', () => {
  it('saves, loads and clears the answers', () => {
    saveSignupDraft({ state: ready(), step: 6, reached: 6 }, 1_000);
    expect(loadSignupDraft(2_000)).toMatchObject({ step: 6, reached: 6, state: { shopName: 'Sample Home Bakes' } });
    clearSignupDraft();
    expect(loadSignupDraft()).toBeNull();
  });

  it('forgets old or broken copies', () => {
    saveSignupDraft({ state: ready(), step: 2, reached: 2 }, 0);
    expect(loadSignupDraft(15 * 24 * 60 * 60 * 1000)).toBeNull();
    window.localStorage.setItem(SIGNUP_DRAFT_KEY, '{not json');
    expect(loadSignupDraft()).toBeNull();
    window.localStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify({ step: 1 }));
    expect(loadSignupDraft()).toBeNull();
  });
});

describe('sign in at the end', () => {
  it('asks a signed-out baker to save the shop instead of Finish', () => {
    saveSignupDraft({ state: ready(), step: 6, reached: 6 });
    render(<SignupWizard saveSlot={<button type="button">Continue with Google</button>} />);
    // Their answers come back on the review screen.
    expect(screen.getByText('Check and finish')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Finish' })).toBeNull();
    expect(screen.getByTestId('save-my-shop').textContent).toMatch(/save my shop/i);
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy();
  });

  it('keeps every answer as the baker types, and clears them once the shop is made', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === '/api/signup'
        ? new Response(JSON.stringify({ slug: 'sample-home-bakes' }), { status: 201 })
        : new Response(JSON.stringify({ available: true })),
    );
    vi.stubGlobal('fetch', fetchMock);
    saveSignupDraft({ state: ready(), step: 6, reached: 6 });
    render(<SignupWizard />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(loadSignupDraft()?.step).toBe(5));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Finish' })));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/sample-home-bakes/kitchen?welcome=1'));
    expect(loadSignupDraft()).toBeNull();
  });

  it('the demo never stores answers', () => {
    render(<SignupWizard demo />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(window.localStorage.getItem(SIGNUP_DRAFT_KEY)).toBeNull();
  });
});

describe('login and sign-up look', () => {
  it('marks the open tab', () => {
    render(<AuthTabs active="signup" />);
    expect(screen.getByRole('link', { name: 'Start free' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('aria-current')).toBeNull();
  });

  it('code boxes keep digits only and tick once accepted', () => {
    const onChange = vi.fn();
    const { rerender, container } = render(<CodeBoxes value="" onChange={onChange} />);
    fireEvent.change(container.querySelector('input[name="code"]') as HTMLInputElement, { target: { value: '12 3a4' } });
    expect(onChange).toHaveBeenCalledWith('1234');
    rerender(<CodeBoxes value="123456" onChange={onChange} done />);
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(6);
    expect(container.querySelector('.code-tick')).toBeTruthy();
  });
});
