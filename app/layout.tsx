import type { Metadata } from 'next';
import {
  Bodoni_Moda,
  Bricolage_Grotesque,
  Caveat,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  Fraunces,
  Gloock,
  Instrument_Serif,
  Inter,
  Jost,
  Libre_Baskerville,
  Lora,
  Manrope,
  Nunito,
  Outfit,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Rozha_One,
  Young_Serif,
} from 'next/font/google';
import './globals.css';
import { PHOTO_FADE_SCRIPT } from '@/lib/anim/photo-fade';
import { BRAND_NAME, siteUrl } from '@/lib/brand';

// Faces for the 12 shop designs (lib/themes.ts) and the kitchen. Preload is off so a page
// only downloads the faces it actually uses; the platform's own faces live in app/(platform)/layout.tsx.
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
});
const gloock = Gloock({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-gloock' });
const bodoni = Bodoni_Moda({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bodoni' });
const rozha = Rozha_One({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-rozha' });
const fraunces = Fraunces({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-fraunces' });
const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-dmserif',
});
const youngSerif = Young_Serif({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-youngserif' });
const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  style: ['normal', 'italic'],
  variable: '--font-playfair',
});
const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
});
const lora = Lora({ subsets: ['latin'], display: 'swap', preload: false, style: ['normal', 'italic'], variable: '--font-lora' });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bricolage' });
const libreBaskerville = Libre_Baskerville({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-libre-baskerville',
});
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-plus-jakarta' });
const outfit = Outfit({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-outfit' });
const jost = Jost({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-jost' });
const manrope = Manrope({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-manrope' });
const dmSans = DM_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-dm-sans' });
const inter = Inter({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-inter' });

// The landing page's warm faces (see DESIGN.md, "Landing page"): soft Fraunces for headings,
// rounded Nunito for reading and Caveat for the handwritten notes.
const frauncesSoft = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  axes: ['SOFT', 'WONK', 'opsz'],
  style: ['normal', 'italic'],
  variable: '--font-landing-display',
});
const nunito = Nunito({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-landing-sans' });
const caveat = Caveat({ subsets: ['latin'], display: 'swap', preload: false, weight: '600', variable: '--font-landing-hand' });

const fontVariables = [
  cormorant,
  gloock,
  bodoni,
  rozha,
  fraunces,
  dmSerif,
  youngSerif,
  playfair,
  instrumentSerif,
  lora,
  bricolage,
  libreBaskerville,
  plusJakarta,
  outfit,
  jost,
  manrope,
  dmSans,
  inter,
  frauncesSoft,
  nunito,
  caveat,
]
  .map((f) => f.variable)
  .join(' ');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: `${BRAND_NAME} — one order link for home bakers`,
  description:
    'One order link for your cakes: customers pick a date and choose the cake, then pay the advance by UPI once you confirm. Free to start, no commission.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The head script sets data-motion on <html> before React starts, hence suppressHydrationWarning.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PHOTO_FADE_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-cream text-ink antialiased">{children}</body>
    </html>
  );
}
