import { expect, it, vi } from 'vitest';
import { wcaRecentRecordsRoutes } from '../src/routes/wca_recent_records';

vi.mock('../src/db/connection.js', () => ({
  query: async (_sql: string, [id]: string[]) => id === 'ShanghaiOpen2026'
    ? [{ iso2: 'CN', name: 'Shanghai Open 2026' }] : [],
}));
vi.mock('node:fs/promises', () => ({
  readFile: async () => JSON.stringify({ ' Shanghai Open 2026': '上海公开赛2026' }),
}));
vi.mock('../src/routes/wca_format.js', () => ({ formatRecords: async () => ({ cn: '', en: '' }) }));
vi.mock('../src/routes/cubing_live.js', () => ({
  adjudicateExternalRecord: async () => null,
  extractInferredRecords: async () => [{
    id: 'cn', compId: 'ShanghaiOpen2026', compNameEn: 'ShanghaiOpen2026',
    personName: 'A', personIso2: 'CN', tag: 'WR', type: 'single', eventId: '333', attemptResult: 305,
  }],
}));
vi.mock('../src/utils/current_records.js', () => ({
  previousRecordValue: () => undefined, recordLevelRank: () => 0, resolveFeedTag: (tag: string) => tag,
}));
vi.mock('../src/utils/wca_source.js', () => ({
  wcaFetch: async () => Response.json({ data: { recentRecords: [{
    id: 'live', tag: 'WR', type: 'single', attemptResult: 310,
    result: {
      person: { name: 'B', country: { iso2: 'US', name: 'United States' } },
      round: { competitionEvent: {
        event: { id: '333', name: '3x3x3' },
        competition: { wcaId: 'SeattleOpen2026', name: 'Seattle Open 2026' },
      } },
    },
  }] } }),
}));

it('returns readable names from both live and inferred records even without notification copy', async () => {
  const read = async () => (await wcaRecentRecordsRoutes.request('/wca/recent-records')).json();
  await read(); // Start the initial background refresh.
  await vi.waitFor(async () => expect((await read()).records).toEqual([
    expect.objectContaining({ id: 'cn', competitionName: 'Shanghai Open 2026', competitionNameZh: '上海公开赛2026' }),
    expect.objectContaining({ id: 'live', competitionName: 'Seattle Open 2026', competitionNameZh: null }),
  ]));
});
