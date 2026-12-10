/** Reads a price a baker typed in whole rupees ("650", "₹ 1,200") as integer paise. */
export function rupeesToPaise(raw: string): { paise: number } | { error: string } {
  const text = raw.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '');
  if (!text) return { error: 'Enter a price' };
  if (/^-\d/.test(text)) return { error: 'Enter a price above ₹0' };
  if (!/^\d+$/.test(text)) return { error: 'Use whole rupees, like 650' };
  const rupees = Number(text);
  if (rupees <= 0) return { error: 'Enter a price above ₹0' };
  if (rupees > 100000) return { error: 'Enter a price up to ₹1,00,000' };
  return { paise: rupees * 100 };
}

/** Reads a delivery fee in whole rupees; blank or 0 means free delivery. */
export function feeToPaise(raw: string): { paise: number } | { error: string } {
  const text = raw.replace(/[₹,\s]/g, '');
  if (text === '' || /^0+$/.test(text)) return { paise: 0 };
  return rupeesToPaise(raw);
}
