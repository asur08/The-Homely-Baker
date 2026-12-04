const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Formats integer paise into rounded Indian Rupee display string (e.g. 65000 -> "₹650"). */
export function formatInr(paise: number): string {
  const rupees = Math.round(paise / 100);
  return inrFormatter.format(rupees);
}
