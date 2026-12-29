import { expect, it } from 'vitest';
import { chronologicalResults } from '@/components/persons/logic/progress';
import { resultTrend } from '@/components/persons/logic/result-trend';
import { rowChangeKey, type ResultChange } from '@/lib/result-watch-api';
import type { WcaResultRow } from '@/lib/wca-person-api';

function row(best: number, event_id = '333mbf', round_type_id = 'f', average = 0) {
  return { competition_id: 'Test', event_id, round_type_id, best, average, attempts: [best] } as WcaResultRow;
}

it('plots the MBLD score and breaks ties first by time and then by fewer misses', () => {
  const results = [900360001, 900359902, 900359901, 900359901, 900360000, 890380003].map(v => row(v));
  const points = resultTrend(results, new Map());
  expect(points.map(p => p.sAxis)).toEqual([9, 9, 9, 9, 9, 10]);
  expect(points.map(p => p.prS)).toEqual([true, true, true, false, false, true]);
});
it('decodes mixed old and new encodings in historical multi-blind results', () => {
  const points = resultTrend([row(1891103600, '333mbo'), row(900359901, '333mbo')], new Map());
  expect(points.map(p => [p.sAxis, p.prS])).toEqual([[9, true], [9, true]]);
});
it('plots corrected values in combined round order and ignores pending proposals', () => {
  const results = [row(490, '333', 'c'), row(600, '333', 'g'), row(510, '333', 'e')];
  const changes = new Map([[rowChangeKey('Test', '333', 'g'), [
    { status: 'approved', fields: [{ field: 'best', new: 480 }, { field: 'average', new: 510 }] } as ResultChange,
    { status: 'pending', fields: [{ field: 'best', new: 300 }] } as ResultChange,
  ]]]);
  const points = resultTrend(chronologicalResults(results, []), changes);
  expect(points.map(p => [p.sAxis, p.aAxis, p.prS])).toEqual([
    [5.1, null, true], [4.8, 5.1, true], [4.9, null, false],
  ]);
});
it('keeps FMC singles in whole moves and averages in hundredths of a move', () => {
  expect(resultTrend([row(23, '333fm', 'f', 2467)], new Map())[0]).toMatchObject({ sAxis: 23, aAxis: 24.67 });
});
