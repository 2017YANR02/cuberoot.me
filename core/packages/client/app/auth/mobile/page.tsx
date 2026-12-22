'use client';

import { useEffect, useState } from 'react';
import { tr } from '@/i18n/tr';
import { authActions, ensureFreshToken, getAuthUser, getSessionToken } from '@/lib/auth-store';
import { getIdentityChoice, identityChoiceEntryPath } from '@/lib/identity-choice';
import {
  decodeMobileAuthRequest,
  issueMobileAuthTicket,
  mobileAuthAccountHref,
  mobileAuthCallbackHref,
} from '@/lib/mobile-auth-handoff';
import { AuthCallbackStatus } from '../_components/AuthCallbackStatus';

export default function MobileAuthPage() {
  const [account, setAccount] = useState<{ uid: number; name: string; token: string } | null>(null);
  const [confirmed, setConfirmed] = useState<typeof account>(null);
  const [error, setError] = useState('');
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    let active = true;
    const request = decodeMobileAuthRequest(window.location.search);
    if (!request) {
      setError(tr({
        zh: '移动端登录请求无效，请返回 CubeRoot App 重新开始。',
        en: 'This mobile sign-in request is invalid. Return to the CubeRoot app and try again.',
      }));
      return () => { active = false; };
    }

    if (getIdentityChoice()) {
      window.location.replace(identityChoiceEntryPath());
      return () => { active = false; };
    }
    const token = getSessionToken();
    if (!token) {
      window.location.replace(mobileAuthAccountHref(request));
      return () => { active = false; };
    }

    setError('');
    if (!confirmed) {
      void (async () => {
        if (!getAuthUser()?.uid) await ensureFreshToken();
        if (!active) return;
        const user = getAuthUser();
        if (!user?.uid || getSessionToken() !== token) throw new Error('account changed');
        setAccount({ uid: user.uid, name: user.name || user.wcaId, token });
      })().catch(() => {
        if (active) setError(tr({ zh: '请重新登录后再试。', en: 'Sign in again to continue.' }));
      });
      return () => { active = false; };
    }
    if (confirmed.token !== token || getAuthUser()?.uid !== confirmed.uid) {
      setConfirmed(null);
      return;
    }
    void issueMobileAuthTicket(request, token, undefined, confirmed.uid)
      .then(({ ticket }) => {
        if (!active) return;
        if (getSessionToken() !== token || getAuthUser()?.uid !== confirmed.uid) throw new Error('account changed');
        window.location.replace(mobileAuthCallbackHref(request, ticket));
      })
      .catch(() => {
        if (!active) return;
        setError(tr({
          zh: '暂时无法把登录状态交给 App，请重试。',
          en: 'Could not return your session to the app. Please try again.',
        }));
      });

    return () => { active = false; };
  }, [retryNonce, confirmed]);

  if (account && !confirmed && !error) {
    const label = tr({ zh: '使用此账号登录 CubeRoot App？', en: 'Use this account in the CubeRoot app?' });
    return <main className="auth-callback-status"><div className="auth-callback-status__result">
      <strong>{label}</strong>
      <p><bdi>{account.name}</bdi> (ID {account.uid})</p>
      <div className="auth-callback-status__actions">
        <button className="auth-callback-status__continue" type="button" onClick={() => {
          setAccount(null);
          setConfirmed(account);
        }}>{tr({ zh: '继续', en: 'Continue' })}</button>
        <button className="auth-callback-status__retry" type="button" onClick={() => {
          if (getSessionToken() === account.token && getAuthUser()?.uid === account.uid) authActions.logout();
          setAccount(null);
          setRetryNonce(n => n + 1);
        }}>{tr({ zh: '退出网页账号并换号', en: 'Sign out of the website and switch accounts' })}</button>
      </div>
    </div></main>;
  }

  return (
    <AuthCallbackStatus
      pendingLabel={tr({ zh: '正在返回 CubeRoot App…', en: 'Returning to the CubeRoot app…' })}
      error={error}
    >
      {error ? (
        <div className="auth-callback-status__actions">
          <button
            className="auth-callback-status__retry"
            onClick={() => { setError(''); setConfirmed(null); setRetryNonce(n => n + 1); }}
            type="button"
          >
            {tr({ zh: '重试', en: 'Retry' })}
          </button>
        </div>
      ) : null}
    </AuthCallbackStatus>
  );
}
