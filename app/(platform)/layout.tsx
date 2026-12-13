import localFont from 'next/font/local';
import { DM_Sans, Fraunces, IBM_Plex_Mono } from 'next/font/google';

// Brand Kit typography (Fraunces headlines, DM Sans body/UI, IBM Plex Mono labels) with
// local Malayalam fallbacks so Malayalam script renders cleanly on every platform page.
const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-platform-fraunces',
  display: 'swap',
});
const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-platform-dm-sans',
  display: 'swap',
});
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-platform-mono',
  display: 'swap',
});
const balooMalayalam = localFont({
  src: './fonts/baloo-chettan-2-800-malayalam.woff2',
  weight: '800',
  variable: '--font-baloo-ml',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const notoMalayalam = localFont({
  src: './fonts/noto-sans-malayalam-malayalam.woff2',
  weight: '400 600',
  variable: '--font-noto-ml',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});

const fontVars = [fraunces, dmSans, ibmPlexMono, balooMalayalam, notoMalayalam].map((f) => f.variable).join(' ');

/** One shared look for the landing page, sign-up, login, designs and legal pages. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform className={`${fontVars} min-h-screen bg-paper font-sans text-sign`}>
      {children}
    </div>
  );
}
