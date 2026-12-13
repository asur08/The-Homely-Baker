import { Cormorant_Garamond, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { ScrollRevealObserver } from '@/components/ui/ScrollRevealObserver';

// Editorial Atelier typography: Cormorant Garamond (display + italic accents),
// Plus Jakarta Sans (clean body/UI), and JetBrains Mono (tabular prices, dates, codes).
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-platform-display',
  display: 'swap',
});
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-platform-sans',
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-platform-mono',
  display: 'swap',
});

const fontVars = [cormorant, plusJakarta, jetbrainsMono].map((f) => f.variable).join(' ');

/** Shared editorial look for the landing page, explore directory, themes, sign-up, login and legal pages. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform className={`${fontVars} min-h-screen bg-paper font-sans text-sign`}>
      <ScrollRevealObserver />
      {children}
    </div>
  );
}
