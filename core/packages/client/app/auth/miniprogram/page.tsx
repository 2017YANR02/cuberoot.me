'use client';

import { useEffect, useRef, useState } from 'react';
import { publicPageSharePath } from '@cuberoot/shared/page-share';
import { tr } from '@/i18n/tr';
import { applySession, authActions } from '@/lib/auth-store';
import { beginMiniProgramSession, waitForWebSessionWrites } from '@/lib/web-session';
import { miniProgramTab, openMiniProgramTab } from '@/lib/miniprogram-bridge';
import {
  MINIPROGRAM_HANDOFF_FALLBACK,
  exchangeMiniProgramWebSession,
  parseMiniProgramHandoff,
  parseMiniProgramLogout,
} from '@/lib/miniprogram-auth-handoff';
import { AuthCallbackStatus } from '../_components/AuthCallbackStatus';

export default function MiniProgramAuthPage() {
  const [error, setError] = useState('');
  const [next, setNext] = useState(MINIPROGRAM_HANDOFF_FALLBACK);
  const [retryNonce, setRetryNonce] = useState(0);
  const [canRetry, setCanRetry] = useState(false);
  const commitSession = useRef<ReturnType<typeof beginMiniProgramSession> | null>(null);
  const signOut = useRef<Promise<unknown> | null>(null);
  const exchangedSession = useRef<Awaited<ReturnType<typeof exchangeMiniProgramWebSession>> | null>(null);
  const [pendingLabel, setPendingLabel] = useState(tr({
    zh: '正在同步登录状态...',
    en: 'Syncing your session...',
  }));

  useEffect(() => {
    let active = true;
    const logout = parseMiniProgramLogout(window.location.hash);
    if (logout) {
      setNext(logout.next);
      setPendingLabel(tr({ zh: '正在退出账号...', en: 'Signing you out...' }));
      if (!signOut.current) {
        authActions.logout();
        signOut.current = waitForWebSessionWrites();
      }
      void signOut.current.then(() => { if (active) window.location.replace(logout.next); });
      return () => { active = false; };
    }

    const handoff = parseMiniProgramHandoff(window.location.hash);
    if (!handoff) {
      setCanRetry(false);
      setError(tr({
        zh: '登录凭证无效，请返回小程序重新打开此页面。',
        en: 'The sign-in credential is invalid. Return to the Mini Program and reopen this page.',
      }));
      return () => { active = false; };
    }

    setNext(handoff.next);
    setCanRetry(false);
    const commit = commitSession.current ??= beginMiniProgramSession();
    void (exchangedSession.current
      ? Promise.resolve(exchangedSession.current)
      : exchangeMiniProgramWebSession(handoff.ticket))
      .then(async (session) => {
        if (!active) return;
        exchangedSession.current = session;
        if (!(await commit(session.user.uid, () => active, () => applySession(session.token, session.user, () => active)))) {
          throw new Error('session persistence failed');
        }
        if (active) window.location.replace(handoff.next);
      })
      .catch(() => {
        if (!active) return;
        setCanRetry(true);
        setError(tr({
          zh: '登录衔接失败，可直接重试；若仍失败，请返回小程序重新打开此页面。',
          en: 'Could not continue sign-in. Retry here, or return to the Mini Program and reopen this page.',
        }));
      });

    return () => { active = false; };
  }, [retryNonce]);

  const retry = async () => {
    setCanRetry(false);
    // Only the native tab can issue a new ticket after an expired or consumed one.
    // If exchange already succeeded, retry persisting the session we received.
    if (!exchangedSession.current && miniProgramTab() === 'tools') {
      const path = publicPageSharePath(next);
      if (path && await openMiniProgramTab('tools', path).catch(() => false)) {
        setCanRetry(true);
        return;
      }
    }
    setError('');
    setRetryNonce((value) => value + 1);
  };

  return (
    <AuthCallbackStatus
      pendingLabel={pendingLabel}
      error={error}
    >
      <div className="auth-callback-status__actions">
        {canRetry ? (
          <button className="auth-callback-status__retry" type="button" onClick={retry}>
            {tr({ zh: '重试登录', en: 'Retry sign-in' })}
          </button>
        ) : null}
        <a href={next}>
          {tr({ zh: '暂不登录，继续浏览', en: 'Continue without signing in' })}
        </a>
      </div>
    </AuthCallbackStatus>
  );
}
