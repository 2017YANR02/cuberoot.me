// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { act, createElement, Fragment, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { decodeMobileEmbedInit, decodeMobileEmbedSelectTab, decodeMobileEmbedOpenSettings,
  mobileEmbedInitMessage, mobileEmbedBackMessage, mobileEmbedSelectTabMessage,
  mobileEmbedOpenSettingsMessage, mobileEmbedAppearanceMessage, decodeMobileEmbedAppearance,
  mobileEmbedExternalMessage, mobileEmbedNavigationMessage } from '@cuberoot/shared/mobile-embed';
import { DEFAULT_APPEARANCE_PREFERENCES } from '@cuberoot/shared/appearance';
const state = vi.hoisted(() => ({ path: '/en/account', back: null as string | null, post: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: state.replace, refresh: state.refresh }) }));
vi.mock('next/navigation', () => ({ usePathname: () => state.path }));
vi.mock('@/lib/auth-store', () => ({
  clearInstalledFrameSession: vi.fn(), getRolePreview: () => null,
  subscribeAuthUser: () => () => undefined, getSessionToken: () => null, getAuthUser: () => null,
  applySession: vi.fn(), authActions: { logout: vi.fn() }, subscribeExplicitAuthLogout: () => () => undefined }));
vi.mock('@/lib/web-session-handoff', () => ({ exchangeWebSessionTicket: vi.fn() }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/lib/entry-navigation', () => ({ readEntryNavigationBack: () => state.back, subscribeEntryNavigation: () => () => undefined }));
vi.mock('@/components/AppLink', () => ({ default: ({ navigation: _nav, prefetch: _prefetch, ...props }: ComponentProps<'a'> & { navigation?: string; prefetch?: false }) => createElement('a', props) }));
vi.mock('@/components/HomeLink', () => ({ default: ({ miniProgramTarget: _target, prefetch: _prefetch, ...props }: ComponentProps<'a'> & { miniProgramTarget?: string; prefetch?: false }) => createElement('a', { ...props, href: '/' }) }));
import { restoreInstalledToolsHome } from '@/lib/installed-tools-home';
import MobileEmbedBridge from '@/components/MobileEmbedBridge';
import PageBackLink from '@/components/PageBackLink';
import { openInstalledAccount, openInstalledAppearance, useInstalledShellNavigation } from '@/lib/installed-shell-navigation';
import { usePagePaintsBackdrop } from '@/lib/installed-content';
import { retiredAlgTrainerHref } from '@/lib/timer-training-catalog';
let host: HTMLDivElement; let root: Root;
const parent = { postMessage: state.post }; const originalParent = window.parent;
const origin = 'capacitor://localhost';
function send(data: unknown, source: unknown = parent, messageOrigin = origin) {
  window.dispatchEvent(new MessageEvent('message', { data, origin: messageOrigin, source: source as Window }));
}
function click(markup: string) {
  const holder = document.createElement('div'); holder.innerHTML = markup; host.append(holder);
  const target = holder.firstElementChild!;
  const webHandler = vi.fn((event: Event) => event.preventDefault()); target.addEventListener('click', webHandler);
  act(() => target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
  return webHandler;
}
beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  state.path = '/en/account'; state.back = null;
  localStorage.clear();
  Object.defineProperty(window, 'parent', { configurable: true, value: parent }); window.name = 'cuberoot-mobile-account';
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); window.name = '';
  Object.defineProperty(window, 'parent', { configurable: true, value: originalParent });
  vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
  document.documentElement.removeAttribute('data-theme');
});
it('routes imperative login buttons in the tools frame to the installed account entry', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  expect(openInstalledAccount()).toBe(false);
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  expect(openInstalledAccount()).toBe(true);
  expect(state.post).toHaveBeenCalledWith(mobileEmbedSelectTabMessage('tools', 'account'), origin);
  await act(async () => root.render(null));
  expect(openInstalledAccount()).toBe(false);
});
it.each(['tools', 'account'] as const)('uses the host top safe area only after trusted %s init and restores it on cleanup', async surface => {
  window.name = `cuberoot-mobile-${surface}`;
  const style = document.documentElement.style;
  style.setProperty('--sat', '59px');
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  const init = mobileEmbedInitMessage(surface);
  send(init, parent, 'https://example.org');
  send(init, {});
  send(mobileEmbedInitMessage(surface === 'tools' ? 'account' : 'tools'));
  expect(style.getPropertyValue('--sat')).toBe('59px');
  send(init);
  expect(style.getPropertyValue('--sat')).toBe('0px');
  send(init);
  await act(async () => root.render(null));
  expect(style.getPropertyValue('--sat')).toBe('59px');
  style.removeProperty('--sat');
});
it('acknowledges floating navigation only on supported routes after trusted init', async () => {
  const url = window.location.href;
  const rootElement = document.documentElement;
  const chrome = { top: { left: 16, right: 144 }, bottom: 72 };
  try {
    window.history.replaceState(null, '', '/en/account');
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    const init = mobileEmbedInitMessage('account', { chrome });
    send(init, {}, origin);
    expect(rootElement.hasAttribute('data-installed-top-bar')).toBe(false);
    send(init);
    expect(rootElement.style.getPropertyValue('--installed-chrome-bottom')).toBe('72px');
    expect(state.post).toHaveBeenLastCalledWith(expect.objectContaining({ usesChrome: true }), origin);

    window.history.replaceState(null, '', '/en/account/manage');
    send(init);
    expect(rootElement.hasAttribute('data-installed-top-bar')).toBe(false);
    expect(rootElement.style.getPropertyValue('--installed-chrome-bottom')).toBe('');
    expect(state.post.mock.lastCall?.[0]).not.toHaveProperty('usesChrome');
  } finally {
    window.history.replaceState(null, '', url);
  }
});
it('lets the dedicated chat header consume the host inset just once', async () => {
  const url = window.location.href;
  window.name = 'cuberoot-mobile-tools';
  try {
    window.history.replaceState(null, '', '/zh/chat');
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    const chrome = { top: { left: 20, right: 144, offset: 26, depth: 56 }, bottom: 94 };
    send(mobileEmbedInitMessage('tools', { chrome }));
    expect(document.documentElement.hasAttribute('data-installed-chat-tab')).toBe(true);
    expect(state.post).toHaveBeenLastCalledWith(expect.objectContaining({ usesChrome: true }), origin);
  } finally {
    window.history.replaceState(null, '', url);
  }
});
it('fits tools subpages to the host bar and restores inline search only on the directory', async () => {
  const url = window.location.href;
  const html = document.documentElement;
  window.name = 'cuberoot-mobile-tools';
  const chrome = { top: { left: 16, right: 144 }, bottom: 72, toolsSearch: { expanded: false } };
  const init = mobileEmbedInitMessage('tools', { chrome });
  try {
    window.history.replaceState(null, '', '/zh/recon');
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    send(init, {}, origin);
    expect(html.hasAttribute('data-installed-subpage-top')).toBe(false);
    send(init);
    expect(html.getAttribute('data-installed-subpage-top')).toBe(origin);
    expect(html.style.getPropertyValue('--installed-chrome-right')).toBe('144px');
    expect(html.hasAttribute('data-embedded-search-button')).toBe(false);
    send(mobileEmbedInitMessage('tools', { chrome: { bottom: 72 } }));
    expect(html.hasAttribute('data-installed-subpage-top')).toBe(false);
    expect(html.style.getPropertyValue('--installed-chrome-bottom')).toBe('');
    window.history.replaceState(null, '', '/zh/wca/comp');
    send(init);
    expect(html.hasAttribute('data-embedded-bottom-nav')).toBe(true);
    expect(html.style.getPropertyValue('--embedded-nav-clearance')).toBe('72px');
    expect(html.style.getPropertyValue('--installed-chrome-bottom')).toBe('');
    window.history.replaceState(null, '', '/zh/timer?source=cases&content=zbll');
    send(init);
    expect(html.style.getPropertyValue('--installed-chrome-bottom')).toBe('72px');
    send(mobileEmbedInitMessage('tools', { chrome: { bottom: 0 } }));
    expect(html.style.getPropertyValue('--installed-chrome-bottom')).toBe('0px');
    expect(html.hasAttribute('data-embedded-bottom-nav')).toBe(false);
    expect(html.style.getPropertyValue('--embedded-nav-clearance')).toBe('0px');
    window.history.replaceState(null, '', '/zh/recon');
    send(init);
    expect(html.style.getPropertyValue('--installed-chrome-bottom')).toBe('');
    window.history.replaceState(null, '', '/zh/');
    send(init);
    expect(html.hasAttribute('data-installed-subpage-top')).toBe(false);
    expect(html.hasAttribute('data-embedded-search-button')).toBe(true);
  } finally {
    window.history.replaceState(null, '', url);
  }
});
it.each(['tools', 'account'] as const)('delegates locale timer links in %s without invoking Web navigation', async surface => {
  window.name = `cuberoot-mobile-${surface}`;
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage(surface, { shellNavigation: true })); state.post.mockClear();
  for (const path of ['/timer', '/en/timer?utm_source=homepage', '/zh/timer/']) {
    expect(click(`<a href="${path}">Timer</a>`)).not.toHaveBeenCalled();
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedSelectTabMessage(surface, 'timer'), origin);
  }
});
it.each([
  '/zh/alg/3x3/zbll/run',
  '/alg/3x3/lsll/run',
  '/zh/alg/3x3/lsll/run?scope=zbls-r7',
  '/zh/alg/3x3/pll/run?mode=memo',
  '/zh/timer?content=zbll&source=cases&view=select',
  '/zh/timer?content=lsll&source=cases&view=select&group=ap&flippedEdges=2',
])('keeps %s in the Tools iframe and records it for Back', async trainerHref => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  vi.runAllTimers();
  state.post.mockClear();
  const href = retiredAlgTrainerHref(trainerHref);
  const previousUrl = location.href;
  try {
    expect(click(`<a href="${href}">Training</a>`)).toHaveBeenCalledOnce();
    // The website's own handler performs the navigation.
    window.history.pushState(null, '', href);
    vi.runAllTimers();
    expect(state.post).toHaveBeenCalledExactlyOnceWith(
      mobileEmbedNavigationMessage('tools', new URL(href, previousUrl).href, 1), origin,
    );
  } finally { window.history.replaceState(null, '', previousUrl); }
});
it('does not record a Back route for links the website cancels without navigating', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  vi.runAllTimers();
  state.post.mockClear();
  expect(click('<a href="/zh/recon">Recon</a>')).toHaveBeenCalledOnce();
  vi.runAllTimers();
  expect(state.post).not.toHaveBeenCalled();
});
it('keeps the Back depth through query-only replaceState and follows popstate without duplicates', async () => {
  window.name = 'cuberoot-mobile-tools';
  const previousUrl = location.href;
  const at = (path: string) => new URL(path, previousUrl).href;
  try {
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
    vi.runAllTimers();
    window.history.pushState(null, '', '/zh/recon');
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', at('/zh/recon'), 1), origin);
    window.history.replaceState(null, '', '/zh/recon?tab=2');
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', at('/zh/recon?tab=2'), 1), origin);
    window.history.pushState(null, '', '/zh/recon?tab=3');
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', at('/zh/recon?tab=3'), 2), origin);
    window.history.back();
    await vi.advanceTimersByTimeAsync(50);
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', at('/zh/recon?tab=2'), 1), origin);
    // A pathname effect after the same navigation must not push a duplicate entry.
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    vi.runAllTimers();
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', at('/zh/recon?tab=2'), 1), origin);
  } finally { window.history.replaceState(null, '', previousUrl); }
});
it.each(['capacitor://localhost', 'https://localhost', 'http://localhost', 'tauri://localhost', 'https://tauri.localhost'])(
  'returns the tools frame to depth zero on a single Back from %s', async hostOrigin => {
    window.name = 'cuberoot-mobile-tools';
    const previousUrl = location.href;
    const home = hostOrigin.startsWith('https:') ? '/en' : '/zh';
    try {
      window.history.replaceState(null, '', home);
      await act(async () => root.render(createElement(MobileEmbedBridge)));
      send(mobileEmbedInitMessage('tools'), parent, hostOrigin);
      vi.runAllTimers();
      window.history.pushState(null, '', home + '/recon');
      expect(state.post).toHaveBeenLastCalledWith(expect.objectContaining({ depth: 1 }), hostOrigin);
      state.replace.mockImplementationOnce((path: string) => window.history.replaceState(null, '', path));
      send(mobileEmbedBackMessage('tools'), parent, hostOrigin);
      expect(state.post).toHaveBeenLastCalledWith(mobileEmbedNavigationMessage('tools', new URL(home, previousUrl).href, 0), hostOrigin);
      const back = vi.spyOn(window.history, 'back');
      send(mobileEmbedBackMessage('tools'), parent, hostOrigin);
      expect(back).not.toHaveBeenCalled();
      expect(state.replace).toHaveBeenCalledExactlyOnceWith(home);
      window.history.pushState(null, '', home + '/wiki');
      expect(state.post).toHaveBeenLastCalledWith(expect.objectContaining({ depth: 1 }), hostOrigin);
    } finally { window.history.replaceState(null, '', previousUrl); }
  });
it('restores the original history methods when the bridge unmounts', async () => {
  const push = window.history.pushState; const replace = window.history.replaceState;
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  expect(window.history.pushState).not.toBe(push);
  await act(async () => root.render(null));
  expect(window.history.pushState).toBe(push);
  expect(window.history.replaceState).toBe(replace);
});
it('sends search overlay link clicks to the shell instead of navigating the overlay frame', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  document.documentElement.setAttribute('data-search-overlay-origin', origin);
  state.post.mockClear();
  try {
    expect(click('<a href="/zh/recon">Recon</a>')).not.toHaveBeenCalled();
    expect(state.post).toHaveBeenCalledExactlyOnceWith(
      mobileEmbedNavigationMessage('tools', new URL('/zh/recon', location.href).href, 1), origin,
    );
  } finally { document.documentElement.removeAttribute('data-search-overlay-origin'); }
});
it.each(['old-host', 'untrusted-origin', 'wrong-source', 'standalone'])('preserves normal navigation for %s', async mode => {
  if (mode === 'standalone') Object.defineProperty(window, 'parent', { configurable: true, value: window });
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('account', { shellNavigation: mode !== 'old-host' }), mode === 'wrong-source' ? window : parent,
    mode === 'untrusted-origin' ? 'https://untrusted.example' : origin);
  state.post.mockClear();
  expect(click('<a href="/timer">Timer</a>')).toHaveBeenCalledOnce();
  expect(state.post).not.toHaveBeenCalled();
});
it('delegates marked appearance buttons and account appearance links to the host settings', async () => {
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('account', { shellNavigation: true })); state.post.mockClear();
  for (const html of ['<button data-mobile-open-settings="appearance">Appearance</button>',
    '<a href="/en/account?settings=appearance">Appearance</a>', '<a href="/zh/account?settings=general">General</a>',
    '<a href="/account?view=appearance">Appearance</a>', '<a href="/appearance">Appearance</a>']) {
    expect(click(html)).not.toHaveBeenCalled();
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedOpenSettingsMessage('account'), origin);
  }
});
it('does not turn timer subpages, resources, authentication or external links into tab switches', async () => {
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('account', { shellNavigation: true })); state.post.mockClear();
  for (const path of ['/timer/history', '/tools/timer.html', '/auth/mobile', '/api/timer', '/timer.json', 'https://example.org/timer']) click(`<a href="${path}">Link</a>`);
  expect(state.post.mock.calls.some(([message]) => ['cuberoot:mobile:select-tab', 'cuberoot:mobile:open-settings'].includes(message.type))).toBe(false);
});
it('never sends browser history back beyond the iframe root', async () => {
  const back = vi.spyOn(window.history, 'back');
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('account')); send(mobileEmbedBackMessage('account'));
  expect(back).not.toHaveBeenCalled();
});
it('keeps standalone and SSR BackHome, hides the installed Account root, and returns subpages to Account', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  expect(renderToString(createElement(PageBackLink))).toContain('href="/"');
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')).toBeNull();
  state.path = '/en/account/mcp';
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/account');
  expect(host.querySelector('a')?.getAttribute('aria-label')).toBe('Back to previous page');
  expect(host.querySelector('a svg')).not.toBeNull();
  state.back = '/friends';
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/friends');
  state.path = '/zh/account'; state.back = '/zh';
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')).toBeNull();
  Object.defineProperty(window, 'parent', { configurable: true, value: window }); state.back = null;
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/');
  expect(host.querySelector('a img')?.getAttribute('src')).toBe('/icons/CubeRoot.png?v=r21');
  state.back = '/zh';
  await act(async () => root.render(createElement(PageBackLink)));
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/zh');
  expect(host.querySelector('a img')?.getAttribute('src')).toBe('/icons/CubeRoot.png?v=r21');
});
it('delegates only the competition center to a capable host outside its own competition frame', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  for (const competitionNavigation of [undefined, false, true]) {
    send(mobileEmbedInitMessage('tools', { shellNavigation: true, competitionNavigation }));
    state.post.mockClear();
    for (const href of ['/wca/comp', '/zh/wca/comp/', '/en/wca/comp']) {
      const handler = click(`<a href="${href}">Competitions</a>`);
      expect(handler).toHaveBeenCalledTimes(competitionNavigation ? 0 : 1);
      if (competitionNavigation) expect(state.post).toHaveBeenLastCalledWith(mobileEmbedSelectTabMessage('tools', 'competition'), origin);
    }
    for (const href of ['/wca/comp/Example2026', '/wca/comp?view=list', '/wca/comp#today']) {
      expect(click(`<a href="${href}">Competitions</a>`)).toHaveBeenCalledOnce();
    }
  }
});

it('validates only the supported shell tabs and explicit appearance settings capability', () => {
  expect(decodeMobileEmbedSelectTab(mobileEmbedSelectTabMessage('tools', 'timer'))?.tab).toBe('timer');
  expect(decodeMobileEmbedSelectTab({ surface: 'tools', type: 'cuberoot:mobile:select-tab', tab: '/timer' })).toBeNull();
  expect(decodeMobileEmbedSelectTab({ surface: 'other', type: 'cuberoot:mobile:select-tab', tab: 'timer' })).toBeNull();
  expect(decodeMobileEmbedOpenSettings(mobileEmbedOpenSettingsMessage('account'))?.category).toBe('appearance');
  expect(decodeMobileEmbedOpenSettings({ surface: 'tools', type: 'cuberoot:mobile:open-settings', category: 'unknown' })).toBeNull();
  expect(decodeMobileEmbedInit({ ...mobileEmbedInitMessage('tools'), shellNavigation: 'yes' })).toBeNull();
});

it('publishes a committed change from the inline Account Settings tab', async () => {
  const previousUrl = window.location.href;
  try {
    window.history.replaceState(null, '', '/en/account?settings=general');
    await act(async () => root.render(createElement(MobileEmbedBridge)));
    const preferences = { ...DEFAULT_APPEARANCE_PREFERENCES, theme: 'light' } as const;
    send(mobileEmbedInitMessage('account', { inlineAccountSettings: true, appearance: preferences }));
    expect(state.post).toHaveBeenLastCalledWith(expect.objectContaining({ inlineAccountSettings: true }), origin);
    state.post.mockClear();

    document.documentElement.dataset.theme = 'dark';
    window.dispatchEvent(new Event('theme-change'));
    expect(state.post).not.toHaveBeenCalled();

    localStorage.setItem('theme', 'dark');
    window.dispatchEvent(new Event('theme-change'));
    expect(state.post).toHaveBeenLastCalledWith(
      mobileEmbedAppearanceMessage('account', { ...preferences, theme: 'dark' }), origin,
    );
  } finally {
    window.history.replaceState(null, '', previousUrl);
  }
});

it('applies only trusted, complete appearance messages for the current frame', async () => {
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  const preferences = { ...DEFAULT_APPEARANCE_PREFERENCES, theme: 'dark' as const };
  const message = mobileEmbedAppearanceMessage('account', preferences);
  send(message);
  expect(localStorage.getItem('theme')).toBeNull();
  send(mobileEmbedInitMessage('account'));
  send(message, window); send(message, parent, 'https://untrusted.example');
  send(mobileEmbedAppearanceMessage('tools', preferences));
  send({ ...message, preferences: { theme: 'dark' } });
  expect(localStorage.getItem('theme')).toBeNull();
  send(message);
  expect(localStorage.getItem('theme')).toBe('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
});

it('waits for trusted backdrop ownership and keeps the web renderer for older hosts', async () => {
  function Backdrop() { return usePagePaintsBackdrop() ? createElement('canvas') : null; }
  await act(async () => root.render(createElement(Fragment, null, createElement(MobileEmbedBridge), createElement(Backdrop))));
  const hasCanvas = () => Boolean(host.querySelector('canvas'));
  const html = document.documentElement;
  expect(hasCanvas()).toBe(false);
  await act(async () => send(mobileEmbedInitMessage('account'), parent, 'https://other.example'));
  expect(hasCanvas()).toBe(false);
  await act(async () => send(mobileEmbedInitMessage('account')));
  expect(hasCanvas()).toBe(true);
  await act(async () => send(mobileEmbedInitMessage('account', { hostBackdrop: true })));
  expect(hasCanvas()).toBe(false);
  expect(html.hasAttribute('data-host-backdrop')).toBe(true);
  await act(async () => root.render(null));
  expect(html.hasAttribute('data-host-backdrop')).toBe(false);
  window.name = '';
  await act(async () => root.render(createElement(Backdrop)));
  expect(hasCanvas()).toBe(true);
});

it('keeps host appearance authoritative without repeat-init or notification loops', async () => {
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  const preferences = { ...DEFAULT_APPEARANCE_PREFERENCES, theme: 'dark' as const };
  const changed = vi.fn(); window.addEventListener('theme-change', changed);
  try {
    send(mobileEmbedInitMessage('account', { appearance: preferences }));
    expect(changed).toHaveBeenCalledTimes(1);
    send(mobileEmbedInitMessage('account', { appearance: preferences }));
    send(mobileEmbedAppearanceMessage('account', preferences));
    expect(changed).toHaveBeenCalledTimes(1);
    document.documentElement.dataset.theme = 'light';
    window.dispatchEvent(new Event('theme-change'));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(changed).toHaveBeenCalledTimes(2);
    localStorage.setItem('theme', 'light');
    window.dispatchEvent(new Event('theme-change'));
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(changed).toHaveBeenCalledTimes(4);
    send(mobileEmbedAppearanceMessage('account', { ...preferences, theme: 'light' }));
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(changed).toHaveBeenCalledTimes(5);
  } finally { window.removeEventListener('theme-change', changed); }
});

it('rejects partial or invalid appearance preferences instead of applying defaults', () => {
  for (const preferences of [null, {}, { theme: 'dark' }, { ...DEFAULT_APPEARANCE_PREFERENCES, palette: 'invalid' },
    { ...DEFAULT_APPEARANCE_PREFERENCES, lightBackground: 'https://untrusted.example/image.jpg' }]) {
    expect(decodeMobileEmbedAppearance({ type: 'cuberoot:mobile:appearance', surface: 'account', preferences })).toBeNull();
    expect(decodeMobileEmbedInit({ ...mobileEmbedInitMessage('account'), appearance: preferences })).toBeNull();
  }
});

it('keeps host appearance and navigation available when iframe storage is restricted', async () => {
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError'); });
  send(mobileEmbedInitMessage('account', {
    shellNavigation: true, appearance: { ...DEFAULT_APPEARANCE_PREFERENCES, theme: 'dark' },
  }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(click('<a href="/timer">Timer</a>')).not.toHaveBeenCalled();
  expect(state.post).toHaveBeenLastCalledWith(mobileEmbedSelectTabMessage('account', 'timer'), origin);
});

it('publishes shell capability only after trusted init and clears it when the bridge unmounts', async () => {
  function Capability() { return createElement('output', null, String(useInstalledShellNavigation())); }
  await act(async () => root.render(createElement(Fragment, null, createElement(MobileEmbedBridge), createElement(Capability))));
  expect(host.querySelector('output')?.textContent).toBe('false');
  act(() => send(mobileEmbedInitMessage('account', { shellNavigation: true }), window));
  expect(host.querySelector('output')?.textContent).toBe('false');
  act(() => send(mobileEmbedInitMessage('account', { shellNavigation: true })));
  expect(host.querySelector('output')?.textContent).toBe('true');
  expect(renderToString(createElement(Capability))).toContain('false');
  expect(openInstalledAppearance()).toBe(true);
  expect(state.post).toHaveBeenLastCalledWith(mobileEmbedOpenSettingsMessage('account'), origin);
  await act(async () => root.render(createElement(Capability)));
  expect(host.querySelector('output')?.textContent).toBe('false');
  expect(openInstalledAppearance()).toBe(false);
});

it('switches plain Account roots from Tools to My without swallowing account intents', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  for (const path of ['/account', '/en/account', '/zh/account/', '/account?next=%2Fzh']) {
    expect(click(`<a href="${path}">My</a>`)).not.toHaveBeenCalled();
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedSelectTabMessage('tools', 'account'), origin);
  }
  state.post.mockClear();
  for (const path of ['/account?view=delete', '/account?view=signin', '/account?next=%2Fauth%2Fmobile', '/account?next=http%3A%2F%2F%5B', '/account#section']) {
    expect(click(`<a href="${path}">Account action</a>`)).toHaveBeenCalledOnce();
  }
  expect(state.post).not.toHaveBeenCalled();
});

it('preserves full timer intent URLs through the external bridge instead of dropping training or share state', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  const training = '/timer?content=zbll&source=random';
  // Older hosts keep recognized exercises in the frame.
  expect(click(`<a href="${training}">Training</a>`)).toHaveBeenCalledOnce();
  for (const path of ['/en/timer?event=333', '/timer?training=f2l',
    '/timer?share=fixture', '/timer?replay=fixture', '/zh/timer/#clock']) {
    expect(click(`<a href="${path}">Specific timer</a>`)).not.toHaveBeenCalled();
    expect(state.post).toHaveBeenLastCalledWith(mobileEmbedExternalMessage('tools', new URL(path, location.href).href), origin);
  }
});

it('delegates scripted web popups to the host after trusted init', async () => {
  const open = vi.fn().mockReturnValue(null);
  vi.stubGlobal('open', open);
  const activation = { isActive: true, hasBeenActive: true };
  vi.stubGlobal('navigator', { userActivation: activation });
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  expect(window.open).not.toBe(open);
  window.open('https://example.org/early', '_blank');
  expect(open).toHaveBeenCalledOnce();
  send(mobileEmbedInitMessage('tools', { shellNavigation: true })); state.post.mockClear();
  const href = 'https://example.org/report?event=333#final';
  expect(window.open(href, '_blank', 'noopener')).toBeNull();
  expect(state.post).toHaveBeenCalledExactlyOnceWith(mobileEmbedExternalMessage('tools', href), origin);
  expect(open).toHaveBeenCalledOnce();
  activation.isActive = false;
  expect(window.open(href, '_blank')).toBeNull();
  expect(state.post).toHaveBeenCalledOnce();
  expect(open).toHaveBeenCalledOnce();
  window.open('about:blank', '_blank');
  expect(open).toHaveBeenCalledTimes(2);
});

it('returns a directly opened tool to the chosen locale without replacing the iframe', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools'));
  send(mobileEmbedBackMessage('tools', 'en'), parent, 'https://example.org');
  expect(state.replace).not.toHaveBeenCalled();
  send(mobileEmbedBackMessage('tools', 'en'));
  expect(state.replace).toHaveBeenCalledExactlyOnceWith('/en');
});

it('restores only an earlier tools home in the same document and language', () => {
  window.name = 'cuberoot-mobile-tools';
  const entry = (path: string, key: string, sameDocument = true) => ({ url: new URL(path, location.origin).href, key, sameDocument });
  const traverseTo = vi.fn(() => ({ committed: Promise.resolve(), finished: Promise.resolve() }));
  vi.stubGlobal('navigation', { currentEntry: { index: 4, key: 'child' }, traverseTo, entries: () => [
    entry('/zh', 'old', false), entry('/zh', 'home'), entry('/zh?guide=1', 'guide'),
    entry('/zh/tutorial', 'tutorial'), entry('/zh/wca', 'child'), entry('/en', 'forward'),
  ] });
  expect(restoreInstalledToolsHome('/zh')).toBe(true);
  expect(traverseTo).toHaveBeenCalledExactlyOnceWith('home');
  expect(restoreInstalledToolsHome('/zh?guide=1')).toBe(false);
  expect(restoreInstalledToolsHome('/en')).toBe(false);
  expect(restoreInstalledToolsHome('https://example.org/zh')).toBe(false);
  window.name = 'cuberoot-mobile-account';
  expect(restoreInstalledToolsHome('/zh')).toBe(false);
});

it('keeps the assessment in the tools frame and applies its trusted inspection preference', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  const message = mobileEmbedInitMessage('tools', { shellNavigation: true, timerInspectionSec: 15 });
  send(message, parent, 'https://example.org');
  expect(document.documentElement.dataset.installedTimerInspection).toBeUndefined();
  send(message);
  expect(document.documentElement.dataset.installedTimerInspection).toBe('15');
  const href = '/zh/timer?event=333&amp;assess=stage&amp;return=%2Fzh%2Fplatform';
  expect(click(`<a href="${href}">Test</a>`)).toHaveBeenCalledOnce();
  expect(click('<a href="/zh/timer?event=222&amp;assess=practice">Practice test</a>')).toHaveBeenCalledOnce();
  expect(click('<a href="/zh/timer?event=222&amp;lessonTask=lesson-id">Homework</a>')).toHaveBeenCalledOnce();
  expect(click('<a href="/zh/timer?trainingOrg=demo&amp;trainingAssignment=a&amp;smartCubeTask=1">Homework</a>')).toHaveBeenCalledOnce();
  send(mobileEmbedInitMessage('tools', { shellNavigation: true, timerInspectionSec: 0 }));
  expect(document.documentElement.dataset.installedTimerInspection).toBe('0');
  await act(async () => root.render(null));
  expect(document.documentElement.dataset.installedTimerInspection).toBeUndefined();
});
it('hands library selections to a capable Timer and leaves reference links in Tools', async () => {
  window.name = 'cuberoot-mobile-tools';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  send(mobileEmbedInitMessage('tools', { shellNavigation: true, practiceNavigation: true }));
  vi.runAllTimers();
  state.post.mockClear();
  const timerHref = '/timer?content=zbll&source=random';
  expect(click(`<a href="${timerHref}">ZBLL</a>`)).not.toHaveBeenCalled();
  expect(state.post).toHaveBeenLastCalledWith({
    type: 'cuberoot:mobile:practice', href: new URL(timerHref, location.href).href,
  }, origin);
  const href = retiredAlgTrainerHref('/alg/3x3/pll/run?cases=4305&mode=memo');
  expect(click(`<a href="${href}">Training</a>`)).not.toHaveBeenCalled();
  expect(state.post).toHaveBeenLastCalledWith({
    type: 'cuberoot:mobile:practice', href: new URL(href, location.href).href,
  }, origin);
  expect(click('<a href="/zh/alg/3x3/pll">PLL</a>')).toHaveBeenCalledOnce();
});

it('keeps the embedded subpage top bar ready while modal dialogs are open', async () => {
  const html = document.documentElement;
  const previousUrl = location.href;
  // Tools Home never tags a top row, so exercise a real subpage.
  window.history.replaceState(null, '', '/zh/wca/comp/RiyadhOpen2026');
  const previousObserver = html.hasAttribute('data-embedded-row-observer');
  const script = readFileSync(createRequire(resolve(process.cwd(), 'package.json')).resolve('@cuberoot/app-ui/embedded-top-row.js'), 'utf8');
  const route = document.createElement('div');
  route.setAttribute('data-installed-route', '');
  const heading = document.createElement('h1');
  heading.textContent = 'Riyadh Open';
  heading.getClientRects = () => [{ width: 200, height: 32 }] as unknown as DOMRectList;
  route.append(heading);
  host.append(route);
  window.name = 'cuberoot-mobile-tools';
  html.removeAttribute('data-embedded-row-observer');
  html.setAttribute('data-installed-subpage-top', origin);
  const originalRaf = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  };
  try {
    state.post.mockClear();
    new Function(script)();
    expect(heading.hasAttribute('data-embedded-top-row')).toBe(true);
    expect(state.post).toHaveBeenCalledWith(
      { type: 'cuberoot:mobile:embedded-top-ready', surface: 'tools', top: true, search: false },
      origin,
    );
    state.post.mockClear();

    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.getClientRects = () => [{ width: 320, height: 400 }] as unknown as DOMRectList;
    route.append(modal);
    const nativeDialog = document.createElement('dialog');
    nativeDialog.setAttribute('open', '');
    nativeDialog.getClientRects = () => [{ width: 320, height: 400 }] as unknown as DOMRectList;
    route.append(nativeDialog);
    await Promise.resolve();
    expect(state.post).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'cuberoot:mobile:embedded-top-ready', top: false }),
      origin,
    );
    expect(heading.hasAttribute('data-embedded-top-row')).toBe(true);
  } finally {
    window.requestAnimationFrame = originalRaf;
    window.history.replaceState(null, '', previousUrl);
    html.removeAttribute('data-installed-subpage-top');
    if (!previousObserver) html.removeAttribute('data-embedded-row-observer');
  }
});
it('keeps the embedded top row when the page becomes inert and stays idle on Tools Home', async () => {
  const html = document.documentElement;
  const previousUrl = location.href;
  const previousObserver = html.hasAttribute('data-embedded-row-observer');
  const script = readFileSync(createRequire(resolve(process.cwd(), 'package.json')).resolve('@cuberoot/app-ui/embedded-top-row.js'), 'utf8');
  const route = document.createElement('div');
  route.setAttribute('data-installed-route', '');
  const heading = document.createElement('h1');
  heading.textContent = 'Calendar';
  heading.getClientRects = () => [{ width: 200, height: 32 }] as unknown as DOMRectList;
  route.append(heading);
  host.append(route);
  window.name = 'cuberoot-mobile-tools';
  html.removeAttribute('data-embedded-row-observer');
  html.setAttribute('data-installed-subpage-top', origin);
  const originalRaf = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb: FrameRequestCallback) => { cb(0); return 1; };
  try {
    window.history.replaceState(null, '', '/zh/calendar');
    new Function(script)();
    expect(heading.hasAttribute('data-embedded-top-row')).toBe(true);
    route.inert = true;
    heading.inert = true;
    await Promise.resolve();
    expect(heading.hasAttribute('data-embedded-top-row')).toBe(true);
    state.post.mockClear();
    window.history.replaceState(null, '', '/zh');
    heading.setAttribute('hidden', '');
    heading.removeAttribute('hidden');
    await Promise.resolve();
    expect(heading.hasAttribute('data-embedded-top-row')).toBe(false);
    expect(state.post).not.toHaveBeenCalled();
  } finally {
    window.requestAnimationFrame = originalRaf;
    window.history.replaceState(null, '', previousUrl);
    html.removeAttribute('data-installed-subpage-top');
    if (!previousObserver) html.removeAttribute('data-embedded-row-observer');
  }
});

it('refreshes a desktop Assistant route in place only for its initialized shell', async () => {
  window.name = 'cuberoot-mobile-tools';
  state.path = '/en/chat';
  await act(async () => root.render(createElement(MobileEmbedBridge)));
  const message = { type: 'cuberoot:desktop:refresh-chat' };
  send(message);
  send(mobileEmbedInitMessage('tools', { shellNavigation: true }));
  send(message, parent, 'https://untrusted.invalid');
  expect(state.refresh).not.toHaveBeenCalled();
  send(message);
  expect(state.refresh).toHaveBeenCalledOnce();
  expect(state.replace).not.toHaveBeenCalled();
});
