// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AccountSettings from '@/components/account/AccountSettings';
import AuthTokenRefresher from '@/components/AuthTokenRefresher';
import { getAuthUser, markWcaLinkPrompt, useAuthStore } from '@/lib/auth-store';
import { WEB_SESSION_MARKER_KEY } from '@/lib/web-session';

vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/components/PetAccountCard', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/account/useAccountCardAccess', () => ({ useAccountCardAccess: () => ({}) }));
vi.mock('@/hooks/useMembership', () => ({ useMembership: () => ({ membership: null }) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => 'Loading' }));
vi.mock('@/components/AuthPanel', () => ({ LoginForm: () => 'Login', WcaLinkPrompt: () => 'Onboard' }));

const user = { uid: 77, name: 'Test member', wcaId: '', country: '', avatar: '/avatar.png', avatarPreset: null, avatarSource: 'auto' as const, isAdmin: false };
const content = () => createElement(StrictMode, null,
  createElement(AuthTokenRefresher),
  createElement(NuqsTestingAdapter, { children: createElement(AccountSettings) }));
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

async function hydrate() {
  host.innerHTML = renderToString(content());
  expect(host.textContent).toBe('Loading');
  const onRecoverableError = vi.fn();
  await act(async () => { root = hydrateRoot(host, content(), { onRecoverableError }); });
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
