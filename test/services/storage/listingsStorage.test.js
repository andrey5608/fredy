import { describe, it, beforeEach, expect, vi } from 'vitest';

/**
 * The dashboard's provider pie counts the providers the jobs are configured with, not the listings
 * they found, so a multi-provider job shows every provider even before it has listings.
 */
describe('listingsStorage#getProviderDistributionForJobIds', () => {
  let db;
  let getProviderDistributionForJobIds;
  let insertJob;

  beforeEach(async () => {
    vi.resetModules();
    const { addUsers, createTestDb, JOB_OWNER } = await import('../../helpers/testDb.js');
    db = await createTestDb();
    await addUsers(JOB_OWNER);

    insertJob = ({ id, providerJson }) =>
      db.execute('INSERT INTO jobs (id, user_id, provider) VALUES (?, ?, ?)', [
        id,
        JOB_OWNER,
        typeof providerJson === 'string' ? providerJson : JSON.stringify(providerJson),
      ]);

    ({ getProviderDistributionForJobIds } = await import('../../../lib/services/storage/listingsStorage.js'));
  });

  it('returns empty array when no jobIds provided', async () => {
    expect(await getProviderDistributionForJobIds([])).toEqual([]);
  });

  it('counts all providers across jobs and returns percentages', async () => {
    await insertJob({ id: 'j1', providerJson: [{ id: 'immoscout' }, { id: 'immowelt' }] });
    await insertJob({ id: 'j2', providerJson: [{ id: 'immoscout' }] });

    const result = await getProviderDistributionForJobIds(['j1', 'j2']);
    expect(result).toHaveLength(2);

    const map = Object.fromEntries(result.map((r) => [r.type, r.value]));
    expect(map.immoscout).toBe(67);
    expect(map.immowelt).toBe(33);
    expect(result.reduce((s, r) => s + r.value, 0)).toBe(100);
  });

  it('handles drift correction when rounding', async () => {
    await insertJob({ id: 'j1', providerJson: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });

    const result = await getProviderDistributionForJobIds(['j1']);
    expect(result.reduce((s, r) => s + r.value, 0)).toBe(100);
  });

  it('ignores jobs outside the given ids and provider entries without an id', async () => {
    await insertJob({ id: 'j1', providerJson: [{ id: 'immoscout' }, { name: 'no id' }] });
    await insertJob({ id: 'other', providerJson: [{ id: 'immowelt' }] });

    expect(await getProviderDistributionForJobIds(['j1'])).toEqual([{ type: 'immoscout', value: 100 }]);
  });
});
