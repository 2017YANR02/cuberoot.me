import { afterEach, expect, it, vi } from 'vitest';
import { createStatDataLoader } from '@/components/wca-stats/stat-data-loader';

afterEach(() => vi.unstubAllGlobals());

it.each([true, false])('shows one competition heading for single-competition podium snapshots (legacy: %s)', async legacy => {
  const id = 'most_podiums_at_single_competition';
  const header = [{ key: 'podiums' }, { key: 'person' }, { key: 'competition', labelZh: '比赛' }];
  const rows = [[18, 'Simon Westlund', 'Norwegian Championship 2012']];
  vi.stubGlobal('fetch', async () => Response.json({ id, header: legacy ? header.slice(0, 2) : header, rows }));
  const result = await createStatDataLoader(id)('/stats/' + id + '.json');
  expect(result.header.map(column => column.key)).toEqual(['podiums', 'person', 'competition']);
  expect(result.header[2].labelZh).toBe('比赛');
  expect(result.rows).toEqual(rows);
});
