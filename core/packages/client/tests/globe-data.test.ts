// @vitest-environment jsdom
import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { useCuberPath, useGlobeHistory } from '@/app/[lang]/wca/_globe/_lib/use-globe-data';

const api = vi.hoisted(() => ({
  fetchAllPastCompsJson: vi.fn(), fetchCompetitions: vi.fn(),
  fetchCompetitionDetail: vi.fn(), fetchPersonByWcaId: vi.fn(),
}));
vi.mock('@cuberoot/shared/wca-search', () => api);
vi.mock('@cuberoot/shared/wca-competition-data', () => api);
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

const comp = (id: string) => ({ id, name: id, start_date: '2026-10-01', latitude_degrees: 35, longitude_degrees: 122 });
const person = (wcaId: string) => ({ wcaId, name: wcaId, avatarUrl: '', iso2: 'cn' });

it('stops after one rejected archive request and releases the failed cache for an explicit retry', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  api.fetchAllPastCompsJson.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([comp('A'), comp('B')]);
  const div = document.createElement('div');
  const root = createRoot(div);
  let renders = 0;
  function Archive() {
    if (++renders > 8) throw new Error('unbounded renders');
    const state = useGlobeHistory(true);
    return state.pastFailed ? createElement('button', { onClick: state.retryPast }, 'Retry') : state.pastComps?.length;
  }
  await act(async () => root.render(createElement(Archive)));
  expect(api.fetchAllPastCompsJson).toHaveBeenCalledTimes(1);
  await act(async () => div.querySelector('button')!.click());
  expect(div.textContent).toBe('2');
  expect(api.fetchAllPastCompsJson).toHaveBeenCalledTimes(2);
  act(() => root.unmount());
});

it('ignores old player results and progress, and recovers from a failed lookup', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  api.fetchAllPastCompsJson.mockResolvedValue([comp('A'), comp('B')]);
  const root = createRoot(document.createElement('div'));
  let state!: ReturnType<typeof useCuberPath>;
  function Player() { state = useCuberPath(); return null; }
  act(() => root.render(createElement(Player)));
  let resolve!: (v: unknown) => void;
  api.fetchCompetitions.mockReturnValueOnce(new Promise(r => { resolve = r; }))
    .mockResolvedValueOnce([comp('B')]).mockResolvedValueOnce(null).mockResolvedValueOnce([comp('A')]);
  act(() => { void state.loadCuberPath(person('A')); });
  await act(() => state.loadCuberPath(person('B')));
  await act(async () => resolve([comp('A')]));
  expect(state.cuberComps.map(c => c.id)).toEqual(['B']);
  expect(state.loadProgress).toBeNull();
  await act(() => state.loadCuberPath(person('A')));
  expect(state.loadProgress).toBeNull();
  await act(() => state.retryPath!());
  expect(state.cuberComps.map(c => c.id)).toEqual(['A']);
  expect(state.retryPath).toBeNull();
  act(() => root.unmount());
});

it('stops queuing fallback downloads on clear and ignores a late URL lookup', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  api.fetchAllPastCompsJson.mockResolvedValue([comp('A'), comp('B')]);
  const root = createRoot(document.createElement('div'));
  let state!: ReturnType<typeof useCuberPath>;
  function Player() { state = useCuberPath(); return null; }
  act(() => root.render(createElement(Player)));
  let resolve!: (v: unknown) => void, finish!: (v: unknown) => void;
  api.fetchPersonByWcaId.mockReturnValueOnce(new Promise(r => { resolve = r; }));
  api.fetchCompetitions.mockResolvedValueOnce(Array.from({length: 20}, (_, i) => comp(String(i))));
  api.fetchCompetitionDetail.mockReturnValue(new Promise(r => { finish = r; }));
  act(() => { void state.loadCuberPath('A'); });
  await act(async () => { void state.loadCuberPath(person('B')); });
  expect(state.loadProgress?.total).toBe(20);
  await act(() => state.loadCuberPath(null));
  await act(async () => { resolve(person('A')); finish(comp('C')); });
  expect(state.cuber).toBeNull();
  expect(state.loadProgress).toBeNull();
  expect(api.fetchCompetitionDetail).toHaveBeenCalledTimes(6);
  act(() => root.unmount());
});
