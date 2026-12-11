import type { Metadata } from 'next';
import {
  Bodoni_Moda,
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Serif_Display,
  Fraunces,
  Fredoka,
  Gloock,
  Gluten,
  Jost,
  Manrope,
  Outfit,
  Rozha_One,
  Young_Serif,
} from 'next/font/google';
import './globals.css';
import { PHOTO_FADE_SCRIPT } from '@/lib/anim/photo-fade';
import { BRAND_NAME } from '@/lib/brand';

// Faces for shop designs (lib/themes.ts) and the kitchen. Preload is off, so a page only downloads
// the faces it actually uses; the platform's own two faces live in app/(platform)/layout.tsx.
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap', preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap', preload: false });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', preload: false });
const gluten = Gluten({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-gluten' });
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
});
const gloock = Gloock({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-gloock',
});
const bodoni = Bodoni_Moda({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bodoni' });
const rozha = Rozha_One({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-rozha',
});
const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-dmserif',
});
const youngSerif = Young_Serif({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  weight: '400',
  variable: '--font-youngserif',
});
const fredoka = Fredoka({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-fredoka' });
const jost = Jost({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-jost' });
const manrope = Manrope({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-manrope' });

const fontVariables = [
  outfit,
  bricolage,
  fraunces,
  gluten,
  cormorant,
  gloock,
  bodoni,
  rozha,
  dmSerif,
  youngSerif,
  fredoka,
  jost,
  manrope,
]
  .map((f) => f.variable)
  .join(' ');

export const metadata: Metadata = {
  title: `${BRAND_NAME} — order links for Kerala home bakers`,
  description: 'One order link for your cakes: customers pick a date and choose the cake, then pay the advance by UPI once you confirm. Free to start, no commission.',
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
