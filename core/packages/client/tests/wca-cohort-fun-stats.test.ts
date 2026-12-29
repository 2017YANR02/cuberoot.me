// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  availableEventsForFunStat,
  coerceFunStatEvent,
  computeMbldPodiumPoints,
  formatBestPodiumFinisher,
} from '@/app/[lang]/wca/fun-stats/_helpers';

const queryState = vi.hoisted(() => ({
  current: { cohort: '2024', event: '333mbf', type: 'average', country: null, page: null, size: null } as Record<string, string | null>,
  setQ: vi.fn(),
  onEventSelect: null as ((ev: string) => void) | null,
}));

vi.mock('nuqs', () => ({
  parseAsString: {},
  useQueryStates: () => [queryState.current, queryState.setQ],
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'en' } }),
}));
vi.mock('@/components/wca-stats/WcaStatsPageHeader', () => ({
  WcaStatsPageHeader: () => createElement('header'),
}));
vi.mock('@/components/wca-stats/Paginator', () => ({
  default: () => createElement('nav'),
}));
vi.mock('@/components/WcaEventSelector', () => ({
  default: ({ selectedEvent, onSelect }: { selectedEvent: string; onSelect: (v: string) => void }) => {
    queryState.onEventSelect = onSelect;
    return createElement('div', { 'data-selected-event': selectedEvent });
  },
}));
vi.mock('@/components/wca-stats/RegionCountrySelect', () => ({
  default: () => createElement('div'),
}));
vi.mock('@/components/wca-stats/useCountries', () => ({
  useCountries: () => [],
}));
vi.mock('@/components/wca-stats/WcaStatsTable', () => ({
  WcaStatsTable: ({ children }: { children?: ReactNode }) => createElement('table', {}, children),
  WcaStatsTableSection: ({ children }: { children?: ReactNode }) => createElement('div', {}, children),
}));
vi.mock('@/components/PersonLink', () => ({
  default: ({ name }: { name: string }) => createElement('span', {}, name),
}));
vi.mock('@/components/Flag', () => ({
  Flag: () => createElement('span'),
}));
vi.mock('@/components/ContentSkeleton', () => ({
  ContentSkeleton: () => createElement('div'),
}));
vi.mock('@/i18n/tr', () => ({
  tr: (text: { en: string }) => text.en,
}));

import CohortRanksPage from '@/app/[lang]/wca/cohort-ranks/page';

beforeEach(() => {
  queryState.current = { cohort: '2024', event: '333mbf', type: 'average', country: null, page: null, size: null };
  queryState.setQ.mockReset();
  queryState.onEventSelect = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fun-stats event coercion and 333mbf podium formatting', () => {
  it('excludes non-average events when fixed.type is average and coerces unsupported event to 333', () => {
    const avgStat = { eventMode: 'select' as const, fixed: { type: 'average' } };
    const avail = availableEventsForFunStat(avgStat);
    expect(avail.has('333mbf')).toBe(false);
    for (const event of ['444bf', '555bf']) {
      expect(avail.has(event)).toBe(true);
      expect(coerceFunStatEvent(avgStat, event, avail)).toBe(event);
    }
    expect(avail.has('333')).toBe(true);

    expect(coerceFunStatEvent(avgStat, '333mbf', avail)).toBe('333');
    expect(coerceFunStatEvent(avgStat, '333ft', avail)).toBe('333');
    expect(coerceFunStatEvent(avgStat, '333oh', avail)).toBe('333oh');

    const annualStat = { eventMode: 'select' as const, needsYear: true };
    const annualAvail = availableEventsForFunStat(annualStat, ['333', '222']);
    expect(coerceFunStatEvent(annualStat, '333ft', annualAvail)).toBe('');
    expect(coerceFunStatEvent(annualStat, '222', annualAvail)).toBe('222');
  });

  it('formats 333mbf best podium finishers via formatWcaResult and sums MBLD points cleanly', () => {
    // dd = 99 - pts. For 50/50 in 55:00 (3300s): dd = 49, ttttt = 03300, mm = 00 -> 490330000
    // For 42/44 (pts = 40) in 58:20 (3500s): dd = 59, ttttt = 03500, mm = 02 -> 590350002
    // For 36/38 (pts = 34) in 59:00 (3540s): dd = 65, ttttt = 03540, mm = 02 -> 650354002
    const v1 = 490330000;
    const v2 = 590350002;
    const v3 = 650354002;
    expect(formatBestPodiumFinisher(v1, '333mbf')).toBe('50/50 55:00');
    expect(formatBestPodiumFinisher(v2, '333mbf')).toBe('42/44 58:20');
    expect(formatBestPodiumFinisher(v3, '333mbf')).toBe('36/38 59:00');

    expect(computeMbldPodiumPoints([{ value: v1 }, { value: v2 }, { value: v3 }])).toEqual({
      sum: 124,
      count: 3,
    });
    expect(formatBestPodiumFinisher(2133, '333fm')).toBe('21.33');
    expect(formatBestPodiumFinisher(2100, '333fm')).toBe('21');
  });
});

describe.each(['333mbf', '333mbo'])('cohort-ranks %s average coercion', event => {
  it('coerces an unsupported average to single before fetching and updates query state', async () => {
    queryState.current.event = event;
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ rows: [], total: 0 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(CohortRanksPage));
      });
      expect(fetchMock).toHaveBeenCalled();
      const firstUrl = String(fetchMock.mock.calls[0][0]);
      expect(firstUrl).toContain('event=' + event);
      expect(firstUrl).toContain('type=single');
      expect(firstUrl).not.toContain('type=average');

      const typeSelect = host.querySelector<HTMLSelectElement>('select[aria-label="Type"]');
      expect(typeSelect?.value).toBe('single');
      expect(queryState.setQ).toHaveBeenCalledWith({ type: 'single' });

      expect(typeSelect?.querySelector('option[value=average]')).toBeNull();
      queryState.setQ.mockClear();
      await act(async () => {
        queryState.onEventSelect?.(event);
      });
      expect(queryState.setQ).toHaveBeenCalledWith({ event, page: null, type: 'single' });
    } finally {
      await act(async () => root.unmount());
      host.remove();
    }
  });
});

it('cancels pending cohort requests on each filter change and on unmount', async () => {
  const signals: AbortSignal[] = [];
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    signals.push(init.signal!);
    return new Promise<Response>((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
    });
  });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    for (const patch of [{ event: '333' }, { cohort: '2022' }, { event: '444' }, { country: 'China' }]) {
      Object.assign(queryState.current, patch);
      const previous = signals.at(-1);
      await act(async () => root.render(createElement(CohortRanksPage)));
      if (previous) expect(previous.aborted).toBe(true);
      expect(signals.at(-1)?.aborted).toBe(false);
      expect(host.querySelector('[role="alert"]')).toBeNull();
    }
    expect(signals).toHaveLength(4);
  } finally {
    await act(async () => root.unmount());
  }
  expect(signals.at(-1)?.aborted).toBe(true);
});
