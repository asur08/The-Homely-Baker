import type { SupabaseClient } from '@supabase/supabase-js';
import type { BusinessRepository } from '@/lib/repo/business-types';
import { createShopLookup, unwrap, unwrapAll } from '@/lib/repo/supabase-shop';
import { ExpenseInputSchema, ProductCostSchema } from '@/lib/schemas';
import type { Expense } from '@/lib/types';

type ExpenseRow = { id: string; day: string; item: string; amount_paise: number; created_at: string };

const expenseFromRow = (row: ExpenseRow): Expense => ({
  id: row.id,
  day: row.day,
  item: row.item,
  amountPaise: row.amount_paise,
  createdAt: row.created_at,
});

/** Live books on the signed-in browser client; RLS (migration 0010) limits them to staff. */
export function createSupabaseBusinessRepository(client: SupabaseClient): BusinessRepository {
  const lookup = createShopLookup(client);
  return {
    async listExpenses(slug) {
      const shopId = await lookup.id(slug);
      const rows = await unwrapAll('listExpenses', (from, to) =>
        client
          .from('expenses')
          .select('id, day, item, amount_paise, created_at')
          .eq('shop_id', shopId)
          .order('day', { ascending: false })
          .order('id')
          .range(from, to),
      );
      return (rows as ExpenseRow[]).map(expenseFromRow);
    },
    async addExpense(slug, input) {
      const parsed = ExpenseInputSchema.parse(input);
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'addExpense',
        await client
          .from('expenses')
          .insert({ shop_id: shopId, day: parsed.day, item: parsed.item, amount_paise: parsed.amountPaise })
          .select('id, day, item, amount_paise, created_at')
          .single(),
      );
      return expenseFromRow(row as ExpenseRow);
    },
    async deleteExpense(slug, expenseId) {
      const shopId = await lookup.id(slug);
      unwrap('deleteExpense', await client.from('expenses').delete().eq('shop_id', shopId).eq('id', expenseId));
    },
    async listProductCosts(slug) {
      const shopId = await lookup.id(slug);
      const rows = unwrap(
        'listProductCosts',
        await client.from('product_costs').select('product_id, cost_paise').eq('shop_id', shopId),
      ) as { product_id: string; cost_paise: number }[] | null;
      return Object.fromEntries((rows ?? []).map((r) => [r.product_id, r.cost_paise]));
    },
    async setProductCost(slug, productId, costPaise) {
      const shopId = await lookup.id(slug);
      if (costPaise === null) {
        unwrap('clearProductCost', await client.from('product_costs').delete().eq('shop_id', shopId).eq('product_id', productId));
        return;
      }
      const cost = ProductCostSchema.parse(costPaise);
      unwrap(
        'setProductCost',
        await client
          .from('product_costs')
          .upsert({ shop_id: shopId, product_id: productId, cost_paise: cost, updated_at: new Date().toISOString() }, { onConflict: 'shop_id,product_id' }),
      );
    },
  };
}
