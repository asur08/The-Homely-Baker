import type { ReactNode } from 'react';
import { PageEnter } from '@/components/site/PageEnter';

/** A template (unlike a layout) mounts afresh on every page change, which plays the page fade-in. */
export default function ShopPageTemplate({ children }: { children: ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
