// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CompetitionList, type Competition } from '@/components/competitions/CompetitionList';
import { applyDisplayTimeZone } from '@/lib/display-time-zone';
import { fetchCubingRegistrations } from '@/lib/comp-registration';
import { fetchCubingZh, fetchCompWcif } from '@/lib/comp-wcif';

vi.mock('@/lib/comp-registration', () => ({
  fetchCubingRegistrations: vi.fn(async () => ({})),
}));
vi.mock('@/lib/comp-wcif', () => ({
  fetchCubingZh: vi.fn(async () => ({ withdrawDeadline: null, reopenAt: '2026-12-12 20:00:00' })),
  fetchCompWcif: vi.fn(async () => ({ rounds: {}, meta: {} })),
}));

const example = (id: string, date = '2026-12-19'): Competition => ({
  id, name: id, country: 'CN', city: 'Hangzhou', events: ['3'], rounds: { '3': 1 },
  start_date: date, end_date: date, competitor_limit: 100, top_cubers: [],
});

it('sorts by displayed deadlines, falls back only for missing rows and skips past competitions', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-11T12:00:00Z'));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  vi.mocked(fetchCubingRegistrations).mockResolvedValueOnce({
    Later: { registrationStartTime: null, registrationEndTime: null, cancellationEndTime: null, registrationReopenTime: null },
    Earlier: { registrationStartTime: null, registrationEndTime: null, cancellationEndTime: '2026-12-12T02:00:00.000Z', registrationReopenTime: '2026-12-13T20:00:00+08:00' },
  });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    applyDisplayTimeZone('Asia/Shanghai');
    await act(async () => root.render(createElement(CompetitionList, {
      comps: [
        { ...example('Later'), registration_close: '2026-12-12T14:00:00Z' },
        { ...example('Earlier'), registration_close: '2026-12-15T02:00:00Z' },
        example('Missing'), example('Ended', '2026-12-10'),
      ],
      isZh: true, pageRef: { current: null }, eventMetric: 'rounds', compMetric: 'ratio',
      pastMeta: null, followedIds: new Set<string>(), listSort: { col: 'reg', dir: 'asc' },
      cancelledCutoffIso: '', onSelect: () => {},
    })));
    expect(fetchCubingRegistrations).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchCubingZh).mock.calls.map(([id]) => id)).toEqual(['Missing']);
    const cells = [...host.querySelectorAll<HTMLElement>('.cl-reg-cell')];
    expect(cells.map(c => c.querySelector('.cl-reg-when')?.textContent)).toEqual(['12-12 10:00', '12-12 20:00', '12-12 22:00', undefined]);
    expect(cells[0].title).toContain('2026-12-13 20:00');
  } finally {
    await act(async () => root.unmount());
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

it('does not render or fetch a negative slice of a list entirely below the viewport', async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, window.innerHeight + 440, 800, 4400));
  try {
    await act(async () => root.render(createElement(CompetitionList, {
      comps: Array.from({ length: 100 }, (_, i) => ({ ...example('Row' + i), rounds: undefined })),
      isZh: true, pageRef: { current: null }, eventMetric: 'rounds', compMetric: 'ratio',
      pastMeta: null, followedIds: new Set<string>(), listSort: null,
      todayForComp: () => '2026-12-10', cancelledCutoffIso: '', onSelect: () => {},
    })));
    expect(host.querySelectorAll('.comp-list-row')).toHaveLength(0);
    expect(fetchCubingRegistrations).not.toHaveBeenCalled();
    expect(fetchCubingZh).not.toHaveBeenCalled();
    expect(fetchCompWcif).not.toHaveBeenCalled();
  } finally {
    rect.mockRestore();
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('measures against the parent scroller after mount and recovers from a batch outage', async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.mocked(fetchCubingRegistrations).mockRejectedValueOnce(new Error('offline'));
  const host = document.createElement('div');
  const root = createRoot(host);
  const viewportRef = { current: null as HTMLDivElement | null };
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, window.innerHeight + 440, 800, 4400));
  try {
    await act(async () => root.render(createElement('div', { ref: viewportRef }, createElement(CompetitionList, {
      comps: [example('Upcoming')], viewportRef, isZh: true, pageRef: { current: null },
      eventMetric: 'rounds', compMetric: 'ratio', pastMeta: null, followedIds: new Set<string>(), listSort: null,
      todayForComp: () => '2026-12-10', cancelledCutoffIso: '', onSelect: () => {},
    }))));
    expect(host.querySelectorAll('.comp-list-row')).toHaveLength(1);
    expect(fetchCubingRegistrations).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchCubingZh).mock.calls.map(([id]) => id)).toEqual(['Upcoming']);
  } finally {
    rect.mockRestore();
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('updates registration cells and hover times when the display zone changes', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-11T12:00:00Z'));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const comp: Competition = {
    id: 'HangzhouWinter2026', name: 'Hangzhou Winter 2026', country: 'CN', city: 'Hangzhou',
    start_date: '2026-12-19', end_date: '2026-12-19', events: ['3'], rounds: { '3': 1 },
    competitor_limit: 100, top_cubers: [], registration_close: '2026-12-12T11:30:00Z',
  };
  try {
    applyDisplayTimeZone('Asia/Shanghai');
    await act(async () => root.render(createElement(CompetitionList, {
      comps: [comp], isZh: true, pageRef: { current: null }, eventMetric: 'rounds',
      compMetric: 'ratio', pastMeta: null, followedIds: new Set<string>(), listSort: null,
      cancelledCutoffIso: '', onSelect: () => {},
    })));
    const cell = host.querySelector<HTMLElement>('.cl-reg-cell')!;
    expect(cell.querySelector('.cl-reg-when')?.textContent).toBe('12-12 19:30');
    expect(cell.title).toContain('2026-12-12 19:30');
    expect(cell.title).toContain('2026-12-12 20:00');

    await act(async () => applyDisplayTimeZone('America/Los_Angeles'));
    expect(cell.querySelector('.cl-reg-when')?.textContent).toBe('12-12 03:30');
    expect(cell.title).toContain('2026-12-12 03:30');
    expect(cell.title).toContain('2026-12-12 04:00');
  } finally {
    await act(async () => root.unmount());
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

it('labels planned rounds after the end date and replaces them with actual rounds and attendance', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const comp: Competition = {
    id: 'Example2026', name: 'Example 2026', country: 'US', city: 'Example',
    start_date: '2026-12-06', end_date: '2026-12-06', events: ['3', '4'],
    competitor_limit: 180, top_cubers: [],
  };
  const render = async (fields: Partial<Competition>) => act(async () => root.render(createElement(CompetitionList, {
    comps: [{ ...comp, ...fields }], isZh: true, pageRef: { current: null }, eventMetric: 'rounds',
    compMetric: 'ratio', ratioAsPie: true, pastMeta: null, followedIds: new Set<string>(), listSort: null,
    todayForComp: () => '2026-12-10', eventColumns: ['333', '444'], cancelledCutoffIso: '', onSelect: () => {},
  })));
  try {
    await render({});
    expect(host.querySelector('.cl-fill-pie')?.classList.contains('is-unknown')).toBe(true);
    await render({ planned_rounds: { '3': 3 }, registered: 180 });
    expect(host.querySelector('.cl-reg-word')?.textContent).toMatch(/计划轮次|planned/i);
    expect(host.querySelector('.cl-event-cell')?.textContent).toBe('3');
    expect(host.querySelectorAll('.cl-event-cell')[1]?.textContent).not.toBe('0');
    await render({ rounds: { '3': 2 }, registered: 180, competitors: 90 });
    expect(host.querySelector('.cl-reg-word')?.textContent).not.toMatch(/计划轮次|planned/i);
    expect(host.querySelector('.cl-event-cell')?.textContent).toBe('2');
    expect(host.querySelector<HTMLElement>('.cl-fill-pie')?.style.getPropertyValue('--cl-fill-percent')).toBe('50%');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
