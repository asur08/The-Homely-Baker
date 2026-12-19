import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { BRAND_NAME, OPERATOR, operatorDetail } from '@/lib/brand';

export const metadata: Metadata = { title: 'Privacy policy' };

const SECTIONS: LegalSection[] = [
  {
    heading: 'Who is responsible',
    body: (
      <p>
        {BRAND_NAME} is run by {operatorDetail(OPERATOR.legalName)}. For anything about your data, write to our
        grievance officer, {operatorDetail(OPERATOR.grievanceOfficer)}, at {operatorDetail(OPERATOR.email)}. All
        contact details are on the{' '}
        <a href="/contact" className="font-semibold underline">
          Contact and complaints
        </a>{' '}
        page.
      </p>
    ),
  },
  {
    heading: 'What we keep, and why',
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Your order:</strong> name, WhatsApp number, what you ordered, the date, and an address if you chose
          delivery. We keep it so the baker can make and hand over your order.
        </li>
        <li>
          <strong>Custom cake requests,</strong> and any reference photos you upload with them, so the baker can see
          what you want.
        </li>
        <li>
          <strong>Your login:</strong> if you sign in, your email address, or your Google account&apos;s name and
          email if you choose Google. We use it only to let you back in.
        </li>
        <li>
          <strong>For bakers:</strong> your shop details, WhatsApp number, UPI ID, FSSAI number and the FSSAI
          certificate you upload, and your menu photos. We use these to run your shop and to check your FSSAI
          registration.
        </li>
        <li>
          <strong>Reminders:</strong> a birthday or anniversary date, only if you tick the box asking the baker to
          remind you next year.
        </li>
        <li>
          <strong>Feedback and reports:</strong> star ratings and notes you leave on an order, and messages you send
          through the report form.
        </li>
        <li>
          <strong>Spam protection:</strong> a scrambled (one-way hashed) version of your internet address for a short
          time, only to stop fake-order floods. We never store the address itself.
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
    heading: 'Services that help us run the site',
    body: (
      <>
        <p>These companies handle some data for us, only to do their part:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Supabase:</strong> our database, file storage and login emails.
          </li>
          <li>
            <strong>Vercel:</strong> hosts the website.
          </li>
          <li>
            <strong>Google:</strong> only if you choose &quot;Continue with Google&quot; to sign in.
          </li>
          <li>
            <strong>Resend:</strong> sends emails to bakers, such as FSSAI renewal reminders.
          </li>
          <li>
            <strong>Meta (WhatsApp):</strong> may send the baker a copy of each new order on WhatsApp.
          </li>
          <li>
            <strong>GitHub:</strong> keeps the messages sent through our report form, so we can fix problems. Phone
            numbers, emails, UPI IDs and order codes are removed first.
          </li>
        </ul>
        <p>Some of these servers may be outside India.</p>
      </>
    ),
  },
  {
    heading: 'How long we keep it',
    body: (
      <p>
        Orders are kept so the baker has a record of them, for as long as the shop uses {BRAND_NAME} or the law
        needs, and at least one year. Spam-protection records are deleted within a day.
      </p>
    ),
  },
  {
    heading: 'Your rights',
    body: (
      <>
        <p>
          You can ask to see, correct or delete your details. For an order, you can also message the baker on
          WhatsApp. For anything else, write to our grievance officer.
        </p>
        <p>
          If you gave consent, such as for birthday reminders, you can take it back just as easily: reply STOP to the
          reminder, or tell the baker or us.
        </p>
        <p>
          If you are not happy with our answer, you can complain to the Data Protection Board of India. We aim to
          follow India&apos;s Digital Personal Data Protection Act, 2023.
        </p>
      </>
    ),
  },
  {
    heading: 'If something goes wrong',
    body: (
      <p>
        If your personal data is ever leaked or seen by someone who shouldn&apos;t see it, we will tell you quickly,
        explain what happened and what you can do, and report it as the law requires.
      </p>
    ),
  },
  {
    heading: 'Children',
    body: (
      <p>
        {BRAND_NAME} is for adults. If you are under 18, please ask a parent or guardian to place the order for you.
      </p>
    ),
  },
  {
    heading: 'Cookies',
    body: (
      <p>
        We use a few small cookies to keep you logged in and to remember your language choice. We don&apos;t use
        advertising or tracking cookies.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="19 December 2026"
      intro={<p>This page explains, in plain words, what {BRAND_NAME} keeps about you and why.</p>}
      sections={SECTIONS}
    />
  );
}
