// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/components/AuthPanel';

const mocks = vi.hoisted(() => ({
  fetchAuthProviders: vi.fn(),
  startSocialLogin: vi.fn(),
  loginWithWca: vi.fn(),
}));

vi.mock('@/lib/account-api', async (original) => ({ ...await original(), fetchAuthProviders: mocks.fetchAuthProviders }));
vi.mock('@/lib/social-auth', async (original) => ({ ...await original(), startSocialLogin: mocks.startSocialLogin }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => null,
  getAuthUser: () => null,
  authActions: { loginWithWca: mocks.loginWithWca, refresh: vi.fn(), logout: vi.fn() },
  useAuthStore: Object.assign((selector: (state: unknown) => unknown) => selector({ user: null, loginWithWca: mocks.loginWithWca, refresh: vi.fn() }), { getState: () => ({ user: null }) }),
  getSessionToken: () => null,
  applySession: vi.fn(),
}));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: (copy: { en: string; zh: string }) => copy.en }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.clearAllMocks();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/account?auth=mobile&provider=wca&next=%2Fauth%2Fmobile%3Fstate%3Dabc');
  mocks.fetchAuthProviders.mockResolvedValue({
    email: true,
    phone: true,
    wca: true,
    apple: true,
    googleClientId: 'google-client',
    googleRelayUrl: 'https://cuberoot-me.vercel.app/api/google-verify',
    social: { wechat: 'wx1', qq: null, alipay: 'ali1', douyin: 'dy1' },
  });
  mocks.startSocialLogin.mockResolvedValue({ navigated: true });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('mobile browser handoff auto-launch', () => {
  it('auto-launches WCA once without looping after browser Back', async () => {
    await act(async () => root.render(createElement(LoginForm, { autoStartProvider: 'wca', onDone: vi.fn() })));
    expect(mocks.loginWithWca).toHaveBeenCalledTimes(1);

    // Remounting with the same query (as after browser Back) does not auto-launch again
    await act(async () => root.unmount());
    root = createRoot(host);
    await act(async () => root.render(createElement(LoginForm, { autoStartProvider: 'wca', onDone: vi.fn() })));
    expect(mocks.loginWithWca).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.auth-flow input[autocomplete="username"]')).not.toBeNull();
  });

  it.each(['wechat', 'alipay', 'douyin', 'apple'] as const)('auto-launches %s authorization directly on handoff', async (provider) => {
    window.history.replaceState({}, '', `/account?auth=mobile&provider=${provider}&next=%2Fauth%2Fmobile%3Fstate%3D${provider}`);
    await act(async () => root.render(createElement(LoginForm, { autoStartProvider: provider, onDone: vi.fn() })));
    expect(mocks.startSocialLogin).toHaveBeenCalledExactlyOnceWith(provider, 'login', undefined, expect.any(AbortSignal));
  });
});
