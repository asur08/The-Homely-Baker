// @vitest-environment jsdom
// AI bug fixer, Phase 1: the "Report a problem" form and where it is linked from.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ReportForm } from '@/components/report/ReportForm';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fill() {
  fireEvent.change(screen.getByLabelText('What were you trying to do?'), { target: { value: 'Order a cake' } });
  fireEvent.change(screen.getByLabelText('What went wrong?'), { target: { value: 'The Add button did nothing' } });
}

describe('Report a problem form', () => {
  it('asks people not to share personal details and names the page it will send, without secrets', () => {
    render(<ReportForm from="/s/candy-demo/order/CD-1042?k=secret" shop="candy-demo" />);
    expect(screen.getByText(/don.t type your name, phone number or payment details/i)).toBeTruthy();
    expect(screen.getByText(/\/s\/candy-demo\/order\/\[code\]/)).toBeTruthy();
    expect(screen.queryByText(/secret/)).toBeNull();
  });

  it('sends the report with device facts and thanks the person with a report number', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, reference: 31 }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<ReportForm from="/s/candy-demo/menu" shop="candy-demo" />);
    fill();
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('#31'));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/report');
    const sent = JSON.parse(init.body as string);
    expect(sent).toMatchObject({ doing: 'Order a cake', wrong: 'The Add button did nothing', page: '/s/candy-demo/menu', shop: 'candy-demo', website: '' });
    expect(sent.context.viewport).toMatch(/^\d+x\d+$/);
  });

  it('shows the server message when sending fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'Problem reports are not switched on yet.' }), { status: 503 })));
    render(<ReportForm />);
    fill();
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Problem reports are not switched on yet.'));
  });
});

describe('where the form is linked from', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  it('shop footer, landing footer and kitchen header all link to it', () => {
    expect(read('components/site/Footer.tsx')).toContain('href={`${base}/report`}');
    expect(read('components/landing/FinalCta.tsx')).toContain('href="/report?from=/"');
    expect(read('components/kitchen/KitchenHeader.tsx')).toContain('/report?from=/s/${shop.slug}/kitchen&shop=${shop.slug}');
  });
});
