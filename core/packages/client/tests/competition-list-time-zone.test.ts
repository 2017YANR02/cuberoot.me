// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CompetitionList, type Competition } from '@/components/competitions/CompetitionList';
import { applyDisplayTimeZone } from '@/lib/display-time-zone';

vi.mock('@/lib/comp-wcif', () => ({
  fetchCubingZh: async () => ({ withdrawDeadline: null, reopenAt: '2026-12-12 20:00:00' }),
}));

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
