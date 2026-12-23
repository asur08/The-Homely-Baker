import type { FssaiRecordStatus } from '@/lib/fssai-match';

/** Turns a check service's own status words into ours. */
export function statusFromText(active: boolean | undefined, text: string | undefined): FssaiRecordStatus {
  const t = (text ?? '').toLowerCase();
  if (t.includes('expir')) return 'expired';
  if (t.includes('suspend')) return 'suspended';
  if (t.includes('cancel') || t.includes('surrender') || t.includes('revok')) return 'cancelled';
  if (active === true) return 'active';
  return 'unknown';
}
