import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { BRAND_NAME, GRIEVANCE_ACK_HOURS, GRIEVANCE_RESOLVE_DAYS, OPERATOR, operatorDetail } from '@/lib/brand';

export const metadata: Metadata = { title: 'Contact and complaints' };

const SECTIONS: LegalSection[] = [
  {
    heading: `Who runs ${BRAND_NAME}`,
    body: (
      <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
        <dt className="font-semibold">Run by</dt>
        <dd>{operatorDetail(OPERATOR.legalName)}</dd>
        <dt className="font-semibold">Address</dt>
        <dd>{operatorDetail(OPERATOR.address)}</dd>
        <dt className="font-semibold">Email</dt>
        <dd>{operatorDetail(OPERATOR.email)}</dd>
        <dt className="font-semibold">Phone</dt>
        <dd>{operatorDetail(OPERATOR.phone)}</dd>
      </dl>
    ),
  },
  {
    heading: 'Questions about an order',
    body: (
      <p>
        Each bakery is run by its own baker. For anything about your order, such as changes, delivery or a refund,
        message the baker on WhatsApp. Their name, address, phone and FSSAI number are on their shop page.
      </p>
    ),
  },
  {
    heading: 'Grievance officer',
    body: (
      <>
        <p>
          If you have a complaint about {BRAND_NAME} itself, about a shop, or about something posted on the site,
          write to our grievance officer.
        </p>
        <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
          <dt className="font-semibold">Name</dt>
          <dd>{operatorDetail(OPERATOR.grievanceOfficer)}</dd>
          <dt className="font-semibold">Email</dt>
          <dd>{operatorDetail(OPERATOR.email)}</dd>
        </dl>
        <p>
          We reply to say we got your complaint within {GRIEVANCE_ACK_HOURS} hours, and we aim to solve it within{' '}
          {GRIEVANCE_RESOLVE_DAYS} days. You can also use{' '}
          <a href="/report?from=/contact" className="font-semibold underline">
            our report form
          </a>
          .
        </p>
      </>
    ),
  },
  {
    heading: 'Your personal data',
    body: (
      <p>
        To see, correct or delete your details, or to take back a consent you gave, write to the grievance officer.
        If you are not happy with our answer, you can complain to the Data Protection Board of India. The{' '}
        <a href="/privacy" className="font-semibold underline">
          Privacy Policy
        </a>{' '}
        has the details.
      </p>
    ),
  },
];

export default function ContactPage() {
  return (
    <LegalPage
      title="Contact and complaints"
      updated="19 December 2026"
      intro={<p>How to reach the people who run {BRAND_NAME}, and how we handle complaints.</p>}
      sections={SECTIONS}
    />
  );
}
