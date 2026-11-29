'use client';

import { AlertTriangle, Inbox, LockKeyhole } from '@app-foundation/icons/lucide';
import { Spinner } from '@/components/Spinner/Spinner';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';

type StateKind = 'loading' | 'empty' | 'error' | 'permission';

export function PlatformState({
  kind,
  title,
  message,
  onRetry,
  permissionHref = '/account',
  permissionLabel,
  compact,
}: {
  kind: StateKind;
  title?: string;
  message?: string;
  onRetry?: () => void;
  permissionHref?: string;
  permissionLabel?: string;
  compact?: boolean;
}) {
  const t = useT();
  if (compact && kind === 'permission') {
    return <div className="competition-offstage-permission" role="status">
      <p>{message ?? t('请登录后继续。', 'Sign in to continue.')}</p>
      <AppLink href={permissionHref} className="competition-primary" prefetch={false}>{permissionLabel ?? t('前往登录', 'Sign in')}</AppLink>
    </div>;
  }
  if (kind === 'permission' && !message) {
    return (
      <div className="platform-state platform-state-permission platform-sign-in-state" role="status">
        <AppLink href={permissionHref} className="platform-button platform-sign-in-button" prefetch={false}>{t('请先登录', 'Please sign in')}</AppLink>
      </div>
    );
  }
  const content = {
    loading: {
      Icon: Spinner,
      title: t('正在加载', 'Loading'),
      detail: message,
    },
    empty: {
      Icon: Inbox,
      title: t('暂无内容', 'Nothing here yet'),
      detail: message,
    },
    error: {
      Icon: AlertTriangle,
      title: t('服务暂不可用', 'Service unavailable'),
      detail: message ?? t('请稍后重试。', 'Try again later.'),
    },
    permission: {
      Icon: LockKeyhole,
      title: t('需要权限', 'Permission required'),
      detail: message ?? t('请登录具备相应角色的账号后继续。', 'Sign in with an account that has the required role to continue.'),
    },
  }[kind];
  const { Icon } = content;

  return (
    <div className={`platform-state platform-state-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon aria-hidden />
      <div>
        <strong>{title ?? content.title}</strong>
        {content.detail ? <p>{content.detail}</p> : null}
        <div className="platform-state-actions">
          {kind === 'error' && onRetry ? (
            <button type="button" className="platform-button" onClick={onRetry}>{t('重试', 'Retry')}</button>
          ) : null}
          {kind === 'permission' ? (
            <AppLink href={permissionHref} className="platform-button" prefetch={false}>{permissionLabel ?? t('前往登录', 'Go to sign in')}</AppLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
