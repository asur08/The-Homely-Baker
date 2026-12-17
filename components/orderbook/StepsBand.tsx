const STEPS = [
  {
    title: 'Set up your shop in about 5 minutes',
    body: 'Add your shop name, WhatsApp number, UPI ID, notice days and your first items (up to 10 to start).',
  },
  {
    title: 'Share your link where customers already are',
    body: 'Add it to your Instagram bio and send it in WhatsApp replies. Customers order without downloading anything.',
  },
  {
    title: 'Orders land on your board with a ding',
    body: 'Each one arrives with the date, slot, flavour and message filled in. Mark it paid, baking or ready.',
  },
];

/** Three steps from sign-up to the first order, numbered like the pages of the book. */
export function StepsBand() {
  return (
    <section aria-labelledby="steps-title" className="ob-section ob-band-paper ob-on-light">
      <div className="ob-wrap">
        <h2 id="steps-title" className="ob-h2 max-w-[36rem]">
          Open your order book in three steps.
        </h2>
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="ob-slip ob-slip-punched flex flex-col gap-3 py-6 pr-6">
              <span className="ob-num text-[2.4rem] leading-none" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="ob-h3">{s.title}</h3>
              <p className="text-[var(--ob-muted)]">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
