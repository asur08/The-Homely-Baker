// Bakers type prices in whole rupees; the app stores integer paise.

/** "650" → 65000 paise. Accepts ₹, spaces and commas ("₹ 1,200"). Decimals, zero and negatives get a plain message. */
export function rupeesToPaise(raw: string): { paise: number } | { error: string } {
  const text = raw.replace(/[₹,\s]/g, '');
  if (text === '') return { error: 'Enter a price' };
  if (text.startsWith('-')) return { error: 'Enter a price above ₹0' };
  if (!/^\d+$/.test(text)) return { error: 'Use whole rupees, like 650' };
  const rupees = Number(text);
  if (rupees <= 0) return { error: 'Enter a price above ₹0' };
  return { paise: rupees * 100 };
}
