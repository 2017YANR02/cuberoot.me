import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

import accountConfig from '../src/pages/account/index.json';
import appConfig from '../src/app.json';

interface AccountPageData {
  showFullSpace?: boolean;
  spaceFollows: { followed: { id: string }[]; available: { id: string }[]; busy: boolean };
  accountError: string;
  accountSection: string;
  accountLinkPending: boolean;
  accountLinkRequired: boolean;
  accountLinkCodeMode: boolean;
  accountCanCreate: boolean;
  wechatPhoneRequired: boolean;
  wechatPhoneSupported: boolean;
  phoneAccountFound: boolean;
  existingOnly: boolean;
  accountLinkCode: string;
  accountLinkTargetId: number | null;
  accountLinkTargetName: string;
  agreementAccepted: boolean;
  displayName: string;
  editingName: boolean;
  nameDraft: string;
  nameBusy: boolean;
  identityRows: Array<{ key: string; label: string; handle: string }>;
  identitiesOpen: boolean;
  identitiesBusy: boolean;
  identitiesError: string;
  hasPassword: boolean;
  isTimelineEntry: boolean;
  loginBusy: boolean;
  loginError: string;
  loginRequired: boolean;
  loginStorageUnavailable: boolean;
  browserLoginPending: boolean;
  canOpenLinkWebsite: boolean;
  uidText: string;
  wcaId: string;
}

interface AccountPage {
  copyAccountId(): void;
  toggleSpaceFollow(event: { currentTarget: { dataset: { id: string; action: string } } }): Promise<void>;
  signOut(): void;
  loadIdentities(): Promise<void>;
  toggleIdentities(): void;
  editDisplayName(): void;
  saveDisplayName(): Promise<void>;
  onHide(): void;
  createAccount(): Promise<void>;
  beginPhoneAuthorization(): void;
  authorizePhone(event: { detail?: { code?: unknown; errMsg?: unknown } }): Promise<void>;
  confirmPhoneAccount(): Promise<void>;
  cancelIdentityChoice(): void;
  clearLinkCode(): void;
  confirmLinkCode(): Promise<void>;
  previewLinkCode(): Promise<void>;
  openLinkCodeWebsite(): void;
  openEmailLinkCode(): void;
  onLinkCodeInput(event: { detail: { value: string } }): void;
  data: AccountPageData;
  linkExistingAccount(): void;
  loginWithMiniProgram(): Promise<void>;
  onLoad(options?: Record<string, unknown>): void;
  onShareAppMessage(): WechatMiniprogram.Page.ICustomShareContent;
  onShareTimeline(): WechatMiniprogram.Page.ICustomTimelineContent;
  onShow(): void;
  onUnload(): void;
  openAccount(): void;
  selectAccountSection(event: { currentTarget: { dataset: { section: string } } }): void;
  changeAppearanceOption(event: { currentTarget: { dataset: { field: string } }; detail: { value: string } }): void;
  changeAppearanceContrast(event: { detail: { value: boolean } }): void;
  changeAppearanceBackground(event: { currentTarget: { dataset: { id: string } } }): void;
  changeAppearanceHex(event: { detail: { value: string } }): void;
  openPolicy(event?: { currentTarget: { dataset: { policy?: string } } }): void;
  retryMiniProgramSession(): void;
  setData(data: Partial<AccountPageData>): void;
  toggleAgreement(): void;
  cancelAgreementLogin(): void;
  confirmAgreementLogin(): Promise<void>;
}

async function loadPage(
  api: Record<string, unknown>,
  target: 'wechat' | 'douyin' = 'wechat',
  detail = false,
): Promise<AccountPage> {
  let page: AccountPage | undefined;
  vi.stubGlobal('__MINI_PROGRAM_TARGET__', target);
  vi.stubGlobal(target === 'douyin' ? 'tt' : 'wx', api);
  vi.stubGlobal('Page', (options: AccountPage) => {
    page = options;
  });
  if (detail) await import('../src/pages/account-detail/index');
  else await import('../src/pages/account/index');
  if (!page) throw new Error('account page was not registered');
  page.setData = function setData(data) {
    this.data = { ...this.data, ...data };
  };
  return page;
}

function normalLaunchOptions() {
  return { scene: 1001 };
}

describe('mini program account page', () => {
  it('keeps the Douyin account sections inline and Settings available signed out', async () => {
    const storage = new Map();
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: [...storage.keys()] }),
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
      getLaunchOptionsSync: normalLaunchOptions,
      navigateTo,
    }, 'douyin');
    page.onLoad();
    const select = (section: string) => page.selectAccountSection({ currentTarget: { dataset: { section } } });
    select('security');
    expect(page.data.accountSection).toBe('home');
    select('settings');
    expect(page.data.accountSection).toBe('settings');
    const change = (field: string, value: string) => page.changeAppearanceOption({ currentTarget: { dataset: { field } }, detail: { value } });
    change('locale', '0');
    change('theme', '1');
    change('accent', '1');
    change('backdrop', '1');
    page.changeAppearanceBackground({ currentTarget: { dataset: { id: '08' } } });
    change('backdrop', '0');
    change('backdrop', '1');
    page.changeAppearanceContrast({ detail: { value: true } });
    expect(storage.get('cuberoot.locale.v1')).toBe('en');
    expect(storage.get('cuberoot.preferences.v1')).toMatchObject({
      locale: 'en', theme: 'dark', accent: 'blue', darkBackground: '08', contrast: 'soft',
    });
    expect(storage.get('cuberoot.appearance.v1')).toMatchObject({
      scheme: 'dark', backgrounds: { dark: { id: '08' } }, softBackground: true,
    });
    expect(navigateTo).not.toHaveBeenCalled();
    select('home');
    storage.set('cuberoot:session', { token: 's'.repeat(20), user: { uid: 42, name: 'Member', wcaId: null, avatar: '' } });
    page.onShow();
    select('space');
    expect(page.data.accountSection).toBe('space');
    expect(navigateTo).not.toHaveBeenCalled();
    expect(page.data.showFullSpace).toBe(false);
    select('security');
    expect(page.data.accountSection).toBe('security');
  });

  it.each(['wechat', 'douyin'] as const)('revalidates the cached account and ignores expired responses for a previous login on %s', async target => {
    const account = (name: string, uid: number) => ({
      token: name.repeat(20), user: { uid, name, avatar: '', wcaId: null },
    });
    let stored: ReturnType<typeof account> | null = account('A', 1);
    let finish!: (statusCode: number) => void;
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: stored ? ['cuberoot:session'] : [] }),
      getStorageSync: (key: string) => key === 'cuberoot:session' ? stored : null,
      removeStorageSync: () => { stored = null; },
      getLaunchOptionsSync: normalLaunchOptions,
      request: (options: { success(value: unknown): void }) => {
        finish = statusCode => options.success({ statusCode, data: {} });
      },
    }, target);
    page.onLoad();
    page.onShow();
    stored = account('B', 2);
    finish(401);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(stored?.user.name).toBe('B');
    page.onShow();
    finish(503);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(page.data.displayName).toBe('B');
    page.onShow();
    finish(401);
    await vi.waitFor(() => expect(page.data.loginRequired).toBe(true));
    expect(stored).toBeNull();
  });

  it('reads and updates Douyin space follows through the signed-in account', async () => {
    const token = 's'.repeat(20);
    const session = { token, user: { uid: 42, name: 'Member', wcaId: null, avatar: '' } };
    const followed = new Set(['EarlierOpen']);
    const setClipboardData = vi.fn();
    const request = vi.fn((options: { url: string; method: string; header: Record<string, string>; success(value: unknown): void }) => {
      if (options.url.endsWith('/comp/announced')) {
        expect(options.header.Authorization).toBeUndefined();
        options.success({ statusCode: 200, data: { comps: [{ id: 'NewOpen', name: 'New Open', city: 'Rome', start_date: '2026-12-01', end_date: '2026-12-02' }] } });
        return;
      }
      expect(options.header.Authorization).toBe('Bearer ' + token);
      if (options.method === 'PUT') followed.add('NewOpen');
      if (options.method === 'DELETE') followed.delete('NewOpen');
      options.success({ statusCode: 200, data: { compIds: [...followed] } });
    });
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: ['cuberoot:session'] }),
      getStorageSync: (key: string) => key === 'cuberoot:session' ? session : '',
      getLaunchOptionsSync: normalLaunchOptions, setClipboardData, request,
    }, 'douyin');
    page.onLoad();
    page.selectAccountSection({ currentTarget: { dataset: { section: 'space' } } });
    await vi.waitFor(() => expect(page.data.spaceFollows.available).toMatchObject([{ id: 'NewOpen' }]));
    expect(page.data.spaceFollows.followed).toMatchObject([{ id: 'EarlierOpen' }]);
    page.copyAccountId();
    expect(setClipboardData).toHaveBeenCalledWith({ data: '42' });
    const change = (action: string) => page.toggleSpaceFollow({ currentTarget: { dataset: { id: 'NewOpen', action } } });
    await change('follow');
    expect(page.data.spaceFollows.followed).toHaveLength(2);
    await change('unfollow');
    expect(page.data.spaceFollows.followed).toMatchObject([{ id: 'EarlierOpen' }]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: expect.stringMatching(/comp\/follows\/NewOpen$/), method: 'DELETE' }));
    page.onHide();
    expect(page.data.spaceFollows.followed).toEqual([]);
  });

  it('opens WeChat space and security directly on the website and keeps settings native', async () => {
    const storage = new Map();
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: [...storage.keys()] }),
      getStorageSync: (key: string) => storage.get(key),
      getLaunchOptionsSync: normalLaunchOptions,
      navigateTo,
    });
    page.onLoad();
    const select = (section: string) => page.selectAccountSection({ currentTarget: { dataset: { section } } });
    select('security');
    select('anything');
    expect(navigateTo).not.toHaveBeenCalled();
    select('settings');
    expect(navigateTo).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/pages/account-detail/index?section=settings' }));
    storage.set('cuberoot:session', { token: 's'.repeat(20), user: { uid: 42, name: 'Member', wcaId: null, avatar: '' } });
    page.onShow();
    select('space');
    expect(navigateTo).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/pages/web/index?key=account' }));
    select('security');
    expect(navigateTo).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/pages/web/index?key=account-security' }));
    expect(page.data.accountSection).toBe('home');
    expect(appConfig.pages).toContain('pages/account-detail/index');
    expect(appConfig.tabBar.list.map(tab => tab.pagePath)).not.toContain('pages/account-detail/index');
  });

  it('replaces the old WeChat security detail without adding a back step', async () => {
    const redirectTo = vi.fn();
    const page = await loadPage({ getLaunchOptionsSync: normalLaunchOptions, redirectTo }, 'wechat', true);
    page.onLoad({ section: 'security' });
    expect(redirectTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/web/index?key=account-security' }));
  });

  it.each([['settings', '外观']])(
    'sets the WeChat native title for %s and renders the requested section', async (section, title) => {
      const setNavigationBarTitle = vi.fn();
      const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
      const page = await loadPage({
        getStorageInfoSync: () => ({ keys: ['cuberoot:session'] }),
        getStorageSync: (key: string) => key === 'cuberoot:session'
          ? { token: 's'.repeat(20), user: { uid: 42, name: 'Member', avatar: '', wcaId: null } } : undefined,
        getLaunchOptionsSync: normalLaunchOptions,
        setNavigationBarTitle, navigateTo,
      }, 'wechat', true);
      page.onLoad({ section });
      page.onShow();
      expect(page.data.accountSection).toBe(section);
      expect(setNavigationBarTitle).toHaveBeenLastCalledWith({ title });
      expect(page.data.loginRequired).toBe(false);
    },
  );

  it.each(['encoded', 'decoded', 'mismatched', 'foreign', 'malformed', 'open-failed'] as const)(
    'validates WCA handoff after decoding and copies only the matching ticket URL: %s', async scenario => {
      const ticket = 'a'.repeat(43);
      const url = 'https://cuberoot.me/auth/miniprogram/wca-link?ticket=' + ticket;
      const openUrl = vi.fn(({ success, fail }) => scenario === 'open-failed' ? fail() : success());
      const setClipboardData = vi.fn(({ success }) => success());
      const showModal = vi.fn();
      const page = await loadPage({
        getStorageSync: (key: string) => key === 'cuberoot:session'
          ? { token: 't'.repeat(20), user: { uid: 12, name: 'Member', wcaId: null } } : null,
        getLaunchOptionsSync: normalLaunchOptions, setNavigationBarTitle: vi.fn(),
        showShareMenu: vi.fn(), openUrl, setClipboardData, showModal,
      });
      const wcaUrl = scenario === 'decoded' ? url : scenario === 'malformed' ? '%xx'
        : encodeURIComponent(scenario === 'foreign' ? url.replace('cuberoot.me', 'example.org')
          : scenario === 'mismatched' ? url.replace(ticket, 'b'.repeat(43)) : url);
      page.onLoad({ wcaLink: ticket, wcaUrl });
      if (['mismatched', 'foreign', 'malformed'].includes(scenario)) {
        expect(openUrl).not.toHaveBeenCalled();
        expect(page.data.accountError).toContain('WCA');
      } else expect(openUrl).toHaveBeenCalledWith(expect.objectContaining({ url }));
      if (scenario === 'open-failed') {
        await vi.waitFor(() => expect(showModal).toHaveBeenCalledOnce());
        expect(setClipboardData).toHaveBeenCalledWith(expect.objectContaining({ data: url }));
      } else expect(setClipboardData).not.toHaveBeenCalled();
    },
  );

  it('does not open or copy a legacy WCA browser authorization in Douyin', async () => {
    const openUrl = vi.fn(), setClipboardData = vi.fn(), request = vi.fn();
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: [] }), getStorageSync: () => null,
      getLaunchOptionsSync: normalLaunchOptions, setNavigationBarTitle: vi.fn(),
      showShareMenu: vi.fn(), openUrl, setClipboardData, request,
    }, 'douyin');
    page.onLoad({ wcaLink: 'a'.repeat(43), wcaUrl: 'https://www.worldcubeassociation.org/oauth/authorize' });
    expect(openUrl).not.toHaveBeenCalled();
    expect(setClipboardData).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
    expect(page.data.loginRequired).toBe(true);
  });
  it.each(['confirm', 'cancel', 'switch', 'hide', 'storage-failure'] as const)('signs out only the confirmed current native session: %s', async scenario => {
    let session: unknown = { token: 't'.repeat(20), user: { uid: 12, name: 'Member', wcaId: null } };
    let confirm!: (result: { confirm: boolean; cancel: boolean }) => void;
    const removeStorageSync = vi.fn((key: string) => {
      expect(key).toBe('cuberoot:session');
      if (scenario === 'storage-failure') throw new Error('blocked');
      session = null;
    });
    const page = await loadPage({ getStorageSync: () => session, removeStorageSync,
      showModal(options: { success: typeof confirm }) { confirm = options.success; } });
    page.setData({ loginRequired: false });
    page.signOut();
    if (scenario === 'switch') session = { token: 'b'.repeat(20), user: { uid: 13, name: 'Other', wcaId: null } };
    if (scenario === 'hide') page.onHide();
    confirm({ confirm: scenario !== 'cancel', cancel: scenario === 'cancel' });
    confirm({ confirm: true, cancel: false });
    if (scenario === 'confirm') {
      expect(removeStorageSync).toHaveBeenCalledOnce();
      expect(page.data.loginRequired).toBe(true);
    } else if (scenario === 'storage-failure') {
      expect(page.data.loginRequired).toBe(false);
      expect(page.data.accountError).not.toBe('');
    } else expect(removeStorageSync).not.toHaveBeenCalled();
  });
  it('shows readable handles, collapses Douyin identities and clears private rows on hide', async () => {
    const session = { token: 't'.repeat(20), user: { uid: 12, name: 'Member', wcaId: null } };
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: ['cuberoot:session'] }),
      getStorageSync: () => session,
      request(options: { header: { Authorization: string }; success(value: unknown): void }) {
        expect(options.header.Authorization).toBe(`Bearer ${session.token}`);
        options.success({ statusCode: 200, data: { hasPassword: true, identities: [
          { provider: 'email', providerUid: 'member@example.com' },
          { provider: 'douyin', providerUid: 'private-openid' },
          { provider: 'douyin', providerUid: 'private-alliedid' },
        ] } });
      },
    }, 'douyin');
    page.setData({ loginRequired: false });
    await page.loadIdentities();
    expect(page.data.identityRows.map(row => row.handle)).toEqual(['member@example.com', '']);
    expect(page.data.hasPassword).toBe(true);
    expect(JSON.stringify(page.data)).not.toContain('private-openid');
    page.onHide();
    expect(page.data.identityRows).toEqual([]);
    expect(page.data.identitiesOpen).toBe(false);
  });

  it.each(['hide', 'switch', 'malformed'] as const)('does not expose identities after %s', async (scenario) => {
    let session = { token: 't'.repeat(20), user: { uid: 12, name: 'Member', wcaId: null } };
    let respond!: (value: unknown) => void;
    const page = await loadPage({
      getStorageSync: () => session,
      request(options: { success(value: unknown): void }) { respond = options.success; },
    });
    page.setData({ loginRequired: false });
    const loading = page.loadIdentities();
    if (scenario === 'hide') page.onHide();
    if (scenario === 'switch') session = { ...session, token: 'n'.repeat(20) };
    respond({ statusCode: 200, data: { hasPassword: false, identities: [{ provider: 'email', providerUid: scenario === 'malformed' ? null : 'member@example.com' }] } });
    await loading;
    expect(page.data.identityRows).toEqual([]);
    expect(page.data.identitiesBusy).toBe(false);
    if (scenario !== 'hide') expect(page.data.identitiesError).not.toBe('');
  });

  it('does not apply a display-name draft to a different session', async () => {
    let stored = { token: 't'.repeat(20), user: { uid: 12, name: 'Old', wcaId: null } };
    const request = vi.fn();
    const page = await loadPage({ getStorageSync: () => stored, request });
    page.setData({ loginRequired: false, displayName: 'Old' });
    page.editDisplayName();
    page.setData({ nameDraft: 'Changed' });
    stored = { token: 'b'.repeat(20), user: { uid: 13, name: 'Other', wcaId: null } };
    await page.saveDisplayName();
    expect(request).not.toHaveBeenCalled();
    expect(page.data.editingName).toBe(false);
    expect(page.data.displayName).toBe('Other');
  });

  it('clears a hidden name editor and ignores its late save response', async () => {
    const session = { token: 't'.repeat(20), user: { uid: 12, name: 'Old', wcaId: null } };
    let respond!: (value: unknown) => void;
    const setStorageSync = vi.fn();
    const page = await loadPage({
      getStorageSync: () => session, setStorageSync,
      request(options: { success(value: unknown): void }) { respond = options.success; },
    });
    page.setData({ loginRequired: false, displayName: 'Old' });
    page.editDisplayName();
    page.setData({ nameDraft: 'Changed' });
    const saving = page.saveDisplayName();
    page.onHide();
    respond({ statusCode: 200, data: { token: 'n'.repeat(20), user: { ...session.user, name: 'Changed', avatar: '' } } });
    await saving;
    expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data).toMatchObject({ editingName: false, nameDraft: '', nameBusy: false, displayName: 'Old', accountError: '' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('keeps existing-account sign-in in plain user language and shows the website step first', () => {
    const source = readFileSync(new URL('../src/pages/account/page.ts', import.meta.url), 'utf8');
    const template = readFileSync(new URL('../src/pages/account/index.wxml', import.meta.url), 'utf8');
    expect(source).toContain("zh: '登录已有 CubeRoot 账号'");
    expect(source).toContain("zh: '去网站登录'");
    expect(source).toContain("zh: '输入 6 位登录码'");
    expect(source).not.toContain('小程序绑定码');
    expect(template.indexOf('bindtap="openLinkCodeWebsite"')).toBeLessThan(
      template.indexOf('class="account-link-code-row"'),
    );
    expect(template).toContain('{{copy.loginAsLabel}}{{accountLinkTargetName}}');
    const codeModeStart = template.indexOf('<block wx:elif="{{accountLinkCodeMode}}">');
    const codeModeEnd = template.indexOf('\n    <button wx:else', codeModeStart);
    expect(template.slice(codeModeStart, codeModeEnd)).not.toContain('CubeRoot ID');
  });

  async function wechatPhoneFixture(options: {
    knownPhone?: boolean;
    supported?: boolean;
    browser?: boolean;
    existingOnly?: boolean;
    linkedOnRetry?: boolean;
    onPhone?: (request: { success(value: unknown): void }) => void;
    onComplete?: (request: { success(value: unknown): void }) => void;
    modalFails?: boolean;
    onModal?: (request: { success(value: unknown): void; fail(value: unknown): void }) => void;
    approvalFails?: boolean;
  } = {}) {
    let storedSession: unknown = null;
    const ticket = 'w'.repeat(43);
    const getStorageSync = vi.fn(() => storedSession);
    const setStorageSync = vi.fn((_key: string, value: unknown) => { storedSession = value; });
    const phoneResponse = { statusCode: 409, data: { code: 'ACCOUNT_CHOICE_REQUIRED', pending: {
      ticket, provider: 'wechat', expiresInSeconds: 900,
      ...(options.knownPhone ? { phoneAccount: { id: 42, displayName: 'Original member' } } : {}),
    } } };
    const sessionResponse = { statusCode: 200, data: { token: 's'.repeat(20), user: { uid: 42, name: 'Original member', wcaId: null, avatar: '' } } };
    const request = vi.fn((request: { url: string; data?: Record<string, unknown>; success(value: unknown): void }) => {
      if (request.url.endsWith('/auth/wechat/miniprogram')) {
        if (!request.data?.phoneCode && options.linkedOnRetry && login.mock.calls.length > 1) request.success(sessionResponse);
        else if (!request.data?.phoneCode) request.success({ statusCode: 409, data: { code: 'WECHAT_PHONE_REQUIRED', error: 'phone required' } });
        else if (options.onPhone) options.onPhone(request);
        else request.success(phoneResponse);
      } else if (request.url.endsWith('/auth/identity/complete')) {
        if (options.onComplete) options.onComplete(request);
        else request.success(sessionResponse);
      } else if (request.url.endsWith('/auth/identity/link-code/preview')) request.success({ statusCode: 200, data: { user: { id: 42, displayName: 'Original member' } } });
      else if (request.url.endsWith('/auth/wechat/browser-session/approve')) request.success(options.approvalFails ? { statusCode: 503, data: {} } : { statusCode: 200, data: {} });
      else throw new Error(`Unexpected request: ${request.url}`);
    });
    const login = vi.fn((request: { success(value: unknown): void }) => request.success({ code: `fresh-login-${login.mock.calls.length}` }));
    const canIUse = vi.fn(() => options.supported !== false);
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const showModal = vi.fn((request: { success(value: unknown): void; fail(value: unknown): void }) => {
      if (options.onModal) options.onModal(request);
      else if (options.modalFails) request.fail({ errMsg: 'modal failed' });
      else request.success({ confirm: true });
    });
    const page = await loadPage({ getStorageSync, setStorageSync, removeStorageSync: vi.fn(), login, request, canIUse, navigateTo, showModal,
      exitMiniProgram: vi.fn((request: { fail(): void }) => request.fail()), showShareMenu: vi.fn() });
    page.onLoad(options.browser ? { browserLogin: 'b'.repeat(43), ...(options.existingOnly ? { existingOnly: '1' } : {}) } : {});
    expect(login).not.toHaveBeenCalled();
    page.toggleAgreement();
    await page.loginWithMiniProgram();
    const authorize = async () => { page.beginPhoneAuthorization(); await page.authorizePhone({ detail: { code: 'realtime-phone-proof', errMsg: 'getRealtimePhoneNumber:ok' } }); };
    return { page, authorize, request, login, canIUse, setStorageSync, getStorageSync, navigateTo, phoneResponse, sessionResponse, ticket };
  }

  it('lets guests read both policies or decline without starting sign-in', async () => {
    const login = vi.fn();
    const navigateTo = vi.fn((options: { complete(): void }) => options.complete());
    const page = await loadPage({ login, getStorageSync: () => null, navigateTo, showShareMenu: vi.fn() });
    page.onLoad();
    expect(page.data).toMatchObject({ agreementAccepted: false, canOpenLinkWebsite: true, loginButtonLabel: '登录 CubeRoot' });
    page.openPolicy({ currentTarget: { dataset: { policy: 'terms' } } });
    page.openPolicy();
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/privacy/index?document=terms' }));
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/privacy/index?document=privacy' }));
    await page.loginWithMiniProgram();
    expect(page.data).toMatchObject({ agreementAccepted: false, agreementDialogOpen: true });
    page.cancelAgreementLogin();
    await page.confirmAgreementLogin();
    expect(login).not.toHaveBeenCalled();
    expect(page.data.agreementAccepted).toBe(false);
  });

  it('invalidates a pending phone authorization when consent is withdrawn', async () => {
    const { page, request, authorize } = await wechatPhoneFixture();
    page.beginPhoneAuthorization();
    page.toggleAgreement();
    await authorize();
    page.toggleAgreement();
    await page.authorizePhone({ detail: { code: 'late-proof' } });
    expect(request).toHaveBeenCalledOnce();
  });

  it('uses only the realtime native phone capability and keeps provider proofs out of view and storage', async () => {
    const fixture = await wechatPhoneFixture();
    expect(fixture.canIUse).toHaveBeenCalledWith('button.open-type.getRealtimePhoneNumber');
    expect(fixture.page.data.wechatPhoneRequired).toBe(true);
    expect(fixture.request.mock.calls[0][0].data).toEqual({ code: 'fresh-login-1' });
    await fixture.authorize();
    expect(fixture.request.mock.calls[1][0].data).toEqual({ code: 'fresh-login-2', phoneCode: 'realtime-phone-proof' });
    expect(fixture.page.data).toMatchObject({ accountLinkRequired: true, accountCanCreate: true, wechatPhoneRequired: false, phoneAccountFound: false });
    expect(fixture.setStorageSync).not.toHaveBeenCalled();
    const view = JSON.stringify(fixture.page.data);
    expect(view).not.toContain(fixture.ticket); expect(view).not.toContain('realtime-phone-proof'); expect(view).not.toContain('fresh-login');
    const template = readFileSync(new URL('../src/pages/account/index.wxml', import.meta.url), 'utf8');
    expect(template).toContain('open-type="getRealtimePhoneNumber"');
    expect(template).toContain('bindgetrealtimephonenumber="authorizePhone"');
    expect(template).not.toContain('open-type="getPhoneNumber"');
  });

  it.each([undefined, {}, { code: '' }, { code: 123 }, { code: 'x'.repeat(513) }, { code: 'invalid\ncode' }, { errMsg: 'getRealtimePhoneNumber:fail user deny' }, { code: 'unexpected', errMsg: 'getRealtimePhoneNumber:fail' }])('does not send denied or invalid phone callbacks (%j)', async (detail) => {
    const { page, request, setStorageSync } = await wechatPhoneFixture();
    page.beginPhoneAuthorization(); await page.authorizePhone({ detail });
    expect(request).toHaveBeenCalledOnce(); expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data.wechatPhoneRequired).toBe(true); expect(page.data.loginBusy).toBe(false);
    expect(page.data.loginError).toContain('尚未完成手机号授权');
  });

  it('leaves other sign-in available when realtime phone is unsupported, without quick authorization fallback', async () => {
    const { page, authorize, request, navigateTo } = await wechatPhoneFixture({ supported: false });
    expect(page.data.wechatPhoneSupported).toBe(false); expect(page.data.loginError).not.toBe('');
    await authorize(); expect(request).toHaveBeenCalledOnce();
    page.linkExistingAccount();
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/web/index?key=account-link' }));
  });

  it('does not accept unsolicited or repeated native callbacks', async () => {
    const { page, authorize, request } = await wechatPhoneFixture();
    await page.authorizePhone({ detail: { code: 'unsolicited' } }); expect(request).toHaveBeenCalledOnce();
    await authorize(); await page.authorizePhone({ detail: { code: 'replayed' } });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('shows the verified phone account and sends an explicit expected-UID confirmation, never creating a duplicate', async () => {
    const { page, authorize, request, setStorageSync, ticket } = await wechatPhoneFixture({ knownPhone: true });
    await authorize();
    expect(page.data).toMatchObject({ phoneAccountFound: true, accountLinkTargetId: 42, accountLinkTargetName: 'Original member', loginRequired: true });
    await page.createAccount(); expect(request).toHaveBeenCalledTimes(2); expect(setStorageSync).not.toHaveBeenCalled();
    await page.confirmPhoneAccount();
    expect(request.mock.calls[2][0].data).toEqual({ ticket, action: 'link_verified_phone', expectedUid: 42 });
    expect(page.data).toMatchObject({ loginRequired: false, loginBusy: false, uidText: '42' });
    expect(setStorageSync).toHaveBeenCalledOnce();
  });

  it('keeps unknown phone at an account choice until explicit create', async () => {
    const { page, authorize, request, ticket } = await wechatPhoneFixture();
    await authorize(); expect(page.data.accountLinkRequired).toBe(true);
    await page.createAccount();
    expect(request.mock.calls[2][0].data).toEqual({ ticket, action: 'create' });
    expect(page.data.loginRequired).toBe(false);
  });

  it('clears the link target on back without losing the verified phone', async () => {
    const { page, authorize, request, ticket } = await wechatPhoneFixture();
    await authorize(); page.linkExistingAccount();
    page.onLinkCodeInput({ detail: { value: '123456' } }); await page.previewLinkCode();
    page.cancelIdentityChoice();
    expect(page.data).toMatchObject({ accountLinkCodeMode: false, accountLinkRequired: true, accountLinkCode: '', accountLinkTargetId: null });
    await page.createAccount();
    expect(request.mock.calls[3][0].data).toEqual({ ticket, action: 'create' });
  });

  it('reuses linking-code preview and confirmation for an unknown phone instead of dropping the verified identity', async () => {
    const { page, authorize, request, navigateTo, ticket } = await wechatPhoneFixture();
    await authorize(); page.linkExistingAccount();
    expect(page.data.accountLinkCodeMode).toBe(true); expect(navigateTo).not.toHaveBeenCalled();
    page.onLinkCodeInput({ detail: { value: '123456' } }); await page.previewLinkCode();
    expect(request).toHaveBeenCalledTimes(3); await page.confirmLinkCode();
    expect(request.mock.calls[3][0].data).toEqual({ ticket, action: 'link_with_code', linkCode: '123456', expectedUid: 42 });
  });

  it.each(['cancel', 'unload'] as const)('ignores a native authorization callback after %s', async (action) => {
    const { page, request } = await wechatPhoneFixture();
    page.beginPhoneAuthorization();
    if (action === 'cancel') page.cancelIdentityChoice(); else page.onUnload();
    await page.authorizePhone({ detail: { code: 'late-phone' } }); await page.createAccount();
    expect(request).toHaveBeenCalledOnce();
  });

  it.each(['cancel', 'expire'] as const)('never restarts sign-in from a %s-ed verified phone choice', async (action) => {
    vi.useFakeTimers();
    const { page, authorize, request, setStorageSync } = await wechatPhoneFixture();
    await authorize();
    if (action === 'cancel') page.cancelIdentityChoice(); else await vi.advanceTimersByTimeAsync(900_001);
    await page.createAccount();
    expect(request).toHaveBeenCalledTimes(2); expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data.loginBusy).toBe(false); expect(page.data.accountLinkRequired).toBe(false);
  });

  it('ignores late authorization responses after unloading', async () => {
    let reply: ((value: unknown) => void) | undefined;
    const { page, authorize, phoneResponse, setStorageSync } = await wechatPhoneFixture({ onPhone(request) { reply = request.success; } });
    const operation = authorize(); await vi.waitFor(() => expect(reply).toBeTypeOf('function'));
    page.onUnload(); reply!(phoneResponse); await operation;
    expect(page.data.accountLinkRequired).toBe(false); expect(setStorageSync).not.toHaveBeenCalled();
  });

  it.each(['changed', 'unavailable'] as const)('does not persist a completion after session becomes %s', async (state) => {
    let reply: ((value: unknown) => void) | undefined;
    const { page, authorize, sessionResponse, setStorageSync, getStorageSync } = await wechatPhoneFixture({ onComplete(request) { reply = request.success; } });
    await authorize(); const operation = page.createAccount(); await vi.waitFor(() => expect(reply).toBeTypeOf('function'));
    getStorageSync.mockImplementation(() => { if (state === 'unavailable') throw new Error('blocked'); return { token: 'other'.repeat(5), user: { uid: 99, wcaId: null, name: 'Other' } }; });
    reply!(sessionResponse); await operation;
    expect(setStorageSync).not.toHaveBeenCalled(); expect(page.data.loginBusy).toBe(false);
  });

  it('does not send phone proof after the session changes while the native sheet is open', async () => {
    const { page, request, getStorageSync } = await wechatPhoneFixture();
    page.beginPhoneAuthorization();
    getStorageSync.mockReturnValue({ token: 'other'.repeat(5), user: { uid: 99, wcaId: null, name: 'Other' } });
    await page.authorizePhone({ detail: { code: 'late-phone' } });
    expect(request).toHaveBeenCalledOnce();
  });

  it.each(['modal', 'request'] as const)('keeps the successfully signed-in account actionable after browser approval %s fails', async (failure) => {
    const { page, authorize, setStorageSync } = await wechatPhoneFixture({ knownPhone: true, browser: true, modalFails: failure === 'modal', approvalFails: failure === 'request' });
    await authorize(); await page.confirmPhoneAccount();
    expect(setStorageSync).toHaveBeenCalledOnce();
    expect(page.data).toMatchObject({ loginRequired: false, loginBusy: false, browserLoginPending: false, uidText: '42' });
    expect(page.data.accountError).toContain('未能确认网页登录');
  });

  it('never creates from an existing-account-only browser handoff after phone authorization', async () => {
    const { page, authorize, request } = await wechatPhoneFixture({ browser: true, existingOnly: true });
    await authorize(); await page.createAccount();
    expect(page.data.existingOnly).toBe(true); expect(request).toHaveBeenCalledTimes(2);
  });

  it('resumes a browser handoff after choosing another sign-in method and returning from account linking', async () => {
    const { page, request, navigateTo } = await wechatPhoneFixture({ browser: true, linkedOnRetry: true });
    expect(page.data.browserLoginPending).toBe(true);
    page.linkExistingAccount();
    expect(page.data.accountLinkPending).toBe(true); expect(navigateTo).toHaveBeenCalledOnce();
    page.onShow();
    await vi.waitFor(() => expect(page.data.loginRequired).toBe(false));
    expect(request.mock.calls.map(([request]) => request.url.split('/auth/')[1])).toEqual([
      'wechat/miniprogram', 'wechat/miniprogram', 'wechat/browser-session/approve',
    ]);
    expect(page.data).toMatchObject({ accountLinkPending: false, browserLoginPending: false, loginBusy: false, uidText: '42' });
  });

  it('does not exit or restore a stale account when a browser approval finishes after a switch', async () => {
    let session = { token: 'a'.repeat(20), user: { uid: 42, name: 'First', wcaId: null } };
    let finish!: (value: unknown) => void;
    const exitMiniProgram = vi.fn();
    const page = await loadPage({
      getStorageSync: () => session, exitMiniProgram,
      showModal: ({ success }: any) => success({ confirm: true }),
      request: ({ success }: any) => { finish = success; },
    });
    page.onLoad({ browserLogin: 'a'.repeat(43) });
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    session = { token: 'b'.repeat(20), user: { uid: 99, name: 'Next', wcaId: null } };
    finish({ statusCode: 200, data: { ok: true } });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(exitMiniProgram).not.toHaveBeenCalled();
    expect(page.data).toMatchObject({ uidText: '99', loginBusy: false, browserLoginPending: false });
  });

  it('preserves an already signed-in account when the browser approval modal fails on initial entry', async () => {
    const session = { token: 's'.repeat(20), user: { uid: 42, name: 'Existing', wcaId: null, avatar: '' } };
    const request = vi.fn();
    const page = await loadPage({ getStorageSync: () => session, request, showShareMenu: vi.fn(),
      showModal(options: { fail(value: unknown): void }) { options.fail({ errMsg: 'modal failed' }); } });
    page.onLoad({ browserLogin: 'b'.repeat(43) });
    await vi.waitFor(() => expect(page.data.loginBusy).toBe(false));
    expect(page.data).toMatchObject({ loginRequired: false, browserLoginPending: false, uidText: '42' });
    expect(page.data.accountError).toContain('未能确认网页登录'); expect(request).not.toHaveBeenCalled();
  });

  it.each(['unload', 'changed', 'unavailable'] as const)('does not approve a stale browser session after %s during the confirmation dialog', async (state) => {
    let reply: ((value: unknown) => void) | undefined;
    const { page, authorize, getStorageSync, request } = await wechatPhoneFixture({ knownPhone: true, browser: true, onModal(options) { reply = options.success; } });
    await authorize(); const operation = page.confirmPhoneAccount();
    await vi.waitFor(() => expect(reply).toBeTypeOf('function'));
    if (state === 'unload') page.onUnload();
    else getStorageSync.mockImplementation(() => {
      if (state === 'unavailable') throw new Error('storage blocked');
      return { token: 'other'.repeat(5), user: { uid: 99, wcaId: null, name: 'Other' } };
    });
    reply!({ confirm: true }); await operation;
    expect(request.mock.calls.some(([request]) => request.url.endsWith('/approve'))).toBe(false);
    if (state !== 'unload') expect(page.data.loginBusy).toBe(false);
    if (state === 'changed') expect(page.data.uidText).toBe('99');
  });

  it.each(['INVALID_WECHAT_PHONE_CODE', 'WECHAT_PHONE_UNAVAILABLE', 'WECHAT_PHONE_UNSUPPORTED'])('leaves retry and other sign-in actionable after %s', async (code) => {
    const { page, authorize, setStorageSync } = await wechatPhoneFixture({ onPhone(request) { request.success({ statusCode: 400, data: { code, error: 'phone failed' } }); } });
    await authorize();
    expect(page.data).toMatchObject({ loginBusy: false, loginRequired: true, wechatPhoneRequired: true });
    expect(page.data.loginError).not.toBe(''); expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('does not save a session if the server returned a different account than the phone preview', async () => {
    const { page, authorize, setStorageSync } = await wechatPhoneFixture({ knownPhone: true, onComplete(request) { request.success({ statusCode: 200, data: { token: 'x'.repeat(20), user: { uid: 99, name: 'Wrong user', wcaId: null, avatar: '' } } }); } });
    await authorize(); await page.confirmPhoneAccount();
    expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data).toMatchObject({ loginRequired: true, accountLinkTargetId: 42, accountLinkTargetName: 'Original member', loginBusy: false });
    expect(page.data.loginError).toContain('账号或绑定状态已改变');
  });

  it('does not hide a failed durable session write', async () => {
    const { page, authorize, setStorageSync } = await wechatPhoneFixture();
    await authorize(); setStorageSync.mockImplementation(() => { throw new Error('storage full'); });
    await page.createAccount();
    expect(page.data.loginRequired).toBe(true); expect(page.data.loginBusy).toBe(false);
    expect(page.data.loginError).toContain('设备存储不可用');
  });

  it('does not resume a pending choice from a different account already signed in on another page', async () => {
    const { page, authorize, request, getStorageSync } = await wechatPhoneFixture();
    await authorize();
    getStorageSync.mockReturnValue({ token: 'other'.repeat(5), user: { uid: 99, wcaId: null, name: 'Other' } });
    await page.createAccount();
    expect(request).toHaveBeenCalledTimes(2);
    expect(page.data).toMatchObject({ accountLinkRequired: false, loginRequired: false, uidText: '99' });
  });

  it('handles browser modal failure after the direct-login response, without resurrecting a phone prompt', async () => {
    const { page, authorize, setStorageSync } = await wechatPhoneFixture({ browser: true, modalFails: true,
      onPhone(request) { request.success({ statusCode: 200, data: { token: 's'.repeat(20), user: { uid: 42, name: 'Linked meanwhile', wcaId: null, avatar: '' } } }); } });
    await authorize();
    expect(setStorageSync).toHaveBeenCalledOnce();
    expect(page.data).toMatchObject({ loginRequired: false, loginBusy: false, browserLoginPending: false, wechatPhoneRequired: false });
    expect(page.data.accountError).toContain('未能确认网页登录');
  });

  async function douyinChoiceFixture(overrides: {
    preview?: (options: { success(response: unknown): void }) => void;
    complete?: (options: { success(response: unknown): void }) => void;
  } = {}) {
    let storedSession: unknown = null;
    const ticket = 'p'.repeat(43);
    const getStorageInfoSync = vi.fn(() => ({ keys: storedSession === null ? [] : ['cuberoot:session'] }));
    const getStorageSync = vi.fn(() => storedSession);
    const setStorageSync = vi.fn((_key: string, value: unknown) => { storedSession = value; });
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const request = vi.fn((options: { url: string; data?: Record<string, unknown>; header?: Record<string, string>; success(response: unknown): void }) => {
      if (options.url.endsWith('/auth/douyin/miniprogram')) options.success({ statusCode: 409, data: {
        code: 'ACCOUNT_CHOICE_REQUIRED', error: 'Choose an account', pending: { ticket, provider: 'douyin', expiresInSeconds: 900 },
      } });
      else if (options.url.endsWith('/auth/identity/link-code/preview')) {
        if (overrides.preview) overrides.preview(options);
        else options.success({ statusCode: 200, data: { user: { id: 42, displayName: 'Existing member' } } });
      } else if (options.url.endsWith('/auth/identity/complete')) {
        if (overrides.complete) overrides.complete(options);
        else options.success({ statusCode: 200, data: { token: 'c'.repeat(20), user: { uid: 42, name: 'Existing member', wcaId: null, avatar: '' }, isNew: options.data?.action === 'create' } });
      } else throw new Error(`Unexpected request: ${options.url}`);
    });
    const login = vi.fn((options: { success(result: { code: string }): void }) => options.success({ code: 'douyin-proof' }));
    const page = await loadPage({ getStorageInfoSync, getStorageSync, setStorageSync, removeStorageSync: vi.fn(), login, request, navigateTo, showShareMenu: vi.fn() }, 'douyin');
    page.onLoad();
    page.toggleAgreement();
    await page.loginWithMiniProgram();
    return { page, request, login, getStorageInfoSync, getStorageSync, setStorageSync, navigateTo, ticket };
  }

  it('keeps unknown Douyin identity in memory and creates only after the explicit choice', async () => {
    const { page, request, login, setStorageSync, ticket } = await douyinChoiceFixture();
    expect(page.data.accountLinkRequired).toBe(true);
    expect(page.data.loginRequired).toBe(true);
    expect(page.data.loginBusy).toBe(false);
    expect(setStorageSync).not.toHaveBeenCalled();
    expect(JSON.stringify(page.data)).not.toContain(ticket);
    expect(request.mock.calls[0][0].data).toEqual({ code: 'douyin-proof' });
    await page.createAccount();
    expect(login).toHaveBeenCalledOnce();
    expect(request.mock.calls[1][0].data).toEqual({ ticket, action: 'create' });
    expect(page.data.loginRequired).toBe(false);
    expect(page.data.accountLinkRequired).toBe(false);
    expect(setStorageSync).toHaveBeenCalledOnce();
  });

  it('does not create or persist anything when an unknown Douyin choice is canceled', async () => {
    const { page, request, setStorageSync } = await douyinChoiceFixture();
    page.cancelIdentityChoice(); await page.createAccount();
    expect(page.data.accountLinkRequired).toBe(false);
    expect(page.data.loginRequired).toBe(true);
    expect(request).toHaveBeenCalledOnce(); expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('previews the old account and requires another explicit click before linking', async () => {
    const { page, request, setStorageSync, navigateTo, ticket } = await douyinChoiceFixture();
    page.linkExistingAccount();
    expect(page.data.accountLinkCodeMode).toBe(true);
    expect(navigateTo).not.toHaveBeenCalled();
    page.openLinkCodeWebsite();
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/account-link/index' }));
    page.onLinkCodeInput({ detail: { value: ' 123456 ' } });
    await page.previewLinkCode();
    expect(page.data.accountLinkTargetId).toBe(42);
    expect(page.data.accountLinkTargetName).toBe('Existing member');
    expect(request).toHaveBeenCalledTimes(2); expect(setStorageSync).not.toHaveBeenCalled();
    await page.confirmLinkCode();
    expect(request.mock.calls[2][0].data).toEqual({ ticket, action: 'link_with_code', linkCode: '123456', expectedUid: 42 });
    expect(request.mock.calls[2][0].header?.Authorization).toBeUndefined();
    expect(request.mock.calls.every(([options]) => !options.url.includes(ticket) && !options.url.includes('123456'))).toBe(true);
    expect(page.data.uidText).toBe('42'); expect(setStorageSync).toHaveBeenCalledOnce();
  });

  it('opens native email verification without persisting or transmitting the pending identity', async () => {
    const { page, request, setStorageSync, navigateTo, ticket } = await douyinChoiceFixture();
    page.linkExistingAccount();
    page.openEmailLinkCode();
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: '/pages/account-link/index' }));
    expect(JSON.stringify(navigateTo.mock.calls)).not.toContain(ticket);
    expect(request).toHaveBeenCalledOnce();
    expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('invalidates target confirmation whenever the entered binding code changes or clears', async () => {
    const { page, request } = await douyinChoiceFixture();
    page.linkExistingAccount(); page.onLinkCodeInput({ detail: { value: '123456' } }); await page.previewLinkCode();
    page.onLinkCodeInput({ detail: { value: '654321' } });
    expect(page.data.accountLinkTargetId).toBeNull();
    await page.confirmLinkCode(); expect(request).toHaveBeenCalledTimes(2);
    page.clearLinkCode(); expect(page.data.accountLinkCode).toBe(''); expect(page.data.accountLinkTargetName).toBe('');
  });

  it('rechecks agreement consent before explicit creation', async () => {
    const { page, request } = await douyinChoiceFixture();
    page.toggleAgreement(); await page.createAccount();
    expect(request).toHaveBeenCalledOnce();
    expect(page.data.loginError).toBe('请先阅读用户协议和隐私政策，并手动确认同意后再登录');
  });

  it('drops a Douyin link preview that returns after an account switch', async () => {
    let finish!: (response: unknown) => void;
    const { page, getStorageInfoSync, getStorageSync } = await douyinChoiceFixture({ preview: options => { finish = options.success; } });
    page.linkExistingAccount();
    page.onLinkCodeInput({ detail: { value: '123456' } });
    const preview = page.previewLinkCode();
    getStorageInfoSync.mockReturnValue({ keys: ['cuberoot:session'] });
    getStorageSync.mockReturnValue({ token: 'b'.repeat(20), user: { uid: 99, name: 'Next', wcaId: null } });
    finish({ statusCode: 200, data: { user: { id: 42, displayName: 'First' } } });
    await preview;
    expect(page.data).toMatchObject({ uidText: '99', loginBusy: false, accountLinkTargetId: null, accountLinkCode: '' });
  });

  it('expires pending Douyin identity without registering or persisting a session', async () => {
    vi.useFakeTimers();
    const { page, request, setStorageSync } = await douyinChoiceFixture();
    await vi.advanceTimersByTimeAsync(900_001); await page.createAccount();
    expect(page.data.accountLinkRequired).toBe(false);
    expect(page.data.loginError).toBe('本次登录已过期，请重新开始。');
    expect(request).toHaveBeenCalledOnce(); expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('does not persist a late create response after the page is unloaded', async () => {
    let complete!: (response: unknown) => void;
    const { page, setStorageSync } = await douyinChoiceFixture({ complete: (options) => { complete = options.success; } });
    const pending = page.createAccount();
    expect(page.data.loginBusy).toBe(true);
    page.onUnload();
    complete({ statusCode: 200, data: { token: 'c'.repeat(20), user: { uid: 42, name: 'Late', wcaId: null, avatar: '' }, isNew: true } });
    await pending;
    expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('does not let a late ordinary login overwrite a session installed by another flow', async () => {
    let storedSession: unknown = null;
    let respond!: (response: unknown) => void;
    const setStorageSync = vi.fn((_key: string, value: unknown) => { storedSession = value; });
    const page = await loadPage({
      getStorageSync: () => storedSession, setStorageSync, removeStorageSync: vi.fn(), showShareMenu: vi.fn(),
      login(options: { success(result: { code: string }): void }) { options.success({ code: 'old-proof' }); },
      request(options: { success(response: unknown): void }) { respond = options.success; },
    });
    page.onLoad();
    page.toggleAgreement();
    const pending = page.loginWithMiniProgram();
    await vi.waitFor(() => expect(respond).toBeDefined());
    const newerSession = { token: 'b'.repeat(20), user: { uid: 99, name: 'Newer account', wcaId: null, avatar: '' } };
    storedSession = newerSession;
    respond({ statusCode: 200, data: { token: 'a'.repeat(20), user: { uid: 42, name: 'Late account', wcaId: null, avatar: '' }, isNew: false } });
    await pending;
    expect(setStorageSync).not.toHaveBeenCalled();
    expect(storedSession).toBe(newerSession);
    expect(page.data.loginBusy).toBe(false);
  });

  it('does not persist a pending completion when the original empty session becomes unreadable', async () => {
    let complete!: (response: unknown) => void;
    const { page, getStorageInfoSync, setStorageSync } = await douyinChoiceFixture({ complete: (options) => { complete = options.success; } });
    const pending = page.createAccount();
    expect(page.data.loginBusy).toBe(true);
    getStorageInfoSync.mockImplementation(() => { throw new Error('storage unavailable'); });
    complete({ statusCode: 200, data: { token: 'c'.repeat(20), user: { uid: 42, name: 'Late', wcaId: null, avatar: '' }, isNew: true } });
    await pending;
    expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data.loginRequired).toBe(true);
    expect(page.data.loginBusy).toBe(false);
  });

  it('releases busy after background expiry and ignores the old preview during a new attempt', async () => {
    const replies: Array<(response: unknown) => void> = [];
    const { page } = await douyinChoiceFixture({ preview: (options) => { replies.push(options.success); } });
    page.linkExistingAccount(); page.onLinkCodeInput({ detail: { value: '123456' } });
    const oldPreview = page.previewLinkCode();
    expect(page.data.loginBusy).toBe(true);
    const expired = Date.now() + 900_001;
    vi.spyOn(Date, 'now').mockReturnValue(expired);
    // Mobile background suspension advances wall time without running timers.
    page.onShow();
    expect(page.data.loginBusy).toBe(false);
    expect(page.data.accountLinkRequired).toBe(false);
    await page.loginWithMiniProgram();
    page.linkExistingAccount(); page.onLinkCodeInput({ detail: { value: '654321' } });
    const newPreview = page.previewLinkCode();
    expect(page.data.loginBusy).toBe(true);
    replies[0]({ statusCode: 200, data: { user: { id: 42, displayName: 'Old target' } } });
    await oldPreview;
    expect(page.data.loginBusy).toBe(true);
    expect(page.data.accountLinkTargetId).toBeNull();
    replies[1]({ statusCode: 200, data: { user: { id: 55, displayName: 'New target' } } });
    await newPreview;
    expect(page.data.loginBusy).toBe(false);
    expect(page.data.accountLinkTargetId).toBe(55);
  });

  it('never installs a completion session for an account different from the preview', async () => {
    const { page, setStorageSync } = await douyinChoiceFixture({ complete: (options) => options.success({ statusCode: 200, data: { token: 'c'.repeat(20), user: { uid: 99, name: 'Wrong', wcaId: null, avatar: '' } } }) });
    page.linkExistingAccount(); page.onLinkCodeInput({ detail: { value: '123456' } }); await page.previewLinkCode(); await page.confirmLinkCode();
    expect(page.data.loginRequired).toBe(true); expect(setStorageSync).not.toHaveBeenCalled();
    expect(page.data.loginError).toBe('账号或绑定状态已改变，请先检查账号后重试。');
  });

  it('shows native WeChat login and enables both share targets', async () => {
    const setNavigationBarTitle = vi.fn();
    const showShareMenu = vi.fn();
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => null,
      setNavigationBarTitle,
      showShareMenu,
    });

    page.onLoad();

    expect(accountConfig).toEqual({ navigationBarTitleText: '', disableScroll: true });
    expect(page.data).toMatchObject({
      isTimelineEntry: false,
      loginRequired: true,
      loginStorageUnavailable: false,
    });
    expect(showShareMenu).toHaveBeenCalledWith({
      menus: ['shareAppMessage', 'shareTimeline'],
    });
    expect(setNavigationBarTitle).toHaveBeenCalledWith({ title: '我的' });
  });

  it('refreshes account text when a delayed tools locale message arrives', async () => {
    const storage = new Map<string, unknown>();
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getAppBaseInfo: () => ({ language: 'zh_CN' }),
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
      setNavigationBarTitle: vi.fn(),
    });
    vi.stubGlobal('getCurrentPages', () => [page]);
    const { receiveNativeLocale } = await import('../src/lib/i18n');
    receiveNativeLocale({ type: 'cuberoot:locale', locale: 'en' });
    expect(page.data).toMatchObject({ copy: { pageTitle: 'Me' }, loginRequired: true });
  });

  it('renders the Moments login landing without using unavailable single-page APIs', async () => {
    const getStorageSync = vi.fn();
    const login = vi.fn();
    const navigateTo = vi.fn();
    const request = vi.fn();
    const setNavigationBarTitle = vi.fn();
    const showShareMenu = vi.fn();
    const page = await loadPage({
      getLaunchOptionsSync: () => ({ scene: 1154 }),
      getStorageSync,
      login,
      navigateTo,
      request,
      setNavigationBarTitle,
      showShareMenu,
    });

    page.onLoad();
    page.onShow();
    await page.loginWithMiniProgram();
    page.openAccount();

    expect(page.data).toMatchObject({
      isTimelineEntry: true,
      loginBusy: false,
      loginRequired: true,
    });
    expect(getStorageSync).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
    expect(navigateTo).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
    expect(setNavigationBarTitle).not.toHaveBeenCalled();
    expect(showShareMenu).not.toHaveBeenCalled();
    expect(page.onShareTimeline()).toEqual({
      imageUrl: '/assets/share-cover.png',
      title: '魔方根CubeRoot',
    });
  });

  it('treats scene 1155 from the Moments forward action as the full Mini Program', async () => {
    const getStorageSync = vi.fn(() => null);
    const showShareMenu = vi.fn();
    const page = await loadPage({
      getLaunchOptionsSync: () => ({ scene: 1155 }),
      getStorageSync,
      showShareMenu,
    });

    page.onLoad();

    expect(page.data).toMatchObject({
      isTimelineEntry: false,
      loginRequired: true,
    });
    expect(getStorageSync.mock.calls.filter(([key]: unknown[]) => key === 'cuberoot:session')).toHaveLength(1);
    expect(showShareMenu).toHaveBeenCalledWith({
      menus: ['shareAppMessage', 'shareTimeline'],
    });
  });

  it('requires manual consent before starting Douyin sign-in', async () => {
    vi.stubGlobal('__DOUYIN_MINI_PROGRAM_APP_ID__', 'ttcompany');
    const token = 'd'.repeat(20);
    const login = vi.fn((options: {
      force?: boolean;
      success(result: { code: string; isLogin: boolean }): void;
    }) => {
      expect(options.force).toBe(true);
      options.success({ code: 'douyin-code', isLogin: true });
    });
    const request = vi.fn((options: {
      data?: { code?: string };
      success(response: unknown): void;
      url: string;
    }) => {
      expect(options.url).toBe('https://api.cuberoot.me/v1/auth/douyin/miniprogram');
      expect(options.data).toEqual({ code: 'douyin-code', appId: 'ttcompany' });
      options.success({
        statusCode: 200,
        data: {
          token,
          user: { uid: 62, name: '', wcaId: null, avatar: '' },
          isNew: true,
        },
      });
    });
    const page = await loadPage({
      getStorageInfoSync: () => ({ keys: [] }),
      getStorageSync: () => null,
      login,
      removeStorageSync: vi.fn(),
      request,
      setStorageSync: vi.fn(),
      showShareMenu: vi.fn(),
    }, 'douyin');

    page.onLoad();
    await page.loginWithMiniProgram();

    expect(page.data).toMatchObject({
      agreementAccepted: false,
      agreementDialogOpen: true,
      loginRequired: true,
      canOpenLinkWebsite: false,
    });
    expect(login).not.toHaveBeenCalled();

    page.cancelAgreementLogin();
    await page.confirmAgreementLogin();
    expect(page.data).toMatchObject({ agreementAccepted: false, agreementDialogOpen: false });
    expect(login).not.toHaveBeenCalled();
    await page.loginWithMiniProgram();
    expect(page.data).toMatchObject({ agreementDialogOpen: true });
    await page.confirmAgreementLogin();

    expect(login).toHaveBeenCalledOnce();
    expect(page.data).toMatchObject({
      agreementAccepted: true,
      displayName: 'CubeRoot 用户',
      loginError: '',
      loginRequired: false,
    });
  });

  it('logs in with WeChat and keeps the user on the shareable native account page', async () => {
    const token = 'n'.repeat(20);
    let storedSession: unknown = null;
    const request = vi.fn((options: {
      data?: { code?: string };
      success(response: unknown): void;
      url: string;
    }) => {
      expect(options.url).toBe('https://api.cuberoot.me/v1/auth/wechat/miniprogram');
      expect(options.data).toEqual({ code: 'login-code' });
      options.success({
        statusCode: 200,
        data: {
          token,
          user: { uid: 52, name: '', wcaId: null, avatar: '' },
          isNew: true,
        },
      });
    });
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => storedSession,
      login(options: { success(result: { code: string }): void }) {
        options.success({ code: ' login-code ' });
      },
      removeStorageSync: vi.fn(),
      request,
      setStorageSync(_key: string, value: unknown) {
        storedSession = value;
      },
      showShareMenu: vi.fn(),
    });

    page.onLoad();
    page.toggleAgreement();
    await page.loginWithMiniProgram();

    expect(request).toHaveBeenCalledOnce();
    expect(page.data).toMatchObject({
      displayName: 'CubeRoot 用户',
      loginBusy: false,
      loginError: '',
      loginRequired: false,
      uidText: '52',
      wcaId: '',
    });
  });

  it('approves an iPhone browser login and exits back to Safari', async () => {
    const approval = 'A'.repeat(43);
    let storedSession: unknown = null;
    const token = 'n'.repeat(20);
    const exitMiniProgram = vi.fn();
    const request = vi.fn((options: {
      data?: Record<string, unknown>;
      header?: Record<string, string>;
      success(response: unknown): void;
      url: string;
    }) => {
      if (options.url.endsWith('/auth/wechat/miniprogram')) {
        expect(options.data).toEqual({ code: 'login-code' });
        options.success({
          statusCode: 200,
          data: {
            token,
            user: { uid: 52, name: 'CubeRoot 用户', wcaId: null, avatar: '' },
            isNew: false,
          },
        });
        return;
      }
      expect(options.url).toBe('https://api.cuberoot.me/v1/auth/wechat/browser-session/approve');
      expect(options.data).toEqual({ approval, approved: true });
      expect(options.header?.Authorization).toBe(`Bearer ${token}`);
      options.success({ statusCode: 200, data: { ok: true } });
    });
    const page = await loadPage({
      exitMiniProgram,
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => storedSession,
      login(options: { success(result: { code: string }): void }) {
        options.success({ code: 'login-code' });
      },
      removeStorageSync: vi.fn(),
      request,
      setStorageSync: vi.fn((_key: string, value: unknown) => { storedSession = value; }),
      showModal(options: { success(result: { confirm: boolean }): void }) {
        options.success({ confirm: true });
      },
      showShareMenu: vi.fn(),
      showToast: vi.fn(),
    });

    page.onLoad({ browserLogin: approval });
    expect(request).not.toHaveBeenCalled();
    await page.loginWithMiniProgram();
    expect(request).not.toHaveBeenCalled();
    await page.confirmAgreementLogin();

    await vi.waitFor(() => expect(exitMiniProgram).toHaveBeenCalledOnce());
    expect(request).toHaveBeenCalledTimes(2);
    expect(page.data.browserLoginPending).toBe(true);
  });

  it.each([false, true])('never auto-creates on browser entry; existingOnly=%s', async (existingOnly) => {
    const request = vi.fn((options: { data?: Record<string, unknown>; success(response: unknown): void }) => {
      expect(options.data).toEqual({ code: 'login-code' });
      options.success({ statusCode: 409, data: { code: 'WECHAT_ACCOUNT_LINK_REQUIRED', message: 'link required', error: 'link required' } });
    });
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => null,
      login(options: { success(result: { code: string }): void }) { options.success({ code: 'login-code' }); },
      removeStorageSync: vi.fn(), request, setStorageSync: vi.fn(), showShareMenu: vi.fn(),
    });
    page.onLoad({ browserLogin: 'A'.repeat(43), ...(existingOnly ? { existingOnly: '1' } : {}) });
    expect(request).not.toHaveBeenCalled();
    page.toggleAgreement();
    await page.loginWithMiniProgram();
    expect(request).toHaveBeenCalledOnce();
    expect(page.data.accountLinkRequired).toBe(!existingOnly);
    if (existingOnly) {
      await page.createAccount();
      expect(request).toHaveBeenCalledOnce();
      expect(page.data.loginError).toBe('此登录方式尚未绑定，请返回浏览器，使用原账号的登录方式。');
    }
  });

  it('requires an unknown WeChat identity to link or explicitly create an account', async () => {
    const token = 'n'.repeat(20);
    let requestCount = 0;
    let storedSession: unknown = null;
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const request = vi.fn((options: {
      data?: { code?: string };
      success(response: unknown): void;
    }) => {
      requestCount += 1;
      if (requestCount === 1) {
        options.success({
          statusCode: 409,
          data: {
            code: 'WECHAT_ACCOUNT_LINK_REQUIRED',
            message: 'link required',
            error: 'link required',
          },
        });
        return;
      }
      options.success({
        statusCode: 200,
        data: {
          token,
          user: { uid: 66, name: 'Existing user', wcaId: null, avatar: '' },
          isNew: false,
        },
      });
    });
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => storedSession,
      login(options: { success(result: { code: string }): void }) {
        options.success({ code: `login-code-${requestCount + 1}` });
      },
      navigateTo,
      removeStorageSync: vi.fn(),
      request,
      setStorageSync(_key: string, value: unknown) {
        storedSession = value;
      },
      showShareMenu: vi.fn(),
    });

    page.onLoad();
    page.toggleAgreement();
    await page.loginWithMiniProgram();

    expect(page.data).toMatchObject({
      accountLinkRequired: true,
      accountCanCreate: false,
      loginRequired: true,
    });
    expect(page.data.loginError).toContain('服务端暂未开放手机号授权');
    await page.createAccount();
    expect(request).toHaveBeenCalledOnce();

    page.linkExistingAccount();
    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({
      url: '/pages/web/index?key=account-link',
    }));

    page.onShow();
    await vi.waitFor(() => {
      expect(page.data).toMatchObject({
        accountLinkRequired: false,
        displayName: 'Existing user',
        loginRequired: false,
        uidText: '66',
      });
    });
  });

  it('keeps the native login gate actionable when WeChat login fails', async () => {
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => null,
      login(options: { fail(result: { errMsg: string }): void }) {
        options.fail({ errMsg: 'login failed' });
      },
      showShareMenu: vi.fn(),
    });

    page.onLoad();
    page.toggleAgreement();
    await page.loginWithMiniProgram();

    expect(page.data).toMatchObject({
      loginBusy: false,
      loginError: '网络连接失败，请检查网络',
      loginRequired: true,
    });
  });

  it('offers a local-session retry when device storage cannot be read', async () => {
    let storageAvailable = false;
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync() {
        if (!storageAvailable) throw new Error('storage unavailable');
        return null;
      },
      showShareMenu: vi.fn(),
    });

    page.onLoad();

    expect(page.data).toMatchObject({
      loginError: '暂时无法读取设备上的登录状态，请重新读取。',
      loginRequired: true,
      loginStorageUnavailable: true,
    });

    storageAvailable = true;
    page.retryMiniProgramSession();

    expect(page.data).toMatchObject({
      loginError: '',
      loginRequired: true,
      loginStorageUnavailable: false,
    });
  });

  it('opens canonical website account management only after native login', async () => {
    const navigateTo = vi.fn((options: { complete?(): void }) => options.complete?.());
    const page = await loadPage({
      getLaunchOptionsSync: normalLaunchOptions,
      getStorageSync: () => ({
        token: 't'.repeat(20),
        user: { uid: 42, name: 'CubeRoot 用户', wcaId: null, avatar: '' },
      }),
      navigateTo,
      showShareMenu: vi.fn(),
    });

    page.onLoad();
    page.openAccount();

    expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({
      url: '/pages/web/index?key=account',
    }));
    expect(page.onShareAppMessage()).toEqual({
      imageUrl: '/assets/share-cover.png',
      path: '/pages/account/index',
      title: '魔方根CubeRoot',
    });
  });
});
