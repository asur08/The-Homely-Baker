import Link from 'next/link';
import { EyeOff } from 'lucide-react';

/**
 * Top of the shop for its own baker while it is not live yet: only they can see these pages,
 * and orders stay off until the FSSAI number is checked.
 */
export function OwnerPreviewBanner({ slug }: { slug: string }) {
  return (
    <div role="status" data-testid="owner-preview-banner" className="bg-ink px-4 py-3 text-center text-sm text-cream">
      <p className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <EyeOff className="h-4 w-4 flex-none" aria-hidden="true" />
        <span>
          <strong>Private preview.</strong> Only you can see your shop. Customers can open it and order once your FSSAI
          number is checked.
        </span>
        <Link href={`/s/${slug}/kitchen`} className="font-semibold underline">
          Go to my kitchen
        </Link>
      </p>
    </div>
  );
}
