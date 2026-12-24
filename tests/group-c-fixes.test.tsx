// @vitest-environment jsdom
// Group C of the improvement plan (Dec 24): baker sign-up and kitchen help.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GettingStarted } from '@/components/kitchen/GettingStarted';
import { DeleteShopCard } from '@/components/kitchen/DeleteShopCard';
import { tidyItemName } from '@/components/signup/SimpleProductFields';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';

afterEach(() => cleanup());

describe('C2: tidy item names', () => {
  it('starts names typed all in small letters with a capital and leaves the rest alone', () => {
    expect(tidyItemName('choco lava cake')).toBe('Choco lava cake');
    expect(tidyItemName('  red velvet  ')).toBe('Red velvet');
    expect(tidyItemName('KitKat cake')).toBe('KitKat cake');
    expect(tidyItemName('')).toBe('');
  });
});

describe('C4: first-order checklist', () => {
  it('walks a new baker to the right kitchen tab', () => {
    const onOpenTab = vi.fn();
    render(<GettingStarted shop={{ ...eroorConfig, fssai: '' }} products={[]} onOpenTab={onOpenTab} />);
    expect(screen.getByRole('heading', { name: 'Get your first order' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open Share' }));
    expect(onOpenTab).toHaveBeenCalledWith('share');
    expect(screen.getByRole('link', { name: 'Open my shop' }).getAttribute('href')).toContain(eroorConfig.slug);
  });
});

describe('C6: delete my shop', () => {
  it('only allows the delete once the link name is typed', () => {
    render(<DeleteShopCard slug="asha-bakes" />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete my shop' }));
    const confirm = screen.getByRole('button', { name: 'Delete for good' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/to confirm/), { target: { value: 'asha-bakes' } });
    expect(confirm.disabled).toBe(false);
  });
});
