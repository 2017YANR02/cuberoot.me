// @vitest-environment jsdom

import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstalledNativeAuth, InstalledNativePlatform } from '../platform';
import { InstalledSignIn } from './InstalledSignIn';

const session = {
  token: 'synthetic-credential-session-for-tests',
  user: { uid: 42, name: 'Test account', wcaId: null, avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false },
};
const providers = {
  email: true,
  phone: true,
  wca: true,
  apple: true,
  googleClientId: 'google-client-id.apps.googleusercontent.com',
  googleRelayUrl: 'https://cuberoot-me.vercel.app/api/google-verify',
  nativeSocial: {
    ios: { wechat: 'wxSynthetic', douyin: 'dySynthetic' },
    android: { wechat: 'wxAndroid', douyin: 'dyAndroid' },
    huawei: { wechat: 'wxHuawei', douyin: 'dyHuawei' },
    harmony: { wechat: 'wxHarmony', douyin: null },
  },
  social: { wechat: 'wx1', alipay: 'ali1', douyin: 'dy1' },
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function button(text: string) {
  const item = [...container.querySelectorAll('button')].find(item => item.textContent?.trim() === text);
  if (!item) throw new Error(`Missing button ${text}`);
  return item;
}

// Web Crypto completes outside React's act queue. Wait for each native
// request and the button to settle before simulating another user action.
async function clickNative(provider: string, native: ReturnType<typeof vi.fn>, attempt: number) {
  const control = () => container.querySelector<HTMLButtonElement>(`[data-mobile-auth-provider="${provider}"]`)!;
  expect(control().disabled).toBe(false);
  await act(async () => {
    control().click();
    await vi.waitFor(() => expect(native).toHaveBeenCalledTimes(attempt));
  });
  await vi.waitFor(() => expect(control().disabled).toBe(false));
}

function enter(selector: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`Missing input ${selector}`);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function render(
  handler: (path: string, body: Record<string, unknown>) => Response,
  options: { nativePlatform?: InstalledNativePlatform; nativeAuth?: InstalledNativeAuth; authError?: boolean } = {},
) {
  const request = vi.fn(handler);
  const fetchSpy = vi.fn(async (href: string, init: RequestInit) => {
    const path = new URL(href).pathname;
    if (path === '/v1/auth/providers') return Response.json(providers);
    return request(path, JSON.parse(String(init.body)));
  });
  vi.stubGlobal('fetch', fetchSpy);
  const auth = {
    installCredentialSession: vi.fn(async () => true), issueWebSessionTicket: vi.fn(),
    login: vi.fn(async () => undefined), logout: vi.fn(async () => undefined),
    refreshAccountSession: vi.fn(async () => undefined), retryAccountRead: vi.fn(async () => undefined),
    busy: false, error: Boolean(options.authError), accountReadError: false, loading: false, session: null,
  };
  const onClose = vi.fn();
  function SignIn() {
    const [recovering, setRecovering] = useState(false);
    return <InstalledSignIn recovering={recovering} onRecoveryChange={setRecovering} auth={auth}
      language="en" onClose={onClose} openPolicy={vi.fn()}
      nativePlatform={options.nativePlatform} nativeAuth={options.nativeAuth} />;
  }
  await act(async () => root.render(<SignIn />));
  return { auth, onClose, request, fetchSpy };
}

describe('bundled Account sign-in', () => {
  it('defaults to phone and keeps focus while detecting email and formatted phone input', async () => {
    const { request } = await render(() => Response.json({ ok: true }));
    const input = container.querySelector<HTMLInputElement>('input[autocomplete=username]')!;
    expect(document.activeElement).toBe(input);
    expect(input.inputMode).toBe('email');
    expect(button('Phone').getAttribute('aria-checked')).toBe('true');
    expect(container.querySelector('.auth-phoneprefix')?.textContent).toBe('+86');
    for (const provider of ['wca', 'apple']) {
      expect(container.querySelector(`[data-mobile-auth-provider="${provider}"] :is(img,svg)`)).not.toBeNull();
    }
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');

    for (const [value, channel] of [
      ['123456', 'Phone'], ['123456@', 'Email'], ['123456@example.invalid', 'Email'],
      ['+86 130-0000-0000', 'Phone'], ['test', 'Email'], ['test@example.invalid', 'Email'],
    ]) {
      await act(async () => { enter('input[autocomplete=username]', value); });
      expect(button(channel).getAttribute('aria-checked')).toBe('true');
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe(value);
      if (channel === 'Email' || value.startsWith('+86')) expect(container.querySelector('.auth-phoneprefix')).toBeNull();
    }
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, keyCode: 229 }));
    });
    expect(request).not.toHaveBeenCalled();
    await act(async () => { button('Sign in with a password').click(); });
    expect(document.activeElement).toBe(container.querySelector('input[type=email]'));
  });

  it('installs a password session directly and keeps third-party authorization on the host', async () => {
    const { auth, onClose, request } = await render(() => Response.json(session));
    await act(async () => { button('Continue with WCA').click(); });
    expect(auth.login).toHaveBeenCalledExactlyOnceWith('wca');
    auth.login.mockClear();
    await act(async () => { button('Email').click(); });

    await act(async () => { button('Sign in with a password').click(); });
    await act(async () => {
      enter('input[type=email]', 'test@example.invalid');
      enter('input[type=password]', 'test-only-password');
    });
    await act(async () => { button('Sign in').click(); });
    expect(request).toHaveBeenCalledExactlyOnceWith('/v1/auth/email/password', {
      email: 'test@example.invalid', password: 'test-only-password',
    });
    expect(auth.installCredentialSession).toHaveBeenCalledExactlyOnceWith(session, expect.any(Function));
    expect(auth.login).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it.each([
    { channel: 'email', target: 'test@example.invalid' },
    { channel: 'phone', target: '13000000000' },
  ] as const)('verifies a $channel code inside the app', async ({ channel, target }) => {
    const { auth, request } = await render(path => Response.json(path.endsWith('/send') ? { ok: true } : session));
    if (channel === 'phone') await act(async () => { button('Email').click(); });
    await act(async () => { enter('input[autocomplete=username]', target); });
    await act(async () => { button('Send code').click(); });
    await act(async () => { enter('input[autocomplete=one-time-code]', '123456'); });
    expect(request.mock.calls).toEqual([
      [`/v1/auth/${channel}/send`, { [channel]: target }],
      [`/v1/auth/${channel}/verify`, { [channel]: target, code: '123456' }],
    ]);
    expect(auth.installCredentialSession).toHaveBeenCalledExactlyOnceWith(session, expect.any(Function));
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('discards a pending code on manual switch and keeps edits over remembered accounts', async () => {
    localStorage.setItem('cuberoot_login_email', 'saved@example.invalid');
    const { request } = await render(() => Response.json({ ok: true }));
    const field = 'input[autocomplete=username]';
    await act(async () => { enter(field, 'new@example.invalid'); });
    await act(async () => { button('Send code').click(); });
    expect(request).toHaveBeenCalledExactlyOnceWith('/v1/auth/email/send', { email: 'new@example.invalid' });
    await act(async () => { enter('input[autocomplete=one-time-code]', '123'); });
    await act(async () => { button('Phone').click(); });
    expect(container.querySelector('input[autocomplete=one-time-code]')).toBeNull();
    expect(container.querySelector<HTMLInputElement>(field)?.value).toBe('');
    await act(async () => { button('Email').click(); });
    expect(container.querySelector<HTMLInputElement>(field)?.value).toBe('saved@example.invalid');
  });

  it('uses a top channel switcher, inline forgot-password link, and at most one centered footer action per state', async () => {
    const { request } = await render(() => Response.json({ ok: true }));
    expect(container.querySelector('.auth-channel-switch')).not.toBeNull();
    const channels = container.querySelector('[role="radiogroup"][aria-label="Sign-in method"]');
    expect(Array.from(channels!.querySelectorAll('[role="radio"]'), item => item.textContent?.trim())).toEqual(['Phone', 'Email']);
    await act(async () => { button('Email').click(); });
    expect(button('Phone').getAttribute('aria-checked')).toBe('false');
    expect(container.querySelectorAll('.auth-footer-action')).toHaveLength(1);
    expect(container.querySelector('.auth-footer-action')?.textContent).toBe('Sign in with a password');

    // Password state places Forgot password inline on the password label row and keeps only one footer link
    await act(async () => { button('Sign in with a password').click(); });
    expect(container.querySelector('.auth-label-row .auth-inline-link')?.textContent).toBe('Forgot your password?');
    expect(container.querySelectorAll('.auth-footer-action')).toHaveLength(1);
    expect(container.querySelector('.auth-footer-action')?.textContent).toBe('Sign in with a code');

    // Phone state keeps the top switcher and places the region note under the input with no stray footer buttons
    await act(async () => { button('Phone').click(); });
    expect(container.querySelector('input[autocomplete=username]')).not.toBeNull();
    expect(container.querySelector('.auth-field-hint')?.textContent).toContain('+86');
    expect(container.querySelectorAll('.auth-footer-action')).toHaveLength(0);

    // Password recovery still allows switching to Phone in the top segmented switcher to send a reset code
    await act(async () => { button('Email').click(); });
    await act(async () => { button('Sign in with a password').click(); });
    await act(async () => { button('Forgot your password?').click(); });
    await act(async () => { button('Phone').click(); });
    await act(async () => { enter('input[type=tel]', '13000000000'); });
    await act(async () => { button('Send code').click(); });
    expect(request).toHaveBeenLastCalledWith('/v1/auth/phone/send', { phone: '13000000000', purpose: 'password_reset' });
  });

  it.each([true, false])('retains verification on back and offers WCA only for a new account (isNew: %s)', async isNew => {
    const { auth, request, onClose } = await render(path => path.endsWith('/identity/complete')
      ? Response.json({ ...session, isNew }) : Response.json(path.endsWith('/send') ? { ok: true } : {
      code: 'ACCOUNT_CHOICE_REQUIRED',
      pending: { provider: 'email', ticket: 'A'.repeat(43), expiresInSeconds: 900 },
    }, { status: path.endsWith('/send') ? 200 : 409 }));
    await act(async () => { enter('input[autocomplete=username]', 'test@example.invalid'); });
    await act(async () => { button('Send code').click(); });
    await act(async () => { enter('input[autocomplete=one-time-code]', '123456'); });
    expect(container.textContent).toContain('Do you have a CubeRoot account?');
    const create = button('Create a new account');
    const existing = button('Sign in to an existing account');
    expect(create.classList.contains('auth-primary')).toBe(true);
    expect(existing.classList.contains('auth-textbtn')).toBe(true);
    expect(create.compareDocumentPosition(existing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await act(async () => existing.click());
    await act(async () => button('Back to account choice').click());
    expect(request).toHaveBeenCalledTimes(2);
    expect(auth.installCredentialSession).not.toHaveBeenCalled();
    await act(async () => container.querySelector<HTMLInputElement>('.auth-agreement input')!.click());
    await act(async () => button('Create a new account').click());
    expect(request).toHaveBeenLastCalledWith('/v1/auth/identity/complete', {
      ticket: 'A'.repeat(43), action: 'create', acceptedPolicies: true,
    });
    expect(onClose).toHaveBeenCalledExactlyOnceWith(isNew ? session.user.uid : undefined);
  });

  it.each([false, true])('confirms the intended existing account (recover password: %s)', async (recoverPassword) => {
    const ticket = 'A'.repeat(43);
    const { auth, request } = await render((path, body) => {
      if (path.endsWith('/send')) return Response.json({ ok: true });
      if (body.email === 'test@example.invalid') return Response.json({
        code: 'ACCOUNT_CHOICE_REQUIRED',
        pending: { provider: 'email', ticket, expiresInSeconds: 900 },
      }, { status: 409 });
      return Response.json(session);
    });
    const verify = async (email: string) => {
      await act(async () => { enter('.auth-clearfield input', email); });
      await act(async () => { button('Send code').click(); });
      await act(async () => { enter('input[autocomplete=one-time-code]', '123456'); });
    };
    await verify('test@example.invalid');
    await act(async () => { button('Sign in to an existing account').click(); });
    if (recoverPassword) {
      await act(async () => { button('Email').click(); });
      await act(async () => { button('Sign in with a password').click(); });
      await act(async () => { button('Forgot your password?').click(); });
    }
    await verify('existing@example.invalid');
    if (recoverPassword) {
      await act(async () => { button('Skip').click(); });
      expect(container.textContent).toContain('Link email');
      await act(async () => { button('Use another account').click(); });
      expect(container.querySelector('[data-mobile-auth-provider="apple"]')).not.toBeNull();
      await verify('existing@example.invalid');
    }
    expect(request).toHaveBeenLastCalledWith('/v1/auth/email/verify', {
      email: 'existing@example.invalid', code: '123456', existingOnly: true,
    });
    expect(container.textContent).toContain(`${session.user.name} ID ${session.user.uid}`);
    expect(auth.installCredentialSession).not.toHaveBeenCalled();
    await act(async () => { button('Confirm linking').click(); });
    expect(request).toHaveBeenLastCalledWith('/v1/auth/identity/complete', {
      ticket, action: 'link', expectedUid: session.user.uid,
    });
    expect(auth.installCredentialSession).toHaveBeenCalledExactlyOnceWith(session, expect.any(Function));
  });

  it.each([
    ['ios', 'apple', 'google'],
    ['macos', 'apple', 'google'],
    ['android', 'google', 'apple'],
  ] as const)('features %s first on %s and puts %s in the compact icon row', async (nativePlatform, featured, secondary) => {
    await render(() => Response.json({ ok: true }), { nativePlatform });
    const fullWidth = container.querySelector<HTMLButtonElement>('.installed-account-social > .auth-sso');
    expect(fullWidth?.dataset.mobileAuthProvider).toBe(featured);
    const tile = container.querySelector<HTMLButtonElement>(`.installed-account-social-row [data-mobile-auth-provider="${secondary}"]`);
    expect(tile).not.toBeNull();
  });

  it.each(['windows', 'harmony'] as const)('keeps Apple available without featuring it on %s', async nativePlatform => {
    await render(() => Response.json({ ok: true }), { nativePlatform });
    expect(container.querySelector('.installed-account-social > .auth-sso')).toBeNull();
    expect(container.querySelector('.installed-account-social-row [data-mobile-auth-provider="apple"]')).not.toBeNull();
  });

  it.each([
    ['wechat','ios'], ['wechat','android'], ['wechat','huawei'], ['wechat','harmony'],
    ['douyin','ios'], ['douyin','android'], ['douyin','huawei'],
  ] as const)('checks native %s state, cancellation and fallback on %s', async (provider, platform) => {
    const signInWithSocial = vi.fn()
      .mockResolvedValueOnce({ cancelled: true })
      .mockResolvedValueOnce({ code: 'wrong', state: 'other' })
      .mockRejectedValueOnce(new Error('UNAVAILABLE'))
      .mockImplementationOnce(async ({ state }) => ({ code: 'test', state }));
    const { auth, request } = await render(() => Response.json(session), {
      nativePlatform: platform === 'huawei' ? 'android' : platform, nativeAuth: { socialPlatform: platform, signInWithSocial },
    });
    await clickNative(provider, signInWithSocial, 1);
    await clickNative(provider, signInWithSocial, 2);
    expect(auth.login).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
    await clickNative(provider, signInWithSocial, 3);
    expect(auth.login).toHaveBeenCalledExactlyOnceWith(provider);
    await clickNative(provider, signInWithSocial, 4);
    expect(signInWithSocial).toHaveBeenLastCalledWith(expect.objectContaining({
      provider, appId: providers.nativeSocial[platform][provider],
    }));
    expect(request).toHaveBeenCalledExactlyOnceWith('/v1/auth/native-social/' + provider, { code: 'test', platform });
    expect(auth.installCredentialSession).toHaveBeenCalledOnce();
  });

  it.each(['ios','android','windows','macos','harmony'] as const)('uses browser handoff without an SDK on %s', async nativePlatform => {
    const { auth, request } = await render(() => Response.json(session), { nativePlatform });
    const methods = ['wca','apple','google','wechat','douyin','alipay'];
    for (const provider of methods) {
      const trigger = container.querySelector<HTMLButtonElement>(`[data-mobile-auth-provider="${provider}"]`)!;
      await act(async () => trigger.click());
    }
    expect(auth.login.mock.calls).toEqual(methods.map(method => [method]));
    expect(request).not.toHaveBeenCalled();
    expect(auth.installCredentialSession).not.toHaveBeenCalled();
  });

  it.each(['ios','macos'] as const)('completes native Apple sign-in on %s and falls back only when unavailable', async nativePlatform => {
    const signInWithApple = vi.fn()
      .mockResolvedValueOnce({ cancelled: true as const })
      .mockResolvedValueOnce({ identityToken: 'apple-jwt', authorizationCode: 'apple-code' })
      .mockRejectedValueOnce(Object.assign(new Error('UNAVAILABLE'), { code: 'UNAVAILABLE' }));
    const { auth, onClose, request } = await render(() => Response.json(session), {
      nativePlatform,
      nativeAuth: { signInWithApple },
    });

    // Cancelled native sheet does not show an error or open the browser
    await clickNative('apple', signInWithApple, 1);
    expect(request).not.toHaveBeenCalled();
    expect(auth.login).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')).toBeNull();

    // Successful native sheet exchanges at /v1/auth/apple/native directly
    await clickNative('apple', signInWithApple, 2);
    expect(request).toHaveBeenCalledWith('/v1/auth/apple/native', expect.objectContaining({
      code: 'apple-code',
      identityToken: 'apple-jwt',
      nonce: expect.stringMatching(/^[0-9a-f]{64}$/),
    }));
    expect(auth.installCredentialSession).toHaveBeenCalledExactlyOnceWith(session, expect.any(Function));
    expect(auth.login).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();

    // Unavailable native capability falls back to the browser handoff
    await clickNative('apple', signInWithApple, 3);
    expect(auth.login).toHaveBeenCalledExactlyOnceWith('apple');
  });

  it.each(['ios','android'] as const)('completes native Google sign-in on %s via relay and falls back when unavailable', async nativePlatform => {
    const signInWithGoogle = vi.fn()
      .mockResolvedValueOnce({ cancelled: true as const })
      .mockResolvedValueOnce({ idToken: 'google-id-token' })
      .mockRejectedValueOnce(Object.assign(new Error('UNAVAILABLE'), { code: 'UNAVAILABLE' }));
    const { auth, onClose, request, fetchSpy } = await render((path) => {
      if (path === '/api/google-verify') return Response.json({ assertion: 'relay-signed-assertion' });
      return Response.json(session);
    }, {
      nativePlatform,
      nativeAuth: { signInWithGoogle },
    });

    // Cancelled sheet stays quiet
    await clickNative('google', signInWithGoogle, 1);
    expect(request).not.toHaveBeenCalled();
    expect(auth.login).not.toHaveBeenCalled();

    // Successful sheet posts idToken to relay, then assertion to /v1/auth/google
    await clickNative('google', signInWithGoogle, 2);
    expect(signInWithGoogle).toHaveBeenLastCalledWith({
      serverClientId: providers.googleClientId,
      nonce: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(fetchSpy).toHaveBeenCalledWith(providers.googleRelayUrl, expect.objectContaining({ method: 'POST' }));
    expect(request).toHaveBeenNthCalledWith(1, '/api/google-verify', expect.objectContaining({
      idToken: 'google-id-token',
      nonce: expect.stringMatching(/^[0-9a-f]{64}$/),
    }));
    expect(request).toHaveBeenNthCalledWith(2, '/v1/auth/google', { assertion: 'relay-signed-assertion' });
    expect(auth.installCredentialSession).toHaveBeenCalledExactlyOnceWith(session, expect.any(Function));
    expect(auth.login).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();

    // Unavailable native GMS falls back to browser handoff
    await clickNative('google', signInWithGoogle, 3);
    expect(auth.login).toHaveBeenCalledExactlyOnceWith('google');
  });

  it('surfaces host browser sign-in failures instead of failing silently', async () => {
    await render(() => Response.json({ ok: true }), { authError: true });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Could not open the sign-in page');
  });
});
