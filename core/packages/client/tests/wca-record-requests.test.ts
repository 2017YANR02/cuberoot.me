// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';
import RecordsView from '@/components/wca-records/RecordsView';

const state = vi.hoisted(() => ({
  query: { show: 'history', metric: 'single', region: 'world', team: '' },
  teams: { ready: true, teams: [], assignments: [{ wcaId: '2009ZEMD01', teamId: 12 }] },
  teachers: vi.fn(async () => []),
  institutions: vi.fn(async () => ({ assignments: [], institutions: [] })),
}));
vi.mock('nuqs', () => ({ useQueryStates: () => [state.query, vi.fn()], parseAsString: {} }));
vi.mock('@/lib/wca-teachers-api', () => ({ listWcaTeachers: state.teachers }));
vi.mock('@/lib/wca-institutions-api', () => ({ listWcaInstitutions: state.institutions }));
vi.mock('@/hooks/useWcaTeams', () => ({ useWcaTeams: () => state.teams }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => {} }));
vi.mock('@/components/wca-stats/WcaStatView', () => ({ WcaStatView: () => 'aggregate' }));
vi.mock('@/components/AppLink', () => ({ default: 'a' }));
vi.mock('@/components/CompCell/CompCell', () => ({ CompCell: () => 'Competition' }));
vi.mock('@/components/PersonLink', () => ({ default: () => 'Example' }));
vi.mock('@/components/WcaTeacherCell', async importOriginal => ({
  ...await importOriginal<typeof import('@/components/WcaTeacherCell')>(),
  WcaTeacherCell: () => null,
}));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/WcaGenderSelect', () => ({ WcaGenderSelect: () => null }));
vi.mock('@/components/wca-stats/WcaTeamFilterSelect', () => ({ WcaTeamFilterSelect: () => null }));
vi.mock('@/components/RegionPicker', () => ({ RegionPicker: () => null }));
vi.mock('@/components/LiquidGlassChips', () => ({ default: () => null }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));

beforeEach(() => {
  vi.clearAllMocks();
  state.query = { show: 'history', metric: 'single', region: 'world', team: '' };
});

const record = {
  p: '2009ZEMD01', pn: 'Example', e: '333', t: 's', pc: 'AU', v: 400, l: 'WR',
  c: 'Example2026', cn: 'Competition', d: '2026-01-02', a: null,
};

it('does not load raw history or teacher/institution data under the world aggregate panel', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const fetch = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('manifest')
    ? { countries: [] } : { rows: [record] } }));
  vi.stubGlobal('fetch', fetch);
  const container = document.createElement('div');
  const root = createRoot(container);
  const render = () => act(async () => root.render(createElement(RecordsView)));
  try {
    await render();
    expect(container.textContent).toContain('aggregate');
    expect(state.teachers).not.toHaveBeenCalled();
    expect(state.institutions).not.toHaveBeenCalled();
    state.query.region = 'au';
    await render();
    expect(container.querySelector('tbody tr')).not.toBeNull();
    expect(state.teachers).toHaveBeenCalledTimes(1);
    expect(state.institutions).toHaveBeenCalledTimes(1);
    state.query.region = 'world';
    await render();
    expect(container.textContent).toContain('aggregate');
    expect(fetch.mock.calls.some(([url]) => url.includes('/history/world.json'))).toBe(false);
    expect(state.teachers).toHaveBeenCalledTimes(1);
    expect(state.institutions).toHaveBeenCalledTimes(1);
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(['history', 'mixed'])('keeps the original serial per event and metric for a team in %s', async show => {
  state.query = { show, region: 'world', metric: 'both', team: '12' };
  const other = { ...record, p: '2010TEST01' };
  const rows = [record, { ...record, t: 'a' }, other, { ...other, e: '222' }, { ...other, t: 'a' }, other];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ rows, countries: [] }) }));
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(RecordsView)));
    expect(Array.from(host.querySelectorAll('.wca-record-rank'), node => node.textContent)).toEqual(['#3', '#2']);
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(['history', 'mixed'])('loads teachers and institutions for the first 100 visible rows in %s, then expands on demand', async show => {
  state.query = { show, region: 'world', metric: 'both', team: '' };
  const rows = Array.from({ length: 402 }, (_, i) => ({
    ...record, e: i % 2 ? '333' : '222', p: `${2000 + Math.floor(i / 90)}TEST${String(i % 90 + 1).padStart(2, '0')}`,
  }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ rows, countries: [] }) }));
  const host = document.createElement('div');
  const root = createRoot(host);
  const visible = () => host.querySelectorAll('tbody tr').length;
  const requested = (calls: unknown[][]) => new Set(calls.flatMap(([batch]) => batch as string[]));
  try {
    await act(async () => root.render(createElement(RecordsView)));
    expect(visible()).toBe(100);
    for (const request of [state.teachers, state.institutions]) {
      expect(request).toHaveBeenCalledTimes(1);
      expect(requested(request.mock.calls)).toEqual(new Set(rows.slice(0, 100).map(row => row.p)));
    }
    await act(async () => host.querySelector<HTMLButtonElement>('.cs-record-detail-more')!.click());
    expect(visible()).toBe(200);
    for (const request of [state.teachers, state.institutions]) {
      expect(requested(request.mock.calls).size).toBe(200);
    }
    await act(async () => host.querySelector<HTMLButtonElement>('.wca-relation-filter button')!.click());
    const count = show === 'mixed' ? 402 : 251; // All rows of the first group plus the visible 50 from the other group.
    for (const request of [state.teachers, state.institutions]) {
      expect(requested(request.mock.calls).size).toBe(count);
    }
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
