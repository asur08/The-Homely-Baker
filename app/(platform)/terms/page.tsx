import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: 'Terms of use' };

const SECTIONS: LegalSection[] = [
  {
    heading: 'Who does what',
    body: (
      <>
        <p>
          {BRAND_NAME} gives home bakers an online order page and a kitchen board. Each bakery is run by its own
          baker. When you order, your agreement for the food is with that baker, not with {BRAND_NAME}.
        </p>
        <p>
          The baker sets the menu, prices, dates, delivery areas, cancellation policy and food safety (including
          their FSSAI registration). Questions about an order go to the baker on WhatsApp.
        </p>
      </>
    ),
  },
  {
    heading: 'Placing an order',
    body: (
      <>
        <p>
          An order is a request until the baker confirms it. Prices are checked again by our server when you
          order, so the total you see on the order page is the one that counts.
        </p>
        <p>
          Payment happens directly between you and the baker, by UPI or another way they offer. {BRAND_NAME}{' '}
          does not hold your money.
        </p>
        <p>
          The baker&apos;s cancellation and refund policy is shown at checkout. You agree to it when you tick the box.
        </p>
      </>
    ),
  },
  {
    heading: 'Photos you upload',
    body: (
      <p>
        Only upload photos you have the right to share, such as your own reference pictures. Don&apos;t upload
        photos of other people without their permission. We may remove photos that break these rules.
      </p>
    ),
  },
  {
    heading: 'Fair use',
    body: (
      <p>
        Don&apos;t place fake orders, flood a shop with requests, or try to get into a kitchen that isn&apos;t yours.
        We limit how often orders can be sent and may block addresses that misuse the service.
      </p>
    ),
  },
  {
    heading: 'For bakers',
    body: (
      <>
        <p>
          You are responsible for what you sell, your prices, your licences (including FSSAI) and how you treat
          customers&apos; details. Use customers&apos; numbers only for their orders, or for reminders they agreed to.
        </p>
        <p>The pilot is free. We will tell you well in advance before any fee starts.</p>
      </>
    ),
  },
  {
    heading: 'Our part',
    body: (
      <p>
        We work hard to keep the service running and safe, but it is offered as it is, and it may sometimes be
        unavailable. We are not responsible for the food itself or for disagreements between a customer and a
        baker. These terms follow the laws of India; courts in Kochi, Kerala, handle any dispute.
      </p>
    ),
  },
  {
    heading: 'Changes',
    body: <p>If we change these terms, we will update this page and the date at the top.</p>,
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      updated="10 December 2026"
      intro={<p>These are the simple rules for using {BRAND_NAME}, for customers and for bakers.</p>}
      sections={SECTIONS}
    />
  );
}
