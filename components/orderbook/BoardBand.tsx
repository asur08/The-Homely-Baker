import { Bell, CalendarHeart, TrendingUp, Download, ListChecks } from 'lucide-react';

type Status = 'New' | 'Confirmed' | 'Baking' | 'Ready' | 'Quote sent';
const STATUS_COLOUR: Record<Status, string> = {
  New: 'text-[var(--ob-red)]',
  Confirmed: 'text-[var(--ob-blue)]',
  Baking: 'text-[var(--ob-yellow-ink)] bg-[var(--ob-yellow)]',
  Ready: 'text-[var(--ob-green)]',
  'Quote sent': 'text-[var(--ob-muted)]',
};

/** Sample slips for the drawn board; names and items are made up for the picture. */
const DAYS: { day: string; slips: { no: string; item: string; who: string; when: string; status: Status }[] }[] = [
  {
    day: 'Today',
    slips: [
      { no: '0425', item: 'Plum cake, 500 g', who: 'Anjali R.', when: '11 am – 1 pm', status: 'Ready' },
      { no: '0426', item: 'Brownie box of 6', who: 'Farhan', when: '3 – 5 pm', status: 'Baking' },
    ],
  },
  {
    day: 'Tomorrow',
    slips: [
      { no: '0427', item: 'Chocolate truffle, 1 kg', who: 'Meera J.', when: '4 – 6 pm', status: 'Confirmed' },
      { no: '0428', item: 'Red velvet cupcakes × 12', who: 'Divya', when: '5 – 7 pm', status: 'New' },
    ],
  },
  {
    day: 'Sunday',
    slips: [{ no: '0429', item: 'Custom two-tier cake', who: 'Rahul', when: 'Quote: ₹3,200', status: 'Quote sent' }],
  },
];

const FEATURES = [
  { icon: Bell, text: 'Every order with its date, slot, flavour and message' },
  { icon: ListChecks, text: 'A bake list for each day, so you know what to make' },
  { icon: CalendarHeart, text: 'Customer birthdays and anniversaries coming up' },
  { icon: TrendingUp, text: 'Bestsellers, busiest days and quiet seasons' },
  { icon: Download, text: 'Money in and out, ready to download' },
];

/** The white original: the kitchen board, where every slip lands, drawn as live HTML. */
export function BoardBand() {
  return (
    <section aria-labelledby="board-title" className="ob-section ob-band-paper ob-on-light">
      <div className="ob-wrap">
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <h2 id="board-title" className="ob-h2 max-w-[40rem]">
            Every slip lands on a board that lives on your phone.
          </h2>
          <p className="ob-lede text-[var(--ob-muted)] lg:max-w-[24rem]">
            Mark each order confirmed, paid, baking or ready. Your customer sees the same status on their order page.
          </p>
        </div>
        <div className="mt-14 grid gap-5 rounded-[14px] border-[1.5px] border-[var(--ob-rule)] bg-[#E9EDF7] p-4 sm:p-5 md:grid-cols-3" role="img" aria-label="The kitchen board: orders for today, tomorrow and Sunday, each with its status">
          {DAYS.map(({ day, slips }) => (
            <div key={day} className="flex flex-col gap-3">
              <p className="px-1 font-[family-name:var(--ob-display)] text-[1.05rem] font-extrabold">
                {day} <span className="font-semibold text-[var(--ob-muted)]">· {slips.length}</span>
              </p>
              {slips.map((s) => (
                <div key={s.no} className="ob-slip ob-lift p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="ob-num text-[0.95rem]">No. {s.no}</span>
                    <span className={`ob-chip ${STATUS_COLOUR[s.status]}`}>{s.status}</span>
                  </div>
                  <p className="mt-2 font-bold">{s.item}</p>
                  <p className="text-[0.92rem] text-[var(--ob-muted)]">
                    {s.who} · {s.when}
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>
        <ul className="mt-12 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ob-blue)]" strokeWidth={2} aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
