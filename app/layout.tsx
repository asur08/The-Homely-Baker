import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Fredoka,
  Gloock,
  Gluten,
  Jost,
  Outfit,
  Plus_Jakarta_Sans,
  Rozha_One,
  Young_Serif,
} from 'next/font/google';
import './globals.css';
import { PHOTO_FADE_SCRIPT } from '@/lib/anim/photo-fade';
import { BRAND_NAME } from '@/lib/brand';

// Faces for the 7 Theme Archetypes (lib/themes.ts) and the kitchen. Preload is off so a page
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
const rozha = Rozha_One({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-rozha' });
const fraunces = Fraunces({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-fraunces' });
const youngSerif = Young_Serif({ subsets: ['latin'], display: 'swap', preload: false, weight: '400', variable: '--font-youngserif' });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bricolage' });
const fredoka = Fredoka({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-fredoka' });
const gluten = Gluten({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-gluten' });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-plus-jakarta' });
const outfit = Outfit({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-outfit' });
const jost = Jost({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-jost' });
const dmSans = DM_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-dm-sans' });

const fontVariables = [
  cormorant,
  gloock,
  rozha,
  fraunces,
  youngSerif,
  bricolage,
  fredoka,
  gluten,
  plusJakarta,
  outfit,
  jost,
  dmSans,
]
  .map((f) => f.variable)
  .join(' ');

export const metadata: Metadata = {
  title: `${BRAND_NAME} — order links for Kerala home bakers`,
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
