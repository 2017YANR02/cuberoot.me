// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sessionFetch } from '@/lib/session-fetch';
import Cube3Solver from '@/app/[lang]/scramble/solver/_Cube3Solver';

const query = new URLSearchParams();
vi.mock('next/navigation', () => ({ usePathname: () => '/zh/scramble/solver', useSearchParams: () => query }));
vi.mock('nuqs', () => ({
  parseAsStringEnum: () => ({ withDefault: (value: string) => value }),
  useQueryState: (key: string, fallback: string) => [query.get(key) ?? fallback, vi.fn()],
}));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => ({ uid: 1 }), nextQuery: () => '' }));
vi.mock('@/lib/admin-api', () => ({ authHeaders: vi.fn() }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/LiquidGlassChips', () => ({ default: () => null }));
vi.mock('@/components/ClearButton', () => ({ ClearButton: () => null }));
vi.mock('@/components/Spinner/Spinner', () => ({ Spinner: () => null }));
vi.mock('@/app/[lang]/scramble/_components/SolveTabs', () => ({ default: () => null }));
vi.mock('@/app/[lang]/scramble/solver/_PhotoScanner', () => ({ default: () => null }));
vi.mock('@/app/[lang]/scramble/solver/_InteractiveCubeNet', () => ({ EMPTY_FACELET: '', default: () => null }));
vi.mock('@/app/[lang]/scramble/solver/_Interactive3DCube', () => ({
  useIdlePreloadPaintEngine: vi.fn(),
  default: ({ facelet, onSecondaryAction }: { facelet: string; onSecondaryAction: (state: string) => void }) =>
    createElement('button', { onClick: () => onSecondaryAction(facelet) }, facelet),
}));

const state = 'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB';
const requests: MockWorker[] = [];
class MockWorker extends EventTarget {
  id = 0;
  terminate = vi.fn();
  postMessage(request: { id: number }) {
    this.id = request.id;
    requests.push(this);
  }
}

let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('Worker', MockWorker);
  host = document.createElement('div');
  root = createRoot(host);
  requests.length = 0;
  query.set('state', state);
});
afterEach(() => {
  query.delete('view');
  query.delete('scramble');
  act(() => root.unmount());
  vi.unstubAllGlobals();
});
const render = () => act(async () => root.render(createElement(StrictMode, {}, createElement(Cube3Solver))));

it('paints a linked state and logs the solution, not the scramble returned by the worker', async () => {
  await render();
  expect(host.querySelector('button')?.textContent).toBe(state);
  expect(requests).toHaveLength(1);
  const worker = requests[0];
  await act(async () => {
    worker.dispatchEvent(new MessageEvent('message', { data: { id: worker.id, ok: true, sol: 'R' } }));
  });
  expect(host.querySelector<HTMLTextAreaElement>('.logs-area')?.value).toBe("求解:R' (1h)\n");
});

it('releases the failed worker immediately and displays a retry message', async () => {
  await render();
  await act(async () => { requests[0].dispatchEvent(new Event('error')); });
  expect(requests[0].terminate).toHaveBeenCalledOnce();
  expect(host.textContent).toContain('求解器加载失败');
});

it('does not paint or start a worker for a malformed state', async () => {
  query.set('state', 'invalid');
  await render();
  expect(requests).toHaveLength(0);
  expect(host.textContent).toContain('非法状态');
});

it('aborts an in-flight cloud request when leaving the document', async () => {
  vi.mocked(sessionFetch).mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
  }));
  await render();
  const reply = async (worker: MockWorker) => act(async () => {
    worker.dispatchEvent(new MessageEvent('message', { data: { id: worker.id, ok: true, sol: 'R' } }));
  });
  await reply(requests[0]);
  act(() => host.querySelector('button')!.click());
  await reply(requests[1]);
  const signal = vi.mocked(sessionFetch).mock.calls[0][1]?.signal;
  expect(signal?.aborted).toBe(false);
  await act(async () => { window.dispatchEvent(new Event('pagehide')); });
  expect(signal?.aborted).toBe(true);
});

it('reports an oversized cloud batch inline before sending anything', async () => {
  query.delete('state');
  query.set('view', 'scramble');
  query.set('scramble', 'R|U|D|B|L|F');
  vi.mocked(sessionFetch).mockClear();
  await render();
  await act(async () => host.querySelector<HTMLButtonElement>('.move-input-actions .solve-action')!.click());
  expect(host.querySelector('[role="status"]')?.textContent).toContain('云端一次最多 5 条');
  expect(vi.mocked(sessionFetch)).not.toHaveBeenCalled();
  expect(requests).toHaveLength(0);
});
