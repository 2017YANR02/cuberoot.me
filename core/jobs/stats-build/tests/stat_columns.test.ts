import { expect, it, vi } from 'vitest';
import type { RowDataPacket } from 'mysql2';
import { MostPodiumsAtSingleCompetition } from '../src/statistics/most_podiums_at_single_competition.js';
import { assertStatisticColumns, writeStatistic } from '../src/core/write-statistic.js';

it('pairs every single-competition podium value with a localized column', async () => {
  const stat = new MostPodiumsAtSingleCompetition();
  vi.spyOn(stat, 'queryResults').mockResolvedValue([
    { podiums_count: 18, person: 'Simon Westlund', competition: 'Norwegian Championship 2012' } as RowDataPacket,
  ]);
  const data = await stat.toJson();
  expect(data.header.map(h => h.label)).toEqual(['Podiums', 'Person', 'Competition']);
  expect(data.header[2].labelZh).toBe('比赛');
  expect(data.rows?.[0]).toEqual([18, 'Simon Westlund', 'Norwegian Championship 2012']);
  assertStatisticColumns(data);
  expect(() => writeStatistic('missing-output-dir', stat.id, { ...data, header: data.header.slice(0, 2) })).toThrow('2 headers for 3 cells');
});

it('checks each grouped and nested table against its own header before writing', () => {
  const header = [{ key: 'rank', label: 'Rank', labelZh: '排名', align: 'right' as const }];
  const base = { id: 'sample', title: 'Sample', titleZh: '示例', header };
  const sections = [{ title: '333', titleZh: '三阶', rows: [[1], [2, 3]] }];
  const tab = { id: 'history', labelEn: 'History', labelZh: '历史' };
  const panels = [{ ...tab, header, sections }];
  const metricPanels = [{ ...tab, panels }];
  for (const variant of [{ sections }, { panels }, { metricPanels }, { metricPanels: [{ ...tab, sourcePanels: metricPanels }] }]) {
    expect(() => assertStatisticColumns({ ...base, ...variant })).toThrow('row 2: 1 headers for 2 cells');
  }
  sections[0].rows = [[1], [2]];
  assertStatisticColumns({ ...base, header: [], metricPanels: [{ ...tab, sourcePanels: metricPanels }] });
});
