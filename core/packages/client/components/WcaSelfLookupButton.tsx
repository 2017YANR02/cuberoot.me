'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useQueryState } from 'nuqs';
import { createPortal } from 'react-dom';
import { User } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { tr } from '@/i18n/tr';
import { authActions, useAuthUser } from '@/lib/auth-store';
import './wca-self-lookup-button.css';

const WCA_ID_RE = /^\d{4}[A-Z]{4}\d{2}$/;

/** Build current path with `?self=1` so returning from sign-in / WCA linking auto-queries the user. */
export function buildSelfReturnPath(locationLike: { pathname: string; search: string; hash: string }): string {
  const params = new URLSearchParams(locationLike.search);
  params.set('self', '1');
  const qs = params.toString();
  return `${locationLike.pathname}${qs ? `?${qs}` : ''}${locationLike.hash}`;
}

export interface WcaSelfLookupButtonProps {
  currentWcaId?: string | null;
  onSelectSelf: (wcaId: string) => void;
  className?: string;
}

export default function WcaSelfLookupButton({
  currentWcaId,
  onSelectSelf,
  className,
}: WcaSelfLookupButtonProps) {
  const user = useAuthUser();
  const [promptOpen, setPromptOpen] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectSelf);
  onSelectRef.current = onSelectSelf;
  const [self, setSelf] = useQueryState('self');
  const consumedAutoSelfRef = useRef(false);

  const myWcaId = user?.wcaId && WCA_ID_RE.test(user.wcaId.trim().toUpperCase())
    ? user.wcaId.trim().toUpperCase()
    : '';
  const isSelected = Boolean(myWcaId && currentWcaId && currentWcaId.trim().toUpperCase() === myWcaId);
  const needsWcaLink = Boolean(user && !myWcaId);

  // Auto-apply `?self=1` once after returning from sign-in or WCA account linking.
  useEffect(() => {
    if (!myWcaId || consumedAutoSelfRef.current || typeof window === 'undefined') return;
    if (self !== '1') return;
    consumedAutoSelfRef.current = true;
    void setSelf(null);
    onSelectRef.current(myWcaId);
  }, [myWcaId, self, setSelf]);

  const backdrop = useModalDismiss(() => setPromptOpen(false));

  useEffect(() => {
    if (!promptOpen) return;
    const previous = document.activeElement;
    dialogRef.current?.querySelector<HTMLElement>('button,a[href]')?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [promptOpen]);

  const returnPath = typeof window !== 'undefined' ? buildSelfReturnPath(window.location) : '/';
  const accountHref = `/account?next=${encodeURIComponent(returnPath)}`;

  const handleClick = () => {
    if (myWcaId) {
      onSelectSelf(myWcaId);
      return;
    }
    setPromptOpen(true);
  };

  const startWcaOAuth = async () => {
    setLinkFailed(false);
    try {
      if (needsWcaLink) sessionStorage.setItem('wca_oauth_intent', 'link');
      await authActions.loginWithWca(returnPath);
      setPromptOpen(false);
    } catch {
      setLinkFailed(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`wca-self-lookup-btn${isSelected ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
        aria-pressed={myWcaId ? isSelected : undefined}
        onClick={handleClick}
      >
        <User size={15} aria-hidden="true" />
        <span>{tr({ zh: '看我自己', en: 'View myself' })}</span>
      </button>

      {promptOpen && typeof document !== 'undefined' && createPortal(
        <div className="wca-self-dialog-layer" {...backdrop}>
          <div
            ref={dialogRef}
            className="wca-self-dialog"
            data-site-surface="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') return;
              const items = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]');
              if (!items?.length) return;
              const first = items[0];
              const last = items[items.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <h2 id={titleId} className="wca-self-dialog-title">
              {tr({ zh: '看我自己', en: 'View myself' })}
            </h2>
            {linkFailed && <p role="alert">{tr({ zh: '无法打开 WCA 授权，请重试。', en: 'Could not open WCA authorization. Try again.' })}</p>}
            <p className="wca-self-dialog-body">
              {tr(needsWcaLink
                ? {
                    zh: '绑定你的 WCA ID 后，即可一键填入并查询自己的数据。',
                    en: 'Link your WCA ID to fill it in and look up your own data in one click.',
                  }
                : {
                    zh: '登录并绑定 WCA ID 后，即可一键填入并查询自己的数据。',
                    en: 'Sign in and link your WCA ID to fill it in and look up your own data in one click.',
                  })}
            </p>
            <div className="wca-self-dialog-actions">
              <button type="button" className="wca-self-dialog-secondary" onClick={() => setPromptOpen(false)}>
                {tr({ zh: '取消', en: 'Cancel' })}
              </button>
              <AppLink
                href={accountHref}
                prefetch={false}
                className="wca-self-dialog-secondary"
                onClick={() => setPromptOpen(false)}
              >
                {tr(needsWcaLink
                  ? { zh: '前往账号设置', en: 'Account settings' }
                  : { zh: '其他登录方式', en: 'Other sign-in' })}
              </AppLink>
              <button type="button" className="wca-self-dialog-primary" onClick={startWcaOAuth}>
                {tr(needsWcaLink
                  ? { zh: '绑定 WCA 账号', en: 'Link WCA account' }
                  : { zh: '用 WCA 登录', en: 'Sign in with WCA' })}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
