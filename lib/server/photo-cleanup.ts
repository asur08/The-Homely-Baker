// Daily clean-up of customer reference photos that never ended up on an order or enquiry
// (someone uploaded and left, or used our storage to host pictures). Menu photos are never
// touched. The database picks the files (list_stale_reference_photos, migration 0015).

export interface PhotoCleanupDeps {
  /** Reference photo paths older than a day that no order or enquiry mentions. */
  listStale(limit: number): Promise<string[]>;
  remove(paths: string[]): Promise<void>;
}

export const CLEANUP_BATCH = 200;
const MAX_BATCHES = 5;

/** Removes up to CLEANUP_BATCH × MAX_BATCHES stale photos; returns how many went. */
export async function runPhotoCleanup(deps: PhotoCleanupDeps): Promise<{ removed: number }> {
  let removed = 0;
  for (let i = 0; i < MAX_BATCHES; i++) {
    const paths = (await deps.listStale(CLEANUP_BATCH)).filter((p) => /^shops\/[^/]+\/reference\/[^/]+$/.test(p));
    if (paths.length === 0) break;
    await deps.remove(paths);
    removed += paths.length;
    if (paths.length < CLEANUP_BATCH) break;
  }
  return { removed };
}
