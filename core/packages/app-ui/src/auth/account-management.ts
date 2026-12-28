import { isWebSessionTicket, type WebSession } from '@cuberoot/shared/auth/web-session';
import type { MobileEmbedAccountManageMessage } from '@cuberoot/shared/mobile-embed';
import type { InstalledNativeAuth } from '../platform';
import type { SupportedLanguage } from '../copy';
import { accountRequest, installedAuthProviders } from './credential-api';
import { isNativeUnavailable, nativeAuthorization } from './native-authorization';

export const ACCOUNT_MANAGEMENT_OPEN_TIMEOUT_MS = 10_000;

function nextCheck(signal: AbortSignal, returned: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted || returned.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      returned.removeEventListener('abort', done);
      window.removeEventListener('focus', done);
      window.removeEventListener('pageshow', done);
      document.removeEventListener('visibilitychange', done);
      resolve();
    };
    const timer = setTimeout(done, document.hidden ? 30_000 : 3000);
    signal.addEventListener('abort', done, { once: true });
    returned.addEventListener('abort', done, { once: true });
    window.addEventListener('focus', done);
    window.addEventListener('pageshow', done);
    document.addEventListener('visibilitychange', done);
  });
}

export async function openInstalledAccountManagement(
  request: MobileEmbedAccountManageMessage,
  accountUrl: string,
  dependencies: {
    appScheme?(): Promise<string>;
    listenForLinkReturn?(listener: (receipt: string) => void): () => void;
    currentSession(): WebSession | null;
    openExternal(href: string): Promise<void>;
    language: SupportedLanguage;
    nativeAuth?: InstalledNativeAuth;
    signal: AbortSignal;
    waiting(): void;
    confirm(label: string): Promise<boolean>;
  },
): Promise<boolean> {
  const { language, nativeAuth, signal } = dependencies;
  const { expectedUid, provider } = request;
  const token = dependencies.currentSession()?.token;
  function check() {
    signal.throwIfAborted();
    const current = dependencies.currentSession();
    if (!token || current?.user.uid !== expectedUid || current.token !== token) throw new Error('account changed');
  }
  check();
  const origin = new URL(accountUrl).origin;
  if (origin !== 'https://cuberoot.me') throw new Error('invalid account origin');
  const post = async (path: string, data: object) => {
    check();
    const result = await accountRequest(path, language, { token, signal, body: { ...data, expectedUid } });
    check();
    if (!result) throw new Error('invalid link response');
    return result;
  };

  if (nativeAuth && (provider === 'apple' || provider === 'google' || provider === 'wechat' || provider === 'douyin')) {
    const providers = await installedAuthProviders(language, signal);
    check();
    const authorize = nativeAuthorization(provider, nativeAuth, providers);
    if (authorize) {
      const proof = await authorize(signal).catch(error => {
        if (!isNativeUnavailable(error)) throw error;
        return undefined;
      });
      // Cancellation is final. Only a missing SDK can fall back to the browser.
      if (proof === null) return false;
      if (proof) {
        const result = await post('/link' + proof.path, proof.body);
        if (result.ok !== true) throw new Error('invalid link response');
        return true;
      }
    }
  }

  const returnScheme = await dependencies.appScheme?.().catch(() => undefined);
  const { browser, claim, expiresIn } = await post('/app-link/start', {
    provider, language, returnScheme, autoReturn: !!returnScheme && !!dependencies.listenForLinkReturn,
  });
  if (!isWebSessionTicket(browser) || !isWebSessionTicket(claim) || typeof expiresIn !== 'number'
    || expiresIn <= 0 || expiresIn > 600) throw new Error('invalid link request');
  const until = Date.now() + expiresIn * 1000;
  let completed = false;
  let receipt: string | undefined;
  let returned = new AbortController();
  const unsubscribe = dependencies.listenForLinkReturn?.(value => {
    if (!isWebSessionTicket(value) || signal.aborted || receipt === value) return;
    receipt = value;
    returned.abort();
  });
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    // No UID, JWT, redirect target or claim can be obtained from this URL.
    await Promise.race([
      dependencies.openExternal(origin + '/auth/callback#app_link=' + browser),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('account browser open timed out')), ACCOUNT_MANAGEMENT_OPEN_TIMEOUT_MS);
      }),
    ]);
    clearTimeout(timeout);
    check();
    dependencies.waiting();
    while (Date.now() < until) {
      check();
      if (returned.signal.aborted) returned = new AbortController();
      if (!document.hidden) {
        const proof = receipt ? { claim, receipt } : { claim };
        const result = await post('/app-link/status', proof);
        if (result.provider !== provider) throw new Error('invalid link response');
        if (result.declined === true) return false;
        if (result.ready === true) {
          if (!await dependencies.confirm(typeof result.label === 'string' ? result.label : '')) return false;
          const response = await post('/app-link/confirm', proof);
          if (response.ok !== true) throw new Error('invalid link response');
          completed = true;
          return true;
        }
      }
      await nextCheck(signal, returned.signal);
    }
    throw new Error('link expired');
  } finally {
    unsubscribe?.();
    clearTimeout(timeout);
    // Logout, cancellation and a failed launch invalidate only this attempt.
    if (!completed) void accountRequest('/app-link/cancel', language, { token, body: { expectedUid, claim } }).catch(() => {});
  }
}
