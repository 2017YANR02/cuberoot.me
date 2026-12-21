// @vitest-environment jsdom
import { act, createElement, StrictMode, Suspense, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { usePathname } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/zh/platform/teachers') }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', trFor: () => ({ zh }: { zh: string }) => zh, tr: ({ zh }: { zh: string }) => zh, T: ({ zh }: { zh: string }) => zh }));
const auth = vi.hoisted(() => ({ admin: false, user: null as null | { uid: number; name?: string; avatar?: string }, loadInstructor: vi.fn() }));
const access = vi.hoisted(() => ({ organization: false, learner: false }));
const teaching = vi.hoisted(() => ({
  listTeachingOrganizations: vi.fn(async () => access.organization ? [{ status: 'active' }] : []),
  listTeachingLearningContexts: vi.fn(async () => access.learner ? [{}] : []),
}));
vi.mock('@/lib/teaching-saas-api', () => teaching);
const navigate = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => auth.user, useIsAdmin: () => auth.admin, nextQuery: (path: string) => '?next=' + encodeURIComponent(path) }));
vi.mock('@/lib/platform-gateway', async original => ({ ...await original<object>(), loadPlatformResource: auth.loadInstructor }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push: navigate }) }));
vi.mock('@/components/HomeLink', () => ({
  default: ({ prefetch: _prefetch, miniProgramTarget: _target, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean; miniProgramTarget?: string }) => createElement('a', { ...props, href: '/zh' }),
}));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/CompactSelect', () => ({
  CompactSelect: ({ open, onOpenChange, panelContent, ariaLabel, label, triggerClassName }: {
    open?: boolean; onOpenChange?: (open: boolean) => void; ariaLabel: string; label: React.ReactNode; triggerClassName?: string;
    panelContent?: React.ReactNode | ((close: () => void) => React.ReactNode);
  }) => createElement('div', null,
    createElement('button', { 'aria-label': ariaLabel, className: triggerClassName, onClick: () => onOpenChange?.(!open) }, label),
    open ? typeof panelContent === 'function' ? panelContent(() => onOpenChange?.(false)) : panelContent : null),
}));
vi.mock('@/components/LangToggle', () => ({ default: () => null }));
vi.mock('@/components/WcaAuth', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({
  default: ({ prefetch: _prefetch, scroll, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean; scroll?: boolean }) => createElement('a', { ...props, 'data-scroll': scroll === false ? 'false' : undefined }),
}));

import { PlatformShell } from '@/components/platform/PlatformShell';
import { PlatformSharedSurface } from '@/components/platform/PlatformSharedSurface';
import { ForumHeader } from '@/app/[lang]/forum/_components/ForumHeader';
import { PlatformNavigationContext, PlatformInstructorAccessRefreshContext, PlatformEntryRolesContext } from '@/lib/platform-navigation-context';
import { isPlatformCourseClassroom, isPlatformInstructorApplication, isPlatformInstructorCourseEditor, PLATFORM_ROUTES } from '@/lib/platform-routes';
import { currentEntryHref, installEntryNavigation, readEntryNavigationBack } from '@/lib/entry-navigation';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('Platform shell ownership during shared-page navigation', () => {
  it('keeps the main-site logo separate from the space label on all public pages', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    try {
      auth.loadInstructor.mockResolvedValue({ items: [] });
      for (const user of [null, { uid: 7 }]) {
        auth.user = user;
        for (const path of ['', '/teachers/apply', '/organizations/join', '/courses', '/courses/example', '/account/courses']) {
          pathname.mockReturnValue('/zh/platform' + path);
          await act(async () => root.render(createElement(PlatformShell, { children: null })));
          const logo = host.querySelector('.home-navigation-brand > a.platform-masthead-brand');
          expect(logo?.getAttribute('href')).toBe('/zh');
          expect(logo?.nextElementSibling?.textContent).toBe('学习中心');
          expect(host.querySelector('.platform-role-trigger')).toBeNull();
          expect(host.querySelector('.platform-home-header-actions')?.textContent).not.toContain('学生');
        }
      }
    } finally { auth.user = null; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });

  it('resumes an explicit course checkout after login without retaining arbitrary URL data', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    const previousUrl = window.location.href, previousState = window.history.state;
    const detail = '/zh/platform/courses/sample';
    pathname.mockReturnValue(detail);
    window.history.replaceState(null, '', detail + '?checkout=1&token=discard');
    const dispose = installEntryNavigation();
    try {
      await act(async () => root.render(createElement(PlatformShell, { children: null })));
      expect(host.querySelector('.platform-header-login')?.getAttribute('href'))
        .toBe('/account?next=' + encodeURIComponent(detail + '?checkout=1'));
    } finally {
      await act(async () => root.unmount()); dispose();
      window.history.replaceState(previousState, '', previousUrl);
      pathname.mockReturnValue('/zh/platform/teachers');
    }
  });

  it('provides a direct learning destination instead of a one-item switch on restricted links', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    try {
      for (const path of ['/zh/platform/admin', '/zh/platform/org', '/zh/platform/instructor']) {
        pathname.mockReturnValue(path);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect(host.querySelector('.platform-role-trigger')).toBeNull();
        expect(host.querySelector('.platform-space-name > a')?.getAttribute('href')).toBe('/platform');
        expect(host.querySelector('.platform-masthead-brand')?.getAttribute('href')).toBe('/zh');
      }
    } finally {
      await act(async () => root.unmount());
      pathname.mockReturnValue('/zh/platform/teachers');
    }
  });

  it('restores the last learning page from a nested workspace and keeps the original course filters', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    const previousUrl = window.location.href, previousState = window.history.state;
    const catalog = '/zh/platform/courses?trial=1&level=advanced&page=2';
    window.history.replaceState(null, '', catalog);
    const dispose = installEntryNavigation();
    try {
      auth.user = { uid: 11 }; auth.admin = true;
      auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: 'active' } }] });
      for (const path of ['/zh/platform/courses/sample?checkout=1', '/zh/platform/instructor', '/zh/platform/admin/orders']) {
        window.history.pushState(null,'',currentEntryHref(path));
      }
      pathname.mockReturnValue('/zh/platform/admin/orders');
      await act(async () => root.render(createElement(PlatformShell, { children: null })));
      await act(async () => host.querySelector<HTMLButtonElement>('.platform-role-trigger')!.click());
      expect(host.querySelector('.platform-masthead-brand')?.getAttribute('href')).toBe('/zh');
      const href = host.querySelector('.platform-space-list a')!.getAttribute('href')!;
      expect(href).toBe('/zh/platform/courses/sample');
      await act(async () => window.history.pushState(null, '', currentEntryHref(href, 'return')));
      expect(readEntryNavigationBack()).toBe(catalog);
    } finally {
      await act(async () => root.unmount()); dispose();
      window.history.replaceState(previousState,'', previousUrl);
      auth.user = null; auth.admin = false; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers');
    }
  });

  it('shows public navigation only outside dedicated workspaces and focused pages', () => {
    const pathname = vi.mocked(usePathname);
    try {
      auth.user = null; auth.admin = false;
      for (const route of PLATFORM_ROUTES) {
        pathname.mockReturnValue(`/zh/platform${route.pattern ? '/' + route.pattern.replace(/:[a-zA-Z]+\*?/g, 'sample') : ''}`);
        const host = document.createElement('div');
        host.innerHTML = renderToString(createElement(PlatformShell, { children: createElement('article', null, route.id) }));
        const focusedOrPrivate = isPlatformCourseClassroom(route.id) || isPlatformInstructorCourseEditor(route.id) || route.id === 'teacher-apply-start' || (route.area === 'instructor' && !isPlatformInstructorApplication(route.id)) || route.area === 'admin' || route.area === 'organization';
        expect(host.querySelectorAll('.platform-home-header'), route.id).toHaveLength(focusedOrPrivate ? 0 : 1);
        expect(host.querySelectorAll('.platform-shared-footer'), route.id).toHaveLength(focusedOrPrivate ? 0 : 1);
        expect(host.querySelector('.platform-site-search'), route.id).toBeNull();
        expect(host.querySelector('.platform-admin-group-nav'), route.id).toBeNull();
        if (route.area !== 'community' || route.id === 'leaderboard') {
          expect(host.querySelector('a[href^="/platform/community"], a[href^="/forum"]'), route.id).toBeNull();
        }
        if (route.id === 'leaderboard') expect(host.querySelector('.platform-context-nav')).toBeNull();
        expect(host.querySelector('a[href="/search"], [aria-label="AI 助手"]'), route.id).toBeNull();
      }
    } finally { pathname.mockReturnValue('/zh/platform/teachers'); }
  });
  it('uses the workspace parent or site entry as the direct-open return destination', () => {
    const pathname = vi.mocked(usePathname);
    try {
      for (const [path, fallback] of [
        ['/zh/platform/admin', '/zh'],
        ['/zh/platform/admin/events/new', '/platform/admin/events'],
        ['/zh/platform/org', '/zh'],
        ['/zh/platform/org/sample', '/platform/org'],
        ['/zh/platform/org/sample/training/assignments/a', '/platform/org/sample/training'],
        ['/zh/platform/org/sample/training/templates/t', '/platform/org/sample/training'],
        ['/zh/platform/org/sample/training/assignments/a/students/s', '/platform/org/sample/training/assignments/a'],
      ]) {
        pathname.mockReturnValue(path);
        const host = document.createElement('div');
        host.innerHTML = renderToString(createElement(PlatformShell, { children: null }));
        expect(host.querySelector('.platform-private-header .platform-masthead-brand')?.getAttribute('href'), path).toBe('/zh');
        if (fallback !== '/zh') expect(host.querySelector('.platform-workspace-return .back-home')?.getAttribute('href'), path).toBe(fallback);
      }
    } finally { pathname.mockReturnValue('/zh/platform/teachers'); }
  });
  it('uses five homepage links and hides the management entry from guests and ordinary users', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    pathname.mockReturnValue('/zh/platform');
    auth.loadInstructor.mockResolvedValue({ items: [] });
    try {
      for (const user of [null, { uid: 6, name: '根根', avatar: '/broken-avatar.webp' }]) {
        auth.user = user; auth.admin = false;
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect([...host.querySelectorAll('.platform-home-header .home-navigation-desktop a')].map(link => link.textContent)).toEqual(['首页', '课程', '讲师', '活动', '我的学习']);
        expect(host.querySelector('.home-navigation-desktop a[aria-label="我的学习"]')?.getAttribute('href'))
          .toBe(user ? '/platform/account/courses' : '/account?next=%2Fzh%2Fplatform%2Faccount%2Fcourses');
        expect(host.querySelector('.platform-home-header .home-navigation-desktop [aria-expanded]')).toBeNull();
        expect(host.querySelector('.platform-shared-footer a[href="/platform/paths"]')).not.toBeNull();
        expect(host.querySelector('.platform-home-header .home-navigation-flyout')).toBeNull();
        expect(host.querySelector('.platform-home-header.home-navigation .home-navigation-surface')).not.toBeNull();
        expect(host.querySelector('.platform-home-header .home-navigation-toggle')?.getAttribute('aria-label')).toBe('学习导航');
        expect(host.querySelector('.platform-site-search')).toBeNull();
        expect(host.querySelector('a[href="/platform/admin"]')).toBeNull();
        if (user) {
          expect(host.querySelector('.platform-home-avatar')?.textContent).toBe('根');
          const img = host.querySelector<HTMLImageElement>('.platform-home-avatar img')!;
          const initial = host.querySelector<HTMLElement>('.platform-home-avatar > span')!;
          expect(initial.hidden).toBe(false);
          expect(img.hidden).toBe(true);
          Object.defineProperty(img, 'naturalWidth', { configurable: true, value: 36 });
          await act(async () => img.dispatchEvent(new Event('load')));
          expect(img.hidden).toBe(false);
          expect(initial.hidden).toBe(true);
          await act(async () => img.dispatchEvent(new Event('error')));
          expect(img.hidden).toBe(true);
          expect(initial.hidden).toBe(false);
        }
        if (user) {
          await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="我的账号"]')!.click());
          expect(host.querySelector('a[href="/account"]')?.textContent).toBe('个人资料与设置');
          expect(host.querySelector('.platform-account-content a[href="/platform/account/privacy"]')).not.toBeNull();
        } else {
          expect(host.querySelector('.platform-header-login')?.getAttribute('href')).toBe('/account?next=%2Fzh%2Fplatform');
        }
        expect(host.querySelector('a[href="/platform/admin"], a[href="/platform/org"]')).toBeNull();
        expect(host.querySelector('a[href="/platform/account/invites"]')?.textContent).toBe('兑换码');
        expect(host.querySelector('a[href="/platform/organizations/join"]')).not.toBeNull();
      }
    } finally { auth.user = null; auth.admin = false; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it('keeps a single learning navigation with five sections and the correct active parent', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    auth.user = { uid: 20 };
    auth.loadInstructor.mockResolvedValue({ items: [] });
    try {
      for (const [path, current] of [
        ['account/courses', '我的课程'], ['progress', '学习记录'], ['account/badges', '学习记录'],
        ['skills', '技术档案'], ['account/notes', '笔记'], ['account/favorites', '收藏'],
      ]) {
        pathname.mockReturnValue('/zh/platform/' + path);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect(host.querySelector('.home-navigation-desktop a[aria-current="page"]')?.textContent).toBe('我的学习');
        expect([...host.querySelectorAll('.platform-workspace-nav > a')].map(link => link.textContent))
          .toEqual(['我的课程', '学习记录', '技术档案', '笔记', '收藏']);
        expect(host.querySelector('.platform-workspace-nav > a[aria-current="page"]')?.textContent).toBe(current);
        expect(host.querySelector('.platform-workspace-nav button')).toBeNull();
      }
      pathname.mockReturnValue('/zh/platform/orders');
      await act(async () => root.render(createElement(PlatformShell, { children: null })));
      expect(host.querySelector('.platform-workspace-nav')).toBeNull();
    } finally {
      auth.user = null;
      auth.loadInstructor.mockReset();
      pathname.mockReturnValue('/zh/platform/teachers');
      await act(async () => root.unmount());
    }
  });
  it.each(['staff', 'student', 'switched'])('checks each role once and isolates late learning contexts (%s)', async slow => {
    const staff = teaching.listTeachingOrganizations.mockClear();
    const learner = teaching.listTeachingLearningContexts.mockClear();
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    function Status() {
      const roles = useContext(PlatformEntryRolesContext);
      return createElement('span', { id: 'role-status', 'data-organization': String(roles.organization) }, JSON.stringify([roles.learner, roles.checking, roles.failed]));
    }
    try {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      auth.user = { uid: 20 };
      access.learner = true;
      access.organization = true;
      auth.loadInstructor.mockResolvedValue({ items: [] });
      const pending = Promise.withResolvers<object[]>();
      if (slow === 'staff') staff.mockImplementationOnce(() => new Promise(() => {}));
      else learner.mockImplementationOnce(() => pending.promise);
      pathname.mockReturnValue('/zh/platform');
      await act(async () => root.render(createElement(StrictMode, null, createElement(PlatformShell, { children: createElement(Status) }))));
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(staff).toHaveBeenCalledTimes(1);
      expect(learner).toHaveBeenCalledTimes(1);
      await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
      const status = () => host.querySelector('#role-status')?.textContent;
      expect(host.querySelector('#role-status')?.getAttribute('data-organization')).toBe(slow === 'staff' ? 'undefined' : 'true');
      if (slow === 'staff') {
        expect(status()).toBe('[true,false,true]');
      } else {
        expect(status()).toBe('[false,false,true]');
        if (slow === 'switched') {
          auth.user = { uid: 21 };
          access.learner = false;
          await act(async () => root.render(createElement(StrictMode, null, createElement(PlatformShell, { children: createElement(Status) }))));
          await act(async () => { await vi.dynamicImportSettled(); });
        }
        await act(async () => pending.resolve([{}]));
        expect(status()).toBe(slow === 'switched' ? '[false,false,false]' : '[true,false,false]');
      }
    } finally {
      vi.useRealTimers();
      auth.user = null;
      access.learner = false;
      access.organization = false;
      auth.loadInstructor.mockReset();
      pathname.mockReturnValue('/zh/platform/teachers');
      await act(async () => root.unmount());
    }
  });

  it('lists authorized workspaces only, and keeps school learning out of the account menu', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    pathname.mockReturnValue('/zh/platform/account/courses');
    auth.loadInstructor.mockResolvedValue({ items: [] });
    try {
      let uid = 20;
      for (const role of ['organization', 'learner', 'ordinary', 'admin']) {
        auth.user = { uid: uid++ }; auth.admin = role === 'admin';
        access.organization = role === 'organization'; access.learner = role === 'learner';
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        await act(async () => { await vi.dynamicImportSettled(); });
        expect(!!host.querySelector('.platform-workspace-nav a[href="/learn"]')).toBe(access.learner);
        const trigger = host.querySelector<HTMLButtonElement>('.home-navigation-brand .platform-role-trigger');
        expect(Boolean(trigger)).toBe(access.organization || auth.admin);
        if (trigger) {
          await act(async () => trigger.click());
          expect([...host.querySelectorAll('.platform-space-list a')].map(a => a.getAttribute('href')))
            .toEqual(['/platform', auth.admin ? '/platform/admin' : '/platform/org']);
          await act(async () => trigger.click());
        }
        await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="我的账号"]')!.click());
        const panel = host.querySelector('.platform-account-content')!;
        expect([...panel.querySelectorAll('.platform-account-primary a')].map(link => link.getAttribute('href'))).toEqual([
          '/account', '/platform/orders', '/platform/account/membership', '/platform/account/invites', '/platform/account/shipping', '/platform/account/privacy',
        ]);
        expect(panel.querySelector('a[href="/platform/admin"], a[href="/platform/org"], a[href="/learn"], a[href^="/competitions"]')).toBeNull();
        await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="我的账号"]')!.click());
      }
    } finally {
      access.organization = false; access.learner = false; auth.user = null; auth.admin = false;
      pathname.mockReturnValue('/zh/platform/teachers'); auth.loadInstructor.mockReset(); await act(async () => root.unmount());
    }
  });
  it('keeps the instructor directory in the primary header without a secondary navigation row', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    try {
      for (const path of ['/zh/platform/teachers', '/zh/platform/teachers/apply']) {
        pathname.mockReturnValue(path);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect(host.querySelector('.platform-context-nav')).toBeNull();
        expect(host.querySelector('.platform-home-header a[href="/platform/teachers"]')).not.toBeNull();
        expect(host.querySelector('[data-search-scope="teachers"]')).toBeNull();
        expect(host.querySelector('.platform-home-header .platform-header-login')).not.toBeNull();
      }
      pathname.mockReturnValue('/zh/platform/teachers/apply/start');
      await act(async()=>root.render(createElement(PlatformShell,{children:null})));
      expect(host.querySelector('.platform-masthead')).toBeNull();
      expect(host.querySelector('.platform-nav')).toBeNull();
      expect(host.querySelector('.platform-instructor-studio')).toBeNull();
    } finally { pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it('always returns to the site home from public sections, even with a recorded Platform entry', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname=vi.mocked(usePathname);
    const previousUrl = window.location.href;
    const previousState = window.history.state;
    window.history.replaceState(null, '', '/zh/platform/courses');
    const dispose = installEntryNavigation();
    try {
      window.history.pushState(null, '', currentEntryHref('/zh/platform/events'));
      expect(readEntryNavigationBack()).toBe('/zh/platform/courses');
      for(const path of ['/zh/platform','/zh/platform/courses','/zh/platform/membership','/zh/platform/events','/zh/platform/teachers','/zh/platform/teachers/apply','/zh/platform/organizations/join']) {
        pathname.mockReturnValue(path);
        await act(async()=>root.render(createElement(PlatformShell,{children:null})));
        if (['/zh/platform/courses', '/zh/platform/membership', '/zh/platform/events'].includes(path)) expect(host.querySelector('.platform-context-nav')).toBeNull();
        const header = host.querySelector('.platform-home-header');
        const back = header?.querySelector('a.platform-masthead-brand.back-home');
        expect(back?.querySelector('img[width="32"][height="32"]')).not.toBeNull();
        expect(back?.getAttribute('href')).toBe('/zh');
        expect(back?.getAttribute('aria-label')).toBe('返回首页');
        expect(header?.querySelectorAll('a.back-home')).toHaveLength(1);
      }
      pathname.mockReturnValue('/zh/platform/account/courses');
      await act(async()=>root.render(createElement(PlatformShell,{children:null})));
      expect(host.querySelector('.platform-home-header a.back-home')).not.toBeNull();
    } finally {
      dispose();
      window.history.replaceState(previousState, '', previousUrl);
      pathname.mockReturnValue('/zh/platform/teachers');
      await act(async () => root.unmount());
    }
  });
  it('avoids join prompts on lookup failure and retries independently from an open instructor form', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    auth.user = { uid: 123 };
    auth.loadInstructor.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ items: [{ data: { instructorStatus: 'active' } }] });
    teaching.listTeachingOrganizations.mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('still offline'));
    const render = async () => {
      await act(async () => root.render(createElement(PlatformShell, { children: createElement('input', { name: 'title' }) })));
      await act(async () => { await vi.dynamicImportSettled(); });
    };
    try {
      pathname.mockReturnValue('/zh/platform');
      await render();
      expect(host.querySelector('.platform-space-retry')).not.toBeNull();
      expect(host.querySelector('a[href="/platform/organizations/join"], a[href="/platform/teachers/apply"]')).toBeNull();
      pathname.mockReturnValue('/zh/platform/instructor');
      await render();
      const input = host.querySelector<HTMLInputElement>('input[name="title"]')!;
      input.value = 'my draft';
      await act(async () => host.querySelector<HTMLButtonElement>('.platform-role-trigger')!.click());
      await act(async () => host.querySelector<HTMLButtonElement>('.platform-space-list button')!.click());
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(host.querySelector('.platform-space-list button')).toBeNull();
      expect(host.querySelector('input[name="title"]')).toBe(input);
      expect(input.value).toBe('my draft');
      expect(auth.loadInstructor).toHaveBeenCalledTimes(2);
    } finally {
      auth.user = null; auth.loadInstructor.mockReset();
      pathname.mockReturnValue('/zh/platform/teachers');
      await act(async () => root.unmount());
    }
  });
  it('offers a retry instead of denying an instructor after a failed lookup', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    pathname.mockReturnValue('/zh/platform/instructor');
    auth.user = { uid: 1 };
    auth.loadInstructor.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ items: [{ data: { instructorStatus: 'active' } }] });
    try {
      await act(async () => root.render(createElement(PlatformShell, { children: createElement('article', null, 'studio') })));
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(host.querySelector('article, .platform-state-permission')).toBeNull();
      await act(async () => host.querySelector<HTMLButtonElement>('.platform-state-error button')!.click());
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(host.querySelector('article')?.textContent).toBe('studio');
    } finally {
      auth.user = null;
      auth.loadInstructor.mockReset();
      pathname.mockReturnValue('/zh/platform/teachers');
      await act(async () => root.unmount());
    }
  });

  it('shows one persistent publishing entry for active instructors, including admins who teach', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    pathname.mockReturnValue('/zh/platform/teachers');
    function Destination() {
      return createElement('output', { 'data-studio': useContext(PlatformEntryRolesContext).instructor });
    }
    const render = async () => {
      await act(async () => root.render(createElement(PlatformShell, { children: createElement(Destination) })));
      await act(async () => { await vi.dynamicImportSettled(); });
    };
    try {
      auth.loadInstructor.mockReset();
      auth.user = null; await render();
      expect(auth.loadInstructor).not.toHaveBeenCalled();
      expect(host.querySelector('.platform-instructor-entry')).toBeNull();
      for (const [uid, role, admin] of [[1, 'active', false], [2, 'archived', false], [3, 'suspended', false], [4, 'unknown', true], [5, 'active', true]] as const) {
        auth.user = { uid }; auth.admin = admin;
        auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: role } }] });
        await render();
        expect(host.querySelector('[data-studio]')?.getAttribute('data-studio'))
          .toBe(role === 'active' ? 'active' : 'none');
        await vi.waitFor(() => expect(auth.loadInstructor).toHaveBeenCalledWith('instructor-application', expect.objectContaining({ params: {} })));
        await act(async () => { host.querySelector<HTMLButtonElement>('.platform-role-trigger')?.click(); });
        expect(host.querySelector('a[href="/platform/instructor"]')?.getAttribute('href') ?? null).toBe(role === 'active' ? '/platform/instructor' : null);
        await act(async () => { host.querySelector<HTMLButtonElement>('.platform-role-trigger')?.click(); });
        expect(host.querySelector('.platform-masthead .platform-instructor-entry')).toBeNull();
      }
      const lookupCount = auth.loadInstructor.mock.calls.length;
      for (const path of ['/zh/platform', '/zh/platform/courses', '/zh/platform/community', '/zh/platform/teachers/apply']) {
        pathname.mockReturnValue(path); await render();
        expect(host.querySelector('.platform-instructor-entry')).toBeNull();
        await act(async () => { host.querySelector<HTMLButtonElement>('.platform-role-trigger')?.click(); });
        expect(host.querySelectorAll('a[href="/platform/instructor"]')).toHaveLength(1);
        expect(host.querySelector('a[href="/platform/admin"]')).not.toBeNull();
        await act(async () => { host.querySelector<HTMLButtonElement>('.platform-role-trigger')?.click(); });
      }
      // Returning to the home and leaving it each revalidate the current role.
      expect(auth.loadInstructor).toHaveBeenCalledTimes(lookupCount + 2);
      pathname.mockReturnValue('/zh/platform/instructor'); await render();
      expect(host.querySelector('.platform-instructor-entry')).toBeNull();
    } finally { auth.user = null; auth.admin = false; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it('removes the persistent workspace entry when self-archival refreshes instructor access', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    function RefreshAction() {
      const refresh = useContext(PlatformInstructorAccessRefreshContext);
      return createElement('button', { id: 'refresh-access', onClick: refresh }, 'Refresh');
    }
    try {
      pathname.mockReturnValue('/zh/platform/teachers/apply');
      auth.user = { uid: 7 };
      auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: 'active' } }] });
      await act(async () => root.render(createElement(PlatformShell, { children: createElement(RefreshAction) })));
      await act(async () => { await vi.dynamicImportSettled(); });
      await act(async () => { host.querySelector<HTMLButtonElement>('.platform-role-trigger')?.click(); });
      expect(host.querySelector('a[href="/platform/instructor"]')).not.toBeNull();
      auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: 'archived' } }] });
      await act(async () => host.querySelector<HTMLButtonElement>('#refresh-access')!.click());
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(host.querySelector('a[href="/platform/instructor"]')).toBeNull();
    } finally { auth.user = null; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it.each([false, true])('shows an isolated instructor studio sidebar and focused editors (admin=%s)', async admin => {
    auth.user = { uid: 1, name: '讲师账号' }; auth.admin = admin;
    auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: 'active' } }] });
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    try {
      for (const path of ['instructor','instructor/courses','instructor/students','instructor/earnings','instructor/profile']) {
        pathname.mockReturnValue(`/zh/platform/${path}`);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        await act(async () => { await vi.dynamicImportSettled(); });
        expect(host.querySelector('.platform-masthead')).toBeNull();
        expect(host.querySelector('.platform-nav')).toBeNull();
        expect(host.querySelector('.workspace-navigation-header .platform-site-search')).toBeNull();
        expect(host.querySelector('.platform-home-header')).toBeNull();
        expect(host.querySelector('.platform-shared-footer')).toBeNull();
        const header = host.querySelector('.workspace-navigation-header');
        expect(header?.querySelector('.platform-masthead-brand')?.getAttribute('href')).toBe('/zh');
        expect(header?.querySelector('.platform-masthead-brand img')).not.toBeNull();
        expect(header?.querySelector('.workspace-identity-badge')).toBeNull();
        expect(header?.querySelector('button[aria-label="我的账号"]')).not.toBeNull();
        expect(header?.querySelector('.platform-role-trigger')?.textContent).toBe('讲师工作台');
        expect(host.querySelector('.af-nav-sidebar > .af-nav-toggle')).not.toBeNull();
        expect(host.querySelector('[data-search-scope="instructor-courses"]')).toBeNull();
        expect(host.querySelector('.platform-workspace-nav')).toBeNull();
        const sidebar=host.querySelector('nav[aria-label="讲师工作台导航"]');
        expect([...sidebar!.querySelectorAll('a')].map(a => a.getAttribute('aria-label') || a.textContent))
          .toEqual(['工作台', '课程管理', '学员管理', '收益管理', '讲师主页']);
        expect(sidebar?.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe(`/platform/${path}`);
        if(path==='instructor'){
          await act(async()=>host.querySelector<HTMLButtonElement>('.af-nav-sidebar > .af-nav-toggle')!.click());
          expect(host.querySelector('.platform-instructor-studio')?.getAttribute('data-collapsed')).toBe('true');
        }else{
          expect(host.querySelector('.platform-instructor-studio')?.getAttribute('data-collapsed')).toBe('true');
        }
      }
      for (const path of ['instructor/videos/new', 'instructor/courses/course-1']) {
        pathname.mockReturnValue(`/zh/platform/${path}`);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect(host.querySelector('.workspace-navigation-header')).toBeNull();
        expect(host.querySelector('.platform-site-search')).toBeNull();
        expect(host.querySelector('.platform-workspace-nav')).toBeNull();
        expect(host.querySelector('.platform-nav')).toBeNull();
        expect(host.querySelector('.platform-instructor-studio')).toBeNull();
      }
      auth.user = { uid: 2 };
      auth.loadInstructor.mockResolvedValue({ items: [{ data: { instructorStatus: 'archived' } }] });
      pathname.mockReturnValue('/zh/platform/instructor');
      await act(async () => root.render(createElement(PlatformShell, { children: null })));
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(host.querySelector('.workspace-navigation-header .workspace-identity-badge')).toBeNull();
      expect(host.querySelector('.workspace-navigation-header button[aria-label="我的账号"]')).not.toBeNull();
    } finally { auth.user = null; auth.admin = false; auth.loadInstructor.mockReset(); pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it('keeps global search and the assistant out of the platform header and drawer', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    try {
      for (const path of ['/zh/platform', '/zh/platform/community/feed', '/zh/platform/courses', '/zh/platform/paths', '/zh/platform/events/event-1', '/zh/platform/news/news-1', '/zh/platform/teachers']) {
        pathname.mockReturnValue(path);
        await act(async () => root.render(createElement(PlatformShell, { children: null })));
        expect(host.querySelector('a[href="/search"], [aria-label="AI 助手"], .platform-home-assistant')).toBeNull();
        expect(host.querySelector('.platform-site-search')).toBeNull();
        expect(host.querySelector('.platform-scoped-search')).toBeNull();
        expect(host.querySelectorAll('.platform-shared-footer')).toHaveLength(1);
      }
    } finally { pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it('renders the native admin layout on the server without preloading the lazy shared shell', () => {
    const pathname = vi.mocked(usePathname);
    pathname.mockReturnValue('/zh/platform/admin/courses');
    try {
      const html = renderToString(createElement(PlatformSharedSurface, {
        children: createElement(PlatformShell, { children: createElement('article', null, '管理页面') }),
      }));
      const host = document.createElement('div'); host.innerHTML = html;
      expect(host.querySelectorAll('.platform-shell')).toHaveLength(1);
      expect(host.querySelector('.platform-shell--shared')).toBeNull();
      expect(host.querySelector('main article')?.textContent).toBe('管理页面');
    } finally { pathname.mockReturnValue('/zh/platform/teachers'); }
  });
  it('keeps two-tier navigation across admin sections and leaves the individual course review focused', async () => {
    auth.admin = true; auth.user = { uid: 1 };
    const host = document.createElement('div'), root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    const render = async (path: string, native: boolean, focused = false) => {
      pathname.mockReturnValue(path);
      const content = createElement('article', null, path);
      await act(async () => root.render(createElement(Suspense, { fallback: null }, createElement(PlatformSharedSurface, { children: native ? createElement(PlatformShell, { children: content }) : content }))));
      await vi.waitFor(() => expect(host.querySelector('.platform-main article')?.textContent).toBe(path));
      expect(Boolean(host.querySelector('.platform-admin-group-nav'))).toBe(!focused);
    };
    try {
      await render('/zh/platform/admin/courses', true);
      const masthead = host.querySelector('.platform-home-header');
      expect(host.querySelectorAll('.platform-admin-group-nav a')).toHaveLength(6);
      expect(host.querySelector('.platform-admin-sections button')).toBeNull();
      expect(host.querySelector('.platform-admin-group-nav [aria-current]')?.textContent).toBe('课程');
      expect(host.querySelector('.platform-admin-context-nav [aria-current]')?.getAttribute('href')).toBe('/platform/admin/courses');
      expect(host.querySelector('.platform-workspace-nav')).toBeNull();
      expect([...host.querySelectorAll('.platform-nav a, .platform-context-nav a')].every(link => link.getAttribute('data-scroll') === 'false')).toBe(true);
      await render('/zh/platform/admin/courses/review-course', true, true);
      expect(host.querySelector('.platform-private-header')).toBeNull();
      expect(host.querySelector('.platform-admin-context-nav')).toBeNull();
      expect(host.querySelector('.platform-home-header')).toBeNull();
      await render('/zh/platform/admin/courses', true);
      expect(host.querySelector('.platform-admin-context-nav [aria-current]')?.getAttribute('href')).toBe('/platform/admin/courses');
      await render('/zh/platform/admin/community', false);
      expect(host.querySelector('.platform-home-header')).toBe(masthead);
      expect(host.querySelector('.platform-admin-context-nav [aria-current]')?.getAttribute('href')).toBe('/platform/admin/community');
      await render('/zh/platform/admin/qr/cards', true);
      expect(host.querySelector('.platform-home-header')).toBe(masthead);
      expect(host.querySelectorAll('.platform-shell')).toHaveLength(1);
      expect(host.querySelector('.platform-admin-context-nav [aria-current]')?.getAttribute('href')).toBe('/platform/admin/qr/cards');
      auth.admin = false;
      pathname.mockReturnValue('/zh/platform/admin/community');
      await act(async () => root.render(createElement(Suspense, { fallback: null }, createElement(PlatformSharedSurface, { children: createElement('article', null, 'private admin content') }))));
      expect(host.querySelector('.platform-admin-group-nav')).toBeNull();
      expect(host.querySelector('article')).toBeNull();
      expect(host.querySelector('.platform-state-permission')).not.toBeNull();
    } finally { auth.admin = false; auth.user = null; pathname.mockReturnValue('/zh/platform/teachers'); await act(async () => root.unmount()); }
  });
  it.each([false, true])('renders one frame when a retained layout is already inside a shell (shared=%s)', async shared => {
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => root.render(createElement(PlatformShell, {
        shared,
        children: createElement(PlatformShell, { children: createElement('article', null, '讲师内容') }),
      })));
      expect(host.querySelectorAll('.platform-shell')).toHaveLength(1);
      expect(host.querySelectorAll('.platform-home-header')).toHaveLength(1);
      expect(host.querySelectorAll('.platform-site-search')).toHaveLength(0);
      expect(host.querySelectorAll('.platform-home-header .home-navigation-desktop')).toHaveLength(1);
      expect(host.querySelector('article')?.textContent).toBe('讲师内容');
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('keeps forum actions, removes duplicate views in Platform and preserves the standalone forum header', async () => {
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      const render = (inPlatform: boolean) => act(async () => root.render(createElement(PlatformNavigationContext, { value: inPlatform },
        createElement(ForumHeader, { activeView: 'boards' }))));
      await render(true);
      expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
      expect(host.querySelector('.forum-view-nav')).toBeNull();
      expect(host.querySelector('.forum-view-toolbar')).toBeNull();
      expect(host.querySelector('a[href="/forum/new"]')).not.toBeNull();
      expect(host.querySelector('a[href="/forum/search"]')).toBeNull();
      await render(false);
      expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(false);
      expect(host.querySelectorAll('.forum-view-nav a')).toHaveLength(3);
      expect(host.querySelector('a[href="/forum/search"]')).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('uses public navigation on course details and focused layouts in classrooms', async () => {
    const host = document.createElement('div');
    const root = createRoot(host);
    const pathname = vi.mocked(usePathname);
    const render = (path: string, heading: string) => {
      pathname.mockReturnValue(path);
      return act(async () => root.render(createElement(PlatformShell, {
        children: createElement('h1', null, heading),
      })));
    };
    const chrome = '.platform-home-header';

    try {
      await render('/zh/platform/courses', '全部课程');
      expect(host.querySelectorAll(chrome)).toHaveLength(1);

      await render('/zh/platform/courses/example', '课程名称');
      expect(host.querySelectorAll(chrome)).toHaveLength(1);
      expect(host.querySelector(`${chrome} a[aria-current="page"]`)?.getAttribute('href')).toBe('/platform/courses');
      expect(host.querySelector('.platform-shared-footer')).not.toBeNull();
      expect(host.querySelector('main h1')?.textContent).toBe('课程名称');

      for (const path of ['sections/introduction', 'sections/trial', 'sections/core', 'learn/lesson-1']) {
        await render(`/zh/platform/courses/example/${path}`, '课程内容');
        expect(host.querySelector(chrome)).toBeNull();
        expect(host.querySelector('.platform-shared-footer')).toBeNull();
        expect(host.querySelector('main h1')?.textContent).toBe('课程内容');
      }

      await render('/zh/platform/courses', '全部课程');
      expect(host.querySelectorAll(chrome)).toHaveLength(1);
    } finally {
      pathname.mockReset();
      await act(async () => root.unmount());
    }
  });
});
