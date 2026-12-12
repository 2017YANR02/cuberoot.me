'use client';

import { useEffect, type ReactNode } from 'react';
import { CircleAlert, CircleCheck } from '@app-foundation/icons/lucide';
import './auth-callback-status.css';

interface AuthCallbackStatusProps {
  pendingLabel: string;
  error?: string;
  success?: string;
  children?: ReactNode;
  pendingActions?: ReactNode;
}

export function AuthCallbackStatus({ pendingLabel, error = '', success = '', children, pendingActions }: AuthCallbackStatusProps) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, []);

  return (
    <main className="auth-callback-status">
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
          <p>{pendingLabel}</p>
          {pendingActions}
        </div>
      )}
    </main>
  );
}
