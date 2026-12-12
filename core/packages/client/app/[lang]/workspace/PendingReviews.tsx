'use client';

import type { ComponentType } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Gift,
  Inbox,
  ListChecks,
  MessageSquare,
  Music,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserRoundPlus,
} from '@app-foundation/icons/lucide';
import { useResource, type StaffActor } from '@app-foundation/workspace-ui';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { competitionWorkspaceHref } from '@/lib/competition-links';
import { isWorkspaceSuperAdmin } from './WorkspaceIdentity';
import { usePendingReviews } from './usePendingReviews';

type IconComp = ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;

interface ReviewQueueItem {
  id: string;
  href: string;
  Icon: IconComp;
  title: string;
  description: string;
  count?: number | null;
}

export default function PendingReviews({ actor }: { actor: StaffActor }) {
  const t = useT();
  const isAdmin = actor.kind === 'admin';
  const canApproveMembers = isWorkspaceSuperAdmin(actor);
  const { counts, loading, unavailable, reload } = usePendingReviews(isAdmin);
  const overview = useResource<{ pendingRequests: number }>('hub-overview');

  if (!isAdmin) {
    return <p className="staff-muted">{t('需要管理员权限', 'Administrator access required')}</p>;
  }

  const onboardingCount = canApproveMembers ? (overview.data?.pendingRequests ?? null) : null;
  const totalParts = [counts.total, onboardingCount].filter((value): value is number => value !== null);
  const totalPending = totalParts.length > 0 ? totalParts.reduce((sum, value) => sum + value, 0) : null;

  const forumDescription = counts.forum && counts.forum > 0
    ? [
      counts.forumThreadsAndPosts ? t(`${counts.forumThreadsAndPosts} 条待审`, `${counts.forumThreadsAndPosts} to review`) : null,
      counts.forumReports ? t(`${counts.forumReports} 条举报`, `${counts.forumReports} reports`) : null,
    ].filter(Boolean).join(' · ')
    : t('审核社区主题、回帖与举报', 'Review threads, replies, and reports');

  const trackedQueues: ReviewQueueItem[] = [
    ...(isAdmin ? [
      {
        id: 'forum',
        href: '/forum/review',
        Icon: ShieldCheck,
        title: t('论坛审核', 'Forum moderation'),
        description: forumDescription,
        count: counts.forum,
      },
      {
        id: 'feedback',
        href: '/feedback/admin',
        Icon: MessageSquare,
        title: t('反馈处理', 'Feedback'),
        description: t('跟进用户反馈与问题工单', 'Follow up on user reports and suggestions'),
        count: counts.feedback,
      },
      {
        id: 'submissions',
        href: '/account?view=submissions',
        Icon: Inbox,
        title: t('公式投稿', 'Algorithm submissions'),
        description: t('查看并采纳用户提交的新公式', 'Review community-submitted algorithms'),
        count: counts.submissions,
      },
      {
        id: 'sponsors',
        href: '/support',
        Icon: Gift,
        title: t('赞助认领', 'Sponsorship claims'),
        description: t('审核用户提交的赞助认领申请', 'Review user-submitted sponsorship claims'),
        count: counts.sponsorClaims,
      },
    ] : []),
    ...(canApproveMembers ? [{
      id: 'members',
      href: '/admin/team?section=members',
      Icon: UserRoundPlus,
      title: t('员工入职审批', 'Employee access requests'),
      description: t('审批团队成员的工作台权限申请', 'Approve workspace access requests'),
      count: onboardingCount,
    }] : []),
  ];

  const additionalQueues: ReviewQueueItem[] = isAdmin ? [
    {
      id: 'music',
      href: '/music/manage',
      Icon: Music,
      title: t('音乐审核与管理', 'Music review'),
      description: t('审核与维护站点背景音乐', 'Approve and manage site background tracks'),
    },
    {
      id: 'quiz',
      href: '/quiz/manage',
      Icon: ListChecks,
      title: t('社区题管理', 'Community questions'),
      description: t('维护社区题库与审核用户出题', 'Review user-submitted quiz questions'),
    },
    {
      id: 'competitions',
      href: competitionWorkspaceHref('review'),
      Icon: Trophy,
      title: t('线上赛事审核', 'Online competition review'),
      description: t('审核线上赛事成绩与参赛提交', 'Review online competition submissions'),
    },
    {
      id: 'enterprise',
      href: '/org#enterprise-admin',
      Icon: BadgeCheck,
      title: t('企业认证审核', 'Enterprise verification'),
      description: t('审核机构资质与收款设置', 'Verify organizations and payout settings'),
    },
  ] : [];

  const isRefreshing = loading || (canApproveMembers && overview.loading);

  const renderQueue = ({ id, href, Icon, title, description, count }: ReviewQueueItem) => {
    const hasPending = typeof count === 'number' && count > 0;
    return (
      <AppLink
        key={id}
        href={href}
        prefetch={false}
        className="workspace-review-row"
        data-has-pending={hasPending || undefined}
      >
        <Icon className="workspace-review-icon" size={18} aria-hidden />
        <span className="workspace-review-copy">
          <span className="workspace-review-title">
            <strong>{title}</strong>
            {hasPending && (
              <span className="workspace-review-badge">
                {t(`${count} 项`, `${count}`)}
              </span>
            )}
          </span>
          <small>{description}</small>
        </span>
        <ArrowUpRight className="workspace-review-arrow" size={15} aria-hidden />
      </AppLink>
    );
  };

  return (
    <div className="workspace-reviews">
      <div className="workspace-reviews-bar">
        <p className="workspace-reviews-status" role="status" data-has-pending={totalPending !== null && totalPending > 0 || undefined}>
          <span className="workspace-reviews-dot" aria-hidden="true" />
          <span>
            {totalPending !== null
              ? (totalPending > 0
                ? t(`当前共有 ${totalPending} 项待审核或待处理`, `${totalPending} items waiting for review`)
                : t('当前暂无待审核项', 'All review queues are clear'))
              : isRefreshing
                ? t('正在读取待办计数…', 'Checking pending queues…')
                : t('待办计数暂不可用，仍可直接进入各队列处理', 'Counts unavailable; all queues remain accessible')}
          </span>
        </p>
        <button
          type="button"
          className="workspace-reviews-refresh"
          disabled={isRefreshing}
          onClick={() => {
            if (isAdmin) reload();
            if (canApproveMembers) overview.reload();
          }}
        >
          <RefreshCw size={14} aria-hidden />
          <span>{t('刷新', 'Refresh')}</span>
        </button>
      </div>

      {unavailable && !isRefreshing && (
        <p className="staff-muted workspace-reviews-note" role="status">
          {t('部分计数加载失败，可点击刷新重试。', 'Some counts could not be loaded. Refresh to retry.')}
        </p>
      )}

      <section className="workspace-reviews-section" aria-labelledby="workspace-reviews-tracked">
        <h2 id="workspace-reviews-tracked">{t('实时待办队列', 'Active review queues')}</h2>
        <div className="workspace-reviews-grid">
          {trackedQueues.map(renderQueue)}
        </div>
      </section>

      {additionalQueues.length > 0 && (
        <section className="workspace-reviews-section" aria-labelledby="workspace-reviews-more">
          <h2 id="workspace-reviews-more">{t('其他审核入口', 'More review queues')}</h2>
          <div className="workspace-reviews-grid">
            {additionalQueues.map(renderQueue)}
          </div>
        </section>
      )}
    </div>
  );
}
