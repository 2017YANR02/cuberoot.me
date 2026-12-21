'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { AlertTriangle, ArrowRight, BookOpen, Bookmark, Inbox, LockKeyhole, Map, Newspaper, NotebookPen, Search, ShoppingBag } from '@app-foundation/icons/lucide';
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
  action,
  icon,
}: {
  kind: StateKind;
  title?: string;
  message?: string;
  onRetry?: () => void;
  permissionHref?: string;
  permissionLabel?: string;
  compact?: boolean;
  action?: { href: string; label: string };
  icon?: typeof Inbox;
}) {
  const t = useT();
  if (kind === 'loading' && !compact && !title && !message && !action && !onRetry) {
    return <div className="platform-state-loading"><ClientLoadStatus label={t('正在加载', 'Loading')} /></div>;
  }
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
      Icon: icon ?? Inbox,
      title: t('暂无内容', 'Nothing here yet'),
      detail: message,
    },
    error: {
      Icon: AlertTriangle,
      title: t('服务暂不可用', 'Service unavailable'),
      detail: message === 'Could not restore your session.'
        ? t('登录状态暂时无法恢复，请重试。', 'Could not restore your session. Please retry.')
        : !message || /^(?:TypeError: )?(?:Failed to fetch|Load failed|NetworkError|Network request failed)/i.test(message)
          ? t('暂时无法加载，请检查网络后重试。', 'Check your connection and try again.')
          : message,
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
          {action && <AppLink className="platform-button" href={action.href} prefetch={false}>{action.label}<ArrowRight size={16} aria-hidden /></AppLink>}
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

export function PlatformEmptyView({ id, filtered = false }: { id: string; filtered?: boolean }) {
  const t = useT();
  if (filtered) return <PlatformState kind="empty" icon={Search} title={t('没有匹配的内容', 'No matches')}
    message={t('试试其他关键词或调整筛选条件。', 'Try another keyword or change your filters.')} />;
  const courses = { href: '/platform/courses', label: t('浏览课程', 'Browse courses') };
  switch (id) {
    case 'courses':
    case 'paths':
      return <PlatformState kind="empty" icon={id === 'paths' ? Map : BookOpen}
        title={id === 'paths' ? t('暂无学习路径', 'No learning paths yet') : t('暂无课程', 'No courses yet')}
        message={t('可以先跟着层先法教程，分步完成三阶复原。', 'Try solving a 3×3 with the step-by-step beginner tutorial.')}
        action={{ href: '/tutorial/lbl', label: t('开始入门教程', 'Start the tutorial') }} />;
    case 'search':
      return <PlatformState kind="empty" icon={Search} title={t('输入关键词查找学习内容', 'Enter a keyword to search')} action={courses} />;
    case 'news':
      return <PlatformState kind="empty" icon={Newspaper} title={t('暂无资讯', 'No news yet')}
        action={{ href: '/platform/events', label: t('浏览活动', 'Browse events') }} />;
    case 'account-notes':
      return <PlatformState kind="empty" icon={NotebookPen} title={t('还没有笔记', 'No notes yet')}
        message={t('在课堂中记下要点，就能从这里回到对应的课时。', 'Take notes in class to jump back to the lesson from here.')}
        action={{ href: '/platform/account/courses', label: t('我的课程', 'My courses') }} />;
    case 'account-favorites':
      return <PlatformState kind="empty" icon={Bookmark} title={t('还没有收藏', 'No favorites yet')}
        message={t('在课程或活动详情中选择收藏，方便下次查找。', 'Save courses or events from their detail pages to find them here.')} action={courses} />;
    case 'orders':
      return <PlatformState kind="empty" icon={ShoppingBag} title={t('还没有订单', 'No orders yet')} action={courses} />;
    case 'instructor-courses':
      return <PlatformState kind="empty" icon={BookOpen} title={t('还未创建课程', 'No courses created yet')} />;
    default:
      return <PlatformState kind="empty" />;
  }
}
