'use client';

import { useEffect, useState } from 'react';
import type { FssaiBadgeInfo } from '@/lib/fssai';
import { readDemoBadge } from '@/lib/fssai-client';
import { FssaiBadge } from '@/components/site/FssaiBadge';

/** Practice mode: the badge approved on the admin screen in this browser, if any. */
export function DemoFssaiBadge({ slug }: { slug: string }) {
  const [badge, setBadge] = useState<FssaiBadgeInfo | null>(null);
  useEffect(() => {
    setBadge(readDemoBadge(slug));
  }, [slug]);
  return badge ? <FssaiBadge badge={badge} /> : null;
}
