// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { PlatformQrLanding } from '@/components/platform/PlatformQrLanding';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';

const state = vi.hoisted(() => ({ restricted: false }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/BackHome', () => ({ default: () => null }));
vi.mock('next/navigation', () => ({ useParams: () => ({ lang: 'zh' }), usePathname: () => '/zh/platform/qr/test' }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => createElement('a', { href }, children) }));
vi.mock('@/components/StartupStatus', () => ({ LinkPendingIndicator: () => null }));
vi.mock('@/lib/installed-content', async original => ({
  ...await original<typeof import('@/lib/installed-content')>(),
  useInstalledCommunityDisabled: (relevant: boolean) => relevant && state.restricted,
}));

it.each([false, true])('offers registered public defaults and keeps home when community is restricted (%s)', async restricted => {
  state.restricted = restricted;
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(PlatformNavigationContext.Provider, { value: true },
      createElement(PlatformQrLanding, { entity: { id: 'test', title: 'test', data: { type: 'landing', links: [] } } }))));
    const links = [...container.querySelectorAll('nav a')].map(link => link.getAttribute('href'));
    expect(links).toEqual(restricted ? ['/zh'] : ['/zh', '/zh/platform/community']);
    expect(matchPlatformRoute(['community'])?.definition).toMatchObject({ id: 'community', access: 'public' });
  } finally {
    await act(async () => root.unmount());
  }
});
