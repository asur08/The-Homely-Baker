import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: 'Privacy policy' };

const SECTIONS: LegalSection[] = [
  {
    heading: 'What we keep',
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Your order: name, WhatsApp number, what you ordered, the date, and an address if you chose delivery.</li>
        <li>Custom cake requests, and any reference photos you upload with them.</li>
        <li>
          If you tell the baker you&apos;ve paid: the UPI reference number you type and, if you add it, the name on
          the account you paid from. Only the baker and their kitchen team see it, to find your payment in their
          bank app.
        </li>
        <li>
          For bakers: your login phone number or email, your shop details, UPI ID and FSSAI number, and the menu
          photos you add.
        </li>
        <li>
          For bakers who tick the box to agree: what FSSAI&apos;s public record says about your FSSAI number (name,
          address, status and dates). We get it from a verification service that looks the number up, and check it
          again every few months while your shop is open.
        </li>
        <li>
          A scrambled (one-way hashed) version of your internet address for a short time, only to stop fake-order
          floods. We never store the address itself.
        </li>
      </ul>
    ),
  },
  {
    heading: 'Who can see it',
    body: (
      <>
        <p>
          Only the baker you ordered from, and the people they add to their kitchen, can see your order. Other
          bakers cannot. Your order page is protected by a secret link; anyone you share that link with can see it.
        </p>
        <p>
          Photos are stored with a random name that can&apos;t be guessed, and are shown to the baker. Anyone who has
          the exact photo link can open it, so please don&apos;t upload anything private.
        </p>
        <p>We don&apos;t sell your details and we don&apos;t show ads.</p>
      </>
    ),
  },
  {
    heading: 'Where it is stored',
    body: (
      <p>
        Data is stored with our hosting and database providers (Supabase and Vercel), who keep it on secure
        servers. Some of these servers may be outside India.
      </p>
    ),
  },
  {
    heading: 'How long we keep it',
    body: (
      <p>
        Orders are kept so the baker has a record of them, for as long as the shop uses {BRAND_NAME} or the law
        needs. Spam-protection records are deleted within a day.
      </p>
    ),
  },
  {
    heading: 'Your choices',
    body: (
      <>
        <p>
          You can ask to see, correct or delete your details. For an order, message the baker on WhatsApp; for
          anything else, contact {BRAND_NAME} via{' '}
          <a href="/report?from=/privacy" className="font-semibold underline">
            our support form
          </a>
          . We aim to follow India&apos;s Digital
          Personal Data Protection Act, 2023.
        </p>
        <p>
          Birthday or anniversary reminders are only kept if you tick the box to agree, and you can ask the baker to
          stop them at any time.
        </p>
        <p>Bakers can delete their shop and everything in it themselves, from Settings in their kitchen.</p>
      </>
    ),
  },
  {
    heading: 'Cookies',
    body: (
      <p>
        We use a few small cookies to keep bakers logged in and to remember your language choice. We don&apos;t use
        advertising or tracking cookies.
      </p>
    ),
  },
];

/**
 * The named contact for privacy questions and complaints (plan F2), shown once both settings are
 * filled in. The wording should be checked by an adviser before it goes live.
 */
function grievanceSection(env: Record<string, string | undefined> = process.env): LegalSection | null {
  const name = env.NEXT_PUBLIC_GRIEVANCE_NAME?.trim();
  const email = env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  if (!name || !email) return null;
  return {
    heading: 'Questions and complaints',
    body: (
      <p>
        For a privacy question or a complaint about how your details are handled, write to our grievance officer,{' '}
        {name}, at{' '}
        <a href={`mailto:${email}`} className="font-semibold underline">
          {email}
        </a>
        . We reply within 15 days.
      </p>
    ),
  };
}

export default function PrivacyPage() {
  const grievance = grievanceSection();
  return (
    <LegalPage
      title="Privacy policy"
      updated="10 December 2026"
      intro={<p>This page explains, in plain words, what {BRAND_NAME} keeps about you and why.</p>}
      sections={grievance ? [...SECTIONS, grievance] : SECTIONS}
    />
  );
}
