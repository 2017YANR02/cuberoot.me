import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  txQuery: vi.fn(),
  auth: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({
  query: mocks.query,
  withTransaction: async (fn: (q: typeof mocks.txQuery) => Promise<void>) => {
    await fn(mocks.txQuery);
  },
}));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: mocks.auth,
  checkRateLimit: mocks.rateLimit,
}));
vi.mock('../src/utils/analytics_helpers.js', () => ({
  getIp: () => '127.0.0.1',
}));

import { algSrsRoutes } from '../src/routes/alg_srs';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ wcaId: '2020TEST01' });
  mocks.query.mockResolvedValue([{ c: '0' }]);
  mocks.txQuery.mockResolvedValue([]);
});

describe('PUT /alg/srs/:puzzle/:set', () => {
  it('uses LWW reviewed_at guard for normal grade writes and falls back to server clock for t <= 0', async () => {
    const res = await algSrsRoutes.request('/alg/srs/3x3/pll', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { k: 'T', d: 1_800_000_000_000, iv: 1, ef: 2.5, n: 1, l: 0, st: 1, t: 1_799_000_000_000, h: 2 },
          { k: 'Y', d: 0, iv: 0, ef: 2.5, n: 0, l: 0, st: 0, t: 0, h: 0 },
        ],
      }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, upserted: 2 });
    const inserts = mocks.txQuery.mock.calls.filter(([sql]) => String(sql).includes('INSERT INTO alg_case_srs'));
    expect(inserts).toHaveLength(1);
    const [sql, params] = inserts[0]!;
    expect(sql).toContain('WHERE alg_case_srs.reviewed_at <= EXCLUDED.reviewed_at');
    // Normal write with t=0 falls back to server timestamp (> 0).
    expect(params[3]).toBe('T');
    expect(params[15]).toBe('Y');
    expect(params[23]).toBeGreaterThan(0);
  });

  it('bypasses LWW guard and accepts older or zero timestamps when force: true (undo/restore)', async () => {
    const res = await algSrsRoutes.request('/alg/srs/3x3/pll', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { k: 'T', d: 1_700_000_000_000, iv: 1, ef: 2.5, n: 1, l: 0, st: 1, t: 1_699_000_000_000, h: 2, force: true },
          { k: 'Jb', d: 0, iv: 0, ef: 2.5, n: 0, l: 0, st: 0, t: 0, h: 0, force: true },
        ],
      }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, upserted: 2 });
    const inserts = mocks.txQuery.mock.calls.filter(([sql]) => String(sql).includes('INSERT INTO alg_case_srs'));
    expect(inserts).toHaveLength(1);
    const [sql, params] = inserts[0]!;
    expect(sql).not.toContain('WHERE alg_case_srs.reviewed_at <= EXCLUDED.reviewed_at');
    expect(params[3]).toBe('T');
    expect(params[11]).toBe(1_699_000_000_000);
    expect(params[15]).toBe('Jb');
    expect(params[23]).toBe(0);
  });

  it('splits mixed batches so normal writes stay LWW-protected while forced restores apply unconditionally', async () => {
    const res = await algSrsRoutes.request('/alg/srs/3x3/pll', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { k: 'Ua', d: 1_800_000_000_000, iv: 3, ef: 2.6, n: 2, l: 0, st: 2, t: 1_799_500_000_000, h: 3 },
          { k: 'Ub', d: 1_750_000_000_000, iv: 1, ef: 2.5, n: 1, l: 0, st: 1, t: 1_749_000_000_000, h: 2, force: true },
        ],
      }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, upserted: 2 });
    const inserts = mocks.txQuery.mock.calls.filter(([sql]) => String(sql).includes('INSERT INTO alg_case_srs'));
    expect(inserts).toHaveLength(2);
    expect(inserts[0]![0]).toContain('WHERE alg_case_srs.reviewed_at <= EXCLUDED.reviewed_at');
    expect(inserts[0]![1][3]).toBe('Ua');
    expect(inserts[1]![0]).not.toContain('WHERE alg_case_srs.reviewed_at <= EXCLUDED.reviewed_at');
    expect(inserts[1]![1][3]).toBe('Ub');
  });
});
