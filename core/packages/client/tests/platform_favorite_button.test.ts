// @vitest-environment jsdom
import { act, createElement, type AnchorHTMLAttributes } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';
import { tabTo } from './_keyboard_focus';
import type { PlatformRouteDefinition } from '@/lib/platform-types';
const mocks = vi.hoisted(() => ({ user: { current: { uid: 1, wcaId: '' } as null | { uid: number; wcaId: string } }, write: vi.fn(), fetch: vi.fn() }));
vi.mock('@/lib/auth-store', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/auth-store')>()),
  useAuthUser: () => mocks.user.current,
}));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: (copy: {zh:string}) => copy.zh }));
vi.mock('@/hooks/useT', () => { const t = (zh: string) => zh; return { useT: () => t }; });
vi.mock('@/components/AppLink', () => ({ default: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => createElement('a', props) }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/lib/admin-api', () => ({ authHeaders: () => ({}), handleApi: async (response: Response) => { if (!response.ok) throw new Error('Load failed'); return response.json(); } }));
vi.mock('@/lib/platform-gateway', () => ({ executePlatformAction: mocks.write, PlatformPermissionError: class extends Error { constructor(public status: number) { super('Authentication required'); } } }));
import { PlatformFavoriteButton } from '@/components/platform/PlatformFavoriteButton';
const entityId = 'd48ec765-5143-4fa6-b5d2-e8288716e510';
beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.user.current = { uid: 1, wcaId: '' };
  mocks.write.mockReset().mockResolvedValue({ ok: true });
  mocks.fetch.mockReset(); vi.stubGlobal('fetch', mocks.fetch);
});
it.each(['course', 'product', 'event', 'news'] as const)('reads and toggles %s using the resolved UUID', async targetType => {
  const host = document.createElement('div'), root = createRoot(host);
  const definition = { id: `${targetType}-detail` } as PlatformRouteDefinition;
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ items: [{ id: entityId, targetType }] })));
  try {
    await act(async () => root.render(createElement(PlatformFavoriteButton, { definition, entityId, targetType })));
    expect(mocks.fetch.mock.calls[0][0]).toBe(`/v1/platform/me/${targetType === 'product' ? 'wishlist' : 'favorites'}`);
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
    await act(async () => host.querySelector('button')!.click());
    expect(mocks.write).toHaveBeenLastCalledWith(definition, { action: targetType === 'product' ? 'wishlist' : 'favorite', resourceId: entityId, payload: { targetType, active: false } });
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
    await act(async () => host.querySelector('button')!.click());
    expect(mocks.write.mock.calls.at(-1)?.[1].payload.active).toBe(true);
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  } finally { await act(async () => root.unmount()); }
});
it('keeps the saved state when mutation fails and permits retry', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ items: [] })));
  mocks.write.mockRejectedValueOnce(new Error('Save failed'));
  try {
    await act(async () => root.render(createElement(PlatformFavoriteButton, { definition: {} as PlatformRouteDefinition, entityId, targetType: 'news' })));
    await act(async () => host.querySelector('button')!.click());
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('收藏未更新，请重试。');
    await act(async () => host.querySelector('button')!.click());
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  } finally { await act(async () => root.unmount()); }
});
it('offers login without reading private favorites for a guest', async () => {
  mocks.user.current = null;
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(PlatformFavoriteButton, { definition: {} as PlatformRouteDefinition, entityId, targetType: 'news' })));
    const login = new URL(host.querySelector('a')!.href, 'https://cuberoot.me');
    expect(login.pathname).toBe('/account');
    expect(login.searchParams.get('next')).toBe('/zh/platform/news/' + entityId);
    expect(mocks.fetch).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});
it('names the guest and saved icons, dismisses keyboard tips and keeps focus during a save', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  const render = () => act(async () => root.render(createElement(PlatformFavoriteButton, {
    definition: {} as PlatformRouteDefinition, entityId, targetType: 'course', iconOnly: true,
  })));
  try {
    mocks.user.current = null;
    await render();
    const login = host.querySelector('a')!;
    expect(login.getAttribute('aria-label')).toBe('登录后收藏');
    await act(async () => tabTo(login));
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('登录后收藏');
    await act(async () => { login.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    mocks.user.current = { uid: 1, wcaId: '' };
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ items: [{ id: entityId, targetType: 'course' }] })));
    const pending = Promise.withResolvers<void>();
    mocks.write.mockReturnValueOnce(pending.promise);
    await render();
    const button = host.querySelector('button')!;
    await act(async () => tabTo(button));
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('取消收藏');
    await act(async () => { button.click(); button.click(); });
    expect(mocks.write).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(button);
    await act(async () => pending.resolve());
    expect(button.getAttribute('aria-label')).toBe('收藏');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(button);
  } finally { await act(async () => root.unmount()); host.remove(); }
});
