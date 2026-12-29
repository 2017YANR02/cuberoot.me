// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { useRankingPage } from '@/app/[lang]/wca/results/useRankingPage';
import { formatWcaResult } from '@/lib/wca-format-result';

vi.mock('@/lib/user-error', () => ({ userErrorMessage: () => 'failed' }));

afterEach(() => { vi.unstubAllGlobals(); });

it.each([
  ['333mbf', 'single'],
  ['333fm', 'single'],
  ['333', 'average'],
] as const)('never formats a previous single as %s %s, including the render before effects', async (event, type) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const old = () => Response.json({ event: '333', type: 'single', rows: [{ value: 701 }], total: 1 });
  let finish!: (reply: Response) => void;
  const slow = new Promise<Response>(resolve => { finish = resolve; });
  const fetchPage = vi.fn().mockResolvedValueOnce(old()).mockReturnValueOnce(slow).mockResolvedValueOnce(old());
  vi.stubGlobal('fetch', fetchPage);

  const host = document.createElement('div');
  const root = createRoot(host);
  const formatted: string[] = [];
  function Probe(props: { event: string; type: 'single' | 'average'; page: string }) {
    const { ranking, loading, error } = useRankingPage('results', new URLSearchParams(props));
    if (ranking?.mode !== 'results') return loading ? 'pending' : error;
    const value = formatWcaResult(ranking.rows[0]!.value, props.event, props.type);
    formatted.push(value);
    return value;
  }
  try {
    await act(async () => root.render(createElement(Probe, { event: '333', type: 'single', page: '1' })));
    expect(host.textContent).toBe('7.01');
    formatted.length = 0;
    await act(async () => root.render(createElement(Probe, { event, type, page: '1' })));
    expect(host.textContent).toBe('pending');
    await act(async () => finish(new Response(null, { status: 500 })));
    expect(host.textContent).toBe('failed');
    // A successful HTTP reply carrying another event or type is also invalid.
    await act(async () => root.render(createElement(Probe, { event, type, page: '2' })));
    expect(host.textContent).toBe('failed');
    expect(formatted).toEqual([]);
  } finally {
    await act(async () => root.unmount());
  }
});

it.each([
  ['persons', 'historical-ranks', '2003'],
  ['persons', 'all-results', '1982'],
  ['results', 'all-results', '1982'],
  ['sor', 'sum-of-ranks', '2024'],
] as const)('passes the shared teacher filter to %s via %s in %s', async (mode, endpoint, year) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const fetchPage = vi.fn().mockResolvedValue(Response.json({ event: '333', type: 'single', rows: [], total: 0 }));
  vi.stubGlobal('fetch', fetchPage);
  function Probe() {
    useRankingPage(mode, new URLSearchParams({
      type: 'single', event: '333', basis: 'cumulative', year, teacherFilter: '2017YANR02',
    }));
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    await act(async () => root.render(createElement(Probe)));
    const url = new URL(fetchPage.mock.calls[0]![0], 'https://example.org');
    expect(url.pathname).toBe('/v1/wca/' + endpoint);
    if (mode === 'persons' && year === '1982') expect(url.searchParams.get('group')).toBe('person');
    expect(url.searchParams.get('teacherFilter')).toBe('2017YANR02');
  } finally {
    await act(async () => root.unmount());
  }
});
