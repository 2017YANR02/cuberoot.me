import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it, vi } from 'vitest';
import { SITE_DIRECTORY_GROUPS } from '@cuberoot/shared/site-directory';
import { nativeWebDestination } from '../src/lib/native-web-destination';

import { resolveWorkspacePath } from '../../../scripts/resolve-workspace-path.mjs';

import {
  WEB_ROUTES,
  WEB_ROUTE_SHARE_IMAGE,
  createWebSessionHandoffUrl,
  listWebToolGroups,
  listWebTools,
  resolveWebRoute,
  resolveWebRouteShare,
  resolveAccountPageShare,
  resolveToolsPageShare,
  resolveWebTool,
} from '../src/lib/web-routes';
import { receiveNativeLocale } from '../src/lib/i18n';

const TICKET = 'A'.repeat(43);
const coreRoot = resolve(import.meta.dirname, '..', '..', '..');
const websiteRoot = resolve(coreRoot, resolveWorkspacePath('@cuberoot/client'));
const websiteConfigSource = readFileSync(join(websiteRoot, 'next.config.ts'), 'utf8');
const platformRoutesSource = readFileSync(join(websiteRoot, 'lib', 'platform-routes.ts'), 'utf8');
const trackingSource = readFileSync(join(coreRoot, 'apps', 'miniprogram', 'docs', 'implementation.md'), 'utf8');

describe('mini program web routes', () => {
  it('keeps WeChat lucky draw on the website instead of redirecting to a native UI', () => {
    expect(resolveWebRoute('draw')?.url).toBe('https://cuberoot.me/zh/lucky-draw#wechat_redirect');
    expect(nativeWebDestination('/zh/lucky-draw')).toBeNull();
    expect(resolveWebRouteShare('draw')?.path).toBe('/pages/web/index?key=draw');
  });
  it('resolves the website timer route', () => {
    expect(resolveWebRoute('timer')).toEqual({
      title: '计时',
      path: '/zh/timer',
      sessionHandoff: true,
      url: 'https://cuberoot.me/zh/timer#wechat_redirect',
    });
  });

  it('resolves the tools tab to the canonical website homepage', () => {
    expect(resolveWebRoute('home')).toEqual({
      title: '魔方工具',
      path: '/zh',
      sessionHandoff: true,
      url: 'https://cuberoot.me/zh#wechat_redirect',
    });
    expect(resolveWebRouteShare('home')).toEqual({
      imageUrl: WEB_ROUTE_SHARE_IMAGE,
      title: '魔方根CubeRoot：魔方工具',
      path: '/pages/tools/index',
    });
  });

  it('keeps account and privacy destinations outside the homepage directory', () => {
    expect(resolveWebRoute('account')).toEqual({
      title: '我的空间',
      path: '/zh/account?mini_program=space',
      sessionHandoff: true,
      url: 'https://cuberoot.me/zh/account?mini_program=space#wechat_redirect',
    });
    expect(resolveWebRoute('account-security')).toMatchObject({
      title: '账号与安全',
      path: '/zh/account?view=signin&mini_program=space',
      sessionHandoff: true,
    });
    expect(resolveWebRouteShare('account-security')).toBeNull();
    expect(resolveWebRoute('account-security', '/zh/timer')).toBeNull();
    expect(resolveWebRoute('account-link')).toEqual({
      title: '登录 CubeRoot',
      path: '/zh/account',
      sessionHandoff: false,
      url: 'https://cuberoot.me/zh/account#wechat_redirect',
    });
    expect(resolveWebRoute('privacy')).toEqual({
      title: '隐私说明',
      path: '/zh/privacy',
      sessionHandoff: false,
      url: 'https://cuberoot.me/zh/privacy#wechat_redirect',
    });
    expect(listWebTools().some((tool) => tool.key === 'account')).toBe(false);
    expect(listWebTools().some((tool) => tool.key === 'account-link')).toBe(false);
    expect(listWebTools().some((tool) => tool.key === 'privacy')).toBe(false);
    expect(listWebTools().some((tool) => tool.key === 'logout')).toBe(false);
  });

  it('resolves only allowlisted website destinations', () => {
    expect(resolveWebRoute('alg')).toEqual({
      title: '教程',
      path: '/zh/tutorial',
      sessionHandoff: true,
      url: 'https://cuberoot.me/zh/tutorial#wechat_redirect',
    });
    expect(resolveWebRoute('https://example.com')).toBeNull();
    expect(resolveWebRoute('__proto__')).toBeNull();
    expect(resolveWebRoute(null)).toBeNull();
  });

  it('opens the blog through the canonical main-domain redirect without a session ticket', () => {
    expect(resolveWebRoute('blog')).toEqual({
      title: '博客',
      path: '/zh/blog',
      sessionHandoff: false,
      url: 'https://cuberoot.me/zh/blog#wechat_redirect',
    });
  });

  it('keeps cross-platform logout in the allowlist without creating another login handoff', () => {
    expect(resolveWebRoute('logout')).toEqual({
      title: '退出登录',
      path: '/auth/miniprogram#action=logout&next=%2Fzh%2Faccount',
      sessionHandoff: false,
      loadFailureMessage: '小程序已退出，网站退出暂未完成。请检查网络后重试。',
      url: 'https://cuberoot.me/auth/miniprogram#wechat_redirect&action=logout&next=%2Fzh%2Faccount',
    });
  });

  it('keeps the one-time ticket in a fragment outside server logs and referrers', () => {
    expect(createWebSessionHandoffUrl('/zh/timer?mode=333#history', TICKET)).toBe(
      `https://cuberoot.me/auth/miniprogram#wechat_redirect&ticket=${TICKET}&next=%2Fzh%2Ftimer%3Fmode%3D333%23history`,
    );
    expect(() => createWebSessionHandoffUrl('//evil.example', TICKET)).toThrow();
    expect(() => createWebSessionHandoffUrl('/\\evil.example', TICKET)).toThrow();
    expect(() => createWebSessionHandoffUrl('/zh/\ntimer', TICKET)).toThrow();
    expect(() => createWebSessionHandoffUrl('/zh/timer', 'short')).toThrow();
  });

  it('marks every web-view src for reliable iOS JSSDK calls', () => {
    for (const key of Object.keys(WEB_ROUTES)) {
      expect(resolveWebRoute(key)?.url, key).toMatch(/#wechat_redirect(?:&|$)/);
    }
  });

  it('derives all 68 homepage destinations from the shared ordered catalog', () => {
    expect(SITE_DIRECTORY_GROUPS.map((group) => group.entries.length)).toEqual([6, 3, 17, 4, 16, 11, 6, 5]);
    expect(listWebToolGroups().map((group) => group.tools.length)).toEqual([6, 3, 17, 4, 16, 11, 6, 5]);
    expect(listWebTools()).toHaveLength(68);
    expect(listWebTools()).toContainEqual(expect.objectContaining({ id: 'pattern', href: '/scramble/pattern' }));
    expect(resolveWebTool('cubing-lab')).toMatchObject({ id: 'cubing-lab', href: '/cubing-lab', action: 'web' });
    expect(resolveWebTool('lettering')).toMatchObject({ id: 'lettering', key: 'lettering', href: '/lettering', action: 'web' });
    expect(new Set(listWebTools().map((tool) => tool.id))).toHaveProperty('size', 68);
    expect(Object.values(WEB_ROUTES).filter((route) => route.publicEntry)).toHaveLength(67);
    expect(resolveWebTool('documents')).toMatchObject({ id: 'documents', href: '/docs', title: '协作文档' });
    expect(resolveWebTool('spreadsheets')).toBeNull();
    expect(resolveWebRoute('paper-odyssey')).toMatchObject({
      path: '/zh/dev/changelog?mode=play',
      url: 'https://cuberoot.me/zh/dev/changelog?mode=play#wechat_redirect',
    });
    expect(resolveWebRoute('achievements')?.path).toBe('/zh/achievements');
    expect(resolveWebRoute('creator')?.path).toBe('/zh/ruimin-yan');
    expect(resolveWebRoute('logo')?.path).toBe('/zh/logo');
    expect(resolveWebRoute('gallery')?.path).toBe('/zh/gallery');
    expect(resolveWebRoute('live-scripts')?.path).toBe('/zh/teachers/scripts');
    expect(resolveWebTool('algdb')).toMatchObject({ id: 'algdb', key: 'alg', action: 'web' });
    expect(resolveWebTool('timer')).toMatchObject({ id: 'timer', key: 'timer', action: 'native' });
    expect(resolveWebTool('alg')).toMatchObject({ id: 'alg', key: 'alg', action: 'web' });
    expect(resolveWebTool('github')).toMatchObject({ id: 'github', key: null, action: 'copy' });
    expect(resolveWebTool('partnership')).toBeNull();
    expect(resolveWebRoute('partnership')).toBeNull();
    expect(resolveWebTool('__proto__')).toBeNull();
  });

  it('keeps every shared destination visible in the audited tracking checklist', () => {
    for (const tool of listWebTools()) {
      expect(trackingSource, tool.id).toContain(`| \`${tool.id}\` |`);
    }
    expect(trackingSource).toContain(
      '共 68 项：网站首页直接渲染它们，工具 tab 通过一个固定白名单路由复用整个首页',
    );
  });

  it('searches Chinese, English, ids and paths while preserving groups', () => {
    expect(listWebToolGroups('纪录').map((group) => group.tools.map((tool) => tool.id))).toEqual([
      ['wca-results'],
      ['wb', 'prediction'],
    ]);
    expect(listWebToolGroups('Records').flatMap(group => group.tools.map(tool => tool.id))).toContain('wca-results');
    expect(resolveWebRoute('wca-records')?.path).toBe('/zh/wca/results?tab=records');
    expect(resolveWebRouteShare('wca-records')?.path).toBe('/pages/web/index?key=home&path=%2Fzh%2Fwca%2Fresults%3Ftab%3Drecords');
    expect(listWebToolGroups('Contact').map((group) => group.tools.map((tool) => tool.id))).toEqual([
      ['contact'],
    ]);
    expect(listWebToolGroups('/teachers').flatMap((group) => group.tools.map((tool) => tool.id))).toEqual([
      'teachers',
    ]);
    expect(listWebToolGroups('not-a-cuberoot-entry')).toEqual([]);
  });

  it('shares page addresses while keeping authentication actions out of shares', () => {
    expect(resolveAccountPageShare()).toEqual({
      imageUrl: WEB_ROUTE_SHARE_IMAGE,
      title: '魔方根CubeRoot',
      path: '/pages/account/index',
    });
    expect(resolveToolsPageShare()).toEqual({
      imageUrl: WEB_ROUTE_SHARE_IMAGE,
      title: '魔方根CubeRoot：魔方工具',
      path: '/pages/tools/index',
    });
    expect(resolveWebRouteShare('timer')).toEqual({
      imageUrl: WEB_ROUTE_SHARE_IMAGE,
      title: '魔方根CubeRoot：计时',
      path: '/pages/timer/index',
    });
    expect(resolveWebRouteShare('alg')).toEqual({
      imageUrl: WEB_ROUTE_SHARE_IMAGE,
      title: '魔方根CubeRoot：教程',
      path: '/pages/web/index?key=alg',
    });
    const routeBackedTools = listWebTools().filter((tool) => tool.key !== null);
    expect(routeBackedTools).toHaveLength(67);
    expect(routeBackedTools.every((tool) => resolveWebRouteShare(tool.key) !== null)).toBe(true);
    expect(resolveWebRouteShare('credits')?.path).toBe('/pages/web/index?key=credits');
    expect(resolveWebRouteShare('account')?.path).toBe('/pages/web/index?key=home&path=%2Fzh%2Faccount');
    expect(resolveWebRouteShare('privacy')?.path).toBe('/pages/web/index?key=home&path=%2Fzh%2Fprivacy');
    expect(resolveWebRouteShare('logout')).toBeNull();
    expect(resolveWebRouteShare('unknown')).toBeNull();
  });

  it('only registers destinations backed by canonical website pages or redirects', () => {
    for (const [key, route] of Object.entries(WEB_ROUTES)) {
      if (key === 'home') {
        expect(route.path).toBe('/zh');
        expect(existsSync(join(websiteRoot, 'app', '[lang]', 'page.tsx'))).toBe(true);
        continue;
      }
      if (key === 'logout') {
        expect(route.path).toBe('/auth/miniprogram#action=logout&next=%2Fzh%2Faccount');
        expect(existsSync(join(websiteRoot, 'app', 'auth', 'miniprogram', 'page.tsx'))).toBe(true);
        continue;
      }
      expect(route.path, key).toMatch(/^\/zh\//);
      const pathname = new URL(route.path, 'https://cuberoot.me').pathname;
      const relativePagePath = pathname.replace(/^\/zh\//, '');
      const unlocalizedPath = pathname.replace(/^\/zh/, '');
      const hasPage = existsSync(join(websiteRoot, 'app', '[lang]', relativePagePath, 'page.tsx'));
      const hasRedirect = websiteConfigSource.includes(`source: "${unlocalizedPath}"`)
        || websiteConfigSource.includes(`source: '${unlocalizedPath}'`);
      const hasPlatformRoute = relativePagePath.startsWith('platform/')
        && existsSync(join(websiteRoot, 'app', '[lang]', 'platform', '[...segments]', 'page.tsx'))
        && platformRoutesSource.includes(`pattern: '${relativePagePath.slice('platform/'.length)}'`);
      expect(
        hasPage || hasRedirect || hasPlatformRoute,
        `${key}: ${route.path}`,
      ).toBe(true);
    }
  });

  it('recomputes directory tool groups dynamically when the runtime locale changes', () => {
    const store = new Map<string, unknown>();
    vi.stubGlobal('wx', {
      getStorageSync: (key: string) => store.get(key),
      setStorageSync: (key: string, value: unknown) => { store.set(key, value); },
    });
    try {
      const zhTitle = resolveWebTool('timer')?.title;
      receiveNativeLocale({ type: 'cuberoot:locale', locale: 'en' });
      expect(resolveWebTool('timer')?.title).toBe('Timer');
      expect(listWebToolGroups('Timer')[0]?.tools.some(tool => tool.id === 'timer' && tool.title === 'Timer')).toBe(true);
      receiveNativeLocale({ type: 'cuberoot:locale', locale: 'zh' });
      expect(resolveWebTool('timer')?.title).toBe(zhTitle);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
