import { DM_Sans, Fraunces, IBM_Plex_Mono } from 'next/font/google';

// Brand Kit typography (Fraunces headlines, DM Sans body/UI, IBM Plex Mono labels).
const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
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

const fontVars = [fraunces, dmSans, ibmPlexMono].map((f) => f.variable).join(' ');

/** One shared look for the landing page, sign-up, login, designs and legal pages. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform className={`${fontVars} min-h-screen bg-paper font-sans text-sign`}>
      {children}
    </div>
  );
}
