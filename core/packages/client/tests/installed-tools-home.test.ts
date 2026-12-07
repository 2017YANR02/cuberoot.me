// @vitest-environment jsdom
import { createElement } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { leaveRestoredToolsHome, rememberInstalledToolsHome, restoredToolsHomePage, restoreInstalledToolsHome } from '../lib/installed-tools-home';

const context = vi.hoisted(() => ({ surface: 'tools', user: null as { uid: string } | null }));
vi.mock('../lib/installed-content', () => ({ installedWebsiteSurface: () => context.surface }));
vi.mock('../lib/auth-store', () => ({ getAuthUser: () => context.user }));

const page = createElement('main');
const state = { route: { key: 'visited-home' } };

beforeEach(() => {
  context.surface = 'tools';
  context.user = null;
  vi.stubGlobal('CSS', { supports: () => true });
  window.history.replaceState(state, '', '/zh');
  rememberInstalledToolsHome(page);
  window.history.pushState({ route: 'statistics' }, '', '/zh/wca');
});

afterEach(() => {
  leaveRestoredToolsHome();
  vi.unstubAllGlobals();
});

it('restores the real landing page and its original router state in the current WebKit frame', () => {
  const length = history.length;
  const popped = vi.fn();
  window.addEventListener('popstate', popped, { once: true });
  expect(restoreInstalledToolsHome('/zh')).toBe(true);
  expect(location.pathname).toBe('/zh');
  expect(history.length).toBe(length);
  expect(popped.mock.calls[0][0].state).toEqual(state);
  expect(restoredToolsHomePage('/zh')).toBe(page);
  expect(restoredToolsHomePage('/zh/tutorial')).toBeNull();
  leaveRestoredToolsHome();
  expect(restoredToolsHomePage('/zh')).toBeNull();
});

it('limits reuse to the original account, locale and tools frame', () => {
  for (const target of ['/en', '/zh?q=tool', '/zh#news', 'https://example.com/zh']) {
    expect(restoreInstalledToolsHome(target)).toBe(false);
  }
  context.user = { uid: 'another-account' };
  expect(restoreInstalledToolsHome('/zh')).toBe(false);
  context.user = null;
  context.surface = 'account';
  expect(restoreInstalledToolsHome('/zh')).toBe(false);
  expect(location.pathname).toBe('/zh/wca');
});
