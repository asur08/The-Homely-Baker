import type { FssaiBadgeInfo } from '@/lib/fssai';
import { isLiveMode } from '@/lib/repo';

type BadgeRow = { fssai_number: string; name_on_record: string; valid_till: string | null; checked_at: string };

/**
 * The shop's "FSSAI number checked" badge from get_fssai_badge (approved and not past its
 * valid-till date, if it has one), or null. Demo mode has no server copy: the badge comes from the browser there.
 * Never throws: a missing badge must not break the shop page.
 */
export async function loadFssaiBadge(slug: string): Promise<FssaiBadgeInfo | null> {
  if (!isLiveMode()) return null;
  try {
    const { getSupabaseClient } = await import('@/lib/supabase-client');
    const { data, error } = await getSupabaseClient().rpc('get_fssai_badge', { p_slug: slug });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as BadgeRow | null | undefined;
    if (!row?.fssai_number || !row.checked_at) return null;
    return {
      fssaiNumber: row.fssai_number,
      nameOnRecord: row.name_on_record,
      ...(row.valid_till ? { validTill: row.valid_till } : {}),
      checkedAt: row.checked_at,
    };
  } catch (error) {
    console.error('[fssai] badge lookup failed', slug, error);
    return null;
  }
}
