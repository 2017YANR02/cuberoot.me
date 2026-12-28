'use client';

import { useEffect, type ReactNode } from 'react';
import { CircleAlert, CircleCheck } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import './auth-callback-status.css';

export function callbackVerificationError(reason: 'missing_token' | 'invalid_state' | 'missing_code', linking: boolean) {
  // Never log the callback URL, provider response or credentials.
  console.warn('[auth-callback]', reason);
  return linking
    ? tr({ zh: '无法验证本次绑定，请重新绑定。', en: "We couldn't verify the link request. Please try linking your account again." })
    : tr({ zh: '无法验证本次登录，请重新登录。', en: "We couldn't verify your sign-in. Please sign in again." });
}

interface AuthCallbackStatusProps {
  lang?: string;
  pendingLabel: string;
  error?: string;
  success?: string;
  children?: ReactNode;
  pendingActions?: ReactNode;
}

export function AuthCallbackStatus({ lang, pendingLabel, error = '', success = '', children, pendingActions }: AuthCallbackStatusProps) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, []);

  return (
    <main className="auth-callback-status" lang={lang}>
      {error ? (
        <div className="auth-callback-status__result" role="alert" aria-live="assertive">
          <p className="auth-callback-status__error">
            <CircleAlert aria-hidden="true" size={19} />
            <span>{error}</span>
          </p>
          {children}
        </div>
      ) : success ? (
        <div className="auth-callback-status__result" role="status" aria-live="polite">
          <p className="auth-callback-status__success">
            <CircleCheck aria-hidden="true" size={19} />
            <span>{success}</span>
          </p>
          {children}
        </div>
      ) : (
        <div className="auth-callback-status__result" role="status" aria-live="polite">
          <span className="auth-callback-status__spinner" aria-hidden="true" />
          {pendingLabel && <p>{pendingLabel}</p>}
          {pendingActions}
        </div>
      )}
    </main>
  );
}
