// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AccountSettings from '@/components/account/AccountSettings';
import AuthTokenRefresher from '@/components/AuthTokenRefresher';
import { getAuthUser, getOwnerKey, markWcaLinkPrompt, useAuthStore } from '@/lib/auth-store';
import { WEB_SESSION_MARKER_KEY } from '@/lib/web-session';

vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/components/PetAccountCard', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/account/useAccountCardAccess', () => ({ useAccountCardAccess: () => ({}) }));
vi.mock('@/hooks/useMembership', () => ({ useMembership: () => ({ membership: null }) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => 'Loading' }));
vi.mock('@/components/AuthPanel', async original => ({ ...await original(), LoginForm: () => 'Login', WcaLinkPrompt: () => 'Onboard' }));

const account = vi.hoisted(() => ({ unlinkIdentity: vi.fn(), fetchIdentities: vi.fn() }));
vi.mock('@/lib/account-api', async original => ({
  ...await original(), ...account,
  fetchAuthProviders: async () => ({ social: {} }),
  fetchAccountBasicProfile: async () => ({ countrySource: 'wca' }),
}));
vi.mock('@/lib/country-flags', async original => ({ ...await original(), loadFlagData: async () => {} }));

const user = { uid: 77, name: 'Test member', wcaId: '', country: '', avatar: '/avatar.png', avatarPreset: null, avatarSource: 'auto' as const, isAdmin: false };
const content = (searchParams = '') => createElement(StrictMode, null,
  createElement(AuthTokenRefresher),
  createElement(NuqsTestingAdapter, { searchParams, children: createElement(AccountSettings) }));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.appendChild(host);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  host.remove();
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ user: null });
  vi.unstubAllGlobals();
});

async function hydrate(searchParams = '') {
  host.innerHTML = renderToString(content(searchParams));
  expect(host.textContent).toBe('Loading');
  const onRecoverableError = vi.fn();
  await act(async () => { root = hydrateRoot(host, content(searchParams), { onRecoverableError }); });
  expect(onRecoverableError).not.toHaveBeenCalled();
}

it('joins the startup restore without a cached profile and consumes onboarding only once', async () => {
  const generation = crypto.randomUUID();
  localStorage.setItem(WEB_SESSION_MARKER_KEY, 'web-session:' + generation);
  markWcaLinkPrompt();
  const fetcher = vi.fn(async () => Response.json({ generation, token: 'in-memory-access-token', user }));
  vi.stubGlobal('fetch', fetcher);
  await hydrate();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(getAuthUser()?.uid).toBe(user.uid);
  expect(host.textContent).toBe('Onboard');
});

it('keeps an unchanged profile stable so card queries can finish', async () => {
  const generation = crypto.randomUUID();
  localStorage.setItem(WEB_SESSION_MARKER_KEY, 'web-session:' + generation);
  useAuthStore.setState({ user });
  const fetcher = vi.fn(async () => Response.json({ generation, token: 'in-memory-access-token', user }));
  vi.stubGlobal('fetch', fetcher);
  await hydrate();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(getAuthUser()).toBe(user);
  expect(host.textContent).toContain(user.name);
});

it('unmounts the account view when a cached session is rejected and follows another tab signing in and out', async () => {
  const marker = 'web-session:' + crypto.randomUUID();
  localStorage.setItem(WEB_SESSION_MARKER_KEY, marker);
  useAuthStore.setState({ user });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 401 })));
  await hydrate();
  expect(host.textContent).toBe('Login');
  localStorage.setItem(WEB_SESSION_MARKER_KEY, marker);
  localStorage.setItem('wca_user', JSON.stringify(user));
  const sync = () => act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: WEB_SESSION_MARKER_KEY })); });
  await sync();
  expect(host.textContent).toContain(user.name);
  localStorage.clear();
  await sync();
  expect(host.textContent).toBe('Login');
});

it.each(['wca', 'google'])('adopts the refreshed session after unlinking %s without a page reload', async provider => {
  const generation = crypto.randomUUID();
  const linked = { ...user, wcaId: '2017TEST01' };
  const nextUser = { ...user, wcaId: provider === 'wca' ? '' : linked.wcaId };
  const remaining = [{ provider: 'email', providerUid: 'first@example.test' }];
  const identities = [{ provider, providerUid: 'identity' }, ...remaining];
  if (provider !== 'wca') identities.push({ provider: 'wca', providerUid: linked.wcaId });
  const token = 'header.' + btoa(JSON.stringify({ browserAccess: true })) + '.signature';
  account.fetchIdentities.mockResolvedValue({ identities });
  account.unlinkIdentity.mockImplementation(async () => {
    const rest = identities.slice(1);
    account.fetchIdentities.mockResolvedValue({ identities: rest });
    return { token, user: nextUser, identities: rest };
  });
  localStorage.setItem(WEB_SESSION_MARKER_KEY, 'web-session:' + generation);
  useAuthStore.setState({ user: linked });
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => init?.method === 'PATCH'
    ? Response.json({ generation: JSON.parse(String(init.body)).generation, token, user: nextUser })
    : Response.json({ generation, token, user: linked })));
  await hydrate('?view=signin');
  expect(getOwnerKey()).toBe(linked.wcaId);
  expect(host.querySelector('#account-full-name')).toBeNull();
  expect(host.querySelector('#account-country')).toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.auth-unlink')!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('.auth-unlink-yes')!.click());
  expect(account.unlinkIdentity).toHaveBeenCalledWith(provider, 'identity');
  expect(localStorage.getItem(WEB_SESSION_MARKER_KEY)).not.toBe('web-session:' + generation);
  expect(getOwnerKey()).toBe(provider === 'wca' ? 'u77' : linked.wcaId);
  expect(!!host.querySelector('#account-full-name')).toBe(provider === 'wca');
  expect(!!host.querySelector('#account-country')).toBe(provider === 'wca');
  expect(!!host.querySelector('.account-profile-section .auth-idactions .auth-link')).toBe(provider === 'wca');
});
