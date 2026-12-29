import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { correctedCompetitionResults, computeCompRecords } from '@/app/[lang]/wca/comp/[slug]/record-news';
import { computePodiumGroups, type LiveResult, type PodiumSnapshot } from '@/lib/competition-podium';
import { describe, expect, it, vi } from 'vitest';
import {
  buildDualRows,
  classifyPr,
  computeOverallAdvancers,
  computePlaces,
  computePsychTieRanks,
  rankPsychEntries,
  computeRoundPlaceForCompetitor,
  isAvgRankedFormat,
  makeEffRank,
  rankComparator,
  resolveEffectiveRoundValues,
  resolveResultsTableRow,
  safeDecodeURIComponent,
  shouldShowRoundAverage,
  type CompRankResult,
  type CompRankUser,
} from '@/app/[lang]/wca/comp/[slug]/comp-ranking';
import { personRoundChangeKey, type ResultChange } from '@/lib/result-watch-api';

vi.mock('@/components/LangToggle', () => ({ default: () => null }));

function res(overrides: Partial<CompRankResult> & { n: number }): CompRankResult {
  return {
    e: '333',
    r: '1',
    f: 'a',
    b: 0,
    a: 0,
    v: [0, 0, 0, 0, 0],
    ...overrides,
  };
}

function approvedChange(partial: Partial<ResultChange>): ResultChange {
  return {
    id: 1,
    wcaId: '2020TEST01',
    personName: 'Test Cuber',
    personIso2: 'CN',
    resultId: 100,
    competitionId: 'TestComp2026',
    compName: 'Test Comp 2026',
    compStartDate: '2026-06-01',
    compIso2: 'CN',
    eventId: '333',
    roundTypeId: '1',
    changeType: 'modified',
    fields: [],
    before: null,
    after: null,
    detectedAt: '2026-06-01T00:00:00Z',
    note: null,
    effectiveAt: '2026-06-01T01:00:00Z',
    source: 'auto',
    createdBy: null,
    editedAt: null,
    status: 'approved',
    ...partial,
  };
}

describe('comp-ranking single source of truth', () => {
  it('ranks 333bf (format 5/3) and 444bf (format 3) by single while keeping average column visible', () => {
    expect(isAvgRankedFormat('5')).toBe(false);
    expect(isAvgRankedFormat('3')).toBe(false);
    expect(isAvgRankedFormat('a')).toBe(true);
    expect(isAvgRankedFormat('m')).toBe(true);

    expect(shouldShowRoundAverage('333bf', '5')).toBe(true);
    expect(shouldShowRoundAverage('333bf', '3')).toBe(true);
    expect(shouldShowRoundAverage('444bf', '3')).toBe(true);
    expect(shouldShowRoundAverage('333mbf', '3')).toBe(true);
    expect(shouldShowRoundAverage('333mbf', '2')).toBe(false);

    // Competitor 1 has faster single (15.00) with DNF mean; competitor 2 has slower single (20.00) with valid 22.00 mean.
    // Per WCA Reg 9f6/9f8, best-of-3 / best-of-5 BLD rounds MUST rank by single -> competitor 1 is 1st!
    const round: CompRankResult[] = [
      res({ n: 2, e: '333bf', r: 'f', f: '5', b: 2000, a: 2200, v: [2000, 2200, 2400, 2200, 2200] }),
      res({ n: 1, e: '333bf', r: 'f', f: '5', b: 1500, a: -1, v: [1500, -1, -1, 1600, -1] }),
    ];
    const users: Record<string, CompRankUser> = {
      '1': { number: 1, wcaid: '2020FAST01' },
      '2': { number: 2, wcaid: '2020MEAN01' },
    };

    const byAvg = isAvgRankedFormat('5');
    const sorted = round.slice().sort(rankComparator(byAvg));
    expect(sorted.map(r => r.n)).toEqual([1, 2]);
    expect(computePlaces(sorted, byAvg)).toEqual([1, 2]);
    expect(computeRoundPlaceForCompetitor(round, 1, '5', users)).toBe(1);
    expect(computeRoundPlaceForCompetitor(round, 2, '5', users)).toBe(2);
  });

  it('applies approved changeMap corrections to effective values and modal places while ignoring pending changes', () => {
    const users: Record<string, CompRankUser> = {
      '1': { number: 1, wcaid: '2020ALIC01' },
      '2': { number: 2, wcaid: '2020BOBB01' },
    };
    const r1 = res({ n: 1, e: '333', r: 'f', f: 'a', b: 900, a: 1000, v: [900, 1000, 1000, 1000, 1100] });
    const r2 = res({ n: 2, e: '333', r: 'f', f: 'a', b: 850, a: 950, v: [850, 950, 950, 950, 1050] });
    const changeMap = new Map<string, ResultChange[]>([
      [
        personRoundChangeKey('2020ALIC01', '333', 'f'),
        [
          approvedChange({
            id: 1,
            wcaId: '2020ALIC01',
            roundTypeId: 'f',
            fields: [
              { field: 'average', old: 1000, new: 900 },
              { field: 'best', old: 900, new: 800 },
            ],
          }),
          approvedChange({
            id: 3,
            wcaId: '2020ALIC01',
            roundTypeId: 'f',
            status: 'pending',
            fields: [{ field: 'average', old: 900, new: 500 }],
          }),
        ],
      ],
    ]);

    const resolved = resolveEffectiveRoundValues(r1, '2020ALIC01', changeMap);
    expect(resolved.best).toBe(800);
    expect(resolved.average).toBe(900); // pending 500 ignored

    // After correction, Alice (9.00 avg) overtakes Bob (9.50 avg) to 1st place.
    expect(computeRoundPlaceForCompetitor([r1, r2], 1, 'a', users, changeMap)).toBe(1);
    expect(computeRoundPlaceForCompetitor([r1, r2], 2, 'a', users, changeMap)).toBe(2);
  });

  it('shows pending videos without applying pending scores and recalculates PR after approval', () => {
    const row = { ...res({ n: 1, b: 700, a: 950 }), pS: 1, pA: 3 };
    const ranks = { world_rank: 20, continental_rank: 5, national_rank: 2 };
    const pb = { '333': { single: { best: 750, ...ranks }, average: { best: 900, ...ranks } } };
    const pendingVideo = 'https://youtu.be/abcdefghijk';
    const changes = [
      approvedChange({ fields: [{ field: 'best', old: 700, new: 800 }] }),
      approvedChange({ status: 'pending', fields: [
        { field: 'best', old: 800, new: 600 },
        { field: 'attempt_videos', old: [], new: [pendingVideo] },
      ] }),
    ];
    expect(resolveResultsTableRow(row, pb, changes)).toMatchObject({
      best: 800, singleRank: null, averageRank: 3, pendingVideos: [pendingVideo], chain: [changes[0]],
    });
    changes.push(approvedChange({ fields: [{ field: 'average', old: 950, new: 880 }] }));
    expect(resolveResultsTableRow(row, pb, changes).averageRank).toBe(1);
  });

  it('applies changeMap inside buildDualRows so corrected round wins and dual places update', () => {
    const users: Record<string, CompRankUser> = {
      '1': { number: 1, wcaid: '2020ALIC01' },
      '2': { number: 2, wcaid: '2020BOBB01' },
    };
    const r1 = [
      res({ n: 1, e: '333', r: '1', f: 'a', b: 950, a: 1050, v: [950, 1050, 1050, 1050, 1150] }),
      res({ n: 2, e: '333', r: '1', f: 'a', b: 900, a: 960, v: [900, 960, 960, 960, 1000] }),
    ];
    const r2 = [
      res({ n: 1, e: '333', r: '2', f: 'a', b: 940, a: 1020, v: [940, 1020, 1020, 1020, 1100] }),
    ];
    const changeMap = new Map<string, ResultChange[]>([
      [
        personRoundChangeKey('2020ALIC01', '333', '2'),
        [approvedChange({
          id: 10,
          wcaId: '2020ALIC01',
          roundTypeId: '2',
          fields: [{ field: 'average', old: 1020, new: 910 }],
        })],
      ],
    ]);
    const eff = makeEffRank(users, changeMap);
    const dual = buildDualRows(r1, r2, true, eff);
    expect(dual.map(row => ({ n: row.n, place: row.place, betterRound: row.betterRound }))).toEqual([
      { n: 1, place: 1, betterRound: 2 },
      { n: 2, place: 2, betterRound: 1 },
    ]);
  });

  it('computes overall round advancers consistently regardless of subgroup filters (including cutoff ties)', () => {
    const allSorted = [
      res({ n: 1, b: 800, a: 900 }),
      res({ n: 2, b: 850, a: 950 }),
      res({ n: 3, b: 850, a: 950 }),
      res({ n: 4, b: 900, a: 1000 }),
    ];
    // Top 2 with tie at 2nd/3rd -> all three advance!
    const advancers = computeOverallAdvancers(allSorted, 'a', new Set(), false, 2);
    expect([...advancers].sort()).toEqual([1, 2, 3]);

    // When next round entrants exist, those entrants define advancers.
    const fromNext = computeOverallAdvancers(allSorted, 'a', new Set([1, 4]), false, 2);
    expect([...fromNext].sort()).toEqual([1, 4]);
  });

  it('pairs the sorted roster with tie ranks without mutating registration order', () => {
    const entries = [{ n: 1 }, { n: 2, average: 810, single: 600 },
      { n: 3, average: 800, single: 700 }, { n: 4, average: 800, single: 700 }];
    const { psychRows, rankByN } = rankPsychEntries(entries, false);
    expect(psychRows.map(row => [row.n, rankByN.get(row.n)])).toEqual([[3, 1], [4, 1], [2, 3], [1, 4]]);
    expect(rankPsychEntries(entries, true).psychRows.map(row => row.n)).toEqual([2, 3, 4, 1]);
    expect(entries.map(row => row.n)).toEqual([1, 2, 3, 4]);
  });

  it('assigns true competition tie ranks to tied PBs and no-PB newcomers in psych sheet', () => {
    const ranks = computePsychTieRanks(
      [
        { n: 10, average: 800, single: 700 },
        { n: 11, average: 900, single: 750 },
        { n: 12, average: 900, single: 750 },
        { n: 13, average: 950, single: 800 },
        { n: 14 }, // newcomer without PB
        { n: 15 }, // newcomer without PB
      ],
      false,
    );
    expect(ranks.get(10)).toBe(1);
    expect(ranks.get(11)).toBe(2);
    expect(ranks.get(12)).toBe(2);
    expect(ranks.get(13)).toBe(4);
    expect(ranks.get(14)).toBe(5);
    expect(ranks.get(15)).toBe(5);
  });

  it('safely decodes valid URL segments and never throws URIError on malformed percent sequences', () => {
    expect(safeDecodeURIComponent('WCA%20Open%202026')).toBe('WCA Open 2026');
    expect(safeDecodeURIComponent('bad%E0%A4%Aslug')).toBe('bad%E0%A4%Aslug');
    expect(safeDecodeURIComponent('%')).toBe('%');
  });
});

it('keeps tied best singles together at an average cutoff even with different invalid averages', () => {
  const rows = [res({ n: 1, a: -1, b: 800, v: [800, -1, -1] }), res({ n: 2, a: 0, b: 800, v: [800] }),
    res({ n: 3, a: -2, b: -2, v: [-2] }), res({ n: 4, a: -1, b: -1, v: [-1] })];
  expect(computePlaces(rows, true)).toEqual([1, 1, 3, 3]);
  expect(computeOverallAdvancers(rows, 'a', new Set(), false, 1)).toEqual(new Set([1, 2]));
});

function finalSnapshot(scores: number[], dual = false): PodiumSnapshot {
  const round = (i: string) => ({ i, e: '333bf', f: '3', co: 0, tl: 0, n: 0, s: 1, rn: 1, tt: 3, name: i });
  const rows = scores.map((b, index): LiveResult => ({
    i: index, c: 1, n: index + 1, e: '333bf', r: 'f', f: '3', b, a: -1, v: [b, -1, -1], sr: '', ar: '',
  }));
  return {
    slug: 'TestComp2026',
    events: [{ i: '333bf', name: 'Blind', dual, rs: dual ? [round('1'), round('f')] : [round('f')] }],
    users: { '1': { number: 1, name: 'Test', wcaid: '2020TEST01', region: 'CN' } },
    resultsByRound: { '333bf:f': rows, '333bf:1': [{ ...rows[0], r: '1', b: 500, v: [500] }] },
  };
}

describe('competition podium eligibility', () => {
  it.each([[], [710], [710, 820], [710, 820, 930, 930]].map(scores => ({ scores })))('keeps valid singles $scores including ties and drops all failures', ({ scores }) => {
    const data = finalSnapshot([...scores, -1, -2, 0, -1]);
    expect(computePodiumGroups(data, 2026, undefined).flatMap(g => g.rows.map(r => r.b))).toEqual(scores);
  });

  it('takes the better valid round after approval, without counting a pending edit', () => {
    const data = finalSnapshot([710, 820], true);
    const changes = new Map<string, ResultChange[]>(['1', 'f'].map(r =>
      [personRoundChangeKey('2020TEST01', '333bf', r), [approvedChange({
        status: r === '1' ? 'approved' : 'pending', fields: [{ field: 'best', old: 500, new: -1 }],
      })]]));
    expect(computePodiumGroups(data, 2026, undefined, changes)[0].rows.map(r => r.r)).toEqual(['f', 'f']);
    data.events[0].dual = false;
    changes.get(personRoundChangeKey('2020TEST01', '333bf', 'f'))![0].status = 'approved';
    expect(computePodiumGroups(data, 2026, undefined, changes)[0].rows.map(r => r.n)).toEqual([2]);
  });
});

describe('effective scores for competitor dialogs, attempt columns and records', () => {
  it('renders corrected places, attempts, PRs and the same averages in the competitor dialog and Ao2R', async () => {
    const { CuberModal } = await import('@/app/[lang]/wca/comp/[slug]/CompDetailPage');
    const data = finalSnapshot([710, 820], true);
    data.events[0].dual = false;
    const final = data.resultsByRound['333bf:f'][0];
    Object.assign(final, { a: 740, v: [710, 740, 770], pS: 1, pA: 1 });
    Object.assign(data.resultsByRound['333bf:1'][0], { b: 905, a: 1000, v: [905, 1000, 1095] });
    const changes = new Map([[personRoundChangeKey('2020TEST01', '333bf', 'f'), [
      approvedChange({ eventId: '333bf', roundTypeId: 'f', fields: [
        { field: 'best', old: 710, new: 870 },
        { field: 'average', old: 740, new: 880 },
        { field: 'attempts', old: final.v, new: [870, 880, 890] },
      ] }),
    ]]]);
    const ranks = { world_rank: 20, continental_rank: 5, national_rank: 2 };
    const html = renderToStaticMarkup(createElement(CuberModal, {
      data: { ...data, ...correctedCompetitionResults(data, changes), compId: 1, name: 'Test', type: 'wca', fetchedAt: 0 },
      number: 1, changeMap: changes, isZh: false,
      pbMap: { '2020TEST01': { '333bf': { single: { best: 800, ...ranks }, average: { best: 900, ...ranks } } } },
      onClose() {}, onSelectRound() {},
    }));
    const rows = Array.from(html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g), m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    expect(rows.find(row => row.includes('8.70'))).toContain('2 8.70 8.80 PR 8.70 8.80 8.90');
    expect(rows).toContain('Ao2R 9.40');
  });

  it.each([-1, 870])('discards obsolete ranks and uses approved attempts when the best becomes %s', best => {
    const data = finalSnapshot([710, 820]);
    const original = data.resultsByRound['333bf:f'][0];
    Object.assign(original, { pS: 1, sr: 'WR' });
    const changes = new Map([[personRoundChangeKey('2020TEST01', '333bf', 'f'), [
      approvedChange({ fields: [
        { field: 'best', old: 710, new: best },
        { field: 'attempts', old: [710, -1, -1], new: [best, -1, -1] },
        { field: 'regional_single_record', old: 'WR', new: best < 0 ? null : 'NR' },
      ] }),
      approvedChange({ status: 'pending', fields: [{ field: 'best', old: best, new: 590 }] }),
    ]]]);
    const corrected = { ...data, ...correctedCompetitionResults(data, changes) };
    const row = corrected.resultsByRound['333bf:f'][0];
    expect(row.v[0]).toBe(best);
    expect(classifyPr(row, null).singleRank).toBeNull();
    const records = computeCompRecords(corrected).flatMap(g => g.rows);
    if (best < 0) expect(records).toEqual([]);
    else expect(records).toMatchObject([{ tag: 'NR', value: best, res: { v: [best, -1, -1] } }]);
    expect(original).toMatchObject({ b: 710, pS: 1, sr: 'WR', v: [710, -1, -1] });
  });

  it('sorts newcomer WR alongside female WR before continental and national records', () => {
    const data = finalSnapshot([710, 820, 920, 970, 1100]);
    const rows = data.resultsByRound['333bf:f'];
    ['WR', 'AsR', 'NR', 'NWR', 'FWR'].forEach((tag, i) => { rows[i].sr = tag; });
    expect(computeCompRecords(data)[0].rows.map(row => row.tag)).toEqual(['WR', 'NWR', 'FWR', 'AsR', 'NR']);
  });
});
