import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  fetchAllPastCompsJson: vi.fn(),
}));

vi.mock('@cuberoot/shared/wca-competition-data', () => ({
  fetchAllPastCompsJson: mocks.fetchAllPastCompsJson,
}));

import {
  computeDayMatches,
  fetchPastComps,
  fetchRecordsSummary,
  resetCalendarDataCache,
  type PastComp,
} from '@/app/[lang]/wca/comp/_components/use_calendar_data';
import { filterValidGeoComps } from '@/app/[lang]/wca/comp/stats/_geo';
import type { Comp } from '@/lib/comp-search';

beforeEach(() => {
  resetCalendarDataCache();
  mocks.fetchAllPastCompsJson.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('OnThisDay computeDayMatches and calendar cache recovery', () => {
  it('computes yearsAgo relative to actual today (never negative), marks isToday only for actual today, and handles cross-year comps', () => {
    const past: PastComp[] = [
      { id: 'Comp2015', name: 'Comp 2015', city: 'Beijing', country: 'CN', start_date: '2015-06-15', end_date: '2015-06-15', events: ['333'] },
      { id: 'Comp2024', name: 'Comp 2024', city: 'Shanghai', country: 'CN', start_date: '2024-06-15', end_date: '2024-06-16', events: ['333'] },
      { id: 'Comp2026', name: 'Comp 2026', city: 'Tokyo', country: 'JP', start_date: '2026-06-15', end_date: '2026-06-15', events: ['333'] },
      { id: 'Future2027', name: 'Future 2027', city: 'Seoul', country: 'KR', start_date: '2027-06-15', end_date: '2027-06-15', events: ['333'] },
      { id: 'NewYearCross', name: 'New Year Cross', city: 'Sydney', country: 'AU', start_date: '2025-12-30', end_date: '2026-01-02', events: ['333'] },
    ];
    const records = { Comp2024: 'WR' };
    const today = new Date(2026, 5, 15); // 2026-06-15

    // Browsing June 15 in year 2015 must still measure yearsAgo against today (2026) and never mark isToday=true!
    const fromPastYear = computeDayMatches(past, records, new Date(2015, 5, 15), today);
    expect(fromPastYear.map(m => ({ id: m.comp.id, yearsAgo: m.yearsAgo, isToday: m.isToday, tier: m.recordTier }))).toEqual([
      { id: 'Comp2026', yearsAgo: 0, isToday: false, tier: null },
      { id: 'Comp2024', yearsAgo: 2, isToday: false, tier: 'WR' },
      { id: 'Comp2015', yearsAgo: 11, isToday: false, tier: null },
    ]);
    expect(fromPastYear.every(m => m.yearsAgo >= 0)).toBe(true);

    // Selecting actual today marks only today's occurrence as isToday=true.
    const onActualToday = computeDayMatches(past, records, new Date(2026, 5, 15), today);
    expect(onActualToday.find(m => m.comp.id === 'Comp2026')?.isToday).toBe(true);
    expect(onActualToday.find(m => m.comp.id === 'Comp2024')?.isToday).toBe(false);

    // Cross-year competition: Dec 31 belongs to 2025 (1 year ago from 2026), Jan 1 belongs to 2026 (0 years ago).
    const dec31 = computeDayMatches(past, records, new Date(2026, 11, 31), today);
    expect(dec31).toHaveLength(1);
    expect(dec31[0]).toMatchObject({ occurrenceYear: 2025, yearsAgo: 1, isToday: false });

    const jan1 = computeDayMatches(past, records, new Date(2026, 0, 1), today);
    expect(jan1).toHaveLength(1);
    expect(jan1[0]).toMatchObject({ occurrenceYear: 2026, yearsAgo: 0, isToday: false });
  });

  it('clears cached promises on failure so subsequent calls recover cleanly', async () => {
    mocks.fetchAllPastCompsJson
      .mockRejectedValueOnce(new Error('network blip'))
      .mockResolvedValueOnce([{ id: 'OkComp', name: 'Ok', city: 'A', country: 'CN', start_date: '2025-01-01', end_date: '2025-01-01', events: [] }]);

    await expect(fetchPastComps()).rejects.toThrow('network blip');
    const recovered = await fetchPastComps();
    expect(recovered).toHaveLength(1);
    expect(recovered[0].id).toBe('OkComp');

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('fail', { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ OkComp: 'NR' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchRecordsSummary()).rejects.toThrow('HTTP 503');
    await expect(fetchRecordsSummary()).resolves.toEqual({ OkComp: 'NR' });
  });
});

describe('comp/stats geo coordinate filtering', () => {
  it('excludes missing, non-finite, and (0, 0) Null Island sentinel coordinates', () => {
    const sample: Comp[] = [
      { id: 'null-island', name: 'Null', city: 'X', country: 'XX', start_date: '2025-01-01', end_date: '2025-01-01', events: [], latitude_degrees: 0, longitude_degrees: 0 },
      { id: 'missing', name: 'Missing', city: 'X', country: 'XX', start_date: '2025-01-01', end_date: '2025-01-01', events: [] },
      { id: 'nan-coord', name: 'NaN', city: 'X', country: 'XX', start_date: '2025-01-01', end_date: '2025-01-01', events: [], latitude_degrees: Number.NaN, longitude_degrees: 10 },
      { id: 'equator', name: 'Quito', city: 'Quito', country: 'EC', start_date: '2025-01-01', end_date: '2025-01-01', events: [], latitude_degrees: 0, longitude_degrees: -78.47 },
      { id: 'prime-meridian', name: 'Greenwich', city: 'London', country: 'GB', start_date: '2025-01-01', end_date: '2025-01-01', events: [], latitude_degrees: 51.48, longitude_degrees: 0 },
    ];
    expect(filterValidGeoComps(sample).map(c => c.id)).toEqual(['equator', 'prime-meridian']);
  });
});
