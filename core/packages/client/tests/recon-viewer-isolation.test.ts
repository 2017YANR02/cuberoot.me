// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useSiteSearch } from '@/lib/site-search';
import { useReconStore } from '@/lib/recon-store';
import { useReconViewerRevision } from '@/lib/recon-cache';

const viewer = vi.hoisted(() => ({
  user: { uid: 7, wcaId: 'A', isAdmin: true } as { uid: number; wcaId: string; isAdmin: boolean } | null,
  preview: null as { role: string; id: string } | null,
  notify: () => {},
  fetch: vi.fn(),
}));
vi.mock('@/lib/auth-store', async original => ({
  ...await original<typeof import('@/lib/auth-store')>(),
  subscribeAuthUser: (notify: () => void) => { viewer.notify = notify; },
  getAuthUser: () => viewer.user,
  getRolePreview: () => viewer.preview,
}));
vi.mock('@/lib/recon-api', () => ({ listRecons: viewer.fetch }));
vi.mock('@/lib/comp-search', () => ({ loadCompetitionSearch: async () => [], searchComps: () => [] }));
vi.mock('@cuberoot/shared/persons-index', () => ({ loadPersonsIndex: async () => [], searchLocalPersons: () => [] }));
vi.mock('@/lib/forum-api', () => ({ searchForum: async () => ({ threads: [], total: 0 }) }));

function Probe() {
  const revision = useReconViewerRevision();
  const { loadAll, allSolves } = useReconStore();
  useEffect(() => { void loadAll(); }, [loadAll, revision]);
  const { reconMatches } = useSiteSearch('solve', 'lazy');
  return [allSolves, reconMatches].map(rows => rows.map(row => row.id).join(',')).join('/');
}

it('clears the list, previous disk cache and active search on logout, preview changes and late responses', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
  const host = document.createElement('div');
  const root = createRoot(host);
  const solves = (id: number) => [{ id, person: 'Solve', event: '333', visibility: id === 1 ? 'public' : 'private' }];
  const key = 'recon_list_cache:v2';
  localStorage.setItem(key, JSON.stringify({ data: solves(10), wcaId: '', ts: Date.now() }));
  try {
    viewer.fetch.mockResolvedValue(solves(10));
    await act(async () => root.render(createElement(Probe)));
    expect(host.textContent).toBe('10/10');
    expect(localStorage.getItem(key)).toBeNull();
    viewer.user = null;
    viewer.fetch.mockResolvedValue(solves(1));
    await act(async () => viewer.notify());
    expect(host.textContent).toBe('1/1');

    let resolve!: (rows: ReturnType<typeof solves>) => void;
    const delayed = new Promise<ReturnType<typeof solves>>(done => { resolve = done; });
    viewer.user = { uid: 8, wcaId: 'B', isAdmin: true };
    viewer.fetch.mockReturnValue(delayed);
    await act(async () => viewer.notify());
    expect(host.textContent).toBe('/');
    viewer.preview = { id: 'preview', role: 'user' };
    viewer.user.isAdmin = false;
    viewer.fetch.mockResolvedValue(solves(1));
    await act(async () => viewer.notify());
    await act(async () => resolve(solves(20)));
    expect(host.textContent).toBe('1/1');
    expect(localStorage.getItem(key)).toBeNull();

    viewer.preview = null;
    viewer.fetch.mockResolvedValue(solves(3));
    await act(async () => viewer.notify());
    expect(host.textContent).toBe('3/3');
    viewer.user.isAdmin = true;
    viewer.fetch.mockResolvedValue(solves(4));
    await act(async () => viewer.notify());
    expect(host.textContent).toBe('4/4');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
