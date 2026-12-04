import type { Metadata } from 'next';
import { Bricolage_Grotesque, Fraunces, Gluten, Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
});

const gluten = Gluten({
  subsets: ['latin'],
  variable: '--font-gluten',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '{PLATFORM} — Kochi Bakery Pre-Order Platform',
  description: 'Commission-free pre-orders for Kochi bakeries and destination cafés.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${bricolage.variable} ${fraunces.variable} ${gluten.variable}`}
    >
      <body className="min-h-screen bg-cream text-ink antialiased">{children}</body>
    </html>
  );
}
