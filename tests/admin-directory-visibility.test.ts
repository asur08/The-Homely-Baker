import { describe, expect, it, vi } from 'vitest';
import { handleDirectoryVisibility } from '@/lib/server/directory-visibility';

const SHOP = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('handleDirectoryVisibility', () => {
  it('hides and shows a shop', async () => {
    const setHiddenByAdmin = vi.fn().mockResolvedValue(true);
    expect(await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, { hidden: true })).toEqual({
      status: 200,
      body: { ok: true, hidden: true },
    });
    await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, { hidden: false });
    expect(setHiddenByAdmin.mock.calls).toEqual([
      [SHOP, true],
      [SHOP, false],
    ]);
  });

  it('refuses a bad shop id or body without saving', async () => {
    const setHiddenByAdmin = vi.fn();
    expect((await handleDirectoryVisibility({ setHiddenByAdmin }, 'not-a-uuid', { hidden: true })).status).toBe(404);
    expect((await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, { hidden: 'yes' })).status).toBe(400);
    expect((await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, { hidden: true, extra: 1 })).status).toBe(400);
    expect((await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, null)).status).toBe(400);
    expect(setHiddenByAdmin).not.toHaveBeenCalled();
  });

  it('says not found when the shop is gone', async () => {
    const setHiddenByAdmin = vi.fn().mockResolvedValue(false);
    expect((await handleDirectoryVisibility({ setHiddenByAdmin }, SHOP, { hidden: true })).status).toBe(404);
  });
});
