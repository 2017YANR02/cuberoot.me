// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import RecordsView from '@/components/wca-records/RecordsView';

const state = vi.hoisted(() => ({
  query: { show: 'history', metric: 'single', region: 'world' },
  teachers: vi.fn(async () => []),
  institutions: vi.fn(async () => ({ assignments: [], institutions: [] })),
}));
vi.mock('nuqs', () => ({ useQueryStates: () => [state.query, vi.fn()], parseAsString: {} }));
vi.mock('@/lib/wca-teachers-api', () => ({ listWcaTeachers: state.teachers }));
vi.mock('@/lib/wca-institutions-api', () => ({ listWcaInstitutions: state.institutions }));
vi.mock('@/hooks/useWcaTeams', () => ({ useWcaTeams: () => ({ teams: [] }) }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => {} }));
vi.mock('@/components/wca-stats/WcaStatView', () => ({ WcaStatView: () => 'aggregate' }));
vi.mock('@/components/wca-records/WcaRecordRowsTable', () => ({ WcaRecordRowsTable: () => 'details' }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/WcaGenderSelect', () => ({ WcaGenderSelect: () => null }));
vi.mock('@/components/wca-stats/WcaTeamFilterSelect', () => ({ WcaTeamFilterSelect: () => null }));
vi.mock('@/components/RegionPicker', () => ({ RegionPicker: () => null }));
vi.mock('@/components/LiquidGlassChips', () => ({ default: () => null }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));

it('does not load raw history or teacher/institution data under the world aggregate panel', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const fetch = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('manifest')
    ? { countries: [] } : { rows: [{ p: '2009ZEMD01', e: '333', t: 's', pc: 'AU' }] } }));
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
    expect(container.textContent).toContain('details');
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
