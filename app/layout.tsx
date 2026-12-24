import type { Metadata } from 'next';
import './fonts/fonts.css';
import './globals.css';
import { PHOTO_FADE_SCRIPT } from '@/lib/anim/photo-fade';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { BRAND_NAME, siteUrl } from '@/lib/brand';

// Every typeface (the 12 shop designs, the kitchen and the warm landing faces) is served from
// the site itself: app/fonts/fonts.css sets the --font-* variables and points at the files in
// app/fonts/files. Nothing is downloaded from Google, at build time or in the visitor's browser.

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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PHOTO_FADE_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-cream text-ink antialiased">
        {children}
        {/* Real-visitor speed numbers (plan D1). Off until Speed Insights is switched on in Vercel and this is set. */}
        {process.env.NEXT_PUBLIC_SPEED_INSIGHTS === 'on' && <SpeedInsights />}
      </body>
    </html>
  );
}
