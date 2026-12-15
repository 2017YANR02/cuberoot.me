import { pendingCompetitionDetails } from '@cuberoot/shared/competition-index';
import { archivedCompetitionIds, mergeSavedCatalog } from '../src/upcoming_catalog';
import { describe, expect, it } from 'vitest';
import {
  buildLandingPastComps,
  LANDING_HISTORY_DAYS,
  type LandingCompRecord,
} from '../src/landing_comps';

const NOW = Date.UTC(2026, 7, 13, 12);
const comp = (id: string, start: string, end = start, extra: Record<string, unknown> = {}): LandingCompRecord => ({
  id,
  name: id,
  country: 'US',
  start_date: start,
  end_date: end,
  ...extra,
});

describe('landing competition dataset', () => {
  it('keeps only the recent history buffer', () => {
    const rows = buildLandingPastComps([
      comp('recent', '2026-06-20'),
      comp('boundary', '2026-06-14'),
      comp('old', '2026-06-13'),
    ], NOW);

    expect(LANDING_HISTORY_DAYS).toBe(60);
    expect(rows.map((row) => row.id)).toEqual(['boundary', 'recent']);
  });

  it('rejects duplicate ids instead of hiding a pipeline bug', () => {
    const duplicate = comp('dup', '2026-08-01');
    expect(() => buildLandingPastComps([duplicate, duplicate], NOW)).toThrow('duplicate competition id dup');
  });

  it('rejects invalid optional end dates at the generator boundary', () => {
    expect(() => buildLandingPastComps([comp('bad-end', '2026-08-01', 'August 2')], NOW))
      .toThrow('invalid competition end date');
  });
});

it('retires a finished competition only after history preserves the registration snapshot', () => {
  const identity = { id: 'Example2026', start_date: '2026-08-09', end_date: '2026-08-09' };
  const upcoming = {
    ...identity, latitude_degrees: 28, longitude_degrees: 119, events: ['3', '4'],
    rounds: { '3': 3, '4': 0 }, registered: 170, event_regs: { '3': 165 }, competitor_limit: 180,
  };
  const empty = { ...identity, events: [] };
  const retire = (ids: Set<string>) => mergeSavedCatalog([], [upcoming], ids, new Set(), '2026-08-10');
  expect(retire(archivedCompetitionIds([empty], [upcoming]))).toEqual([upcoming]);
  const pending = pendingCompetitionDetails({}, upcoming, { '3': 3, '4': 2, '5': 0 });
  expect(pending).toEqual({
    events: ['3', '4', '5'], planned_rounds: { '3': 3, '4': 2 },
    registered: 170, registered_by_event: { '3': 165 },
  });
  expect(retire(archivedCompetitionIds([{ ...identity, ...pending }], [upcoming]))).toEqual([]);
  expect(pendingCompetitionDetails(pending, undefined, { '3': 0 })).toEqual(pending);
  expect(pendingCompetitionDetails({}, undefined, { '3': 3, '4': 0 })).toEqual({
    events: ['3', '4'], planned_rounds: { '3': 3 },
  });
  expect(buildLandingPastComps([{ ...identity, ...pending }], NOW)).toEqual([{ ...identity, ...pending }]);
  expect(pendingCompetitionDetails({ events: ['5'] }, { registered: 0 })).toEqual({ events: ['5'] });
});
