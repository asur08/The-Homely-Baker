'use client';

const small = 'rounded-lg border border-ink/20 bg-white px-2 py-2 text-sm disabled:opacity-60';

export interface SlotRow {
  id: string;
  label: string;
  capacity: number;
}

export interface ZoneRow {
  id: string;
  label: string;
  feeText: string;
}

/** A fresh id like `slot-4` that no existing row uses. */
export function freshId(prefix: string, rows: { id: string }[]): string {
  let n = rows.length + 1;
  while (rows.some((r) => r.id === `${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}

export function SlotsEditor({ rows, disabled, onChange }: { rows: SlotRow[]; disabled: boolean; onChange: (rows: SlotRow[]) => void }) {
  const set = (i: number, patch: Partial<SlotRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">Pickup and delivery times</legend>
      {rows.map((row, i) => (
        <div key={row.id} className="flex gap-2">
          <input aria-label={`Time slot ${i + 1}`} className={`${small} flex-1`} value={row.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input
            aria-label={`Orders in slot ${i + 1}`}
            type="number"
            className={`${small} w-20`}
            value={row.capacity}
            onChange={(e) => set(i, { capacity: Number(e.target.value) })}
          />
          {rows.length > 1 && (
            <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm underline" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
              Remove
            </button>
          )}
        </div>
      ))}
      {rows.length < 6 && (
        <button type="button" className="inline-flex min-h-11 items-center text-sm font-semibold underline" onClick={() => onChange([...rows, { id: freshId('slot', rows), label: '', capacity: 5 }])}>
          Add a time slot
        </button>
      )}
    </fieldset>
  );
}

export function ZonesEditor({ rows, disabled, onChange }: { rows: ZoneRow[]; disabled: boolean; onChange: (rows: ZoneRow[]) => void }) {
  const set = (i: number, patch: Partial<ZoneRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">Delivery areas (empty means pickup only)</legend>
      {rows.map((row, i) => (
        <div key={row.id} className="flex gap-2">
          <input aria-label={`Delivery area ${i + 1}`} className={`${small} flex-1`} value={row.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input
            aria-label={`Delivery fee ${i + 1} (₹)`}
            inputMode="numeric"
            className={`${small} w-24`}
            value={row.feeText}
            onChange={(e) => set(i, { feeText: e.target.value })}
          />
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm underline" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      {rows.length < 10 && (
        <button type="button" className="inline-flex min-h-11 items-center text-sm font-semibold underline" onClick={() => onChange([...rows, { id: freshId('zone', rows), label: '', feeText: '' }])}>
          Add a delivery area
        </button>
      )}
    </fieldset>
  );
}
