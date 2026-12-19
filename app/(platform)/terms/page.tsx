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
        <p>
          You need to be 18 or older to order. If you are younger, please ask a parent or guardian to order for you.
        </p>
      </>
    ),
  },
  {
    heading: 'What you may post',
    body: (
      <>
        <p>
          Only upload photos and text you have the right to share, such as your own reference pictures or your own
          menu photos. Don&apos;t post anything that:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>belongs to someone else, such as another bakery&apos;s photos or a brand&apos;s logo;</li>
          <li>shows other people without their permission, or shares their private details;</li>
          <li>is false or misleading, such as a fake rating or a licence you don&apos;t have;</li>
          <li>is hateful, obscene, threatening, or breaks any Indian law.</li>
        </ul>
        <p>
          We may remove anything that breaks these rules, and we remove content when a court or the government tells
          us to. To report something, use the{' '}
          <a href="/contact" className="font-semibold underline">
            Contact and complaints
          </a>{' '}
          page.
        </p>
      </>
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
          customers&apos; details. Use customers&apos; numbers only for their orders, or for reminders they agreed to,
          and stop reminding anyone who asks you to.
        </p>
        <p>Every shop must show a cancellation and refund policy, so customers know the rules before they order.</p>
        <p>
          {BRAND_NAME} is free for every baker till 31 March 2027. We will tell you well in advance before any fee
          starts.
        </p>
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
    heading: 'Complaints',
    body: (
      <p>
        For a problem with an order, message the baker first. For a complaint about {BRAND_NAME} itself, write to
        our grievance officer. Their details, and how fast we reply, are on the{' '}
        <a href="/contact" className="font-semibold underline">
          Contact and complaints
        </a>{' '}
        page.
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
      updated="19 December 2026"
      intro={<p>These are the simple rules for using {BRAND_NAME}, for customers and for bakers.</p>}
      sections={SECTIONS}
    />
  );
}
