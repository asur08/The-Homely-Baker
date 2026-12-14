import { OrderRejection } from '@/lib/order-validation';

/** The generated order code already exists for this shop; retry with a new code. */
export class OrderCodeConflict extends Error {
  constructor() {
    super('Order code already in use');
    this.name = 'OrderCodeConflict';
  }
}

/** The shop does not exist or is not active. */
export class UnknownShopError extends Error {
  constructor() {
    super('Unknown shop');
    this.name = 'UnknownShopError';
  }
}

/** Supabase env vars are missing; the API answers 503 instead of crashing. */
export class NotConfiguredError extends Error {
  constructor(message = 'Supabase is not configured on this server') {
    super(message);
    this.name = 'NotConfiguredError';
  }
}

/** Maps a Postgres/PostgREST error from `place_order` to a domain error. */
export function mapPlaceOrderError(error: { code?: string; message: string }): Error {
  if (error.message.includes('slot_full')) {
    return new OrderRejection('slot_unavailable', 'Sorry, that time slot just filled up. Please pick another.');
  }
  if (error.message.includes('daily_limit_exceeded')) {
    return new OrderRejection('daily_limit', 'Sorry, one of the items in your basket is fully booked for that day.');
  }
  if (error.code === 'P0002' || error.message.includes('shop_not_found')) return new UnknownShopError();
  // Unique violation on an order-code constraint (orders_shop_id_code_key / orders_shop_upper_code_idx).
  if (error.code === '23505' && /code/.test(error.message)) return new OrderCodeConflict();
  return new Error(`place_order failed: ${error.message}`);
}
