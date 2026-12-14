// @vitest-environment jsdom
import { NuqsAdapter } from 'nuqs/adapters/react';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WcaSelfLookupButton, { buildSelfReturnPath } from '@/components/WcaSelfLookupButton';
import type { WcaUser } from '@/lib/auth-store';

const mocks = vi.hoisted(() => ({
  user: null as WcaUser | null,
  loginWithWca: vi.fn<(returnTo?: string) => void>(),
}));

vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => mocks.user,
  authActions: {
    loginWithWca: (returnTo?: string) => mocks.loginWithWca(returnTo),
  },
}));

vi.mock('@/components/AppLink', () => ({
  default: ({ href, prefetch: _prefetch, children, ...rest }: { href: string; prefetch?: boolean; children?: React.ReactNode; [key: string]: unknown }) =>
    createElement('a', { href, ...rest }, children),
}));

vi.mock('@/i18n/tr', () => ({
  tr: (text: { zh: string; en: string }) => text.zh,
}));

function makeUser(wcaId: string): WcaUser {
  return {
    wcaId,
    name: 'Test Cuber',
    avatar: '',
    avatarSource: 'auto',
    avatarPreset: null,
    country: 'CN',
    uid: 42,
    isAdmin: false,
  };
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.user = null;
  mocks.loginWithWca.mockReset();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/zh/nemesizer?mode=whatif');
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('WcaSelfLookupButton', () => {
  it('builds return path with self=1 while preserving existing query and hash', () => {
    expect(buildSelfReturnPath({ pathname: '/zh/nemesizer', search: '?mode=whatif', hash: '#top' }))
      .toBe('/zh/nemesizer?mode=whatif&self=1#top');
    expect(buildSelfReturnPath({ pathname: '/wca/kinch', search: '', hash: '' }))
      .toBe('/wca/kinch?self=1');
  });

  it('fills bound WCA ID immediately and reflects active state', async () => {
    mocks.user = makeUser('2020TEST01');
    const onSelectSelf = vi.fn();

    await act(async () => {
      root.render(createElement(NuqsAdapter, null, createElement(WcaSelfLookupButton, { currentWcaId: '2020TEST01', onSelectSelf })));
    });

    const button = host.querySelector<HTMLButtonElement>('.wca-self-lookup-btn')!;
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList.contains('is-active')).toBe(true);

    await act(async () => button.click());
    expect(onSelectSelf).toHaveBeenCalledWith('2020TEST01');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('prompts signed-in users without WCA ID to link their WCA account and returns with self=1', async () => {
    mocks.user = makeUser('');
    const onSelectSelf = vi.fn();

    await act(async () => {
      root.render(createElement(NuqsAdapter, null, createElement(WcaSelfLookupButton, { currentWcaId: '', onSelectSelf })));
    });

    await act(async () => host.querySelector<HTMLButtonElement>('.wca-self-lookup-btn')!.click());

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('绑定 WCA 账号');
    const accountLink = dialog?.querySelector<HTMLAnchorElement>('a[href]');
    expect(accountLink?.getAttribute('href')).toBe('/account?next=%2Fzh%2Fnemesizer%3Fmode%3Dwhatif%26self%3D1');

    const primary = dialog?.querySelector<HTMLButtonElement>('.wca-self-dialog-primary')!;
    await act(async () => primary.click());

    expect(sessionStorage.getItem('wca_oauth_intent')).toBe('link');
    expect(mocks.loginWithWca).toHaveBeenCalledWith('/zh/nemesizer?mode=whatif&self=1');
    expect(onSelectSelf).not.toHaveBeenCalled();
  });

  it('prompts guests to sign in with WCA without setting link intent', async () => {
    mocks.user = null;
    const onSelectSelf = vi.fn();

    await act(async () => {
      root.render(createElement(NuqsAdapter, null, createElement(WcaSelfLookupButton, { currentWcaId: '', onSelectSelf })));
    });

    await act(async () => host.querySelector<HTMLButtonElement>('.wca-self-lookup-btn')!.click());

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.textContent).toContain('用 WCA 登录');

    const primary = dialog?.querySelector<HTMLButtonElement>('.wca-self-dialog-primary')!;
    await act(async () => primary.click());

    expect(sessionStorage.getItem('wca_oauth_intent')).toBeNull();
    expect(mocks.loginWithWca).toHaveBeenCalledWith('/zh/nemesizer?mode=whatif&self=1');
  });

  it('auto-selects bound WCA ID and cleans self=1 on return from sign-in or linking', async () => {
    window.history.replaceState(null, '', '/zh/wca/kinch?country=China&self=1');
    mocks.user = makeUser('2020TEST01');
    const onSelectSelf = vi.fn();

    await act(async () => {
      root.render(createElement(NuqsAdapter, null, createElement(WcaSelfLookupButton, { currentWcaId: '', onSelectSelf })));
    });

    expect(onSelectSelf).toHaveBeenCalledTimes(1);
    expect(onSelectSelf).toHaveBeenCalledWith('2020TEST01');
    await vi.waitFor(() => expect(window.location.search).toBe('?country=China'));
  });
});
