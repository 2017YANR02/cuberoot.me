'use client';

import { useEffect, useRef, useState } from 'react';
import { appLinkReturnHref, createAuthPkcePair, type MobileAuthProvider } from '@cuberoot/shared/auth/web-session';
import { apiUrl } from '@/lib/api-base';
import { fetchAuthProviders } from '@/lib/account-api';
import { requestGoogleAssertion } from '@/lib/google-auth';
import { alipayMobileWakeUrl } from '@/lib/social-auth';
import { wcaAuthorizationUrl } from '@/lib/wca-authorization';
import { tr } from '@/i18n/tr';
import { AuthCallbackStatus } from './AuthCallbackStatus';

type Target = { uid: number; provider: MobileAuthProvider; displayName: string; returnScheme?: string };
type Launch = { provider: MobileAuthProvider; state: string; url: string | null };
type Prompt = { target: Target; submit: () => Promise<void>; cancel: () => Promise<void> };
const storageKey = 'cuberoot.app-link.';
const t = (zh: string, en: string) => tr({ zh, en });

// Never send website cookies/JWT or pass any response to a sign-in/session handler.
async function post<T>(step: 'open' | 'target' | 'verify' | 'decline', body: object): Promise<T> {
  const response = await fetch(apiUrl('/v1/auth/app-link/' + step), {
    method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.code === 'WCA_ID_REQUIRED' ? 'WCA_ID_REQUIRED' : 'authorization failed');
  return data;
}

async function prepare(params: URLSearchParams, wake: (url: string) => void): Promise<Prompt | null> {
  let state = params.get('state') ?? '';
  let browser = params.get('app_link') ?? '';
  let codeVerifier = '';
  let google: { client: string; relay: string } | undefined;
  if (browser) {
    const pkce = await createAuthPkcePair(length => crypto.getRandomValues(new Uint8Array(length)),
      async value => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(value))));
    const launch = await post<Launch>('open', { browser, codeChallenge: pkce.codeChallenge });
    state = launch.state;
    if (launch.provider === 'google') {
      const config = await fetchAuthProviders();
      if (!config.googleClientId || !config.googleRelayUrl) throw new Error('unavailable');
      google = { client: config.googleClientId, relay: config.googleRelayUrl };
    } else {
      if (launch.provider === 'wca' || launch.provider === 'apple') {
        sessionStorage.setItem(storageKey + state, JSON.stringify({ browser, codeVerifier: pkce.codeVerifier }));
      }
      if (launch.provider === 'wca') location.replace(wcaAuthorizationUrl(state));
      else if (launch.url && new URL(launch.url).protocol === 'https:') {
        const url = alipayMobileWakeUrl(launch.provider, launch.url);
        if (url !== launch.url) { wake(launch.url); location.href = url; return null; }
        location.replace(url);
      } else throw new Error('unavailable');
      return null;
    }
  } else if (state.startsWith('app_link_') || state.split('.')[1] === 'apple') {
    const saved = sessionStorage.getItem(storageKey + state);
    sessionStorage.removeItem(storageKey + state);
    if (!saved) throw new Error('expired');
    ({ browser, codeVerifier } = JSON.parse(saved));
  }
  const cancel = async () => { await post('decline', { state, browser }).catch(() => undefined); };
  if (params.has('error') || params.has('error_description')) {
    await cancel();
    throw new Error('cancelled');
  }
  const target = await post<Target>('target', { state, browser });
  const code = params.get('code') || params.get('auth_code');
  const accessToken = params.get('access_token');
  if (!(target.provider === 'google' ? google : target.provider === 'wca' ? accessToken : code)) throw new Error('expired');
  return { target, cancel, submit: async () => {
    const assertion = google ? await requestGoogleAssertion(google.client, google.relay) : undefined;
    await post('verify', { state, browser, code, codeVerifier, accessToken, assertion });
  } };
}

function failure(error: unknown) {
  if (error instanceof Error && error.message === 'WCA_ID_REQUIRED') {
    return t('这个 WCA 账号还没有 WCA ID，暂时无法绑定。', 'This WCA account needs a WCA ID before it can be linked.');
  }
  return t('授权未完成，请返回 CubeRoot App 重试。', 'Authorization was not completed. Return to the CubeRoot app to retry.');
}

export function InstalledLinkCallback({ params }: { params: URLSearchParams }) {
  const started = useRef(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [alipay, setAlipay] = useState('');
  const [returnUrl, setReturnUrl] = useState('');
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void prepare(params, setAlipay).then(value => {
      if (!value) { setWaiting(true); return; }
      // Fixed launch hint only. No URL, session, OAuth code or claim from the caller is forwarded.
      setReturnUrl(appLinkReturnHref(value.target.returnScheme) ?? '');
      setPrompt(value);
    }).catch(err => setError(failure(err)));
  }, [params]);
  if (prompt) {
    const { target, submit, cancel } = prompt;
    const names = { wca: 'WCA', apple: 'Apple', google: 'Google', qq: 'QQ',
      douyin: t('抖音', 'Douyin'), wechat: t('微信', 'WeChat'), alipay: t('支付宝', 'Alipay') };
    const name = names[target.provider];
    return <main className="auth-callback-status">
      <div className="auth-callback-status__result">
        <strong>{t(`将 ${name} 绑定到这个 CubeRoot 账号？`, `Link ${name} to this CubeRoot account?`)}</strong>
        <bdi>{target.displayName} (ID {target.uid})</bdi>
        <p>{t('仅在你刚刚从自己的 App 发起绑定时继续。', 'Continue only if you started this request in your own app.')}</p>
        <div className="auth-callback-status__actions">
          <button type="button" className="auth-callback-status__continue" onClick={() => {
            setPrompt(null);
            void submit().then(() => setSuccess(t('授权成功，请返回 CubeRoot App 确认绑定。', 'Authorized. Return to the CubeRoot app to confirm the link.')))
              .catch(err => { void cancel(); setError(failure(err)); });
          }}>{t('继续', 'Continue')}</button>
          <button type="button" className="auth-callback-status__retry" onClick={() => {
            setPrompt(null);
            void cancel();
            setError(t('已取消，账号未绑定。', 'Canceled. No account was linked.'));
          }}>{t('取消', 'Cancel')}</button>
        </div>
      </div>
    </main>;
  }
  return <AuthCallbackStatus pendingLabel={waiting ? t('请在第三方应用中完成授权。', 'Complete authorization in the other app.')
    : t('正在处理绑定请求…', 'Processing the link request…')} error={error} success={success}
    pendingActions={alipay && <div className="auth-callback-status__actions">
      <button type="button" className="auth-callback-status__continue" onClick={() => location.assign(alipayMobileWakeUrl('alipay', alipay))}>
        {t('打开支付宝', 'Open Alipay')}
      </button>
      <button type="button" className="auth-callback-status__retry" onClick={() => location.replace(alipay)}>
        {t('在网页继续', 'Continue on the web')}
      </button>
    </div>}>
    {returnUrl && <div className="auth-callback-status__actions">
      <button type="button" className="auth-callback-status__continue" onClick={() => location.assign(returnUrl)}>
        {t('返回 CubeRoot', 'Return to CubeRoot')}
      </button>
    </div>}
  </AuthCallbackStatus>;
}
