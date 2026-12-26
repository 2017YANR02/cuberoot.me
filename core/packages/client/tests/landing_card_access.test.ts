// @vitest-environment jsdom
import { act, createElement, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import type { PublicMember } from '@/lib/membership-api';
import type { HomeLayoutSnapshot } from '@/lib/home-layout';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// Access tests isolate state; retention, hydration and identity changes have their own suite.
vi.mock('@/hooks/useRetainedState', async () => {
  const { useState } = await import('react');
  return { useRetainedState: (_key: string, initial: unknown) => useState(initial) };
});

const queryRendering = vi.hoisted(() => ({ suspend: false }));
vi.mock('nuqs', async importOriginal => {
  const actual = await importOriginal<typeof import('nuqs')>();
  return { ...actual, useQueryState: (...args: Parameters<typeof actual.useQueryState>) => {
    if (queryRendering.suspend) throw new Promise(() => {});
    return actual.useQueryState(...args);
  } };
});

const auth = vi.hoisted(() => ({ user: null as { wcaId: string } | null }));
const lockApi = vi.hoisted(() => ({
  getHomeCardLocks: vi.fn(async (_signal?: AbortSignal) => ({} as Record<string, boolean>)),
  setHomeCardLock: vi.fn(async (_id: string, _locked: boolean) => ({ ok: true })),
}));
const optionalApi = vi.hoisted(() => ({
  getHomeCardOrders: vi.fn(async () => ({})),
  fetchPageNotices: vi.fn(async () => []),
}));
vi.mock('@/lib/home-card-order-api', () => ({
  ...lockApi, getHomeCardOrders: optionalApi.getHomeCardOrders, reorderHomeCards: vi.fn(),
  getHomeLayout: async (signal?: AbortSignal) => {
    const [locks, orders] = await Promise.all([lockApi.getHomeCardLocks(signal), optionalApi.getHomeCardOrders()]);
    return { locks, orders };
  },
}));
vi.mock('@/lib/page-notices-api', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/page-notices-api')>(),
  fetchPageNotices: optionalApi.fetchPageNotices,
}));
const memberApi = vi.hoisted(() => ({ listPublicMembers: vi.fn(async (): Promise<PublicMember[]> => []) }));
vi.mock('@/lib/membership-api', () => memberApi);
const onboarding = vi.hoisted(() => ({
  isOnboardingGuided: vi.fn(async () => true),
  markOnboardingGuided: vi.fn(),
}));
vi.mock('@/lib/onboarding', () => onboarding);
vi.mock('@/components/OnboardingGuideModal', () => ({ default: ({ open }: { open: boolean }) => open ? 'tour-visible' : null }));
vi.mock('@/components/LazyVisible', () => ({ default: () => null }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => auth.user,
  getAuthUser: () => auth.user, getRolePreview: () => null, getSessionToken: () => '', getWcaToken: () => '',
  useIsAdmin: () => Boolean(auth.user && ADMIN_WCA_IDS.some(id => id === auth.user?.wcaId)), authActions: { login: vi.fn() },
  useAuthStore: (select: (state: typeof auth) => unknown) => select(auth), nextQuery: () => '' }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('next/navigation', () => ({ usePathname: () => '/zh', useParams: () => ({ lang: 'zh' }) }));
vi.mock('next/link', () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, prefetch: _prefetch, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode; prefetch?: boolean }) => createElement('a', props, children),
}));
vi.mock('@/lib/comp-follows', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/comp-follows')>(),
  fetchFollows: async () => [],
}));
vi.mock('@/components/HeaderToggles', () => ({ default: () => null }));
const renderSearch = vi.hoisted(() => vi.fn(() => null));
vi.mock('@/components/LandingSearch', () => ({ default: renderSearch }));
vi.mock('@/components/persons/sections/PersonUpcomingComps', () => ({
  default: ({ wcaId, isZh }: { wcaId: string; isZh: boolean }) => createElement('section', {
    'data-testid': 'home-upcoming-comps',
    'data-wca-id': wcaId,
    'data-is-zh': String(isZh),
  }),
}));
// Browser optics are verified in Playwright; this suite exercises card access.
vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'dark' }));

import LandingPage from '@/app/[lang]/LandingClient';
import { I18nextProvider } from 'react-i18next';
import i18n, { changeAppLanguage } from '@/i18n/i18n-client';
import { PRIMARY_CARDS, WCA_CARDS, SECTIONS } from '@/lib/landing-sections';

const renderLanding = (initialLayout?: HomeLayoutSnapshot, searchParams = '') => createElement(NuqsTestingAdapter, {
  searchParams,
  children: createElement(LandingPage, { initialLayout }),
});

async function enterCardEditing(host: HTMLElement) {
  const pencil = host.querySelector<HTMLButtonElement>('button[aria-label="编辑首页卡片"]');
  if (!pencil) return;
  expect(host.querySelector('.landing-card-lock')).toBeNull();
  await act(async () => {
    pencil.click();
    await vi.dynamicImportSettled();
  });
  expect(pencil.getAttribute('aria-label')).toBe('完成卡片编辑');
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('homepage development cards', () => {
  it.each([
    ['zh', 'en', '首页', '登录', 'ZBLL 训练'],
    ['en', 'zh', 'Home', 'Sign in', 'ZBLL Training'],
  ] as const)('uses the %s request locale when a different page renders during streaming', (lang, other, home, login, training) => {
    auth.user = null;
    const previous = i18n.language;
    const instance = i18n.cloneInstance({ lng: lang });
    try {
      changeAppLanguage(other);
      const host = document.createElement('div');
      host.innerHTML = renderToString(createElement(I18nextProvider, { i18n: instance },
        renderLanding({ locks: {}, orders: {} })));
      expect(host.querySelector('.home-navigation-brand')?.getAttribute('aria-label')).toBe(home);
      expect(host.querySelector('.landing-auth-btn')?.textContent).toBe(login);
      expect(host.querySelector('.landing-training-links')?.textContent).toContain(training);
    } finally {
      changeAppLanguage(previous);
    }
  });

  it.each([null, { wcaId: '2024TEST01' }])('targets the native account tab from the homepage account entry (%j)', (user) => {
    auth.user = user;
    const host = document.createElement('div');
    host.innerHTML = renderToString(renderLanding({ locks: {}, orders: {} }));
    const link = host.querySelector('a.landing-auth-btn');
    expect(link?.getAttribute('href')).toMatch(/\/account$/);
    expect(link?.getAttribute('data-mini-program-target')).toBe('account');
  });

  it('keeps navigation in server HTML when query-dependent onboarding suspends', () => {
    auth.user = null;
    queryRendering.suspend = true;
    try {
      const host = document.createElement('div');
      host.innerHTML = renderToString(renderLanding({ locks: {}, orders: {} }));
      expect(host.querySelector('.landing-page.landing-page--navigation #card-timer')).not.toBeNull();
    } finally {
      queryRendering.suspend = false;
    }
  });
  it('includes saved visible links and their order in the server HTML before browser requests', () => {
    auth.user = null;
    changeAppLanguage('zh');
    const ids = PRIMARY_CARDS.map(card => card.id).reverse();
    const initialLayout = { locks: { timer: true }, orders: { main: ids } };
    const host = document.createElement('div');
    host.innerHTML = renderToString(renderLanding(initialLayout));
    expect(host.querySelector('#card-timer')).toBeNull();
    expect([...host.querySelectorAll('.primary-hero-grid [id^="card-"]')].map(card => card.id))
      .toEqual(ids.filter(id => id !== 'timer').map(id => `card-${id}`));
    expect(host.querySelector('.app-startup-page')).toBeNull();
  });

  it.each(['overlay', 'inline', 'home'])('handles first-visit onboarding in %s mode', async mode => {
    vi.useFakeTimers();
    onboarding.isOnboardingGuided.mockResolvedValue(false);
    onboarding.markOnboardingGuided.mockClear();
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding({ locks: {}, orders: {} }, mode === 'overlay' ? '?navigationSearch=1' : '')));
      if (mode === 'inline') {
        await act(async () => { document.documentElement.setAttribute('data-embedded-search-open', ''); });
      }
      await act(async () => { await vi.advanceTimersByTimeAsync(700); });
      expect(host.textContent?.includes('tour-visible')).toBe(mode === 'home');
      if (mode === 'home') {
        await act(async () => { document.documentElement.setAttribute('data-embedded-search-open', ''); });
        expect(host.textContent).not.toContain('tour-visible');
      }
      expect(onboarding.markOnboardingGuided).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      document.documentElement.removeAttribute('data-embedded-search-open');
      onboarding.isOnboardingGuided.mockResolvedValue(true);
      vi.useRealTimers();
    }
  });

  it('keeps home links visible while optional and personal data never settle', async () => {
    auth.user = { wcaId: 'ordinary-user' };
    optionalApi.getHomeCardOrders.mockImplementationOnce(() => new Promise(() => {}));
    optionalApi.fetchPageNotices.mockImplementationOnce(() => new Promise(() => {}));
    memberApi.listPublicMembers.mockImplementationOnce(() => new Promise(() => {}));
    const bootDone = vi.fn();
    window.addEventListener('app-boot-stop', bootDone);
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding({ locks: { 'individual-members': false }, orders: {} })));
      expect(bootDone).toHaveBeenCalled();
      expect(host.querySelector('#card-timer')).not.toBeNull();
      expect(host.querySelector<HTMLElement>('.landing-page')?.style.display).not.toBe('none');
      expect(host.querySelector('.app-startup-page')).toBeNull();
    } finally {
      window.removeEventListener('app-boot-stop', bootDone);
      await act(async () => root.unmount());
    }
  });

  it('switches sections without changing the URL and restricts the admin section after role loss', async () => {
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    const host = document.createElement('div');
    const root = createRoot(host);
    const select = async (id: string) => {
      const button = host.querySelector<HTMLButtonElement>(`button[data-home-section="${id}"]`)!;
      await act(async () => button.click());
    };
    const url = window.location.href;
    try {
      await act(async () => root.render(renderLanding({ locks: {}, orders: {} })));
      expect(host.querySelector('.landing-home-content')?.hasAttribute('hidden')).toBe(false);
      expect(host.querySelector('#landing-admin-content')?.hasAttribute('hidden')).toBe(true);
      for (const id of ['train', 'comp', 'tool', 'learn', 'other']) {
        await select(id);
        expect(window.location.href).toBe(url);
        expect(host.querySelector('.landing-home-content')?.hasAttribute('hidden')).toBe(true);
        expect(host.querySelector(`#section-${id}`)?.hasAttribute('hidden')).toBe(false);
        expect(host.querySelectorAll('.cards-section[id]:not([hidden])')).toHaveLength(1);
      }
      await select('admin');
      expect(host.querySelector('#landing-admin-content')?.hasAttribute('hidden')).toBe(false);
      auth.user = null;
      await act(async () => root.render(renderLanding({ locks: {}, orders: {} })));
      expect(host.querySelector('button[data-home-section="admin"]')).toBeNull();
      expect(host.querySelector('#landing-admin-content')).toBeNull();
      expect(host.querySelector('.landing-home-content')?.hasAttribute('hidden')).toBe(false);
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('separates the public course link from unpublished school links in the header menus', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(width > 900px)', addEventListener() {}, removeEventListener() {},
    }));
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    changeAppLanguage('zh');
    const locks = { platform: false, teachers: true, space: true };
    lockApi.getHomeCardLocks.mockResolvedValue(locks);
    const host = document.createElement('div');
    const root = createRoot(host);
    const openMenu = async (id: string) => {
      const trigger = host.querySelector<HTMLButtonElement>(`button[data-home-section="${id}"]`)!;
      await act(async () => {
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      const menu = host.querySelector('.home-navigation-flyout')!;
      return Array.from(menu.querySelectorAll('a'), link => link.getAttribute('href'));
    };
    try {
      await act(async () => root.render(renderLanding({ locks, orders: {} })));
      const schoolLinks = ['/zh/org', '/zh/learn', '/zh/teachers'];
      const learn = await openMenu('learn');
      expect(learn).toContain('/zh/platform');
      for (const link of schoolLinks) expect(learn).not.toContain(link);
      const admin = await openMenu('admin');
      expect(admin).toEqual(expect.arrayContaining(schoolLinks));
      expect(admin).not.toContain('/zh/platform');
    } finally {
      await act(async () => root.unmount());
      lockApi.getHomeCardLocks.mockResolvedValue({});
      auth.user = null;
    }
  });

  it('rechecks links on focus without committing unchanged data, then applies a new lock', async () => {
    auth.user = null;
    const host = document.createElement('div');
    const root = createRoot(host);
    renderSearch.mockClear();
    const now = vi.spyOn(Date, 'now');
    try {
      await act(async () => root.render(renderLanding({ locks: {}, orders: {} })));
      expect(host.querySelector('#card-timer')).not.toBeNull();
      const calls = lockApi.getHomeCardLocks.mock.calls.length;
      expect(renderSearch).toHaveBeenCalled();
      renderSearch.mockClear();
      await act(async () => {
        window.dispatchEvent(new Event('focus'));
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(lockApi.getHomeCardLocks).toHaveBeenCalledTimes(calls + 1);
      expect(renderSearch).not.toHaveBeenCalled();

      now.mockReturnValue(Date.now() + 1500);
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ timer: true });
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(host.querySelector('#card-timer')).toBeNull();
    } finally {
      renderSearch.mockClear();
      now.mockRestore();
      await act(async () => root.unmount());
    }
  });

  it('keeps the verified server layout when a background refresh fails', async () => {
    auth.user = null;
    lockApi.getHomeCardLocks.mockRejectedValueOnce(new Error('offline'));
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding({ locks: { wiki: true }, orders: {} })));
      expect(host.querySelector('#card-timer')).not.toBeNull();
      expect(host.querySelector('#card-wiki')).toBeNull();
      expect(host.querySelector('[role="alert"]')).toBeNull();
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ timer: true });
      await act(async () => { window.dispatchEvent(new Event('online')); });
      expect(host.querySelector('#card-timer')).toBeNull();
      expect(host.querySelector('#card-wiki')).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
    }
  });

  it.each(['failure', 'timeout'])('recovers from lock %s without exposing unverified links', async (failure) => {
    vi.useFakeTimers();
    auth.user = null;
    changeAppLanguage('zh');
    if (failure === 'failure') lockApi.getHomeCardLocks.mockRejectedValueOnce(new Error('offline'));
    else lockApi.getHomeCardLocks.mockImplementationOnce(() => new Promise(() => {}));
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding()));
      const signal = lockApi.getHomeCardLocks.mock.lastCall?.[0];
      if (failure === 'timeout') {
        await act(async () => vi.advanceTimersByTimeAsync(8_000));
        expect(signal?.aborted).toBe(true);
      }
      expect(host.querySelector('.brand-name')?.textContent).toBe('CubeRoot');
      expect(host.querySelector('[id^="card-"]')).toBeNull();
      const alert = host.querySelector('[role="alert"]');
      expect(alert?.textContent).toContain('首页入口加载失败');
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ timer: true });
      await act(async () => alert!.querySelector<HTMLButtonElement>('button')!.click());
      expect(host.querySelector('[role="alert"]')).toBeNull();
      expect(host.querySelector('#card-timer')).toBeNull();
      expect(host.querySelector('#card-wiki')).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
      vi.useRealTimers();
    }
  });

  it('shows the shared upcoming competition cards only for a logged-in WCA account', async () => {
    changeAppLanguage('zh');
    const render = async () => {
      const host = document.createElement('div');
      const root = createRoot(host);
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      const result = host.querySelector('[data-testid="home-upcoming-comps"]')?.cloneNode(true) as Element | undefined;
      await act(async () => root.unmount());
      return result ?? null;
    };

    auth.user = null;
    expect(await render()).toBeNull();
    auth.user = { wcaId: '2017YANR02' };
    const upcoming = await render();
    expect(upcoming?.getAttribute('data-wca-id')).toBe('2017YANR02');
    expect(upcoming?.getAttribute('data-is-zh')).toBe('true');
  });

  it.each([null, { wcaId: 'ordinary-user' }, { wcaId: ADMIN_WCA_IDS[0] }])('renders access for %j', async (user) => {
    auth.user = user;
    changeAppLanguage('zh');
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      const admin = user?.wcaId === ADMIN_WCA_IDS[0];
      expect(host.querySelector('a[href="/zh/shop"]') !== null).toBe(admin);
      for (const [id, href] of [['platform', '/zh/platform'], ['teaching-management', '/zh/org'], ['learning-center', '/zh/learn']]) {
        const card = host.querySelector(`#card-${id}`)!;
        if (!admin) { expect(card).toBeNull(); continue; }
        expect(card.tagName).toBe('A');
        expect(card.getAttribute('href')).toBe(href);
        expect(card.getAttribute('aria-disabled')).toBeNull();
        expect(card.classList.contains('is-disabled')).toBe(false);
        expect(card.querySelector('.coming-soon-badge')).toBeNull();
        expect(card.querySelector('.lucide-lock')).toBeNull();
      }
      expect(host.querySelector('#card-partnership')).toBeNull();
      expect(host.querySelector('#card-interview')).toBeNull();
      expect(host.querySelector('#card-teaching')).toBeNull();
      expect(host.querySelectorAll('.landing-card-lock').length > 0).toBe(admin);
      const adminArea = host.querySelector('#landing-admin-content');
      expect(host.querySelector('#card-admin')).toBeNull();
      if (admin) {
        expect(adminArea?.querySelector('a[href="/zh/admin"]')).not.toBeNull();
        expect(adminArea?.querySelector('a[href="/zh/admin/team?section=hub"]')).not.toBeNull();
        const contactDetails = host.querySelector('.landing-contact-details');
        expect(contactDetails).not.toBeNull();
        const footer = host.querySelector('.landing-footer-layout');
        expect(adminArea?.nextElementSibling).toBe(footer);
        expect(contactDetails?.parentElement).toBe(footer);
        expect(footer?.querySelector('.landing-footer-info .footer')).toBe(host.querySelector('.footer'));
        for (const config of [...PRIMARY_CARDS, ...WCA_CARDS, ...SECTIONS.flatMap((section) => section.cards)]) {
          const cards = host.querySelectorAll(`#card-${config.id}`);
          expect(cards).toHaveLength(1);
          expect(adminArea?.contains(cards[0])).toBe(Boolean(config.adminOnly || config.lockedForNonAdmin || config.comingSoon));
        }
        expect(adminArea?.querySelector('[aria-labelledby="enterprise-members-title"]')).toBeNull();
        expect(adminArea?.querySelector('[aria-labelledby="individual-members-title"]')).toBeNull();
      } else {
        expect(adminArea).toBeNull();
      }
    } finally {
      await act(async () => root.unmount());
    }
  });
  it.each(['platform', 'teaching-management', 'learning-center'])('treats %s as a default-locked card that can be unlocked for visitors', async (id) => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    const host = document.createElement('div');
    const root = createRoot(host);
    const card = () => host.querySelector(`#card-${id}`)!;
    const button = () => card().parentElement!.querySelector<HTMLButtonElement>('.landing-card-lock')!;
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      expect(card().classList.contains('is-disabled')).toBe(false);
      expect(card().closest('#landing-admin-content')).not.toBeNull();
      expect(button().disabled).toBe(false);
      await act(async () => button().click());
      expect(lockApi.setHomeCardLock).toHaveBeenLastCalledWith(id, false);
      expect(card().classList.contains('is-disabled')).toBe(false);
      expect(card().closest('#landing-admin-content')).toBeNull();
      await act(async () => button().click());
      expect(lockApi.setHomeCardLock).toHaveBeenLastCalledWith(id, true);
      expect(card().closest('#landing-admin-content')).not.toBeNull();
      auth.user = null;
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ [id]: false });
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(card().tagName).toBe('A');
      expect(host.querySelectorAll(`#card-${id}`)).toHaveLength(1);
      expect(host.querySelector('#landing-admin-content')).toBeNull();
    } finally {
      await act(async () => root.unmount());
    }
  });
  it('saves a lock, preserves the admin link, restores access on unlock and keeps state on save failure', async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      const card = () => host.querySelector('#card-wiki')!;
      const button = () => card().parentElement!.querySelector<HTMLButtonElement>('.landing-card-lock')!;
      expect(card().closest('#landing-admin-content')).toBeNull();
      await act(async () => button().click());
      expect(card().closest('#landing-admin-content')).not.toBeNull();
      expect(host.querySelectorAll('#card-wiki')).toHaveLength(1);
      expect(lockApi.setHomeCardLock).toHaveBeenLastCalledWith('wiki', true);
      expect(card().classList.contains('is-disabled')).toBe(false);
      expect(card().getAttribute('href')).toBe('/zh/wiki');
      expect(button().getAttribute('aria-pressed')).toBe('true');
      lockApi.setHomeCardLock.mockRejectedValueOnce(new Error('offline'));
      await act(async () => button().click());
      expect(alert).toHaveBeenCalled();
      expect(button().getAttribute('aria-pressed')).toBe('true');
      expect(card().closest('#landing-admin-content')).not.toBeNull();
      await act(async () => button().click());
      expect(card().classList.contains('is-disabled')).toBe(false);
      expect(card().closest('#landing-admin-content')).toBeNull();
      lockApi.getHomeCardLocks.mockResolvedValue({ wiki: true, platform: false });
      auth.user = null;
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(card()).toBeNull();
      expect(host.querySelector('#card-platform')?.tagName).toBe('A');
      expect(host.querySelector('.landing-card-lock')).toBeNull();
    } finally {
      await act(async () => root.unmount());
      host.remove();
      alert.mockRestore();
      lockApi.getHomeCardLocks.mockResolvedValue({});
    }
  });
  it('locks member sections independently and restores saved visitor visibility', async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    memberApi.listPublicMembers.mockResolvedValueOnce([
      { wcaId: 'ORG', name: 'Enterprise', planSlug: 'enterprise_yearly' },
      { wcaId: 'ONE', name: 'Individual', planSlug: 'individual_yearly' },
    ]);
    const host = document.createElement('div');
    const root = createRoot(host);
    const section = (id: string) => host.querySelector(`[aria-labelledby="${id}-members-title"]`);
    const button = (id: string) => section(id)!.querySelector<HTMLButtonElement>('button')!;
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      expect(button('enterprise').getAttribute('aria-pressed')).toBe('true');
      expect(button('individual').getAttribute('aria-pressed')).toBe('true');
      expect(section('enterprise')?.closest('#landing-admin-content')).not.toBeNull();
      expect(section('individual')?.closest('#landing-admin-content')).not.toBeNull();
      await act(async () => button('enterprise').click());
      expect(section('enterprise')?.closest('#landing-admin-content')).toBeNull();
      expect(section('individual')?.closest('#landing-admin-content')).not.toBeNull();
      expect(lockApi.setHomeCardLock).toHaveBeenLastCalledWith('enterprise-members', false);
      expect(button('enterprise').getAttribute('aria-pressed')).toBe('false');
      expect(button('individual').getAttribute('aria-pressed')).toBe('true');
      await act(async () => button('individual').click());
      expect(lockApi.setHomeCardLock).toHaveBeenLastCalledWith('individual-members', false);
      auth.user = null;
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ 'enterprise-members': false, 'individual-members': true });
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(section('enterprise')).not.toBeNull();
      expect(section('individual')).toBeNull();
      expect(section('enterprise')!.querySelector('button')).toBeNull();
    } finally {
      await act(async () => root.unmount());
    }
  });
  it('orders VIP numbers numerically and filters each member section by name, WCA ID and padded or short VIP ID', async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    auth.user = { wcaId: ADMIN_WCA_IDS[0] };
    changeAppLanguage('zh');
    const rows: PublicMember[] = [
      { wcaId: 'TEN', name: 'Ten', vipId: 'VIP10', planSlug: 'individual_yearly' },
      { wcaId: 'NONE', name: 'Missing', planSlug: 'individual_yearly' },
      { wcaId: 'TWO', name: '测试二', vipId: 'VIP000002', planSlug: 'individual_yearly' },
      { wcaId: 'ONE', name: 'One', vipId: 'VIP000001', planSlug: 'individual_yearly' },
      { wcaId: 'BIG2', name: 'Large B', vipId: 'VIP9007199254740993', planSlug: 'individual_yearly' },
      { wcaId: 'BIG1', name: 'Big one', vipId: 'VIP9007199254740992', planSlug: 'individual_yearly' },
      { wcaId: 'ORG', name: 'Enterprise', vipId: 'VIP3', planSlug: 'enterprise_yearly' },
      { wcaId: 'INVALID', name: 'Invalid', vipId: 'invalid', planSlug: 'individual_yearly' },
    ];
    memberApi.listPublicMembers.mockResolvedValueOnce(rows);
    const host = document.createElement('div');
    const root = createRoot(host);
    const section = (id: string) => host.querySelector(`[aria-labelledby="${id}-members-title"]`)!;
    const ids = (id: string) => [...section(id).querySelectorAll('.landing-member')].map((link) => link.getAttribute('href')!.split('/').at(-1));
    const search = async (value: string) => act(async () => {
      const input = section('individual').querySelector('input')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      const expected = ['ONE', 'TWO', 'TEN', 'BIG1', 'BIG2', 'NONE', 'INVALID'];
      expect(ids('individual')).toEqual(expected);
      for (const query of ['测试二', 'two', ' vip2 ', 'VIP000002']) {
        await search(query);
        expect(ids('individual')).toEqual(['TWO']);
        expect(ids('enterprise')).toEqual(['ORG']);
      }
      await search('no-match');
      expect(ids('individual')).toEqual([]);
      expect(section('individual').querySelector('[role="status"]')?.textContent).toBe('没有匹配的 Pro');
      await act(async () => section('individual').querySelector<HTMLButtonElement>('[aria-label="清除"]')!.click());
      expect(ids('individual')).toEqual(expected);
      await search('  ');
      expect(ids('individual')).toEqual(expected);
      expect(rows[0].wcaId).toBe('TEN');
    } finally {
      await act(async () => root.unmount());
    }
  });
  it.each([null, { wcaId: 'ordinary-user' }])('hides persisted locks without a first-render flash for %j', async (user) => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    auth.user = user;
    let resolveLocks!: (locks: Record<string, boolean>) => void;
    lockApi.getHomeCardLocks.mockImplementationOnce(() => new Promise((resolve) => { resolveLocks = resolve; }));
    memberApi.listPublicMembers.mockClear();
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(renderLanding()));
      await enterCardEditing(host);
      expect(host.querySelector('[id^="card-"]')).toBeNull();
      expect(host.querySelector('#enterprise-members-title')).toBeNull();
      expect(host.querySelector('#individual-members-title')).toBeNull();
      await act(async () => resolveLocks({ contests: true, 'online-competitions': true, 'comp-sim': true }));
      expect(memberApi.listPublicMembers).not.toHaveBeenCalled();
      for (const id of ['contests', 'online-competitions', 'comp-sim', 'platform', 'teaching-management', 'learning-center']) {
        expect(host.querySelector(`#card-${id}`)).toBeNull();
      }
      expect(host.querySelector('#card-wiki')?.getAttribute('href')).toBe('/zh/wiki');
      expect(host.querySelector('#enterprise-members-title')).toBeNull();
      expect(host.querySelector('#individual-members-title')).toBeNull();
      lockApi.getHomeCardLocks.mockResolvedValueOnce({ contests: false, 'online-competitions': false, 'comp-sim': false });
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      for (const id of ['contests', 'online-competitions', 'comp-sim']) {
        expect(host.querySelector(`#card-${id}`)?.tagName).toBe('A');
      }
    } finally {
      await act(async () => root.unmount());
    }
  });
});
