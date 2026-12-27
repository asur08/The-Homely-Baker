import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite, type Transaction } from '@electric-sql/pglite';

export type DbRole = 'anon' | 'authenticated' | 'service_role';

const migrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../supabase/migrations');

// Mirrors the pieces of a Supabase database our migrations rely on: the three API roles
// (service_role bypasses RLS), auth.uid() from the JWT `sub` claim, and Supabase's default
// grants on the public schema. Row-level security is what actually restricts access.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant execute on function auth.jwt() to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant select, insert, update, delete on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant execute on functions to anon, authenticated, service_role;
  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
`;

let seededDumpPromise: Promise<Blob | File> | null = null;

function getSeededDump(): Promise<Blob | File> {
  seededDumpPromise ??= (async () => {
    const db = await PGlite.create();
    try {
      await db.exec(SUPABASE_STUB);
      const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
      if (files.length === 0) throw new Error(`no migrations found in ${migrationsDir}`);
      for (const file of files) {
        await db.exec(await readFile(path.join(migrationsDir, file), 'utf8'));
      }
      return await db.dumpDataDir('none');
    } finally {
      await db.close();
    }
  })();
  return seededDumpPromise;
}

export async function createTestDb(): Promise<PGlite> {
  const loadDataDir = await getSeededDump();
  return PGlite.create({ loadDataDir });
}

export function withRole<T>(
  db: PGlite,
  role: DbRole,
  userId: string | null,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    return fn(tx);
  });
}
