/**
 * Seeds every demo tenant (lib/repo/demo-shop.ts) into a Supabase project for live mode:
 * the shop, its products, its shop_settings row and its default offers.
 *
 *   npm run seed
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (from .env.local or the shell).
 * Safe to run twice, but a re-run OVERWRITES each shop's config, copy and active flag (upsert on
 * slug) and its products (upsert on (shop_id, product_id)) with the tenant files. Existing
 * shop_settings and offers are kept, so those staff edits survive a re-seed.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_TENANTS, type TenantBundle } from '@/lib/repo/demo-shop';
import { offerToRow } from '@/lib/repo/supabase-mappers';

function check<T>(what: string, result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`${what} failed: ${result.error.message}`);
  return result.data;
}

async function seedTenant(db: SupabaseClient, slug: string, { config, products, copy }: TenantBundle) {
  // config.id is a demo label; shopFromRow replaces it with shops.id on read.
  const shop = check(
    `shop ${slug}`,
    await db.from('shops').upsert({ slug, config, copy, active: true }, { onConflict: 'slug' }).select('id').single(),
  );
  if (!shop) throw new Error(`shop ${slug}: upsert returned no row`);
  const shopId = shop.id as string;

  check(
    `products for ${slug}`,
    await db.from('products').upsert(
      products.map((p) => ({ shop_id: shopId, product_id: p.id, details: p, active: p.active, sort: p.sort })),
      { onConflict: 'shop_id,product_id' },
    ),
  );

  check(
    `shop_settings for ${slug}`,
    await db.from('shop_settings').upsert({ shop_id: shopId }, { onConflict: 'shop_id', ignoreDuplicates: true }),
  );

  const offers = (config.defaultOffers ?? []).map((offer) => ({ ...offerToRow(offer), shop_id: shopId }));
  if (offers.length > 0) {
    check(
      `offers for ${slug}`,
      await db.from('offers').upsert(offers, { onConflict: 'shop_id,offer_id', ignoreDuplicates: true }),
    );
  }

  console.log(`Seeded ${slug}: ${products.length} products, ${offers.length} offers (shop id ${shopId})`);
}

/** Loads .env.local when present (Node >= 20.12); shell variables still win. */
function loadEnvLocal() {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // No .env.local: rely on the shell environment.
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error(
      'npm run seed needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. ' +
        'Put them in .env.local (see .env.example) or export them in your shell.',
    );
    process.exit(1);
  }
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  for (const [slug, bundle] of Object.entries(DEMO_TENANTS)) {
    await seedTenant(db, slug, bundle);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
