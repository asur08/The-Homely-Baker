import type { BoxDefinition, Product, TrayLine } from '@/lib/types';

export interface TrayLineSummary {
  title: string;
  subtitle?: string;
  qtyLabel?: string;
  pricePaise: number;
}

export interface OptionFormatOptions {
  separator?: string;
  formatPhoto?: (value: string) => string;
}

/**
 * Formats selected option choices on an options-style product into a concise display string.
 */
export function summarizeOptionChoices(
  product: Product | undefined,
  choices: Record<string, string | boolean>,
  options: OptionFormatOptions = {},
): string {
  if (!product?.options) return '';
  const { separator = ' · ', formatPhoto = () => 'Reference photo' } = options;
  const parts: string[] = [];
  for (const group of product.options) {
    const val = choices[group.id];
    if (val === undefined || val === false || val === '') continue;
    if (group.type === 'single') {
      const matched = group.choices.find((c) => c.id === val);
      parts.push(matched ? matched.label : String(val));
    } else if (group.type === 'toggle' && val === true) {
      parts.push(group.label);
    } else if (group.type === 'text' && typeof val === 'string') {
      parts.push(`"${val}"`);
    } else if (group.type === 'photo' && typeof val === 'string') {
      parts.push(formatPhoto(val));
    }
  }
  return parts.join(separator);
}

/** Flattens box and non-box tray lines into individual `{ productId, name, qty }` entries. */
export function flattenTrayLineItems(
  lines: TrayLine[],
): { productId: string; name?: string; qty: number }[] {
  const flat: { productId: string; name?: string; qty: number }[] = [];
  for (const line of lines) {
    if (line.type === 'box') {
      for (const item of line.items) {
        flat.push({ productId: item.productId, name: item.name, qty: item.qty });
      }
    } else {
      flat.push({ productId: line.productId, name: line.name, qty: line.qty });
    }
  }
  return flat;
}

/** The name an item was ordered under, else its current product name, else its id. */
export function itemName(productId: string, storedName: string | undefined, productMap: Map<string, Product>): string {
  return storedName ?? productMap.get(productId)?.name ?? productId;
}

/**
 * Produces a display title, optional detail subtitle, and price for any TrayLine variant.
 */
export function describeTrayLine(
  line: TrayLine,
  productMap: Map<string, Product>,
  boxMap: Map<string, BoxDefinition>,
): TrayLineSummary {
  if (line.type === 'box') {
    const boxDef = boxMap.get(line.boxId);
    const subtitle = line.items
      .map((item) => `${item.qty}× ${itemName(item.productId, item.name, productMap)}`)
      .join(', ');
    return {
      title: `${line.name ?? boxDef?.name ?? 'Custom Box'} (Box of ${line.size})`,
      subtitle,
      pricePaise: line.pricePaise,
    };
  }

  const product = productMap.get(line.productId);
  const subtitle =
    line.type === 'options' ? summarizeOptionChoices(product, line.choices) : undefined;

  return {
    title: itemName(line.productId, line.name, productMap),
    subtitle: subtitle || undefined,
    qtyLabel: `Qty ${line.qty}`,
    pricePaise: line.pricePaise,
  };
}

/** Reference photos a customer attached to this line's photo options (links or inline images). */
export function linePhotoUrls(line: TrayLine, productMap: Map<string, Product>): string[] {
  if (line.type !== 'options') return [];
  const groups = productMap.get(line.productId)?.options ?? [];
  return groups.flatMap((group) => {
    const value = line.choices[group.id];
    return group.type === 'photo' && typeof value === 'string' && value !== '' ? [value] : [];
  });
}
