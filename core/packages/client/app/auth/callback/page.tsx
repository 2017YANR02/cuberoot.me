'use client';

// WCA OAuth Implicit Grant callback — ported from packages/client-vite/src/pages/AuthCallbackPage.tsx.
// The WCA assertion is exchanged for a canonical session before anything is persisted.

import { clearCallbackCredentials } from '@/lib/url_hash';
import { useEffect, useRef, useState } from 'react';
import { assistantAuthContinuation } from '@/lib/assistant-auth-continuation';
import { useRouter } from 'next/navigation';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';
import {
  applySession,
  getAuthUser,
  getRolePreview,
  getSessionToken,
  markPostLoginRedirect,
} from '@/lib/auth-store';
import { tr } from '@/i18n/tr';
import { InstalledLinkCallback } from '../_components/InstalledLinkCallback';
import { AuthCallbackStatus, callbackVerificationError } from '../_components/AuthCallbackStatus';
import { loginWca, linkWca } from '@/lib/account-api';
import AppLink from '@/components/AppLink';
import { AccountChoiceRequired, getIdentityChoice, identityChoiceEntryPath, identityReturnPath, rememberIdentityChoice, updateIdentityChoice } from '@/lib/identity-choice';

export default function AuthCallbackPage() {
  const [appLink, setAppLink] = useState<URLSearchParams | null>();
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState('');
  const [retryLinkUid, setRetryLinkUid] = useState<number>();
  const [successMsg, setSuccessMsg] = useState('');
  const request = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    if (!request.current) {
      request.current = new AbortController();
      void handleOAuthCallback(request.current.signal);
    }
    return () => {
      mounted.current = false;
      queueMicrotask(() => { if (!mounted.current) request.current?.abort(); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleOAuthCallback(signal: AbortSignal) {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');
    const state = params.get('state');
    const error = params.get('error');
    if (params.has('app_link') || state?.startsWith('app_link_')) {
      clearCallbackCredentials();
      setAppLink(params);
      return;
    }
    setAppLink(null);

    // 一次性读取并清空所有 OAuth 会话标记 —— 无论走哪条早退分支(error / 无 token / state
    // 不匹配)都不残留脏 intent。否则一次中断的绑定会把 intent='link' 卡在 sessionStorage,
    // 误导下一次普通 WCA 登录走 link 路径、无 jwt 时静默失败(用户走完授权却仍是登出态)。
    let expectedUid: number;
    let savedState: string | null;
    let intent: string | null;
    let returnUrl: string | null;
    try {
      expectedUid = Number(sessionStorage.getItem('wca_link_uid'));
      sessionStorage.removeItem('wca_link_uid');
      savedState = sessionStorage.getItem('wca_oauth_state');
      intent = sessionStorage.getItem('wca_oauth_intent');
      returnUrl = sessionStorage.getItem('wca_return_url');
      sessionStorage.removeItem('wca_oauth_state');
      sessionStorage.removeItem('wca_oauth_intent');
      sessionStorage.removeItem('wca_return_url');
    } catch {
      setErrorMsg(tr({ zh: '无法保存登录步骤，请允许浏览器使用存储后重试。', en: 'Could not save the sign-in step. Allow browser storage and retry.' }));
      return;
    }

    if (getRolePreview()) {
      setErrorMsg(tr({ zh: '请先退出角色测试，再登录或绑定账号。', en: 'Exit role testing before signing in or linking accounts.' }));
      return;
    }

    // Only reconstruct the requested action from a matching OAuth attempt.
    // The browser still has to verify the account and confirm linking again.
    if (intent === 'link' && savedState && savedState === state && expectedUid && returnUrl) {
      const target = new URL(identityReturnPath(returnUrl), window.location.origin);
      if (target.searchParams.get('link_provider') === 'wca'
        && target.searchParams.get('expected_uid') === String(expectedUid)) setRetryLinkUid(expectedUid);
    }
    if (error) {
      setErrorMsg(tr({ zh: '授权已取消或被拒绝，请返回账号设置重试。', en: 'Authorization was canceled or denied. Return to account settings to try again.' }));
      return;
    }
    if (!accessToken || !savedState || savedState !== state) {
      setErrorMsg(callbackVerificationError(!accessToken ? 'missing_token' : 'invalid_state', intent === 'link' || intent === 'mini_wca_link'));
      return;
    }

    if (intent === 'mini_wca_link') {
      const ticket = sessionStorage.getItem('wca_mini_link_ticket');
      sessionStorage.removeItem('wca_mini_link_ticket');
      if (!ticket) {
        setErrorMsg(tr({ zh: '小程序绑定请求已失效，请返回小程序重试', en: 'The Mini Program link request expired, please retry from the Mini Program' }));
        return;
      }
      try {
        const response = await sessionFetch(apiUrl('/v1/auth/wechat/wca-link/complete'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticket, accessToken }),
          signal,
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(typeof data.error === 'string' ? data.error : `HTTP ${response.status}`);
        }
        setSuccessMsg(tr({ zh: 'WCA 已绑定。请返回小程序，账号页面会自动刷新。', en: 'WCA is linked. Return to the Mini Program and your account will refresh.' }));
      } catch (error) {
        setErrorMsg(tr({ zh: `绑定失败: ${(error as Error).message}`, en: `Link failed: ${(error as Error).message}` }));
      }
      return;
    }

    // 「绑定 WCA」意图:当前已登录(邮箱/手机账号),把 WCA 加为身份而非重新登录。
    if (intent === 'link') {
      await handleWcaLink(accessToken, returnUrl, signal, expectedUid);
      return;
    }

    try {
      const result = await loginWca(accessToken, signal);
      if (!mounted.current || signal.aborted) return;
      if (!(await applySession(result.token, result.user, () => mounted.current && !signal.aborted))) throw new Error(tr({ zh: '无法保存登录状态，请检查浏览器存储后重试。', en: 'Could not save your session. Check browser storage and retry.' }));
      const pending = getIdentityChoice();
      if (pending?.stage === 'authenticate' && result.user.uid) updateIdentityChoice(pending.ticket, { stage: 'confirm', expectedUid: result.user.uid, otherIdentityRejected: false });
      if (!pending) {
        markPostLoginRedirect();
        assistantAuthContinuation.complete(identityReturnPath(returnUrl || '/recon'), getAuthUser()?.uid);
      }
      router.replace(pending ? identityChoiceEntryPath() : identityReturnPath(returnUrl || '/recon'));
    } catch (err) {
      if (!mounted.current || signal.aborted) return;
      if (err instanceof AccountChoiceRequired) {
        try {
          await rememberIdentityChoice(err, returnUrl || '/recon', signal);
          if (mounted.current && !signal.aborted) router.replace(identityChoiceEntryPath());
        } catch {
          if (!mounted.current || signal.aborted) return;
          setErrorMsg(tr({ zh: '无法保存登录步骤，请允许浏览器使用存储后重试。', en: 'Could not save the sign-in step. Allow browser storage and retry.' }));
        }
        return;
      }
      setErrorMsg(tr({ zh: `登录失败: ${(err as Error).message}`, en: `Login failed: ${(err as Error).message}` }));
    }
  }

  async function handleWcaLink(accessToken: string, returnUrl: string | null, signal: AbortSignal, expectedUid: number) {
    try {
      const jwt = getSessionToken();
      if (!jwt) throw new Error(tr({ zh: '登录状态已失效，请重新登录后绑定。', en: 'Your session has expired. Sign in again before linking.' }));
      if (!expectedUid || getAuthUser()?.uid !== expectedUid) {
        throw new Error(tr({ zh: '当前账号已更改，请重新确认绑定。', en: 'Your account changed. Start linking again.' }));
      }
      const result = await linkWca(accessToken, signal, expectedUid);
      if (getAuthUser()?.uid !== expectedUid) {
        throw new Error(tr({ zh: '当前账号已更改，请重新确认绑定。', en: 'Your account changed. Start linking again.' }));
      }
      if (!mounted.current || signal.aborted) return;
      if (result.token && result.user && !(await applySession(result.token, result.user, () => mounted.current && !signal.aborted))) {
        throw new Error(tr({ zh: '无法保存账号状态，请重试。', en: 'Could not save your account session. Please retry.' }));
      }
      if (mounted.current && !signal.aborted) {
        const assistantReturn = assistantAuthContinuation.complete(identityReturnPath(returnUrl || '/'), getAuthUser()?.uid);
        router.replace(identityReturnPath(returnUrl || '/'), assistantReturn ? { scroll: false } : undefined);
      }
    } catch (error) {
      if (!mounted.current || signal.aborted) return;
      setErrorMsg(tr({ zh: `绑定失败：${(error as Error).message}`, en: `Link failed: ${(error as Error).message}` }));
    }
  }

  // The fragment is unavailable during SSR. Avoid flashing a sign-in prompt during binding.
  if (appLink === undefined) return <AuthCallbackStatus pendingLabel="" />;
  if (appLink) return <InstalledLinkCallback params={appLink} />;
  return (
    <AuthCallbackStatus
      pendingLabel={tr({ zh: '正在登录 WCA...', en: 'Signing in to WCA...' })}
      error={errorMsg}
      success={successMsg}
    >
      {retryLinkUid
        ? <AppLink href={`/account?view=signin&link_provider=wca&expected_uid=${retryLinkUid}`} prefetch={false}>{tr({ zh: '返回绑定确认', en: 'Back to link confirmation' })}</AppLink>
        : <AppLink href="/account" prefetch={false}>{tr({ zh: '账号设置', en: 'Account settings' })}</AppLink>}
    </AuthCallbackStatus>
  );
}
