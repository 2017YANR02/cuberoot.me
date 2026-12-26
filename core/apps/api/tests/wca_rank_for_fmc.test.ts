import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  getOverlayEntries: vi.fn().mockResolvedValue([]),
  inferredOverlayEntries: vi.fn().mockResolvedValue([]),
}));

vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/utils/wca_live_overlay.js', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../src/utils/wca_live_overlay.js')>();
  return { ...orig, getOverlayEntries: mocks.getOverlayEntries };
});
vi.mock('../src/routes/cubing_live.js', () => ({
  inferredOverlayEntries: mocks.inferredOverlayEntries,
}));

import { wcaStatsExtraRoutes } from '../src/routes/wca_stats_extra.js';

function setupRankQueries() {
  mocks.query.mockImplementation(async (sql: string, params?: unknown[]) => {
    if (sql.includes('wca_import_meta')) {
      return [{ v: '2026-06-01' }];
    }
    if (sql.includes('FROM wca_countries') && !sql.includes('wca_results_flat')) {
      return [{ id: 'China', continent_id: '_Asia', iso2: 'CN' }];
    }
    if (sql.includes('FROM wca_results_flat') && params?.[0] === '333fm' && params?.[1] === true) {
      if (sql.includes('person_country_id = ?')) {
        return [{ m: 2100 }, { m: 2233 }, { m: 2500 }];
      }
      if (sql.includes('continent_id = ?')) {
        return [{ m: 2067 }, { m: 2100 }, { m: 2233 }, { m: 2500 }];
      }
      return [{ m: 1967 }, { m: 2067 }, { m: 2100 }, { m: 2233 }, { m: 2500 }];
    }
    return [];
  });
}

beforeEach(() => {
  mocks.query.mockReset();
  mocks.getOverlayEntries.mockResolvedValue([]);
  mocks.inferredOverlayEntries.mockResolvedValue([]);
  setupRankQueries();
});

describe('rank-for and rank-for-batch FMC average support', () => {
  it('supports 333fm average (moves * 100) on GET /wca/rank-for', async () => {
    const res = await wcaStatsExtraRoutes.request('/wca/rank-for?event=333fm&type=average&centis=2133&country=CN');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      event: '333fm',
      type: 'average',
      value: 2133,
      rank: 4,
      total: 5,
      country: 'CN',
      national: { rank: 2, total: 3 },
      continental: { rank: 3, total: 4 },
    });
  });

  it('still rejects 333mbf average on GET /wca/rank-for', async () => {
    const res = await wcaStatsExtraRoutes.request('/wca/rank-for?event=333mbf&type=average&centis=900000000');
    expect(res.status).toBe(400);
  });

  it('supports 333fm average and rejects 333mbf average in POST /wca/rank-for-batch', async () => {
    const res = await wcaStatsExtraRoutes.request('/wca/rank-for-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { event: '333fm', type: 'average', value: 2133, country: 'CN' },
          { event: '333mbf', type: 'average', value: 900000000, country: 'CN' },
        ],
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toHaveLength(2);
    expect(body.results[0]).toMatchObject({
      rank: 4,
      total: 5,
      country: 'CN',
      national: { rank: 2, total: 3 },
    });
    expect(body.results[1]).toBeNull();
  });
});
