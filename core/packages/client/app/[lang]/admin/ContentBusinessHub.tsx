'use client';

import { useEffect, useState, type ComponentType } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  BellRing,
  BookOpen,
  Clapperboard,
  Compass,
  Gift,
  GraduationCap,
  Grid3X3,
  History,
  Images,
  Inbox,
  Layers,
  Library,
  ListChecks,
  MessageSquare,
  Music,
  Pin,
  Presentation,
  Radio,
  ScanSearch,
  ShieldCheck,
  ShoppingBag,
  Trophy,
} from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { fetchAdminUnreadSubmissions } from '@/lib/alg_api';
import { fetchAdminDashboard } from '@/lib/admin-dashboard-api';
import { COMPETITION_HOST_TITLE, competitionWorkspaceHref } from '@/lib/competition-links';
import { COMPETITION_ADMIN_DESTINATIONS } from './sections';

type IconComp = ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;
type Bilingual = readonly [string, string];

interface SubAction {
  href: string;
  Icon: IconComp;
  title: Bilingual;
}

interface PrimaryDestination {
  href: string;
  Icon: IconComp;
  title: Bilingual;
  description: Bilingual;
  pendingKey?: 'forum' | 'feedback' | 'submissions';
  subActions?: readonly SubAction[];
}

interface ShortcutDestination {
  href: string;
  Icon: IconComp;
  title: Bilingual;
}

const COMMUNITY_DESTINATIONS: readonly PrimaryDestination[] = [
  {
    href: '/forum/review',
    Icon: ShieldCheck,
    title: ['论坛审核', 'Forum moderation'],
    description: ['审核社区主题、回帖与举报', 'Review threads, replies, and reports'],
    pendingKey: 'forum',
  },
  {
    href: '/feedback/admin',
    Icon: MessageSquare,
    title: ['反馈处理', 'Feedback'],
    description: ['跟进用户反馈与问题工单', 'Follow up on user reports and suggestions'],
    pendingKey: 'feedback',
  },
  {
    href: '/account?view=submissions',
    Icon: Inbox,
    title: ['公式投稿', 'Algorithm submissions'],
    description: ['查看并采纳用户提交的新公式', 'Review community-submitted algorithms'],
    pendingKey: 'submissions',
  },
  {
    href: '/music/manage',
    Icon: Music,
    title: ['音乐审核与管理', 'Music review and management'],
    description: ['审核与维护站点背景音乐', 'Approve and manage site background tracks'],
  },
  {
    href: '/quiz/manage',
    Icon: ListChecks,
    title: ['社区题管理', 'Community questions'],
    description: ['维护社区题库与审核用户出题', 'Curate community quiz questions and submissions'],
  },
];

const COMMERCE_DESTINATIONS: readonly PrimaryDestination[] = [
  {
    href: '/platform/admin',
    Icon: ShoppingBag,
    title: ['平台管理', 'Platform admin'],
    description: ['管理课程订单、结算与商品配置', 'Manage course orders, payouts, and products'],
    subActions: [
      { href: '/platform/admin/invites', Icon: Gift, title: ['课程兑换码', 'Redemption codes'] },
    ],
  },
  {
    href: '/org#enterprise-admin',
    Icon: BadgeCheck,
    title: ['企业认证与收款设置', 'Enterprise verification & payouts'],
    description: ['审核机构资质与配置收款账户', 'Verify organizations and configure payout settings'],
  },
  {
    href: competitionWorkspaceHref('manage'),
    Icon: Trophy,
    title: [COMPETITION_HOST_TITLE.zh, COMPETITION_HOST_TITLE.en],
    description: ['管理线上赛事、审核申请与现场监督', 'Manage online competitions, reviews, and supervision'],
    subActions: COMPETITION_ADMIN_DESTINATIONS,
  },
];

const FRONTEND_EDIT_SHORTCUTS: readonly ShortcutDestination[] = [
  { href: '/alg', Icon: Library, title: ['公式库', 'Algorithm library'] },
  { href: '/recon', Icon: Clapperboard, title: ['精选复盘', 'Featured reconstructions'] },
  { href: '/courses', Icon: Presentation, title: ['录播课脚本', 'Course scripts'] },
  { href: '/teachers', Icon: GraduationCap, title: ['教师资料', 'Teacher profiles'] },
  { href: '/teachers/scripts', Icon: Radio, title: ['直播话术', 'Livestream scripts'] },
  { href: '/gallery', Icon: Images, title: ['图库', 'Gallery'] },
  { href: '/wiki', Icon: BookOpen, title: ['词条词典', 'Wiki glossary'] },
  { href: '/site', Icon: Compass, title: ['网站导航', 'Site directory'] },
  { href: '/regulation/post', Icon: Pin, title: ['公告首页置顶', 'Featured announcements'] },
  { href: '/sim', Icon: Layers, title: ['模拟器遮罩', 'Simulator masks'] },
  { href: '/scramble/pattern/search', Icon: Grid3X3, title: ['图案示例', 'Pattern examples'] },
  { href: '/ruimin-yan', Icon: Images, title: ['创作者作品', 'Creator gallery'] },
];

const UTILITY_SHORTCUTS: readonly ShortcutDestination[] = [
  { href: '/wca/result-watch', Icon: History, title: ['成绩变更', 'Result changes'] },
  { href: '/recon/ground-truth', Icon: ScanSearch, title: ['复盘回归样本', 'Reconstruction samples'] },
  { href: '/account', Icon: BellRing, title: ['页面通知与公式校验', 'Page notices & alg check'] },
];

export const CONTENT_BUSINESS_HREFS = Array.from(new Set([
  ...COMMUNITY_DESTINATIONS.flatMap(item => [item.href, ...(item.subActions?.map(sub => sub.href) ?? [])]),
  ...COMMERCE_DESTINATIONS.flatMap(item => [item.href, ...(item.subActions?.map(sub => sub.href) ?? [])]),
  ...FRONTEND_EDIT_SHORTCUTS.map(item => item.href),
  ...UTILITY_SHORTCUTS.map(item => item.href),
]));

interface PendingCounts {
  forum: number | null;
  feedback: number | null;
  submissions: number | null;
}

export default function ContentBusinessHub() {
  const t = useT();
  const [counts, setCounts] = useState<PendingCounts>({ forum: null, feedback: null, submissions: null });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void Promise.allSettled([
      fetchAdminDashboard(7, controller.signal),
      fetchAdminUnreadSubmissions(),
    ]).then(([dashboardResult, unreadResult]) => {
      if (!active) return;
      const pending = dashboardResult.status === 'fulfilled' ? dashboardResult.value.pending : null;
      setCounts({
        forum: pending ? pending.threads + pending.posts + pending.reports : null,
        feedback: pending ? pending.feedback : null,
        submissions: unreadResult.status === 'fulfilled' ? unreadResult.value : null,
      });
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const loadedCounts = [counts.forum, counts.feedback, counts.submissions].filter((value): value is number => value !== null);
  const totalPending = loadedCounts.length > 0 ? loadedCounts.reduce((sum, value) => sum + value, 0) : null;
  const shortcutCount = FRONTEND_EDIT_SHORTCUTS.length + UTILITY_SHORTCUTS.length;

  const renderCard = (item: PrimaryDestination) => {
    const { href, Icon, title, description, pendingKey, subActions } = item;
    const pendingValue = pendingKey ? counts[pendingKey] : null;
    const hasPending = pendingValue !== null && pendingValue > 0;
    const badge = hasPending ? (
      <span className="admin-hub__badge" aria-label={t(`${pendingValue} 项待处理`, `${pendingValue} pending`)}>
        {t(`${pendingValue} 待处理`, `${pendingValue} pending`)}
      </span>
    ) : null;

    const mainContent = (
      <>
        <Icon className="admin-hub__card-icon" size={18} aria-hidden />
        <span className="admin-hub__card-body">
          <span className="admin-hub__card-top">
            <strong>{t(title[0], title[1])}</strong>
            {badge}
          </span>
          <small>{t(description[0], description[1])}</small>
        </span>
        <ArrowUpRight className="admin-hub__arrow" size={15} aria-hidden />
      </>
    );

    if (subActions && subActions.length > 0) {
      return (
        <div key={href} className="admin-hub__card admin-hub__card--composite" data-has-pending={hasPending || undefined}>
          <AppLink href={href} prefetch={false} className="admin-hub__card-main">
            {mainContent}
          </AppLink>
          <div className="admin-hub__card-actions">
            {subActions.map(sub => (
              <AppLink key={sub.href} href={sub.href} prefetch={false} className="admin-hub__sub-link">
                <sub.Icon size={14} aria-hidden />
                <span>{t(sub.title[0], sub.title[1])}</span>
              </AppLink>
            ))}
          </div>
        </div>
      );
    }

    return (
      <AppLink key={href} href={href} prefetch={false} className="admin-hub__card" data-has-pending={hasPending || undefined}>
        {mainContent}
      </AppLink>
    );
  };

  return (
    <div className="admin-hub__workspace">
      {totalPending !== null && (
        <p className="admin-hub__summary" role="status" data-has-pending={totalPending > 0 || undefined}>
          <span className="admin-hub__summary-dot" aria-hidden="true" />
          <span>
            {totalPending > 0
              ? t(`当前共有 ${totalPending} 项待审核或待处理`, `${totalPending} items waiting for review`)
              : t('当前暂无待审核项', 'All review queues are clear')}
          </span>
        </p>
      )}

      <section className="admin-hub__section" aria-labelledby="admin-group-community">
        <div className="admin-hub__section-head">
          <h2 id="admin-group-community">{t('内容与社区', 'Content & community')}</h2>
          <p>{t('日常审核队列与社区内容维护', 'Daily moderation queues and community curation')}</p>
        </div>
        <div className="admin-hub__grid">
          {COMMUNITY_DESTINATIONS.map(renderCard)}
        </div>
      </section>

      <section className="admin-hub__section" aria-labelledby="admin-group-commerce">
        <div className="admin-hub__section-head">
          <h2 id="admin-group-commerce">{t('课程与商业', 'Courses & commerce')}</h2>
          <p>{t('订单结算、机构认证与线上赛事', 'Orders, payouts, verification, and online competitions')}</p>
        </div>
        <div className="admin-hub__grid">
          {COMMERCE_DESTINATIONS.map(renderCard)}
        </div>
      </section>

      <details className="admin-hub__shortcuts">
        <MoreToggle as="summary" className="admin-hub__shortcuts-summary">
          {t(`前台快捷编辑与工具 ${shortcutCount}`, `In-page editing & tools ${shortcutCount}`)}
        </MoreToggle>
        <div className="admin-hub__shortcuts-body">
          <div className="admin-hub__shortcut-group">
            <h3>{t('前台就地编辑', 'Edit directly on public pages')}</h3>
            <div className="admin-hub__chips">
              {FRONTEND_EDIT_SHORTCUTS.map(({ href, Icon, title }) => (
                <AppLink key={href} href={href} prefetch={false} className="admin-hub__chip">
                  <Icon size={15} aria-hidden />
                  <span>{t(title[0], title[1])}</span>
                  <ArrowUpRight className="admin-hub__chip-arrow" size={13} aria-hidden />
                </AppLink>
              ))}
            </div>
          </div>
          <div className="admin-hub__shortcut-group">
            <h3>{t('数据与校验工具', 'Data & verification tools')}</h3>
            <div className="admin-hub__chips">
              {UTILITY_SHORTCUTS.map(({ href, Icon, title }) => (
                <AppLink key={href} href={href} prefetch={false} className="admin-hub__chip">
                  <Icon size={15} aria-hidden />
                  <span>{t(title[0], title[1])}</span>
                  <ArrowUpRight className="admin-hub__chip-arrow" size={13} aria-hidden />
                </AppLink>
              ))}
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
