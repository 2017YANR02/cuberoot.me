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
