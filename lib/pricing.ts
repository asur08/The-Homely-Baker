import { quoteDelivery } from '@/lib/delivery';
import type {
  BoxDefinition,
  DeliveryPlace,
  FulfilmentMethod,
  Product,
  ShopConfig,
  TrayLine,
} from '@/lib/types';

/** Why a delivery could not be priced; lib/order-validation.ts turns it into a customer message. */
export class DeliveryPriceError extends Error {
  constructor(
    public readonly reason: 'unavailable' | 'needs_pin' | 'outside',
    public readonly distanceKm?: number,
    public readonly maxKm?: number,
  ) {
    super(`Delivery not possible: ${reason}`);
    this.name = 'DeliveryPriceError';
  }
}

export interface DeliveryPricing {
  deliveryPaise: number;
  /** The baker still has to set the fee (deliveryPaise is 0 until then). */
  deliveryFeePending: boolean;
  distanceKm?: number;
}

/**
 * The delivery part of an order, from the shop's spot and bands and the customer's pin
 * (see lib/delivery.ts). Pickup is free. Throws DeliveryPriceError when delivery can't be done.
 */
export function resolveDelivery(
  config: ShopConfig,
  method: FulfilmentMethod,
  subtotalPaise: number,
  place: DeliveryPlace = {},
): DeliveryPricing {
  if (method === 'pickup') return { deliveryPaise: 0, deliveryFeePending: false };
  const quote = quoteDelivery(config, { pin: place.pin, subtotalPaise });
  switch (quote.kind) {
    case 'fee':
      return { deliveryPaise: quote.feePaise, deliveryFeePending: false, distanceKm: quote.distanceKm };
    case 'pending':
      return { deliveryPaise: 0, deliveryFeePending: true, ...(quote.distanceKm !== undefined ? { distanceKm: quote.distanceKm } : {}) };
    case 'outside':
      throw new DeliveryPriceError('outside', quote.distanceKm, quote.maxKm);
    case 'needs_pin':
      throw new DeliveryPriceError('needs_pin');
    default:
      throw new DeliveryPriceError('unavailable');
  }
}

/** Returns true when a non-eggless product offers an optional eggless toggle. */
export function hasEgglessOption(product: Product): boolean {
  return (
    !product.eggless &&
    Boolean(product.options?.some((o) => o.id === 'eggless' && o.type === 'toggle'))
  );
}

/**
 * Validates selected choices against a product's option groups and computes
 * the canonical unit price in integer paise.
 */
export function calculateOptionLineUnitPaise(
  product: Product,
  choices: Record<string, string | boolean>,
): number {
  let unitPaise = product.pricePaise;

  for (const group of product.options ?? []) {
    const value = choices[group.id];

    if (group.type === 'single') {
      if (value === undefined || value === '') {
        if (group.required) {
          throw new Error(`Missing required option "${group.label}" for ${product.name}`);
        }
        continue;
      }
      if (typeof value !== 'string') {
        throw new Error(`Invalid value for option "${group.label}" on ${product.name}`);
      }
      const matched = group.choices.find((c) => c.id === value);
      if (!matched) {
        throw new Error(
          `Invalid choice "${value}" for option "${group.label}" on ${product.name}`,
        );
      }
      unitPaise += matched.priceDeltaPaise;
    } else if (group.type === 'toggle') {
      if (value === true) {
        unitPaise += group.priceDeltaPaise;
      } else if (value !== undefined && typeof value !== 'boolean') {
        throw new Error(`Invalid toggle value for "${group.label}" on ${product.name}`);
      }
    } else if (group.type === 'text') {
      if (value !== undefined) {
        if (typeof value !== 'string') {
          throw new Error(`Invalid text value for "${group.label}" on ${product.name}`);
        }
        if (value.length > group.maxLength) {
          throw new Error(
            `Option "${group.label}" exceeds max length of ${group.maxLength} characters`,
          );
        }
      }
    } else if (group.type === 'photo') {
      if (group.required && (typeof value !== 'string' || value.trim().length === 0)) {
        throw new Error(`Missing required reference photo for "${group.label}" on ${product.name}`);
      }
    }
  }

  return Math.max(0, unitPaise);
}

/** Returns true when a product is active and approved by the baker for the given box group. */
export function isProductAllowedInBox(product: Product, boxGroup: string): boolean {
  if (!product.active) return false;
  if (product.orderStyle === 'box') return product.boxGroup === boxGroup;
  return product.orderStyle === 'simple' && product.allowInBox === true;
}

/** Computes canonical box price in integer paise as the sum of selected items' prices. */
export function calculateBoxTotalPaise(
  items: { productId: string; qty: number }[],
  productMap: Map<string, Product>,
): number {
  return items.reduce((sum, item) => {
    const product = productMap.get(item.productId);
    return sum + (product ? product.pricePaise * item.qty : 0);
  }, 0);
}

/** Computes the running box price in integer paise from open-box slot IDs. */
export function calculateOpenBoxTotalPaise(
  slots: (string | null)[],
  productMap: Map<string, Product>,
): number {
  return slots.reduce(
    (sum, id) => sum + (id ? (productMap.get(id)?.pricePaise ?? 0) : 0),
    0,
  );
}

function recalculateBoxLine(
  line: Extract<TrayLine, { type: 'box' }>,
  boxMap: Map<string, BoxDefinition>,
  productMap: Map<string, Product>,
): Extract<TrayLine, { type: 'box' }> {
  const boxDef = boxMap.get(line.boxId);
  if (!boxDef) {
    throw new Error(`Unknown box definition: ${line.boxId}`);
  }
  const sizeOption = boxDef.sizes.find((s) => s.size === line.size);
  if (!sizeOption) {
    throw new Error(`Invalid box size ${line.size} for box ${boxDef.name}`);
  }

  let totalItems = 0;
  for (const item of line.items) {
    if (!Number.isInteger(item.qty) || item.qty <= 0) {
      throw new Error(`Invalid box item quantity ${item.qty} for ${item.productId}`);
    }
    const product = productMap.get(item.productId);
    if (!product || !product.active) {
      throw new Error(`Unknown or inactive box product: ${item.productId}`);
    }
    if (!isProductAllowedInBox(product, boxDef.group)) {
      throw new Error(`Product ${product.id} is not allowed in box group ${boxDef.group}`);
    }
    totalItems += item.qty;
  }

  if (totalItems !== line.size) {
    throw new Error(
      `Box ${boxDef.name} of size ${line.size} requires ${line.size} items, got ${totalItems}`,
    );
  }

  return {
    ...line,
    name: boxDef.name,
    items: line.items.map((item) => ({ ...item, name: productMap.get(item.productId)?.name })),
    pricePaise: calculateBoxTotalPaise(line.items, productMap),
  };
}

/**
 * Recomputes canonical line prices, subtotal, delivery fee, and grand total
 * strictly from ShopConfig and Product definitions, ignoring client prices.
 */
export function recalculateOrderTotals(
  config: ShopConfig,
  products: Product[],
  lines: TrayLine[],
  method: FulfilmentMethod,
  place: DeliveryPlace = {},
): { lines: TrayLine[]; subtotalPaise: number; totalPaise: number } & DeliveryPricing {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const boxMap = new Map(config.boxes.map((b) => [b.id, b]));

  const canonicalLines: TrayLine[] = lines.map((line) => {
    if (line.type === 'box') {
      return recalculateBoxLine(line, boxMap, productMap);
    }

    if (!Number.isInteger(line.qty) || line.qty <= 0) {
      throw new Error(`Invalid quantity ${line.qty} for product ${line.productId}`);
    }

    const product = productMap.get(line.productId);
    if (!product || !product.active) {
      throw new Error(`Unknown or inactive product: ${line.productId}`);
    }

    if (line.type === 'simple') {
      if (product.orderStyle !== 'simple') {
        throw new Error(`Product ${product.id} cannot be ordered as a simple item`);
      }
      return {
        ...line,
        name: product.name,
        pricePaise: product.pricePaise * line.qty,
      };
    }

    if (product.orderStyle !== 'options') {
      throw new Error(`Product ${product.id} does not support option ordering`);
    }
    const unitPaise = calculateOptionLineUnitPaise(product, line.choices);
    return {
      ...line,
      name: product.name,
      pricePaise: unitPaise * line.qty,
    };
  });

  const subtotalPaise = canonicalLines.reduce((sum, line) => sum + line.pricePaise, 0);
  const delivery = resolveDelivery(config, method, subtotalPaise, place);

  return {
    lines: canonicalLines,
    subtotalPaise,
    ...delivery,
    totalPaise: subtotalPaise + delivery.deliveryPaise,
  };
}

/**
 * Computes canonical enquiry quote totals. With a shop spot and bands the delivery fee comes from
 * the distance; otherwise the baker includes delivery in the quote (fee 0 here).
 */
export function calculateEnquiryTotalPaise(
  config: ShopConfig,
  quotePaise: number,
  method: FulfilmentMethod,
  place: DeliveryPlace = {},
): { subtotalPaise: number; deliveryPaise: number; totalPaise: number } {
  if (!Number.isInteger(quotePaise) || quotePaise < 0) {
    throw new Error('Quote amount must be a non-negative integer in paise');
  }
  let deliveryPaise = 0;
  if (method === 'delivery') {
    const quote = quoteDelivery(config, { pin: place.pin, subtotalPaise: quotePaise });
    deliveryPaise = quote.kind === 'fee' ? quote.feePaise : 0;
  }
  return {
    subtotalPaise: quotePaise,
    deliveryPaise,
    totalPaise: quotePaise + deliveryPaise,
  };
}
