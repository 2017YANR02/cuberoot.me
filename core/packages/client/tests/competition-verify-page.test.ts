// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ returnTo: '/zh' }));
vi.mock('nuqs', () => ({ parseAsString: {}, useQueryState: () => [route.returnTo] }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/hooks/useIsMobile', () => ({ useMediaQuery: () => true }));
vi.mock('@/components/HeaderToggles', () => ({ default: () => null }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
import CompetitionVerifyPage from '@/app/[lang]/competition-verify/page';
afterEach(() => { route.returnTo = '/zh'; vi.useRealTimers(); vi.unstubAllGlobals(); });
it('explains an nginx IP ban without treating it as a broken image, then renders a successful retry', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(new Response('<html>Forbidden</html>', { status: 403, headers: { 'retry-after': '121' } }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ id: 'test', image: 'data:image/svg+xml;base64,PHN2Zy8+' }));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => { root.render(createElement(CompetitionVerifyPage)); });
    expect(host.querySelector('[role="status"]')?.textContent).toContain('请约 3 分钟后重试');
    expect(host.querySelector('img')).toBeNull();
    expect((host.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { (host.querySelector('button[type="button"]') as HTMLButtonElement).click(); });
    expect(host.querySelector('img')?.getAttribute('src')).toBe('data:image/svg+xml;base64,PHN2Zy8+');
    expect(host.querySelector('[role="status"]')?.textContent).toBe('');
    expect(fetcher).toHaveBeenCalledTimes(4);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('returns an already allowed visitor without requesting or displaying a captcha', async () => {
  const replace = vi.fn();
  vi.stubGlobal('window', { location: { replace } });
  const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => { root.render(createElement(CompetitionVerifyPage)); });
    expect(replace).toHaveBeenCalledWith('/zh');
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('/v1/competition-access/check', expect.objectContaining({ credentials: 'include', cache: 'no-store' }));
    expect(host.querySelector('form')).toBeNull();
    expect(host.textContent).not.toContain('输入验证码');
    expect(host.querySelector('video')).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('keeps a failed access check retryable without pretending a captcha is required', async () => {
  const replace = vi.fn();
  vi.stubGlobal('window', { location: { replace } });
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => { root.render(createElement(CompetitionVerifyPage)); });
    expect(host.querySelector('form')).toBeNull();
    expect(host.textContent).toContain('暂时无法确认访问状态');
    expect(replace).not.toHaveBeenCalled();
    await act(async () => { (host.querySelector('button') as HTMLButtonElement).click(); });
    expect(replace).toHaveBeenCalledWith('/zh');
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally { await act(async () => root.unmount()); }
});

vi.mock('next/script', async () => {
  const { useEffect } = await import('react');
  return { default: ({ onReady }: { onReady: () => void }) => {
    useEffect(() => { onReady(); }, []);
    return null;
  } };
});

it.each(['pass', 'blocked-cookie', 'blocked-app', 'script-error', 'provider-down'] as const)('handles Turnstile %s without a redirect loop', async scenario => {
  const replace = vi.fn();
  if (scenario === 'pass') vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const reload = vi.fn();
  let resize!: (width: number) => void;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
      resize = width => callback([{ contentRect: { width } }]);
    }
    observe() { resize(0); }
    disconnect() {}
  });
  const render = vi.fn().mockReturnValue('widget');
  const remove = vi.fn();
  if (scenario === 'blocked-app') route.returnTo = '/zh/wca/comp/Example2026?view=results#round';
  vi.stubGlobal('window', { location: { replace, reload }, turnstile: { render, remove },
    name: scenario === 'blocked-app' ? 'cuberoot-mobile-tools' : '', parent: {} });
  const denied = () => Response.json({ scope: 'competition' }, { status: 403 });
  const fetcher = vi.fn().mockResolvedValueOnce(denied())
    .mockResolvedValueOnce(Response.json({ id: 'nonce', sitekey: 'site', action: 'competition_access' }));
  if (scenario !== 'script-error') fetcher.mockResolvedValueOnce(Response.json({}, { status: scenario === 'provider-down' ? 503 : 200, headers: { 'x-request-id': '0123456789abcdef0123456789abcdef' } }));
  fetcher.mockResolvedValueOnce(scenario === 'pass' ? new Response(null, { status: 204 }) : denied())
    .mockResolvedValueOnce(Response.json({ id: 'image', image: 'data:image/svg+xml;base64,PHN2Zy8+' }));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => { root.render(createElement(CompetitionVerifyPage)); });
    expect(host.querySelector('input')).toBeNull();
    expect(host.querySelector<HTMLVideoElement>('video[playsinline][loop]')?.muted).toBe(true);
    expect(fetcher.mock.calls[1][0]).toBe('/v1/competition-access/challenge?v=2');
    expect(render).not.toHaveBeenCalled();
    const width = scenario === 'script-error' ? 280 : 360;
    await act(async () => resize(width));
    const options = render.mock.calls[0][1];
    expect(options.size).toBe(width === 280 ? 'compact' : 'flexible');
    expect(options).toMatchObject({ sitekey: 'site', cData: 'nonce', action: 'competition_access', appearance: 'interaction-only' });
    expect(host.textContent).toContain('根号兽正在检查通行证…');
    expect(host.querySelector('button')).toBeNull();
    if (scenario === 'pass') {
      await act(async () => { vi.advanceTimersByTime(2999); });
      expect(host.querySelector('button')).toBeNull();
      await act(async () => { vi.advanceTimersByTime(1); });
      expect(host.querySelector('button')?.textContent).toContain('改用图片验证码');
      await act(async () => options['before-interactive-callback']());
      expect(host.textContent).not.toContain('根号兽正在检查通行证…');
      await act(async () => options['after-interactive-callback']());
    }
    await act(async () => {
      if (scenario === 'script-error') options['error-callback']('error');
      else options.callback('one-use-token');
      options.callback('late');
    });
    expect(render).toHaveBeenCalledTimes(1);
    if (scenario !== 'script-error') expect(JSON.parse(fetcher.mock.calls[2][1].body)).toMatchObject({ id: 'nonce', turnstileToken: 'one-use-token' });
    if (scenario === 'pass') {
      // Keep the widget mounted until navigation, even if the challenge hides itself.
      expect(host.textContent).toContain('正在确认结果');
      expect(remove).not.toHaveBeenCalled();
      expect(host.contains(render.mock.calls[0][0])).toBe(true);
      expect(host.querySelector('button')).toBeNull();
      expect(replace).toHaveBeenCalledExactlyOnceWith('/zh');
      expect(fetcher).toHaveBeenCalledTimes(4);
    } else {
      expect(remove).toHaveBeenCalledWith('widget');
      expect(host.querySelector('video')).toBeNull();
      expect(replace).not.toHaveBeenCalled();
      if (scenario === 'blocked-app') {
        const link = host.querySelector('a[target="_blank"]');
        expect(link?.getAttribute('href')).toBe('/zh/wca/comp/Example2026');
        expect(replace).not.toHaveBeenCalled();
      } else if (scenario === 'blocked-cookie') {
        expect(host.textContent).toContain('Cookie');
        expect(host.querySelector('a[target="_blank"]')).toBeNull();
      } else {
        expect(host.querySelector('input')).toBeNull();
        expect(fetcher).toHaveBeenCalledTimes(scenario === 'script-error' ? 2 : 3);
        if (scenario === 'provider-down') expect(host.textContent).toContain('查询编号 456789abcdef');
        else expect(host.textContent).not.toContain('查询编号');
        const [retry, image] = host.querySelectorAll('button');
        expect(retry.textContent).toContain('重新自动验证');
        await act(async () => retry.click());
        expect(reload).toHaveBeenCalledTimes(1);
        await act(async () => image.click());
        expect(fetcher.mock.lastCall![0]).toBe('/v1/competition-access/challenge');
        expect(host.querySelector('img')).not.toBeNull();
        expect(host.textContent).not.toContain('查询编号');
      }
    }
  } finally { await act(async () => root.unmount()); }
  expect(remove).toHaveBeenCalledExactlyOnceWith('widget');
});
