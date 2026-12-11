'use client';

import { Download } from 'lucide-react';
import { customersCsv, everythingJson, menuCsv, ordersCsv, type ShopDataBundle } from '@/lib/data-export';
import { toIstDateString } from '@/lib/lead-time';

interface DataExportCardProps {
  data: ShopDataBundle;
  /** False until the kitchen has loaded the orders, so a download is never half empty. */
  ready: boolean;
}

function download(fileName: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CSV = 'text/csv;charset=utf-8';
const button =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-ink/20 bg-cream px-4 text-sm font-semibold text-ink hover:bg-butter disabled:opacity-50';

/** "Download my data": the baker's orders, customers and menu as spreadsheets, or everything in one file. */
export function DataExportCard({ data, ready }: DataExportCardProps) {
  const name = (what: string, ext: string) => `${data.shop.slug}-${what}-${toIstDateString(new Date())}.${ext}`;
  const files = [
    { label: 'Orders', make: () => download(name('orders', 'csv'), ordersCsv(data), CSV) },
    { label: 'Customers', make: () => download(name('customers', 'csv'), customersCsv(data), CSV) },
    { label: 'Menu', make: () => download(name('menu', 'csv'), menuCsv(data), CSV) },
    {
      label: 'Everything (backup file)',
      make: () => download(name('backup', 'json'), everythingJson(data, new Date()), 'application/json'),
    },
  ];
  return (
    <section aria-labelledby="your-data-title" className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-butter/30 p-4">
      <div>
        <h2 id="your-data-title" className="font-heading text-lg font-semibold">
          Download my data
        </h2>
        <p className="text-sm text-ink/80">
          Your orders, customers and menu belong to you. Download them any time: spreadsheets open in Excel or
          Google Sheets.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {files.map((f) => (
          <button key={f.label} type="button" className={button} disabled={!ready} onClick={f.make}>
            <Download className="h-4 w-4 text-accent" aria-hidden="true" />
            {f.label}
          </button>
        ))}
      </div>
    </section>
  );
}
