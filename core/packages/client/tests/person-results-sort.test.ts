// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ByCompList from '@/components/persons/sections/results/ByCompList';
import ByEventView from '@/components/persons/sections/results/ByEventView';
import { computePrRank, computeProgress } from '@/components/persons/logic/progress';
import { wcaResultRowKey, type WcaPersonProfile, type WcaResultRow } from '@/lib/wca-person-api';

const history = vi.hoisted(() => vi.fn());
vi.mock('@/lib/wca-person-api', async original => ({
  ...await original<typeof import('@/lib/wca-person-api')>(), fetchPersonRankHistory: history,
}));
vi.mock('@/components/persons/logic/use-row-change-map', () => ({
  useRowChangeMap: () => ({ map: new Map(), refresh: vi.fn() }),
}));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({}) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('next/navigation', () => ({
  useParams: () => ({ lang: 'en' }), usePathname: () => '/wca/persons/2020TEST01',
  useSearchParams: () => null, useRouter: () => ({}),
}));

const profile = { person: { wca_id: '2020TEST01', name: 'Tester', country_iso2: 'CN' } } as WcaPersonProfile;
const comps = ['A', 'B', 'C'].map((id, i) => ({
  id, name: id, city: '', country_iso2: 'CN', start_date: '2008-01-0' + (i + 1), end_date: '2008-01-0' + (i + 1),
}));
const common = { comps, showAttemptRanks: true, isZh: false, reconLookup: null, femaleRecordLookup: new Map<string, string>() };
function row(id: string, best: number, event = '333mbo'): WcaResultRow {
  return { competition_id: id, round_type_id: 'f', event_id: event, format_id: '1',
    attempts: [best], best, average: 0, pos: 1 };
}

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
async function renderEvent(results: WcaResultRow[]) {
  await act(async () => root.render(createElement(ByEventView, {
    ...common, results, profile, eventId: results[0].event_id,
  })));
}
const ids = () => Array.from(host.querySelectorAll('tr.wp-row-anchorable'), el => el.id);
const click = (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());

it('exposes labeled metric controls and sorts by single, average and AoXR', async () => {
  await renderEvent([
    { ...row('A', 500, '333'), attempts: [500, 900, 900, 900, 900], average: 900, format_id: 'a' },
    { ...row('B', 600, '333'), attempts: [600, 700, 700, 700, 700], average: 700, format_id: 'a' },
  ]);
  const metrics = host.querySelectorAll<HTMLButtonElement>('.wp-metric-sort[aria-label^="Sort by "]');
  expect(metrics).toHaveLength(2);
  await act(async () => metrics[0].click());
  expect(ids()).toEqual(['r-A-333-f', 'r-B-333-f']);
  await act(async () => metrics[1].click());
  expect(ids()).toEqual(['r-B-333-f', 'r-A-333-f']);
  await click('button[title="Sort by AOXR"]');
  expect(ids()).toEqual(['r-B-333-f', 'r-A-333-f']);
  await click('button[title="Sort by AOXR"]');
  expect(ids()).toEqual(['r-A-333-f', 'r-B-333-f']);
});

it('sorts by combined placement, falling back to the individual round if missing', async () => {
  await renderEvent([{ ...row('A', 550, '333'), dual_round_pos: 5 }, { ...row('B', 600, '333'), pos: 2 }]);
  await click('button[title="Sort by placement"]');
  expect(ids()).toEqual(['r-B-333-f', 'r-A-333-f']);
  await click('button[title="Sort by placement"]');
  expect(ids()).toEqual(['r-A-333-f', 'r-B-333-f']);
});

it('sorts old 19/19 ahead of new 1/1 and always keeps DNF last', async () => {
  await renderEvent([row('A', 1_801_903_600), row('B', 980_010_000), row('C', -1)]);
  await click('button[title="Sort by single"]');
  expect(ids()).toEqual(['r-A-333mbo-f', 'r-B-333mbo-f', 'r-C-333mbo-f']);
  await click('button[title="Sort by single"]');
  expect(ids()).toEqual(['r-B-333mbo-f', 'r-A-333mbo-f', 'r-C-333mbo-f']);
  await click('button[title="Sort by attempt 1"]');
  expect(ids()).toEqual(['r-A-333mbo-f', 'r-B-333mbo-f', 'r-C-333mbo-f']);
});

it('uses the same score and time for PR flags and attempt ranks across both encodings', () => {
  const results = [row('A', 1_801_903_600), row('B', 980_010_000), row('C', 800_359_900)];
  const flags = computeProgress(results, comps);
  const ranks = computePrRank(results, comps);
  expect(results.map(r => flags.get(wcaResultRowKey(r))?.bestIsPb)).toEqual([true, false, true]);
  expect(results.map(r => ranks.get(wcaResultRowKey(r))?.singleRank)).toEqual([1, 2, 1]);
  expect(results.map(r => ranks.get(wcaResultRowKey(r))?.attemptRanks)).toEqual([[1], [2], [1]]);
});

it('uses WCA event order within each competition', async () => {
  const results = ['minx', '222', 'clock', '333'].map(e => row('A', 1000, e));
  await act(async () => root.render(createElement(ByCompList, { ...common, results, wcaId: profile.person.wca_id })));
  expect(ids()).toEqual(['r-A-333-f', 'r-A-222-f', 'r-A-clock-f', 'r-A-minx-f']);
});

it('retries rank trends for the current person and event after a request failure', async () => {
  history.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ rows: [] });
  await renderEvent([row('A', 500, '333')]);
  await click('.wp-subsubtab-btn:nth-of-type(2)');
  await click('[role=alert] button');
  expect(history.mock.calls).toEqual([['2020TEST01', '333'], ['2020TEST01', '333']]);
  expect(host.textContent).toContain('No yearly rank data');
  expect(host.querySelector('[role=alert]')).toBeNull();
});
