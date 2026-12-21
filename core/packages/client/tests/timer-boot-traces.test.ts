// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import TimerBootTraces from '../app/[lang]/admin/TimerBootTraces';
import { sessionFetch } from '@/lib/session-fetch';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/lib/admin-api', () => ({ authHeaders: () => ({}), handleApi: (response: Response) => response.json() }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));

it('shows a recovered timeout once and sends the chosen browser filter', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  vi.mocked(sessionFetch).mockImplementation(async () => Response.json({
    options: { browser: ['edge 131'], os: null, route: ['origin'], release: ['abcdef123456'] },
    incomplete: [{ state: 'frozen', n: 1 }],
    daily: [{ day: '2026-12-10', attempts: 10, successes: 8, failures: 1, timeouts: 1,
      pending: 0, early: 1, loading: 0, exits: 0, recovered: 1, hidden: 0 }],
    stages: [{ stage: 'total', outcome: 'failure', n: 1, percentiles: [20000, 20000, 20000, 20000] }],
    recent: [{ boot_id: 'example', attempted_at: '2026-12-10T04:00:00Z', path: '/timer', failure_kind: 'timeout',
      trace: { browser: 'edge 131', route: 'origin', release: 'abcdef123456',
        failure: { ms: 20000, guard: 500, client: 850, tasks: 2, taskMs: 280, longestMs: 190, timeout: 20000, online: true, hiddenMs: 2100, changes: 2 },
        success: { recovered: 23000, hydrate: 21000, imported: 22500 } } }],
  }));
  try {
    await act(async () => root.render(createElement(TimerBootTraces, { revision: 0, kinds: { timeout: 'Timeout' } })));
    expect(host.textContent).toContain('80.00%');
    expect(host.textContent).toContain('Frozen 1');
    expect(host.textContent).toContain('Longest task 190 ms');
    expect(host.textContent).toContain('Visible time since guard started 17400 ms');
    expect(host.textContent).toContain('10.00%');
    expect(host.querySelectorAll('.admin-boot__event')).toHaveLength(1);
    expect(Array.from(host.querySelectorAll('.admin-boot__timeline li time'), node => node.textContent))
      .toEqual(['500 ms', '850 ms', '20000 ms', '21000 ms', '22500 ms', '23000 ms']);
    const browser = host.querySelectorAll('select')[1]!;
    browser.value = 'edge 131';
    await act(async () => { browser.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(vi.mocked(sessionFetch).mock.calls.at(-1)?.[0]).toContain('browser=edge+131');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
