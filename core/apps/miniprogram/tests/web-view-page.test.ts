import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loginWithMiniProgram } from '../src/lib/auth';

import {
  createWebViewPageOptions,
  createWebViewPageData,
  markWebRouteFailed,
  openWebRoute,
  retryWebRoute,
  type WebViewPageContext,
} from '../src/lib/web-view-page';

function createContext(): WebViewPageContext {
  return {
    data: createWebViewPageData(),
    setData(next) {
      this.data = { ...this.data, ...next };
    },
  };
}

describe('shared web-view page state', () => {
  const hideShareMenu = vi.fn();
  const getNetworkType = vi.fn();
  const setNavigationBarTitle = vi.fn();
  const showShareMenu = vi.fn();
  const networkListeners = new Set<WechatMiniprogram.OnNetworkStatusChangeCallback>();

  beforeEach(() => {
    networkListeners.clear();
    vi.stubGlobal('wx', {
      getNetworkType,
      getStorageSync: () => null,
      hideShareMenu,
      offNetworkStatusChange(listener: WechatMiniprogram.OnNetworkStatusChangeCallback) {
        networkListeners.delete(listener);
      },
      onNetworkStatusChange(listener: WechatMiniprogram.OnNetworkStatusChangeCallback) {
        networkListeners.add(listener);
      },
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) {
        callback();
      },
      setNavigationBarTitle,
      showShareMenu,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    hideShareMenu.mockReset();
    getNetworkType.mockReset();
    setNavigationBarTitle.mockReset();
    showShareMenu.mockReset();
    vi.unstubAllGlobals();
  });

  it('opens the two new tabs and routes competition links without replacing the conversation', () => {
    const switchTab = vi.fn();
    Object.assign(wx, { switchTab });
    const makePage = (key?: 'chat' | 'competitions') => ({ ...createWebViewPageOptions(key), ...createContext() }) as any;
    const chat = makePage('chat'), competitions = makePage('competitions'), adapter = makePage();
    chat.onLoad({});
    competitions.onLoad({});
    expect(chat.data.src).toBe('https://cuberoot.me/zh/chat#wechat_redirect');
    expect(competitions.data.src).toBe('https://cuberoot.me/zh/wca/comp#wechat_redirect');
    adapter.onLoad({ nativeTab: 'competition', path: encodeURIComponent('/zh/wca/comp/Test2026?tab=results') });
    expect(switchTab).toHaveBeenCalledWith({ url: '/pages/competition/index' });
    competitions.onShow();
    expect(competitions.data.src).toBe('https://cuberoot.me/zh/wca/comp/Test2026?tab=results#wechat_redirect');
    adapter.onLoad({ nativeTab: 'chat', path: '/zh/contact' });
    expect(switchTab).toHaveBeenCalledWith({ url: '/pages/chat/index' });
    chat.onShow();
    expect(chat.data.src).toBe('https://cuberoot.me/zh/chat#wechat_redirect');
    chat.onUnload();
    competitions.onUnload();
    adapter.onUnload();
  });

  it('keeps lucky draw in the generic website route', () => {
    const options = createWebViewPageOptions() as any;
    const page = { ...options, ...createContext() };
    page.onLoad({ key: 'draw' });
    expect(page.data.src).toBe('https://cuberoot.me/zh/lucky-draw#wechat_redirect');
    expect(page.data.errorMessage).toBe('');
    page.onUnload();
  });

  it('transfers a tool route to the tools tab and resets home even when that tab is already loaded', () => {
    const switchTab = vi.fn();
    Object.assign(wx, { switchTab });
    const makePage = (key?: 'home' | 'timer') => {
      const options = createWebViewPageOptions(key) as any;
      return { ...options, ...createContext() };
    };
    const tools = makePage('home');
    const timer = makePage('timer');
    tools.onLoad({});
    timer.onLoad({});
    const timerSrc = timer.data.src;
    const adapter = makePage();
    adapter.onLoad({ nativeTab: 'tools', path: encodeURIComponent('/zh/contact') });
    expect(switchTab).toHaveBeenCalledWith({ url: '/pages/tools/index' });
    tools.onShow();
    expect(tools.data.src).toBe('https://cuberoot.me/zh/contact#wechat_redirect');
    expect(timer.data.src).toBe(timerSrc);
    adapter.onLoad({ nativeTab: 'timer', path: encodeURIComponent('/zh/timer?event=222&scramble=R') });
    timer.onShow();
    expect(timer.data.src).toBe('https://cuberoot.me/zh/timer?event=222&scramble=R#wechat_redirect');
    const explicitTimerSrc = timer.data.src;
    adapter.onLoad({ nativeTab: 'timer', path: '/zh/timer' });
    timer.onShow();
    expect(timer.data.src).toBe(explicitTimerSrc);
    adapter.onLoad({ nativeTab: 'tools', path: '%2F' });
    tools.onShow();
    expect(tools.data.src).toBe('https://cuberoot.me/zh#wechat_redirect');
    adapter.onLoad({ nativeTab: 'account' });
    expect(switchTab).toHaveBeenLastCalledWith({ url: '/pages/account/index' });
  });

  it('reopens the mounted WeChat Tools tab with a fresh ticket after native sign-in', async () => {
    const storage = new Map<string, unknown>();
    const token = 'native-session-token-for-wechat';
    const ticket = 'B'.repeat(43);
    const request = vi.fn((options: { url: string; success(result: { statusCode: number; data: unknown }): void }) => {
      const data = options.url.endsWith('/auth/wechat/miniprogram')
        ? { token, user: { uid: 42, name: 'Member', wcaId: null, avatar: '' } }
        : { ticket, expiresIn: 90 };
      options.success({ statusCode: 200, data });
    });
    Object.assign(wx, {
      login: ({ success }: WechatMiniprogram.LoginOption) => success?.({ code: 'wechat-login', errMsg: 'login:ok' }),
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
      request,
    });
    const tools = { ...createWebViewPageOptions('home'), ...createContext() } as WebViewPageContext & {
      onLoad(options: Record<string, string>): void;
      onShow(): void;
      onHide(): void;
      onUnload(): void;
    };

    tools.onLoad({});
    tools.onShow();
    expect(new URL(tools.data.src).pathname).toBe('/zh');
    tools.onHide();

    await loginWithMiniProgram();
    tools.onShow();
    await vi.waitFor(() => expect(tools.data.src).toContain('ticket='));
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({
      url: 'https://api.cuberoot.me/v1/auth/web-session/ticket',
      header: expect.objectContaining({ Authorization: `Bearer ${token}` }),
    }));
    const callback = new URL(tools.data.src);
    const handoff = new URLSearchParams(callback.hash.slice(1));
    expect(callback.pathname).toBe('/zh');
    expect(handoff.get('ticket')).toBe(ticket);
    expect(handoff.has('next')).toBe(false);
    expect(callback.href).not.toContain(token);
    tools.onUnload();
  });

  it('completes native sign-out on cold start, even after an interrupted WebView load', async () => {
    const storage = new Map<string, unknown>([['cuberoot:session', { token: 't'.repeat(20), user: { name: 'Member', wcaId: null } }]]);
    Object.assign(wx, {
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
      removeStorageSync: (key: string) => storage.delete(key),
    });
    const { clearStoredSession } = await import('../src/lib/auth');
    expect(clearStoredSession()).toBe(true);
    const open = () => {
      const page = { ...createWebViewPageOptions('timer'), ...createContext() } as any;
      page.onLoad({});
      return page;
    };
    const interrupted = open();
    expect(interrupted.data.src).toContain('action=logout');
    interrupted.onUnload();
    const retry = open();
    expect(retry.data.src).toContain('action=logout');
    retry.handleWebViewLoad({ currentTarget: { dataset: { attempt: retry.data.viewAttempt } },
      detail: { src: 'https://cuberoot.me/zh/timer' } });
    expect(open().data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
  });

  it.each([['home', '/zh'], ['chat', '/zh/chat'], ['competitions', '/zh/wca/comp']] as const)(
    'shows %s immediately and discards an optional ticket after the tab is hidden', async (route, path) => {
    let finish!: (response: unknown) => void;
    const request = vi.fn(({ success }) => { finish = success; });
    Object.assign(wx, { request, getStorageSync: (key: string) => key === 'cuberoot:session'
      ? { token: 't'.repeat(20), user: { name: 'Member', wcaId: null } } : null });
    const page = { ...createWebViewPageOptions(route), ...createContext() } as any;
    page.onLoad({});
    expect(new URL(page.data.src).pathname).toBe(path);
    page.onShow();
    page.onHide();
    finish({ statusCode: 200, data: { ticket: 'A'.repeat(43), expiresIn: 90 } });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(page.data.src).not.toContain('ticket=');
    page.onShow();
    expect(request).toHaveBeenCalledTimes(2);
    finish({ statusCode: 200, data: { ticket: 'B'.repeat(43), expiresIn: 90 } });
    await vi.waitFor(() => expect(page.data.src).toContain('ticket=' + 'B'.repeat(43)));
  });

  it('retains a synchronized document until native sign-out, then clears the website session', async () => {
    let session: unknown = { token: 't'.repeat(20), user: { name: 'CubeRoot', wcaId: null } };
    const request = vi.fn((options: { success(value: unknown): void }) => options.success({ statusCode: 200, data: { ticket: 'A'.repeat(43), expiresIn: 90 } }));
    Object.assign(wx, { getStorageSync: (key: string) => key === 'cuberoot:session' ? session : null, request });
    const options = createWebViewPageOptions('timer') as any;
    const page = { ...options, ...createContext() };
    page.onLoad({});
    expect(page.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    await vi.waitFor(() => expect(page.data.src).toContain('ticket='));
    const src = page.data.src;
    page.onHide();
    page.onShow();
    expect(page.data.src).toBe(src);
    expect(request).toHaveBeenCalledTimes(1);
    page.handleWebViewLoad({ currentTarget: { dataset: { attempt: page.data.viewAttempt } },
      detail: { src: 'https://cuberoot.me/zh/timer' } });
    page.invalidatePreferences();
    page.onShow();
    expect(page.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(request).toHaveBeenCalledTimes(2);
    session = null;
    page.onHide();
    page.onShow();
    expect(page.data.src).toBe('https://cuberoot.me/auth/miniprogram#action=logout&next=%2Fzh%2Ftimer');
  });

  it.each([['home', '/zh'], ['timer', '/zh/timer']] as const)('keeps %s open when the background ticket request fails', async (key, path) => {
    const request = vi.fn(({ success }) => success({ statusCode: 503, data: {} }));
    Object.assign(wx, {
      getStorageSync: (key: string) => key === 'cuberoot:session'
        ? { token: 't'.repeat(20), user: { name: 'CubeRoot', wcaId: null } } : null,
      request,
    });
    const page = { ...createWebViewPageOptions(key), ...createContext() } as any;
    page.onLoad({});
    const initial = page.data.src;
    expect(new URL(initial).pathname).toBe(path);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(request).toHaveBeenCalledTimes(1);
    expect(page.data).toMatchObject({ src: initial, canRetry: false, loginRequired: false, errorTitle: '' });
  });

  it('opens an allowlisted route and updates its title', async () => {
    const context = createContext();

    await expect(openWebRoute(context, 'timer')).resolves.toBe(true);
    expect(context.data).toEqual({
      appearanceStyle: '',
      canRetry: false,
      errorMessage: '',
      errorTitle: '',
      loginBusy: false,
      loginButtonBusyLabel: '正在登录',
      loginButtonLabel: '微信登录',
      loginError: '',
      loginRequired: false,
      loginRetryLabel: '重新读取',
      loginStorageUnavailable: false,
      loadingTitle: '正在打开计时',
      retryLabel: '重新打开',
      routeKey: 'timer',
      src: 'https://cuberoot.me/zh/timer#wechat_redirect',
      viewAttempt: 1,
    });
    expect(setNavigationBarTitle).toHaveBeenCalledWith({ title: '计时' });
  });

  it('shows the shared login gate instead of opening a protected feature as a guest', async () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer', {
      requireMiniProgramSession: true,
    }) as unknown as {
      onLoad(this: WebViewPageContext, query: Record<string, string>): void;
    };

    options.onLoad.call(context, {});
    await Promise.resolve();

    expect(context.data).toMatchObject({
      loginButtonLabel: '微信登录',
      loginRequired: true,
      loginStorageUnavailable: false,
      routeKey: 'timer',
      src: '',
    });
  });

  it('still opens the route when the cosmetic title API throws', async () => {
    setNavigationBarTitle.mockImplementationOnce(() => {
      throw new Error('title unavailable');
    });
    const context = createContext();

    await expect(openWebRoute(context, 'timer')).resolves.toBe(true);
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
  });

  it('blocks unknown routes without offering a retry', async () => {
    const context = createContext();

    await expect(openWebRoute(context, 'https://example.com')).resolves.toBe(false);
    expect(context.data.src).toBe('');
    expect(context.data.errorTitle).toBe('无法打开');
    expect(context.data.canRetry).toBe(false);
  });

  it('shares each public web route through its canonical Mini Program entry', async () => {
    const context = createContext();
    const options = createWebViewPageOptions() as unknown as {
      onLoad(this: WebViewPageContext, query: { key: string }): void;
      onShareAppMessage(this: WebViewPageContext): WechatMiniprogram.Page.ICustomShareContent;
    };

    options.onLoad.call(context, { key: 'alg' });
    await Promise.resolve();

    expect(showShareMenu).toHaveBeenCalledWith({
      menus: ['shareAppMessage'],
    });
    expect(hideShareMenu).not.toHaveBeenCalled();
    expect(options).not.toHaveProperty('onShareTimeline');
    expect(options.onShareAppMessage.call(context)).toEqual({
      imageUrl: '/assets/share-cover.png',
      title: '魔方根CubeRoot：教程',
      path: '/pages/web/index?key=alg',
    });
  });

  it('shares account page addresses through the generic entry without forwarding a session', async () => {
    const context = createContext();
    const options = createWebViewPageOptions() as unknown as {
      onLoad(this: WebViewPageContext, query: { key: string }): void;
      onShareAppMessage(this: WebViewPageContext): WechatMiniprogram.Page.ICustomShareContent;
    };

    options.onLoad.call(context, { key: 'account' });
    await Promise.resolve();

    expect(hideShareMenu).not.toHaveBeenCalled();
    expect(showShareMenu).toHaveBeenCalledWith({ menus: ['shareAppMessage'] });
    expect(options.onShareAppMessage.call(context)).toEqual({
      imageUrl: '/assets/share-cover.png',
      title: '魔方根CubeRoot',
      path: '/pages/web/index?key=home&path=%2Fzh%2Faccount',
    });
  });

  it('shows a recoverable state after a web-view error', async () => {
    const context = createContext();
    await openWebRoute(context, 'alg');

    markWebRouteFailed(context);
    expect(context.data.src).toBe('');
    expect(context.data.errorTitle).toBe('网页加载失败');
    expect(context.data.canRetry).toBe(true);

    retryWebRoute(context);
    expect(context.data.src).toBe('https://cuberoot.me/zh/tutorial#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
  });

  it('reopens a failed route when the network reconnects', async () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onLoad(this: WebViewPageContext, options: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, {});
    options.onShow.call(context);
    await Promise.resolve();
    markWebRouteFailed(context);

    expect(networkListeners.size).toBe(1);
    networkListeners.forEach((listener) => listener({
      isConnected: false,
      networkType: 'none',
    }));
    expect(context.data.errorTitle).toBe('网页加载失败');

    networkListeners.forEach((listener) => listener({
      isConnected: true,
      networkType: 'wifi',
    }));
    await Promise.resolve();

    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('removes network recovery when the page is unloaded', async () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onLoad(this: WebViewPageContext, options: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
      onUnload(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, {});
    options.onShow.call(context);
    await Promise.resolve();
    markWebRouteFailed(context);
    const [listener] = [...networkListeners];

    options.onUnload.call(context);
    expect(networkListeners.size).toBe(0);
    listener({ isConnected: true, networkType: 'wifi' });
    await Promise.resolve();

    expect(context.data.src).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(1);
  });

  it('pauses recovery while hidden and checks connectivity when shown again', async () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onHide(this: WebViewPageContext): void;
      onLoad(this: WebViewPageContext, query: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, {});
    options.onShow.call(context);
    await Promise.resolve();
    markWebRouteFailed(context);
    const [hiddenListener] = [...networkListeners];

    options.onHide.call(context);
    expect(networkListeners.size).toBe(0);
    hiddenListener({ isConnected: true, networkType: 'wifi' });
    await Promise.resolve();
    expect(context.data.errorTitle).toBe('网页加载失败');

    getNetworkType.mockImplementationOnce(({ success }) => {
      success?.({ networkType: 'wifi' });
    });
    options.onShow.call(context);
    await Promise.resolve();

    expect(getNetworkType).toHaveBeenCalledTimes(1);
    expect(networkListeners.size).toBe(1);
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('restores a retry paused by hiding and resumes it when shown', async () => {
    const nextTicks: Array<() => void> = [];
    vi.spyOn(wx, 'nextTick').mockImplementation((callback) => {
      nextTicks.push(callback);
    });
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onHide(this: WebViewPageContext): void;
      onLoad(this: WebViewPageContext, query: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
      retry(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, {});
    options.onShow.call(context);
    await Promise.resolve();
    markWebRouteFailed(context);
    options.retry.call(context);
    expect(context.data.canRetry).toBe(false);

    options.onHide.call(context);
    expect(context.data.canRetry).toBe(false);
    expect(context.data.errorTitle).toBe('');
    nextTicks[0]?.();
    expect(context.data.src).toBe('');

    options.onShow.call(context);
    expect(nextTicks).toHaveLength(2);
    nextTicks[1]?.();
    await Promise.resolve();

    expect(getNetworkType).not.toHaveBeenCalled();
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('does not finish a pending handoff while hidden and requests a fresh one when shown', async () => {
    const token = 't'.repeat(20);
    const requestCallbacks: Array<(result: { statusCode: number; data: unknown }) => void> = [];
    vi.stubGlobal('wx', {
      getStorageSync: () => ({ token, user: { name: 'CubeRoot', wcaId: null } }),
      getNetworkType: vi.fn(),
      nextTick: (callback: () => void) => callback(),
      onNetworkStatusChange: vi.fn(),
      offNetworkStatusChange: vi.fn(),
      request: ({ success }: { success: (result: { statusCode: number; data: unknown }) => void }) => {
        requestCallbacks.push(success);
        return { abort: vi.fn() };
      },
      setNavigationBarTitle,
    });
    const context = createContext();
    const options = createWebViewPageOptions('home', { requireMiniProgramSession: true }) as unknown as {
      onHide(this: WebViewPageContext): void;
      onLoad(this: WebViewPageContext, query: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, {});
    options.onShow.call(context);
    expect(requestCallbacks).toHaveLength(1);

    options.onHide.call(context);
    requestCallbacks[0]?.({
      statusCode: 200,
      data: { ticket: 'A'.repeat(43), expiresIn: 90 },
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(context.data.src).toBe('');

    options.onShow.call(context);
    expect(requestCallbacks).toHaveLength(2);
    requestCallbacks[1]?.({
      statusCode: 200,
      data: { ticket: 'B'.repeat(43), expiresIn: 90 },
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(context.data.src).toBe(
      `https://cuberoot.me/auth/miniprogram#wechat_redirect&ticket=${'B'.repeat(43)}&next=%2Fzh`,
    );
  });

  it('keeps manual retry available when network observation throws', async () => {
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      onNetworkStatusChange() {
        throw new Error('network observation unavailable');
      },
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
    });
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onLoad(this: WebViewPageContext, options: Record<string, string>): void;
      onShow(this: WebViewPageContext): void;
      retry(this: WebViewPageContext): void;
    };

    expect(() => options.onLoad.call(context, {})).not.toThrow();
    expect(() => options.onShow.call(context)).not.toThrow();
    await Promise.resolve();
    markWebRouteFailed(context);
    options.retry.call(context);

    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
  });

  it('retries immediately when nextTick throws', async () => {
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      removeStorageSync: vi.fn(),
      nextTick() {
        throw new Error('scheduler unavailable');
      },
      setNavigationBarTitle,
    });
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);

    retryWebRoute(context);

    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
  });

  it('retries immediately when the fallback timer cannot be created', async () => {
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);
    const timer = vi.spyOn(globalThis, 'setTimeout').mockImplementation(() => {
      throw new Error('timer unavailable');
    });

    try {
      expect(() => retryWebRoute(context)).not.toThrow();
      expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
      expect(context.data.errorTitle).toBe('');
    } finally {
      timer.mockRestore();
    }
  });

  it('retries once when the fallback timer fires synchronously', async () => {
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);
    const timer = vi.spyOn(globalThis, 'setTimeout').mockImplementation((callback) => {
      if (typeof callback === 'function') callback();
      return 1 as unknown as ReturnType<typeof setTimeout>;
    });

    try {
      expect(() => retryWebRoute(context)).not.toThrow();
      expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
      expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
    } finally {
      timer.mockRestore();
    }
  });

  it('retries even when the fallback timer cannot be cleared', async () => {
    vi.useFakeTimers();
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);
    const clearTimer = vi.spyOn(globalThis, 'clearTimeout').mockImplementation(() => {
      throw new Error('timer cleanup unavailable');
    });

    try {
      expect(() => retryWebRoute(context)).not.toThrow();
      expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
      expect(context.data.errorTitle).toBe('');
    } finally {
      clearTimer.mockRestore();
      await vi.runAllTimersAsync();
    }
  });

  it('retries once when nextTick accepts but loses its callback', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      removeStorageSync: vi.fn(),
      nextTick: vi.fn(),
      setNavigationBarTitle,
    });
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);

    retryWebRoute(context);
    expect(context.data.src).toBe('');
    await vi.advanceTimersByTimeAsync(100);

    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('coalesces repeated retry taps into one route reopen', async () => {
    const nextTickCallbacks: Array<() => void> = [];
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) {
        nextTickCallbacks.push(callback);
      },
      setNavigationBarTitle,
    });
    const context = createContext();
    await openWebRoute(context, 'timer');
    markWebRouteFailed(context);

    retryWebRoute(context);
    retryWebRoute(context);

    expect(nextTickCallbacks).toHaveLength(1);
    nextTickCallbacks[0]();
    await Promise.resolve();
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('keeps the security web view closed without a native session', () => {
    const context = createContext();
    const page = createWebViewPageOptions() as unknown as {
      onLoad(this: WebViewPageContext, query: { key: string }): void;
    };
    page.onLoad.call(context, { key: 'account-security' });
    expect(context.data).toMatchObject({ src: '', loginRequired: true });
    expect(hideShareMenu).toHaveBeenCalled();
  });

  it.each([
    ['timer', '/zh/timer'],
    ['account-security', '/zh/account?view=signin&mini_program=space'],
  ])('uses a one-time handoff ticket for %s when a Mini Program session exists', async (key, path) => {
    const token = 't'.repeat(20);
    const ticket = 'A'.repeat(43);
    vi.stubGlobal('wx', {
      getStorageSync: () => ({ token, user: { name: 'CubeRoot', wcaId: null } }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        header: Record<string, string>;
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        expect(options.header.Authorization).toBe(`Bearer ${token}`);
        options.success({ statusCode: 200, data: { ticket, expiresIn: 90 } });
      },
    });
    const context = createContext();

    await openWebRoute(context, key);

    expect(context.data.src).toBe(
      `https://cuberoot.me/auth/miniprogram#wechat_redirect&ticket=${ticket}&next=${encodeURIComponent(path)}`,
    );
  });

  it('never creates a new login handoff while opening the logout route', async () => {
    const request = vi.fn();
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      request,
      setNavigationBarTitle,
    });
    const context = createContext();

    await openWebRoute(context, 'logout');

    expect(request).not.toHaveBeenCalled();
    expect(context.data.src).toBe(
      'https://cuberoot.me/auth/miniprogram#wechat_redirect&action=logout&next=%2Fzh%2Faccount',
    );
  });

  it.each(['current', 'old-account', 'old-document'] as const)('accepts only the final Tools document logout after relaunch: %s', async scenario => {
    let token = 't'.repeat(20);
    const removeStorageSync = vi.fn(() => { token = ''; });
    Object.assign(wx, {
      removeStorageSync,
      getStorageSync: (key: string) => key === 'cuberoot:session' && token ? { token, user: { name: 'Member', wcaId: null } } : null,
      request: vi.fn(({ success }) => success({ statusCode: 200, data: { ticket: 'A'.repeat(43), expiresIn: 90 } })),
    });
    const page = { ...createWebViewPageOptions('home'), ...createContext() } as any;
    page.onLoad({});
    const attempt = page.data.viewAttempt;
    if (scenario === 'old-document') await openWebRoute(page, 'home');
    if (scenario === 'old-account') token = 'n'.repeat(20);
    page.onHide();
    page.onUnload();
    page.handleWebViewMessage({
      currentTarget: { dataset: { attempt } },
      detail: { data: [{ type: 'cuberoot:session', action: 'logout' }] },
    });
    expect(removeStorageSync).toHaveBeenCalledTimes(scenario === 'current' ? 1 : 0);
  });

  it.each(['current', 'old-account', 'old-document'] as const)('checks the source of a queued website logout: %s', async scenario => {
    const removeStorageSync = vi.fn();
    let token = 't'.repeat(20);
    Object.assign(wx, {
      removeStorageSync,
      getStorageSync: (key: string) => key === 'cuberoot:session' ? { token, user: { name: 'Member', wcaId: null } } : null,
    });
    const page = { ...createWebViewPageOptions(), ...createContext() } as any;
    await openWebRoute(page, 'logout');
    const attempt = page.data.viewAttempt;
    if (scenario === 'old-document') await openWebRoute(page, 'logout');
    if (scenario === 'old-account') token = 'n'.repeat(20);
    page.handleWebViewMessage({
      currentTarget: { dataset: { attempt } },
      detail: { data: [{ type: 'cuberoot:session', action: 'logout' }] },
    });
    expect(removeStorageSync).toHaveBeenCalledTimes(scenario === 'current' ? 1 : 0);
  });

  it('retries an optional public tab handoff on reconnect without hiding the public page on failure', async () => {
    const request = vi.fn()
      .mockImplementationOnce(({ success }) => success({ statusCode: 503, data: {} }))
      .mockImplementationOnce(({ success }) => success({ statusCode: 200, data: { ticket: 'A'.repeat(43), expiresIn: 90 } }));
    Object.assign(wx, {
      getStorageSync: (key: string) => key === 'cuberoot:session' ? { token: 't'.repeat(20), user: { name: 'Member', wcaId: null } } : null,
      request,
    });
    const page = { ...createWebViewPageOptions('home'), ...createContext() } as any;
    page.onLoad({});
    page.onShow();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(page.data.src).toContain('/zh');
    for (const listener of networkListeners) listener({ isConnected: true, networkType: 'wifi' });
    await vi.waitFor(() => expect(page.data.src).toContain('ticket='));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('opens the full account flow if WeChat needs phone authorization from a protected feature', async () => {
    const switchTab = vi.fn();
    Object.assign(wx, {
      switchTab,
      login: ({ success }: WechatMiniprogram.LoginOption) => success?.({ code: 'login-code', errMsg: 'login:ok' }),
      request: ({ success }: { success(value: unknown): void }) =>
        success({ statusCode: 409, data: { code: 'WECHAT_PHONE_REQUIRED' } }),
    });
    const page = { ...createWebViewPageOptions('training', { requireMiniProgramSession: true }), ...createContext() } as any;
    page.onLoad({});
    await page.loginWithMiniProgram();
    expect(switchTab).toHaveBeenCalledWith({ url: '/pages/account/index', fail: expect.any(Function) });
    const navigateTo = vi.fn();
    Object.assign(wx, { navigateTo });
    const { resumeRequiredSessionDestination } = await import('../src/lib/required-session');
    expect(resumeRequiredSessionDestination()).toBe(true);
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/training/index' }));
  });

  it('ignores unrelated web-view messages', () => {
    const removeStorageSync = vi.fn();
    vi.stubGlobal('wx', { removeStorageSync });
    const context = createContext();
    const options = createWebViewPageOptions() as unknown as {
      handleWebViewMessage(
        this: WebViewPageContext,
        event: { detail: { data: unknown[] } },
      ): void;
    };

    options.handleWebViewMessage.call(context, {
      detail: { data: [{ type: 'cuberoot:session', action: 'login' }] },
    });

    expect(removeStorageSync).not.toHaveBeenCalled();
  });

  it('explains the split logout state when the website route fails to load', async () => {
    const context = createContext();

    await openWebRoute(context, 'logout');
    markWebRouteFailed(context);

    expect(context.data.errorMessage).toBe(
      '小程序已退出，网站退出暂未完成。请检查网络后重试。',
    );
    expect(context.data.canRetry).toBe(true);
  });

  it('clears an expired Mini Program session and the corresponding hosted website account', async () => {
    const token = 't'.repeat(20);
    const removeStorageSync = vi.fn();
    vi.stubGlobal('wx', {
      getStorageSync: () => ({ token, user: { name: 'CubeRoot', wcaId: null } }),
      removeStorageSync,
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        options.success({ statusCode: 401, data: { error: 'Authentication required' } });
      },
    });
    const context = createContext();

    await openWebRoute(context, 'timer');

    expect(removeStorageSync).toHaveBeenCalledWith('cuberoot:session');
    expect(context.data.src).toContain('action=logout&next=%2Fzh%2Ftimer');
  });

  it.each([200, 401])('hands off the current account when the old account gets a %s response', async statusCode => {
    const oldToken = 'o'.repeat(20);
    const newToken = 'n'.repeat(20);
    let storedSession: unknown = {
      token: oldToken,
      user: { name: 'Old account', wcaId: null },
    };
    let finishRequest: ((result: { statusCode: number; data: unknown }) => void) | undefined;
    const removeStorageSync = vi.fn();
    vi.stubGlobal('wx', {
      getStorageSync: () => storedSession,
      removeStorageSync,
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        if (finishRequest) options.success({ statusCode: 200, data: { ticket: 'B'.repeat(43), expiresIn: 90 } });
        else finishRequest = options.success;
      },
    });
    const context = createContext();
    const opening = openWebRoute(context, 'timer');

    storedSession = {
      token: newToken,
      user: { name: 'New account', wcaId: null },
    };
    finishRequest?.({
      statusCode,
      data: statusCode === 401 ? { error: 'Authentication required' } : { ticket: 'A'.repeat(43), expiresIn: 90 },
    });
    await opening;

    expect(removeStorageSync).not.toHaveBeenCalled();
    expect(storedSession).toEqual({
      token: newToken,
      user: { name: 'New account', wcaId: null },
    });
    expect(context.data.src).toContain('ticket=' + 'B'.repeat(43));
  });

  it('keeps a timed-out handoff in a retryable state instead of opening as a guest', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request() {},
    });
    const context = createContext();
    const opening = openWebRoute(context, 'timer');

    await vi.advanceTimersByTimeAsync(6_000);
    await opening;

    expect(context.data).toMatchObject({
      canRetry: true,
      errorMessage: '登录状态暂未同步，请检查网络后重试。为避免账号错位，暂不会以游客身份打开网页。',
      errorTitle: '账号同步失败',
      src: '',
    });
  });

  it('keeps a handoff route closed when local session storage cannot be read', async () => {
    const request = vi.fn();
    vi.stubGlobal('wx', {
      getStorageSync() {
        throw new Error('storage unavailable');
      },
      nextTick(callback: () => void) { callback(); },
      request,
      setNavigationBarTitle,
    });
    const context = createContext();

    await openWebRoute(context, 'timer');

    expect(request).not.toHaveBeenCalled();
    expect(context.data).toMatchObject({
      canRetry: true,
      errorTitle: '账号同步失败',
      src: '',
    });
  });

  it('keeps a server-side handoff failure retryable instead of opening as a guest', async () => {
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        options.success({ statusCode: 503, data: { error: 'temporarily unavailable' } });
      },
    });
    const context = createContext();

    await openWebRoute(context, 'timer');

    expect(context.data).toMatchObject({
      canRetry: true,
      errorTitle: '账号同步失败',
      src: '',
    });
  });

  it('keeps a network handoff failure retryable instead of opening as a guest', async () => {
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        fail(result: { errMsg: string }): void;
      }) {
        options.fail({ errMsg: 'request:fail network error' });
      },
    });
    const context = createContext();

    await openWebRoute(context, 'timer');

    expect(context.data).toMatchObject({
      canRetry: true,
      errorTitle: '账号同步失败',
      src: '',
    });
  });

  it('does not revive a web-view after a later load error cancelled the attempt', async () => {
    let finishRequest: ((result: { statusCode: number; data: unknown }) => void) | undefined;
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        finishRequest = options.success;
      },
    });
    const context = createContext();
    const opening = openWebRoute(context, 'timer');

    markWebRouteFailed(context);
    finishRequest?.({
      statusCode: 200,
      data: { ticket: 'A'.repeat(43), expiresIn: 90 },
    });
    await opening;

    expect(context.data.src).toBe('');
    expect(context.data.errorTitle).toBe('网页加载失败');
  });

  it('ignores a delayed error from an older web-view attempt', async () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      handleWebViewError(
        this: WebViewPageContext,
        event: { currentTarget: { dataset: { attempt: number } } },
      ): void;
    };
    await openWebRoute(context, 'timer');
    const oldAttempt = context.data.viewAttempt;

    options.handleWebViewError.call(context, {
      currentTarget: { dataset: { attempt: oldAttempt } },
    });
    retryWebRoute(context);
    const currentAttempt = context.data.viewAttempt;

    expect(currentAttempt).toBeGreaterThan(oldAttempt);
    options.handleWebViewError.call(context, {
      currentTarget: { dataset: { attempt: oldAttempt } },
    });
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(context.data.errorTitle).toBe('');

    options.handleWebViewError.call(context, {
      currentTarget: { dataset: { attempt: currentAttempt } },
    });
    expect(context.data.src).toBe('');
    expect(context.data.errorTitle).toBe('网页加载失败');
  });

  it('does not use a handoff ticket after the local session was cleared', async () => {
    const token = 't'.repeat(20);
    let storedSession: unknown = {
      token,
      user: { name: 'CubeRoot', wcaId: null },
    };
    let finishRequest: ((result: { statusCode: number; data: unknown }) => void) | undefined;
    vi.stubGlobal('wx', {
      getStorageSync: () => storedSession,
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        finishRequest = options.success;
      },
    });
    const context = createContext();
    const opening = openWebRoute(context, 'timer');

    storedSession = null;
    finishRequest?.({
      statusCode: 200,
      data: { ticket: 'A'.repeat(43), expiresIn: 90 },
    });
    await opening;

    expect(context.data.src).toContain('action=logout&next=%2Fzh%2Ftimer');
    expect(context.data.src).not.toContain('ticket=');
  });

  it('ignores a handoff result after the page has been unloaded', async () => {
    let finishRequest: ((result: { statusCode: number; data: unknown }) => void) | undefined;
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) { callback(); },
      setNavigationBarTitle,
      request(options: {
        success(result: { statusCode: number; data: unknown }): void;
      }) {
        finishRequest = options.success;
      },
    });
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onUnload(this: WebViewPageContext): void;
    };
    const opening = openWebRoute(context, 'timer');

    options.onUnload.call(context);
    finishRequest?.({
      statusCode: 200,
      data: { ticket: 'A'.repeat(43), expiresIn: 90 },
    });
    await opening;

    expect(context.data.src).toBe('');
  });

  it('does not start a queued retry after the page has been unloaded', async () => {
    let runNextTick: (() => void) | undefined;
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) {
        runNextTick = callback;
      },
      setNavigationBarTitle,
    });
    const context = createContext();
    await openWebRoute(context, 'alg');
    markWebRouteFailed(context);
    const options = createWebViewPageOptions('alg') as unknown as {
      onUnload(this: WebViewPageContext): void;
      retry(this: WebViewPageContext): void;
    };

    options.retry.call(context);
    options.onUnload.call(context);
    runNextTick?.();

    expect(context.data.src).toBe('');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(1);
  });

  it('ignores malformed web view attempt identifiers', async () => {
    const context = createContext();
    await openWebRoute(context, 'timer');
    const currentData = { ...context.data };

    markWebRouteFailed(context, 'not-a-number');
    markWebRouteFailed(context, '');
    markWebRouteFailed(context, 0);

    expect(context.data).toEqual(currentData);
  });

  it('does not reopen an old route after the same page instance is reused', async () => {
    let runOldNextTick: (() => void) | undefined;
    vi.stubGlobal('wx', {
      getStorageSync: () => null,
      removeStorageSync: vi.fn(),
      nextTick(callback: () => void) {
        runOldNextTick = callback;
      },
      setNavigationBarTitle,
    });
    const context = createContext();
    const options = createWebViewPageOptions() as unknown as {
      onLoad(this: WebViewPageContext, query: { key: string }): void;
      onUnload(this: WebViewPageContext): void;
      retry(this: WebViewPageContext): void;
    };

    options.onLoad.call(context, { key: 'alg' });
    await Promise.resolve();
    markWebRouteFailed(context);
    options.retry.call(context);
    options.onUnload.call(context);
    options.onLoad.call(context, { key: 'timer' });
    await Promise.resolve();

    runOldNextTick?.();
    await Promise.resolve();
    expect(context.data.routeKey).toBe('timer');
    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(setNavigationBarTitle).toHaveBeenCalledTimes(2);
  });

  it('does not open a route after the page has been unloaded', async () => {
    const request = vi.fn();
    vi.stubGlobal('wx', {
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { name: 'CubeRoot', wcaId: null },
      }),
      nextTick(callback: () => void) { callback(); },
      removeStorageSync: vi.fn(),
      request,
      setNavigationBarTitle,
    });
    const context = createContext();
    const initialData = { ...context.data };
    const options = createWebViewPageOptions('timer') as unknown as {
      onUnload(this: WebViewPageContext): void;
    };

    options.onUnload.call(context);

    await expect(openWebRoute(context, 'timer')).resolves.toBe(false);
    expect(context.data).toEqual(initialData);
    expect(request).not.toHaveBeenCalled();
    expect(setNavigationBarTitle).not.toHaveBeenCalled();
  });

  it('allows a page instance to load again after a completed lifecycle', () => {
    const context = createContext();
    const options = createWebViewPageOptions('timer') as unknown as {
      onLoad(this: WebViewPageContext, options: Record<string, string>): void;
      onUnload(this: WebViewPageContext): void;
    };

    options.onUnload.call(context);
    options.onLoad.call(context, {});

    expect(context.data.src).toBe('https://cuberoot.me/zh/timer#wechat_redirect');
    expect(setNavigationBarTitle).toHaveBeenCalledWith({ title: '计时' });
  });
});

// Route/session tests isolate the appearance URL transport, covered by preferences.test.ts.
vi.mock('../src/lib/preferences', () => ({ readNativePreferences: () => null, withNativePreferences: (url: string) => url }));
