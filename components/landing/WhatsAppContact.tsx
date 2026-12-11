import { MessageCircle } from 'lucide-react';
import { supportWhatsAppUrl } from '@/lib/brand';

type Variant = 'nav' | 'block' | 'footer';

const STYLES: Record<Variant, string> = {
  nav: 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 hover:bg-mint sm:px-3',
  block: 'inline-flex items-center gap-2 rounded-full border-2 border-sign bg-white px-5 py-2.5 font-semibold',
  footer: 'inline-flex items-center gap-1.5',
};

/**
 * "Chat with us on WhatsApp": a real person for bakers deciding whether to trust a new tool.
 * Until the number is set (NEXT_PUBLIC_SUPPORT_WHATSAPP) it shows a marked placeholder, never a dead link.
 */
export function WhatsAppContact({ variant }: { variant: Variant }) {
  const url = supportWhatsAppUrl();
  const label = variant === 'nav' ? 'WhatsApp' : 'Chat with us on WhatsApp';
  const icon = <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />;

  if (!url) {
    return (
      <span
        data-placeholder="whatsapp"
        title="Set NEXT_PUBLIC_SUPPORT_WHATSAPP to switch this on"
        className={`${STYLES[variant]} border-dashed text-steel`}
      >
        {icon}
        <span className={variant === 'nav' ? 'hidden sm:inline' : ''}>
          {variant === 'nav' ? '[WhatsApp]' : '[WhatsApp number coming soon]'}
        </span>
      </span>
    );
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" className={STYLES[variant]}>
      {icon}
      <span className={variant === 'nav' ? 'hidden sm:inline' : ''}>{label}</span>
    </a>
  );
}
