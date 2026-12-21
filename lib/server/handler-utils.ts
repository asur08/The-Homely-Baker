import type { z } from 'zod';
import type { OrderRejection } from '@/lib/order-validation';
import { normalizeIndianPhone } from '@/lib/phone';
import type { Product, ShopConfig } from '@/lib/types';

export interface ShopBundle {
  /** Database id of the shop (shops.id). */
  id: string;
  config: ShopConfig;
  products: Product[];
}

export interface HandlerResult {
  status: number;
  body: unknown;
}

export const unknownShop = (): HandlerResult => ({ status: 404, body: { code: 'unknown_shop' } });

/** The shop blocked this phone number in its kitchen (fake or abusive orders). */
export const blockedNumber = (): HandlerResult => ({
  status: 403,
  body: { code: 'blocked', message: 'This shop is not taking online orders from this number. Please message the shop on WhatsApp.' },
});

export const rejected = (e: OrderRejection): HandlerResult => ({
  status: 422,
  body: { code: e.code, message: e.message },
});

type Parsed<S extends z.ZodTypeAny> = { ok: true; data: z.infer<S> } | { ok: false; result: HandlerResult };

/**
 * Normalizes the `whatsapp` field (so `098470 12345` and `+91 …` pass the 10-digit check),
 * then validates with `schema`. Unknown keys are stripped by the schema.
 */
export function parseInput<S extends z.ZodTypeAny>(schema: S, body: unknown): Parsed<S> {
  const raw =
    typeof body === 'object' && body !== null && !Array.isArray(body) && 'whatsapp' in body
      ? {
          ...body,
          whatsapp:
            typeof body.whatsapp === 'string' ? normalizeIndianPhone(body.whatsapp) : body.whatsapp,
        }
      : body;
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issue = parsed.error.issues[0];
  return {
    ok: false,
    result: { status: 400, body: { code: 'bad_request', message: issue?.message ?? 'Invalid request' } },
  };
}
