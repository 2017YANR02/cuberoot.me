import { expect, it, vi } from 'vitest';
import { wcaStatsExtraRoutes } from '../src/routes/wca_stats_extra.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query }));

// The regular API job has no PostgreSQL socket. Check both paged queries
// here, and exercise the returned rows against PostgreSQL in wca-rank-ties-pg.
it.each([
  ['basis=period&month=3', [3]],
  ['basis=period&year=2024&month=3', [2024, 3]],
  ['basis=cumulative&year=2024&month=3', [2024]],
] as const)('binds the same date filters to the results and the total for %s', async (filters, dates) => {
  query.mockReset().mockResolvedValue([]);
  const res = await wcaStatsExtraRoutes.request('/wca/all-results?event=333&page=2&size=50&' + filters);
  expect(res.status).toBe(200);
  const [[, rows], [, count]] = query.mock.calls;
  expect(count).toEqual(['333', false, ...dates]);
  expect(rows).toEqual([...count, 50, 50]);
});

it.each([
  'kinch?wcaId=BAD',
  'grand-slam?event=unknown',
  'success-rate?event=unknown',
  'sum-of-ranks?type=unknown',
  'sum-of-ranks?type=average&sort=333mbf',
  'sum-of-ranks?type=average&sort=333mbo&events=333,333mbo',
  'persons-directory?sort=unknown',
])('rejects unsupported %s filters before querying', async route => {
  query.mockReset();
  const response = await wcaStatsExtraRoutes.request('/wca/' + route);
  expect(response.status).toBe(400);
  expect(query).not.toHaveBeenCalled();
});

it.each([
  'all-results?event=333&group=result',
  'all-results?event=333&group=person',
  'persons-directory?name=full',
])('returns the same continent as both paged queries in %s', async route => {
  query.mockReset().mockResolvedValue([]);
  const response = await wcaStatsExtraRoutes.request('/wca/' + route + '&country=_North%20America');
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ country: '_North America', total: 0 });
  expect(query).toHaveBeenCalledTimes(2);
  for (const [, params] of query.mock.calls) expect(params).toContain('_North America');
});
