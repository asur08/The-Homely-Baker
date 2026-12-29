/**
 * Sample storefronts for outreach to home bakers (lib/baker-demos.ts).
 *
 * Add a baker: copy any file in demo_profiles/bakers/, change it, save it as <key>.json, then run
 *
 *   npm run demos                      check every profile, refresh the index, print the summary (no database)
 *   npm run demos -- --apply           also write the demo shops to Supabase (needs .env.local keys)
 *   npm run demos -- --apply cakeo     only that baker
 *   npm run demos -- --remove cakeo    delete that demo shop (before the real baker signs up, for example)
 *   npm run demos -- --out file.md     also save the summary table to a file
 *
 * Safety: every demo shop's link starts with "demo-" (real bakers can't choose such a link), and
 * the script refuses to change or delete any shop whose config is not marked demo. Demo shops are
 * left out of /explore, search, the sitemap and the admin dashboard, and never take orders.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildBakerDemo, dmHookFor, type BakerDemo } from '@/lib/baker-demos';
import { shopLink } from '@/lib/share-kit';

const PROFILE_DIR = path.join(process.cwd(), 'demo_profiles', 'bakers');

function loadProfiles(only: string[]): BakerDemo[] {
  const files = readdirSync(PROFILE_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
  const demos: BakerDemo[] = [];
  const problems: string[] = [];
  for (const file of files) {
    try {
      const demo = buildBakerDemo(JSON.parse(readFileSync(path.join(PROFILE_DIR, file), 'utf8')));
      if (`${demo.profile.key}.json` !== file) throw new Error(`"key" is "${demo.profile.key}" but the file is ${file}`);
      demos.push(demo);
    } catch (error) {
      problems.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (problems.length > 0) {
    console.error(`Fix these profiles first:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  const names = new Set<string>();
  for (const d of demos) {
    const k = d.config.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (names.has(k)) throw new Error(`Two profiles use the name "${d.config.name}"`);
    names.add(k);
  }
  return only.length > 0 ? demos.filter((d) => only.includes(d.profile.key)) : demos;
}

/** demo_profiles/bakers/index.ts: lets demo mode (npm run dev) show the same shops. */
function writeIndex(demos: BakerDemo[]) {
  const all = readdirSync(PROFILE_DIR).filter((f) => f.endsWith('.json')).sort();
  const ident = (f: string) => `p_${f.replace(/\.json$/, '').replace(/[^a-z0-9]/g, '_')}`;
  const text = [
    '// Written by `npm run demos` (scripts/seed-baker-demos.ts). Do not edit by hand.',
    '// Lists the baker profiles beside it so demo mode (npm run dev) shows the same sample shops.',
    ...all.map((f) => `import ${ident(f)} from './${f}';`),
    '',
    `export const BAKER_DEMO_PROFILES: unknown[] = [${all.map(ident).join(', ')}];`,
    '',
  ].join('\n');
  writeFileSync(path.join(PROFILE_DIR, 'index.ts'), text);
  if (demos.length === 0) console.warn('No profiles found.');
}

function summary(demos: BakerDemo[]): string {
  const rows = demos.map((d) => {
    const link = shopLink(d.slug);
    const sample = d.profile.prospect?.menuIsSample ? ' (sample menu)' : '';
    return `| ${d.config.name}${sample} | ${link} | ${dmHookFor(d, link).replaceAll('|', '/')} |`;
  });
  return ['| Shop | Demo link | Instagram DM hook |', '| --- | --- | --- |', ...rows].join('\n');
}

function check<T>(what: string, result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`${what} failed: ${result.error.message}`);
  return result.data;
}

/** The shop row for this link, if any, refusing to touch anything that is not a demo shop. */
async function existingDemo(db: SupabaseClient, slug: string): Promise<string | null> {
  const row = check(
    `read ${slug}`,
    await db.from('shops').select('id, config').eq('slug', slug).maybeSingle(),
  ) as { id: string; config: { demo?: boolean } } | null;
  if (!row) return null;
  if (row.config?.demo !== true) throw new Error(`${slug} exists and is not a demo shop. Nothing was changed.`);
  return row.id;
}

async function applyDemo(db: SupabaseClient, d: BakerDemo) {
  await existingDemo(db, d.slug);
  const { plan, ...config } = d.config;
  const shop = check(
    `shop ${d.slug}`,
    await db
      .from('shops')
      .upsert({ slug: d.slug, plan: plan ?? 'free', config, copy: d.copy, active: true }, { onConflict: 'slug' })
      .select('id')
      .single(),
  ) as { id: string };
  // A profile is the whole menu: items no longer in it are removed.
  const keep = d.products.map((p) => p.id);
  check(
    `old items of ${d.slug}`,
    await db.from('products').delete().eq('shop_id', shop.id).not('product_id', 'in', `(${keep.map((k) => `"${k}"`).join(',')})`),
  );
  check(
    `items of ${d.slug}`,
    await db.from('products').upsert(
      d.products.map((p) => ({ shop_id: shop.id, product_id: p.id, details: p, active: p.active, sort: p.sort })),
      { onConflict: 'shop_id,product_id' },
    ),
  );
  check(
    `settings of ${d.slug}`,
    await db.from('shop_settings').upsert({ shop_id: shop.id }, { onConflict: 'shop_id', ignoreDuplicates: true }),
  );
  console.log(`Wrote ${d.slug}: ${d.products.length} items`);
}

async function removeDemo(db: SupabaseClient, key: string) {
  const slug = key.startsWith('demo-') ? key : `demo-${key}`;
  const id = await existingDemo(db, slug);
  if (!id) {
    console.log(`${slug}: no such demo shop`);
    return;
  }
  check(`delete ${slug}`, await db.from('shops').delete().eq('id', id));
  console.log(`Deleted ${slug} (its items and settings go with it)`);
}

function database(): SupabaseClient {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // No .env.local: use the shell's variables.
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('--apply and --remove need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (.env.local).');
    process.exit(1);
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.includes(name);
  const outAt = args.indexOf('--out');
  const out = outAt >= 0 ? args[outAt + 1] : undefined;
  const keys = args.filter((a, i) => !a.startsWith('--') && i !== outAt + 1);

  if (flag('--remove')) {
    if (keys.length === 0) throw new Error('Say which demo shop to remove, e.g. --remove cakeo');
    const db = database();
    for (const key of keys) await removeDemo(db, key);
    return;
  }

  const demos = loadProfiles(keys);
  writeIndex(demos);
  if (flag('--apply')) {
    const db = database();
    for (const d of demos) await applyDemo(db, d);
  } else {
    console.log('Checked only. Nothing was written to the database (add --apply to write).\n');
  }
  const table = summary(demos);
  console.log(table);
  if (out) writeFileSync(out, `${table}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
