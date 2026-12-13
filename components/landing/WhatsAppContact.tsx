import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { supportWhatsAppUrl } from '@/lib/brand';

type Variant = 'nav' | 'block' | 'footer';

const STYLES: Record<Variant, string> = {
  nav: 'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 hover:bg-mint',
  block: 'inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-sign bg-white px-5 py-2.5 font-semibold text-sign hover:bg-mint',
  footer: 'inline-flex min-h-11 items-center gap-1.5',
};

/**
 * Support contact link for bakers deciding whether to trust the platform.
 * Uses WhatsApp when NEXT_PUBLIC_SUPPORT_WHATSAPP is configured, otherwise links to /report.
 */
export function WhatsAppContact({ variant }: { variant: Variant }) {
  const url = supportWhatsAppUrl();
  const icon = <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />;

  if (!url) {
    const fallbackLabel = variant === 'nav' ? 'Contact' : 'Ask us a question';
    return (
      <Link href="/report?from=/" className={STYLES[variant]}>
        {icon}
        <span>{fallbackLabel}</span>
      </Link>
    );
  }

  const label = variant === 'nav' ? 'WhatsApp' : 'Chat with us on WhatsApp';
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" className={STYLES[variant]}>
      {icon}
      <span>{label}</span>
    </a>
  );
}
