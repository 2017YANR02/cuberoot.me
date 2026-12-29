import { afterEach, describe, expect, it, vi } from 'vitest';

describe('Mini Program web-view bridge', () => {
  it.each(['MicroMessenger miniProgram', 'MicroMessenger'])('returns to the native Tools tab from %s', async (userAgent) => {
    const switchTab = vi.fn((options: { success(): void }) => options.success());
    const navigateTo = vi.fn((options: { success(): void }) => options.success());
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout, setTimeout, navigator: { userAgent },
      wx: { miniProgram: {
        navigateTo, switchTab,
        getEnv: (callback: (env: object) => void) => callback({ miniprogram: true }),
      } },
    });
    const { openMiniProgramHome } = await import('@/lib/miniprogram-bridge');
    await expect(openMiniProgramHome()).resolves.toBe(true);
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/web/index?nativeTab=tools&path=%2F' }));
    await expect(openMiniProgramHome('account')).resolves.toBe(true);
    expect(switchTab).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/account/index' }));
    expect(navigateTo).toHaveBeenCalledOnce();
  });

  it('uses the native account adapter if a WeChat version rejects the direct tab switch', async () => {
    const switchTab = vi.fn((options: { fail(error: object): void }) => options.fail({}));
    const navigateTo = vi.fn((options: { success(): void }) => options.success());
    vi.stubGlobal('window', {
      addEventListener: vi.fn(), clearTimeout, setTimeout, navigator: { userAgent: 'MicroMessenger miniProgram' },
      wx: { miniProgram: { switchTab, navigateTo } },
    });
    const { openMiniProgramHome } = await import('@/lib/miniprogram-bridge');
    await expect(openMiniProgramHome('account')).resolves.toBe(true);
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/web/index?nativeTab=account' }));
  });

  it('keeps ordinary WeChat browser home navigation on the website', async () => {
    const switchTab = vi.fn();
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout, setTimeout, navigator: { userAgent: 'MicroMessenger' },
      wx: { miniProgram: {
        navigateTo: vi.fn(), switchTab,
        getEnv: (callback: (env: object) => void) => callback({ miniprogram: false }),
      } },
    });
    const { openMiniProgramHome } = await import('@/lib/miniprogram-bridge');
    await expect(openMiniProgramHome()).resolves.toBe(false);
    expect(switchTab).not.toHaveBeenCalled();
  });

  it.each(['success', 'fail', 'switched'] as const)('reopens the WeChat account tab for WCA linking on iOS: %s', async result => {
    const navigateTo = vi.fn();
    const reLaunch = vi.fn((options: { url: string; success(): void; fail(): void }) => options[result === 'success' ? 'success' : 'fail']());
    const ticket = 'a'.repeat(43);
    const url = 'https://cuberoot.me/auth/miniprogram/wca-link?ticket=' + ticket;
    const getEnv = vi.fn((cb: (env: object) => void) => cb({ miniprogram: true }));
    vi.stubGlobal('window', {
      addEventListener: vi.fn(), clearTimeout, setTimeout, navigator: { userAgent: 'iPhone MicroMessenger' },
      wx: { miniProgram: { navigateTo, reLaunch, getEnv } },
    });
    let marker = 'native-session';
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'cuberoot_web_session_marker' ? marker : null });
    const removeItem = vi.fn();
    vi.stubGlobal('sessionStorage', { getItem: (key: string) => key === 'wca_oauth_intent' ? 'link' : null, removeItem });
    vi.stubGlobal('fetch', vi.fn(async () => {
      if (result === 'switched') marker = 'different-session';
      return Response.json({ ticket, url });
    }));
    const { authActions } = await import('@/lib/auth-store');
    const pending = authActions.loginWithWca();
    if (result === 'success') await expect(pending).resolves.toBeUndefined();
    else await expect(pending).rejects.toThrow('WCA link unavailable');
    expect(removeItem).toHaveBeenCalledWith('wca_oauth_intent');
    expect(getEnv).toHaveBeenCalledOnce();
    expect(navigateTo).not.toHaveBeenCalled();
    if (result === 'switched') {
      expect(reLaunch).not.toHaveBeenCalled();
      return;
    }
    expect(reLaunch.mock.calls[0][0].url).toBe(`/pages/account/index?wcaLink=${ticket}&wcaUrl=${encodeURIComponent(url)}`);
  });

  it('opens native WeChat order checkout without forwarding credentials or an arbitrary URL', async () => {
    const navigateTo = vi.fn((options: { success(): void }) => options.success());
    vi.stubGlobal('window', { addEventListener: vi.fn(), clearTimeout, setTimeout, navigator: { userAgent: 'MicroMessenger miniProgram' }, wx: { miniProgram: { navigateTo } } });
    const { openMiniProgramOrderPayment } = await import('@/lib/miniprogram-bridge');
    const id = '11111111-1111-4111-8111-111111111111';
    await expect(openMiniProgramOrderPayment(id)).resolves.toBe(true);
    expect(navigateTo.mock.calls[0][0]).toMatchObject({ url: `/pages/payment/index?orderId=${id}` });
    await expect(openMiniProgramOrderPayment('https://example.com')).resolves.toBe(false);
    expect(navigateTo).toHaveBeenCalledTimes(1);
  });

  it.each(['toutiaomicroapp', 'MicroMessenger'])('does not invoke WeChat payment in unsupported container %s', async (userAgent) => {
    const navigateTo = vi.fn();
    vi.stubGlobal('window', { addEventListener: vi.fn(), clearTimeout, setTimeout, navigator: { userAgent }, wx: { miniProgram: { navigateTo, getEnv: (callback: (env: object) => void) => callback({ miniprogram: false }) } } });
    const { openMiniProgramOrderPayment } = await import('@/lib/miniprogram-bridge');
    await expect(openMiniProgramOrderPayment('11111111-1111-4111-8111-111111111111')).resolves.toBe(false);
    expect(navigateTo).not.toHaveBeenCalled();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('notifies the native session store and returns after website logout', async () => {
    const postMessage = vi.fn();
    const navigateBack = vi.fn();
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout,
      navigator: { userAgent: 'MicroMessenger miniProgram' },
      setTimeout,
      wx: {
        miniProgram: {
          navigateBack,
          navigateTo: vi.fn(),
          postMessage,
        },
      },
    });
    const { notifyMiniProgramLogout } = await import('@/lib/miniprogram-bridge');

    await expect(notifyMiniProgramLogout()).resolves.toBe(true);
    expect(postMessage).toHaveBeenCalledWith({
      data: { type: 'cuberoot:session', action: 'logout' },
    });
    expect(navigateBack).toHaveBeenCalledWith({ delta: 1, fail: expect.any(Function) });
    expect(postMessage.mock.invocationCallOrder[0]).toBeLessThan(
      navigateBack.mock.invocationCallOrder[0],
    );
  });

  it.each(['tools', 'timer', 'no-stack', 'throw'] as const)('flushes logout by recreating the account tab at a root page: %s', async scenario => {
    const postMessage = vi.fn();
    const reLaunch = vi.fn();
    const navigateBack = vi.fn(({ fail }) => {
      if (scenario === 'throw') throw new Error('no parent');
      fail({ errMsg: 'no parent' });
    });
    vi.stubGlobal('sessionStorage', { getItem: (key: string) => key === 'cuberoot.native-tab' ? scenario : null });
    vi.stubGlobal('window', {
      addEventListener: vi.fn(), clearTimeout, setTimeout, navigator: { userAgent: 'MicroMessenger miniProgram' },
      wx: { miniProgram: { navigateBack, navigateTo: vi.fn(), postMessage, reLaunch } },
    });
    const { notifyMiniProgramLogout } = await import('@/lib/miniprogram-bridge');
    await expect(notifyMiniProgramLogout()).resolves.toBe(true);
    expect(navigateBack).toHaveBeenCalledTimes(scenario === 'tools' || scenario === 'timer' ? 0 : 1);
    expect(reLaunch).toHaveBeenCalledWith({ url: '/pages/account/index' });
    expect(postMessage.mock.invocationCallOrder[0]).toBeLessThan(reLaunch.mock.invocationCallOrder[0]);
  });

  it('does nothing in an ordinary browser', async () => {
    const postMessage = vi.fn();
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout,
      navigator: { userAgent: 'Mozilla/5.0' },
      setTimeout,
      wx: { miniProgram: { navigateTo: vi.fn(), postMessage } },
    });
    const { notifyMiniProgramLogout } = await import('@/lib/miniprogram-bridge');

    await expect(notifyMiniProgramLogout()).resolves.toBe(false);
    expect(postMessage).not.toHaveBeenCalled();
  });

  it.each([
    'MicroMessenger miniProgram',
    'toutiaomicroapp',
  ])('blocks external commerce in a confirmed Mini Program: %s', async (userAgent) => {
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      navigator: { userAgent },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');

    await expect(isMiniProgramCommerceRestricted()).resolves.toBe(true);
  });

  it('keeps external commerce available in an ordinary browser', async () => {
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      navigator: { userAgent: 'Mozilla/5.0' },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');

    await expect(isMiniProgramCommerceRestricted()).resolves.toBe(false);
  });

  it('restricts a runtime-marked Mini Program even without a user-agent marker', async () => {
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      __wxjs_environment: 'miniprogram',
      navigator: { userAgent: 'MicroMessenger' },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');
    await expect(isMiniProgramCommerceRestricted()).resolves.toBe(true);
  });

  it.each([false, true])('uses getEnv instead of mistaking the iOS WeChat browser for a Mini Program (%s)', async (miniprogram) => {
    let reply!: (env: { miniprogram: boolean }) => void;
    const getEnv = vi.fn((callback: typeof reply) => { reply = callback; });
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout, setTimeout,
      navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) MicroMessenger/8.0' },
      wx: { miniProgram: { navigateTo: vi.fn(), getEnv } },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');
    const resolved = vi.fn();
    const result = isMiniProgramCommerceRestricted().then(resolved);
    await vi.waitFor(() => expect(getEnv).toHaveBeenCalledTimes(1));
    expect(resolved).not.toHaveBeenCalled();
    reply({ miniprogram });
    await result;
    expect(resolved).toHaveBeenCalledWith(miniprogram);
  });

  it('does not classify an ordinary browser as a Mini Program just because the SDK is installed', async () => {
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout, setTimeout,
      navigator: { userAgent: 'Mozilla/5.0' },
      wx: { miniProgram: { navigateTo: vi.fn(), getEnv: (cb: (env: object) => void) => cb({ miniprogram: false }) } },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');
    await expect(isMiniProgramCommerceRestricted()).resolves.toBe(false);
  });

  it('does not leave checkout stuck when an unmarked SDK never responds', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { addEventListener: vi.fn(),
      clearTimeout, setTimeout,
      navigator: { userAgent: 'MicroMessenger' },
      wx: { miniProgram: { navigateTo: vi.fn(), getEnv: vi.fn() } },
    });
    const { isMiniProgramCommerceRestricted } = await import('@/lib/miniprogram-bridge');
    const result = isMiniProgramCommerceRestricted();
    await vi.advanceTimersByTimeAsync(2000);
    await expect(result).resolves.toBe(false);
  });
});
