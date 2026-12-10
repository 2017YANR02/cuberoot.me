// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LocalEnvironmentSwitch, { probeLocalReady } from '@/components/LocalEnvironmentSwitch';

vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/SettingsDialog', () => ({
  default: ({ children, label }: { children: ReactNode; label: string }) =>
    createElement('div', { role: 'dialog', 'aria-label': label }, children),
}));

const LOCAL_HREF = 'http://localhost:3000/zh/admin/team?section=sop';
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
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
  it('updates status to opening and surfaces a direct open button if redirect is blocked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('cuberoot-local-ready', { status: 200 })));
    const navigate = vi.fn();

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, onClose: vi.fn(), navigate }));
    });
    expect(navigate).toHaveBeenCalledWith(LOCAL_HREF);
    expect(container.querySelector('[role="status"]')?.textContent).toBe('本地网站已就绪，正在跳转…');
    expect(container.querySelector<HTMLAnchorElement>(`a[href="${LOCAL_HREF}"]`)).not.toBeNull();

    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(container.querySelector('[role="status"]')?.textContent).toContain('拦截了自动跳转');
    const primary = container.querySelector<HTMLAnchorElement>(`a.btn-primary[href="${LOCAL_HREF}"]`);
    expect(primary?.textContent).toBe('打开本地页面');
  });

  it('switches immediately to the blocked fallback if navigation throws synchronously', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('cuberoot-local-ready', { status: 200 })));
    const navigate = vi.fn(() => { throw new Error('blocked'); });

    await act(async () => {
      root.render(createElement(LocalEnvironmentSwitch, { href: LOCAL_HREF, onClose: vi.fn(), navigate }));
    });
    expect(container.querySelector('[role="status"]')?.textContent).toContain('拦截了自动跳转');
    expect(container.querySelector<HTMLAnchorElement>(`a.btn-primary[href="${LOCAL_HREF}"]`)).not.toBeNull();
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
