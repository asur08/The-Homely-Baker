import type { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from './db/pglite-harness';

// Migration 0009: the photos bucket, 2 MB, images only.
describe('migration 0009: photos bucket', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
  }, 30_000);

  afterAll(() => db?.close());

  it('creates a public photos bucket limited to 2 MB JPEG, PNG and WebP', async () => {
    const r = await db.query<{ public: boolean; file_size_limit: number; allowed_mime_types: string[] }>(
      `select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'photos'`,
    );
    expect(r.rows[0]).toEqual({
      public: true,
      file_size_limit: 2097152,
      allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'],
    });
  });

  it('can run twice without failing', async () => {
    const sql = await readFile('supabase/migrations/0009_photo_storage.sql', 'utf8');
    await expect(db.exec(sql)).resolves.toBeDefined();
  });
});
