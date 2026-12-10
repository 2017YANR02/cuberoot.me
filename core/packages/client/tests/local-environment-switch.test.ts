// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LocalEnvironmentSwitch, { probeLocalReady } from '@/components/LocalEnvironmentSwitch';

const copySpy = vi.fn(async () => true);
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/hooks/useCopy', () => ({ useCopy: () => ({ copied: false, copy: copySpy }) }));
vi.mock('@/components/SettingsDialog', () => ({
  default: ({ children, label }: { children: ReactNode; label: string }) =>
    createElement('div', { role: 'dialog', 'aria-label': label }, children),
}));

const LOCAL_HREF = 'http://localhost:3000/zh/admin/team?section=sop';
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  copySpy.mockClear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('probeLocalReady', () => {
  it('accepts only 200 OK with the expected marker body', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response('cuberoot-local-ready', { status: 200 }))
      .mockResolvedValueOnce(new Response('wrong-body', { status: 200 }))
      .mockResolvedValueOnce(new Response('cuberoot-local-ready', { status: 403 }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch')));

    await expect(probeLocalReady('http://localhost:3000')).resolves.toBe(true);
    await expect(probeLocalReady('http://localhost:3000')).resolves.toBe(false);
    await expect(probeLocalReady('http://localhost:3000')).resolves.toBe(false);
    await expect(probeLocalReady('http://localhost:3000')).resolves.toBe(false);
  });
});

describe('LocalEnvironmentSwitch', () => {
  it('updates status to opening and surfaces copy + new-tab actions if redirect is blocked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('cuberoot-local-ready', { status: 200 })));
    const navigate = vi.fn();

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, onClose: vi.fn(), navigate }));
    });
    expect(navigate).toHaveBeenCalledWith(LOCAL_HREF);
    expect(container.querySelector('[role="status"]')?.textContent).toBe('本地网站已就绪，正在跳转…');
    expect(container.querySelector<HTMLAnchorElement>(`a[href="${LOCAL_HREF}"]`)).not.toBeNull();

    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(container.querySelector('[role="status"]')?.textContent).toContain('拦截了从线上页直接跳到 localhost');
    const copyBtn = container.querySelector<HTMLButtonElement>('button.btn-primary');
    expect(copyBtn?.textContent).toBe('复制本地地址');
    await act(async () => copyBtn!.click());
    expect(copySpy).toHaveBeenCalledWith(LOCAL_HREF);
    expect(container.querySelector<HTMLAnchorElement>(`a[target="_blank"][href="${LOCAL_HREF}"]`)?.textContent).toBe('新标签页打开');
  });

  it('transitions directly from native opening fallback to blocked without re-fetching or double-navigating', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const navigate = vi.fn();

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, initialPhase: 'opening', onClose: vi.fn(), navigate }));
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(container.querySelector('[role="status"]')?.textContent).toBe('本地网站已就绪，正在跳转…');

    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
    expect(container.querySelector('[role="status"]')?.textContent).toContain('拦截了从线上页直接跳到 localhost');
    expect(container.querySelector<HTMLButtonElement>('button.btn-primary')?.textContent).toBe('复制本地地址');
  });

  it('switches immediately to the blocked fallback if navigation throws synchronously', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('cuberoot-local-ready', { status: 200 })));
    const navigate = vi.fn(() => { throw new Error('blocked'); });

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, onClose: vi.fn(), navigate }));
    });
    expect(container.querySelector('[role="status"]')?.textContent).toContain('拦截了从线上页直接跳到 localhost');
    expect(container.querySelector<HTMLButtonElement>('button.btn-primary')).not.toBeNull();
  });

  it('reveals a direct link during a slow initial probe and polls until local becomes ready', async () => {
    let resolveFirst!: (response: Response) => void;
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => new Promise<Response>(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(new Response('cuberoot-local-ready', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const navigate = vi.fn();

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, onClose: vi.fn(), navigate }));
    });
    expect(container.querySelector(`a[href="${LOCAL_HREF}"]`)).toBeNull();

    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(container.querySelector<HTMLAnchorElement>(`a[href="${LOCAL_HREF}"]`)?.textContent).toBe('直接打开本地页面');

    await act(async () => { resolveFirst(new Response('', { status: 503 })); });
    expect(navigate).toHaveBeenCalledWith('cuberoot-dev://switch-to-local');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('正在等待本地网站就绪');

    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    expect(navigate).toHaveBeenCalledWith(LOCAL_HREF);
  });
});
