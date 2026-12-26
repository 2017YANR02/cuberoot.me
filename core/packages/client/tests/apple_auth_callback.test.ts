// @vitest-environment jsdom

import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  loginSocial: vi.fn(), linkSocial: vi.fn(), applySession: vi.fn(), markPostLoginRedirect: vi.fn(), markWcaLinkPrompt: vi.fn(),
  getSessionToken: vi.fn(), replace: vi.fn(),
}));
vi.mock('@/lib/account-api', () => ({ ...mocks, REDIRECT_AUTH_PROVIDERS: ['apple', 'wechat', 'qq', 'alipay'] }));
vi.mock('@/lib/auth-store', () => mocks);
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en, useLang: () => 'en' }));

let root: Root;
let host: HTMLDivElement;
const loginState = 'nonce.apple.login.9999999999.signature';
const linkState = 'nonce.apple.link.9999999999.signature';
const codeVerifier = 'v'.repeat(43);


const identityHandle = 'h'.repeat(43);
const secondIdentityHandle = 'i'.repeat(43);
function stubIdentityRequests(fallback = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}'))) {
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === '/api/identity-choice') {
      const body = JSON.parse(String(init?.body ?? '{}'));
      if (body.operation === 'store') return new Response(JSON.stringify({ handle: body.ticket.startsWith('b') ? secondIdentityHandle : identityHandle }));
      if (body.operation === 'clear') return new Response('{}');
    }
    return fallback(input, init);
  });
}
beforeEach(async () => {
  stubIdentityRequests();
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  sessionStorage.clear();
  localStorage.clear();
  mocks.getSessionToken.mockReturnValue(null);
  mocks.applySession.mockReturnValue(true);
  mocks.loginSocial.mockResolvedValue({ token: 'session-in-body-only', user: { uid: 1, wcaId: null }, isNew: true });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function callback(state: string, storedState?: string, extra = '') {
  window.history.replaceState({}, '', `/auth/social/callback?code=short-code&state=${state}${extra}`);
  if (storedState) sessionStorage.setItem('apple_oauth_state', JSON.stringify({ state: storedState, codeVerifier }));
  const { default: Callback } = await import('@/app/auth/social/callback/page');
  await act(async () => root.render(createElement(Callback)));
}

describe('Apple uses the canonical callback and session', () => {
  it('preserves Chinese on an unknown identity through the language-neutral callback', async () => {
    const { AccountChoiceRequired } = await import('@/lib/identity-choice');
    mocks.loginSocial.mockRejectedValue(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'apple', expiresInSeconds: 900 }));
    sessionStorage.setItem('social_oauth_return', '/zh/account?auth=mobile&next=%2Fauth%2Fmobile%3Flang%3Dzh');
    await callback(loginState, loginState);
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/zh/account');
  });
  it('routes an unknown identity to one choice without installing any session', async () => {
    const { AccountChoiceRequired, getIdentityChoice } = await import('@/lib/identity-choice');
    mocks.loginSocial.mockRejectedValue(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'apple', expiresInSeconds: 900 }));
    sessionStorage.setItem('social_oauth_return', '/account?auth=mobile&next=%2Fauth%2Fmobile%3FcodeChallenge%3Doriginal');
    await callback(loginState, loginState);
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account');
    expect(getIdentityChoice()).toMatchObject({ provider: 'apple', stage: 'choose', returnPath: '/account?auth=mobile&next=%2Fauth%2Fmobile%3FcodeChallenge%3Doriginal' });
    expect(window.location.href).not.toContain('a'.repeat(43));
  });

  it('returns a known second identity to explicit UID confirmation, not the app handoff', async () => {
    const { AccountChoiceRequired, getIdentityChoice, rememberIdentityChoice, updateIdentityChoice } = await import('@/lib/identity-choice');
    await rememberIdentityChoice(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'google', expiresInSeconds: 900 }), '/account?auth=mobile&next=original');
    updateIdentityChoice(identityHandle, { stage: 'authenticate' });
    sessionStorage.setItem('social_oauth_return', '/account');
    mocks.loginSocial.mockResolvedValue({ token: 'known', user: { uid: 42 }, isNew: false });
    await callback(loginState, loginState);
    expect(getIdentityChoice()).toMatchObject({ provider: 'google', stage: 'confirm', expectedUid: 42, returnPath: '/account?auth=mobile&next=original' });
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account');
    expect(mocks.linkSocial).not.toHaveBeenCalled();
  });

  it('exchanges once and returns to the original mobile handoff', async () => {
    sessionStorage.setItem('social_oauth_return', '/account?auth=mobile&provider=apple');
    await callback(loginState, loginState);
    expect(mocks.loginSocial).toHaveBeenCalledExactlyOnceWith('apple', 'short-code', loginState, codeVerifier, expect.any(AbortSignal));
    expect(mocks.applySession).toHaveBeenCalledExactlyOnceWith('session-in-body-only', { uid: 1, wcaId: null }, expect.any(Function));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account?auth=mobile&provider=apple');
    expect(mocks.markWcaLinkPrompt).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem('apple_oauth_state')).toBeNull();
  });

  it.each([undefined, 'wrong-state'])('rejects an unsolicited or mismatched callback (%s) before exchange', async (storedState) => {
    await callback(loginState, storedState);
    expect(mocks.loginSocial).not.toHaveBeenCalled();
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(host.textContent).toContain("We couldn't verify your sign-in. Please sign in again.");
    expect(host.textContent).toContain('Return to account and retry');
  });

  it('does not exchange a canceled authorization', async () => {
    await callback(loginState, loginState, '&error=access_denied');
    expect(mocks.loginSocial).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Authorization canceled or denied');
    expect(sessionStorage.getItem('apple_oauth_state')).toBeNull();
  });

  it('requires the existing signed-in session before linking', async () => {
    await callback(linkState, linkState);
    expect(mocks.linkSocial).not.toHaveBeenCalled();
    expect(mocks.loginSocial).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Sign in before linking');
  });

  it('links without replacing the current account session', async () => {
    mocks.getSessionToken.mockReturnValue('current-user-session');
    await callback(linkState, linkState);
    expect(mocks.linkSocial).toHaveBeenCalledExactlyOnceWith('apple', 'short-code', linkState, codeVerifier, expect.any(AbortSignal));
    expect(mocks.loginSocial).not.toHaveBeenCalled();
    expect(mocks.applySession).not.toHaveBeenCalled();
  });

  it.each([
    '/zh/account?view=signin&link_provider=apple&expected_uid=42',
    '/chat?settings=account&view=signin&link_provider=apple&expected_uid=42',
    '/zh/chat?settings=account&auth=mobile&provider=apple&next=%2Fauth%2Fmobile',
  ])('offers a fresh retry at %s without replaying a code', async target => {
    sessionStorage.setItem('social_oauth_return', target);
    await callback(linkState, linkState, '&error=access_denied');
    expect(host.querySelector<HTMLAnchorElement>('a')?.getAttribute('href'))
      .toBe(target);
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.linkSocial).not.toHaveBeenCalled();
  });

  it('cancels waiting and ignores a late successful exchange', async () => {
    let resolve!: (value: unknown) => void;
    mocks.loginSocial.mockImplementation(() => new Promise((done) => { resolve = done; }));
    await callback(loginState, loginState);
    expect(host.textContent).toContain('Cancel waiting');
    const signal = mocks.loginSocial.mock.calls[0][4] as AbortSignal;
    await act(async () => host.querySelector<HTMLButtonElement>('button')!.click());
    expect(signal.aborted).toBe(true);
    expect(host.textContent).toContain('server may have processed');
    await act(async () => resolve({ token: 'late-session', user: { uid: 1 } }));
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('does not reflect provider error strings or send recovery to an external URL', async () => {
    sessionStorage.setItem('social_oauth_return', 'https://evil.example/account');
    await callback(loginState, loginState, '&error=attacker-controlled-details');
    expect(host.textContent).not.toContain('attacker-controlled-details');
    expect(host.querySelector<HTMLAnchorElement>('a')?.getAttribute('href')).toBe('/account?view=signin');
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('offers retry on exchange failure rather than a permanent spinner', async () => {
    mocks.loginSocial.mockRejectedValue(new Error('Request timed out'));
    await callback(loginState, loginState);
    expect(host.textContent).toContain('Request timed out');
    expect(host.querySelector('a')?.textContent).toContain('retry');
  });

  it('consumes a code only once during StrictMode effect replay', async () => {
    window.history.replaceState({}, '', `/auth/social/callback?code=short-code&state=${loginState}`);
    sessionStorage.setItem('apple_oauth_state', JSON.stringify({ state: loginState, codeVerifier }));
    const { default: Callback } = await import('@/app/auth/social/callback/page');
    await act(async () => root.render(createElement(StrictMode, null, createElement(Callback))));
    expect(mocks.loginSocial).toHaveBeenCalledTimes(1);
    expect(mocks.applySession).toHaveBeenCalledTimes(1);
  });

  it('handles a later visit instead of inheriting a permanent module-level processed flag', async () => {
    await callback(loginState, loginState, '&error=access_denied');
    await act(async () => root.render(null));
    await callback(loginState, loginState);
    expect(mocks.loginSocial).toHaveBeenCalledTimes(1);
    expect(mocks.applySession).toHaveBeenCalledTimes(1);
  });

  it('does not install a late session after navigating away', async () => {
    let resolve!: (value: unknown) => void;
    mocks.loginSocial.mockImplementation(() => new Promise((done) => { resolve = done; }));
    await callback(loginState, loginState);
    const signal = mocks.loginSocial.mock.calls[0][4] as AbortSignal;
    await act(async () => root.render(null));
    expect(signal.aborted).toBe(true);
    await act(async () => resolve({ token: 'late', user: { uid: 1 } }));
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});

it.each(['apple', 'wechat', 'qq', 'alipay', 'douyin'])('isolates the %s App binding from website login and linking', async provider => {
  const state = 'nonce.' + provider + '.app_link.9999999999.signature';
  if (provider === 'apple') sessionStorage.setItem('cuberoot.app-link.' + state, JSON.stringify({ browser: 'app', codeVerifier }));
  const request = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    expect(init?.credentials).toBe('omit');
    return Response.json(String(input).endsWith('/target') ? { uid: 7, provider, displayName: 'App account' } : { ok: true });
  });
  stubIdentityRequests(request);
  await callback(state);
  expect(host.textContent).toContain('App account (ID 7)');
  expect(window.location.search).toBe('');
  await act(async () => host.querySelector('button')!.click());
  expect(request).toHaveBeenCalledTimes(2);
  const body = JSON.parse(String(request.mock.calls[1][1]?.body));
  expect(body.code).toBe('short-code');
  if (provider === 'apple') expect(body.codeVerifier).toBe(codeVerifier);
  expect(mocks.loginSocial).not.toHaveBeenCalled();
  expect(mocks.linkSocial).not.toHaveBeenCalled();
  expect(mocks.applySession).not.toHaveBeenCalled();
});
