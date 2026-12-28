// @vitest-environment jsdom

import { act, createElement, StrictMode } from 'react';
import { readFileSync } from 'node:fs';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Callback from '@/app/auth/callback/page';
import { AccountChoiceRequired, clearIdentityChoice, getIdentityChoice, rememberIdentityChoice, updateIdentityChoice } from '@/lib/identity-choice';

const mocks = vi.hoisted(() => ({ loginWca: vi.fn(), linkWca: vi.fn(), getSessionToken: vi.fn(), applySession: vi.fn(), markPostLoginRedirect: vi.fn(), replace: vi.fn() }));
vi.mock('@/lib/account-api', () => ({ loginWca: mocks.loginWca, linkWca: mocks.linkWca }));
vi.mock('@/lib/auth-store', () => ({ applySession: mocks.applySession, getAuthUser: () => ({ uid: 42 }), getRolePreview: () => null, getSessionToken: mocks.getSessionToken, markPostLoginRedirect: mocks.markPostLoginRedirect }));
vi.mock('@/components/AppLink', () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => createElement('a', { href }, children) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/i18n/tr', () => ({ tr: (copy: Record<'zh' | 'en', string>, language: 'zh' | 'en' = 'en') => copy[language] }));
let root: Root; let host: HTMLDivElement;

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
  vi.clearAllMocks(); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  sessionStorage.clear(); localStorage.clear(); clearIdentityChoice();
  window.history.replaceState({}, '', '/auth/callback#access_token=wca-assertion&state=csrf');
  sessionStorage.setItem('wca_oauth_state', 'csrf'); sessionStorage.setItem('wca_return_url', '/account?auth=mobile&next=original');
  mocks.applySession.mockReturnValue(true);
  mocks.getSessionToken.mockReturnValue(null);
  mocks.loginWca.mockResolvedValue({ token: 'canonical', user: { uid: 42, wcaId: '2017YANR02' }, isNew: false });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); clearIdentityChoice(); vi.unstubAllGlobals(); });
const render = async () => { await act(async () => root.render(createElement(StrictMode, null, createElement(Callback)))); };

describe('WCA canonical-only first identity callback', () => {
  it('stops and explains when callback state cannot be read', async () => {
    vi.stubGlobal('sessionStorage', { getItem() { throw new Error('blocked'); } });
    await render();
    expect(host.textContent).toContain('Allow browser storage');
    expect(mocks.loginWca).not.toHaveBeenCalled();
    expect(mocks.linkWca).not.toHaveBeenCalled();
  });

  it.each([false, true])('preserves the registration binding intent (failure: %s)', async (failure) => {
    sessionStorage.setItem('wca_oauth_intent', 'link');
    sessionStorage.setItem('wca_link_uid', '42');
    mocks.getSessionToken.mockReturnValue('existing-session');
    if (failure) mocks.linkWca.mockRejectedValue(new Error('No WCA ID'));
    else mocks.linkWca.mockResolvedValue({ ok: true });
    await render();
    expect(mocks.linkWca).toHaveBeenCalledExactlyOnceWith('wca-assertion', expect.any(AbortSignal), 42);
    expect(mocks.loginWca).not.toHaveBeenCalled();
    expect(mocks.applySession).not.toHaveBeenCalled();
    if (failure) {
      expect(mocks.replace).not.toHaveBeenCalled();
      expect(host.textContent).toContain('Link failed: No WCA ID');
      expect(host.querySelector('a')?.getAttribute('href')).toBe('/account');
    } else expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account?auth=mobile&next=original', undefined);
  });

  it.each(['csrf', 'other'])('offers a return to the original App link only on matching cancellation (%s)', async state => {
    sessionStorage.setItem('wca_oauth_intent', 'link');
    sessionStorage.setItem('wca_link_uid', '42');
    sessionStorage.setItem('wca_return_url', '/zh/account?view=signin&link_provider=wca&expected_uid=42');
    window.history.replaceState({}, '', '/auth/callback#error=access_denied&state=' + state);
    await render();
    expect(host.querySelector('a')?.getAttribute('href')).toBe(state === 'csrf'
      ? '/account?view=signin&link_provider=wca&expected_uid=42' : '/account');
    expect(mocks.linkWca).not.toHaveBeenCalled();
    expect(mocks.applySession).not.toHaveBeenCalled();
  });

  it('rejects a WCA binding after switching the browser account', async () => {
    sessionStorage.setItem('wca_oauth_intent', 'link');
    sessionStorage.setItem('wca_link_uid', '7');
    mocks.getSessionToken.mockReturnValue('different-session');
    await render();
    expect(mocks.linkWca).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Your account changed');
  });

  it('leaves no background login iframe after returning to the account page', async () => {
    // Reproduce the document bootstrap before React owns the callback route.
    // Executing the real body scripts catches DOM inserted outside the React root.
    const layout = readFileSync('app/layout.tsx', 'utf8');
    const body = layout.slice(layout.indexOf('<body'), layout.indexOf('</body>'));
    expect(body).toContain('<AppNuqsAdapter>');
    sessionStorage.setItem('wca_return_url', '/zh/account');
    for (const match of body.matchAll(/__html:\s*`([^`]*)`/g)) window.eval(match[1]);

    let complete!: (value: unknown) => void;
    mocks.loginWca.mockImplementation(() => new Promise(resolve => { complete = resolve; }));
    try {
      await render();
      expect(host.querySelector('[role="status"]')?.textContent).toContain('Signing in to WCA');
      await act(async () => complete({ token: 'canonical', user: { uid: 42, wcaId: '2017YANR02' } }));
      expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/zh/account');
      await act(async () => root.render(createElement('main', { 'data-account': true }, 'My account')));
      expect(host.querySelector('[data-account]')?.textContent).toBe('My account');
      expect(host.querySelector('.auth-callback-status')).toBeNull();
      expect(document.body.querySelectorAll('iframe')).toHaveLength(0);
    } finally {
      document.body.querySelectorAll('iframe').forEach(frame => frame.remove());
    }
  });

  it('preserves Chinese from the initiating page after a new WCA identity', async () => {
    sessionStorage.setItem('wca_return_url', '/zh/account?next=%2Fzh%2Frecon');
    mocks.loginWca.mockRejectedValue(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'wca', expiresInSeconds: 900 }));
    await render(); expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/zh/account');
  });
  it('exchanges once before applying the canonical session and returns safely', async () => {
    await render();
    expect(mocks.loginWca).toHaveBeenCalledExactlyOnceWith('wca-assertion', expect.any(AbortSignal));
    expect(mocks.applySession).toHaveBeenCalledExactlyOnceWith('canonical', { uid: 42, wcaId: '2017YANR02' }, expect.any(Function));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account?auth=mobile&next=original');
    expect(localStorage.getItem('wca_access_token')).toBeNull();
  });
  it('does not persist a WCA token or provisional profile on unknown identity', async () => {
    mocks.loginWca.mockRejectedValue(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'wca', expiresInSeconds: 900 }));
    await render();
    expect(mocks.applySession).not.toHaveBeenCalled(); expect(localStorage.length).toBe(0);
    expect(getIdentityChoice()).toMatchObject({ provider: 'wca', stage: 'choose', returnPath: '/account?auth=mobile&next=original' });
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account');
  });
  it('does not fall back to raw WCA authentication on exchange failure', async () => {
    mocks.loginWca.mockRejectedValue(new Error('backend unavailable'));
    await render();
    expect(mocks.applySession).not.toHaveBeenCalled(); expect(localStorage.length).toBe(0);
    expect(mocks.replace).not.toHaveBeenCalled(); expect(host.textContent).toContain('Login failed');
  });
  it('authenticates an existing account but leaves identity linking for explicit confirmation', async () => {
    await rememberIdentityChoice(new AccountChoiceRequired({ ticket: 'a'.repeat(43), provider: 'apple', expiresInSeconds: 900 }), '/original');
    updateIdentityChoice(identityHandle, { stage: 'authenticate' });
    await render();
    expect(getIdentityChoice()).toMatchObject({ provider: 'apple', expectedUid: 42, stage: 'confirm', returnPath: '/original' });
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/account');
  });
  it('rejects a mismatched state before sending the WCA token', async () => {
    sessionStorage.setItem('wca_oauth_state', 'different'); await render();
    expect(mocks.loginWca).not.toHaveBeenCalled(); expect(mocks.applySession).not.toHaveBeenCalled();
  });
  it('ignores a late response after leaving the callback', async () => {
    let resolve!: (value: unknown) => void;
    mocks.loginWca.mockImplementation(() => new Promise((done) => { resolve = done; }));
    await render(); const signal = mocks.loginWca.mock.calls[0][1] as AbortSignal;
    await act(async () => root.render(null)); expect(signal.aborted).toBe(true);
    await act(async () => resolve({ token: 'late', user: { uid: 42 } }));
    expect(mocks.applySession).not.toHaveBeenCalled(); expect(mocks.replace).not.toHaveBeenCalled();
  });
});

describe('installed App WCA request', () => {
  it('returns automatically once, and keeps a localized manual action when the browser blocks it', async () => {
    const state = 'app_link_automatic';
    const receipt = 'r'.repeat(43);
    const browser = 'b'.repeat(43);
    sessionStorage.setItem('cuberoot.app-link.' + state, JSON.stringify({ browser }));
    const replace = vi.fn(() => { throw new Error('user gesture required'); });
    const assign = vi.fn();
    vi.stubGlobal('location', { pathname: '/auth/callback', hash: '#access_token=test-proof&state=' + state, replace, assign });
    const requests = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.credentials).toBe('omit');
      return Response.json(String(input).endsWith('/target')
        ? { provider: 'wca', language: 'zh', autoReturn: true, returnScheme: 'me.cuberoot.app' }
        : { ok: true, receipt });
    });
    stubIdentityRequests(requests);
    await render();
    const expected = 'me.cuberoot.app://auth/callback?app_link=return#receipt=' + receipt;
    expect(replace).toHaveBeenCalledExactlyOnceWith(expected);
    expect(host.querySelector('main')?.lang).toBe('zh');
    expect(host.querySelector('button')?.textContent).toBe('返回 CubeRoot');
    await act(async () => host.querySelector('button')!.click());
    expect(assign).toHaveBeenCalledExactlyOnceWith(expected);
    expect(requests).toHaveBeenCalledTimes(2);
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(mocks.loginWca).not.toHaveBeenCalled();
    expect(mocks.linkWca).not.toHaveBeenCalled();
  });

  it('confirms the App account without touching another website session or its pending sign-in', async () => {
    const state = 'app_link_test';
    sessionStorage.setItem('cuberoot.app-link.' + state, JSON.stringify({ browser: 'opaque' }));
    window.history.replaceState({}, '', '/auth/callback#access_token=wca-proof&state=' + state);
    mocks.getSessionToken.mockReturnValue('other-account');
    const requests = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.credentials).toBe('omit');
      expect(new Headers(init?.headers).has('Authorization')).toBe(false);
      return Response.json(String(input).endsWith('/target') ? { uid: 7, provider: 'wca', displayName: 'App account' } : { ok: true });
    });
    stubIdentityRequests(requests);
    await render();
    expect(host.textContent).toContain('App account (ID 7)');
    expect(window.location.hash).toBe('');
    expect(requests).toHaveBeenCalledTimes(1);
    await act(async () => host.querySelector('button')!.click());
    expect(host.textContent).toContain('Return to the CubeRoot app to confirm');
    expect(requests).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(requests.mock.calls[1][1]?.body))).toEqual({ state, accessToken: 'wca-proof', browser: 'opaque', code: null });
    expect(sessionStorage.getItem('wca_oauth_state')).toBe('csrf');
    expect(mocks.applySession).not.toHaveBeenCalled();
    expect(mocks.loginWca).not.toHaveBeenCalled();
    expect(mocks.linkWca).not.toHaveBeenCalled();
  });

  it('does not turn a lost App grant into a web sign-in', async () => {
    window.history.replaceState({}, '', '/auth/callback#access_token=wca-proof&state=app_link_missing');
    await render();
    expect(host.textContent).toContain('Return to the CubeRoot app');
    expect(mocks.loginWca).not.toHaveBeenCalled();
    expect(mocks.linkWca).not.toHaveBeenCalled();
  });
});
