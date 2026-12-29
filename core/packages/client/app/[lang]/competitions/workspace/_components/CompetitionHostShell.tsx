'use client';

import { competitionLoginHref, useCompetitionPath } from '@/components/competitions/useCompetitionPath';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { CalendarDays, LayoutDashboard, ListChecks, Plus, ShieldCheck, Video } from '@app-foundation/icons/lucide';
import { NavigationShell } from '@app-foundation/navigation-ui';
import '@app-foundation/navigation-ui/navigation.css';
import AppLink from '@/components/AppLink';
import HeaderToggles from '@/components/HeaderToggles';
import PageBackLink from '@/components/PageBackLink';
import { PlatformState } from '@/components/platform/PlatformState';
import { CompetitionHostAccessContext, useCompetitionRole } from '@/hooks/useCompetitionRole';
import { useT } from '@/hooks/useT';
import { useLiveUrlSuffix } from '@/hooks/useLiveUrlSuffix';
import { hasAdminAccess, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { WEEKLY_TEST_SECTION, COMPETITIONS_PATH, COMPETITION_ACTIVITIES_PATH, COMPETITION_ACTIVITIES_TITLE, COMPETITION_HOST_PATH, COMPETITION_HOST_TITLE, COMPETITION_WORKSPACES, competitionWorkspaceHref, matchCompetitionHostRoute } from '@/lib/competition-links';

export function CompetitionHostShell({ children }: { children: ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const prefix = useCompetitionPath(pathname.startsWith('/zh/'));
  const urlSuffix = useLiveUrlSuffix();
  const user = useAuthUser();
  const owner = useOwnerKey();
  const admin = hasAdminAccess(user);
  const path = pathname.replace(/^\/(?:en|zh)(?=\/|$)/, '');
  const route = matchCompetitionHostRoute(path.slice(COMPETITION_HOST_PATH.length).split('/').filter(Boolean));
  const active = route?.mode;
  // Layouts persist across pages. Never carry a previous host check into the local test.
  const weeklyTest = active === WEEKLY_TEST_SECTION;
  const supervisor = useCompetitionRole(admin || weeklyTest ? null : 'supervisor');
  const organizer = useCompetitionRole(admin ? null : 'organizer', weeklyTest ? WEEKLY_TEST_SECTION : '');
  const canHost = Boolean(user) && (admin || organizer.allowed);
  const canSupervise = Boolean(user) && (admin || supervisor.allowed);
  const judging = active === 'supervise';
  const adminOnly = active === 'review' || active === 'activities';
  const ready = adminOnly || (judging ? supervisor.ready : organizer.ready);
  const allowed = judging ? canSupervise : adminOnly ? admin : canHost;
  const superviseHref = competitionWorkspaceHref('supervise');
  const workspaceReturn = canHost ? COMPETITION_HOST_PATH : canSupervise ? superviseHref : COMPETITIONS_PATH;
  let fallback = workspaceReturn;
  if ((active === 'overview' && allowed) || (judging && !route?.id && !canHost)) fallback = COMPETITIONS_PATH;
  if (allowed && route?.id) {
    if (active === 'activities') fallback = COMPETITION_ACTIVITIES_PATH;
    else if (judging) fallback = superviseHref;
    else if (active === 'manage') fallback = competitionWorkspaceHref('manage');
  }
  const supervise = COMPETITION_WORKSPACES.supervise.title;
  const review = COMPETITION_WORKSPACES.review.title;
  const supervisionItem = { id: 'supervise', href: superviseHref, label: t(supervise.zh, supervise.en), icon: <Video size={19} /> };
  const items = [
    { id: 'overview', href: COMPETITION_HOST_PATH, label: t('概览', 'Overview'), icon: <LayoutDashboard size={19} /> },
    { id: 'manage', href: competitionWorkspaceHref('manage'), label: t(COMPETITION_WORKSPACES.manage.title.zh, COMPETITION_WORKSPACES.manage.title.en), icon: <ListChecks size={19} /> },
    { id: 'create', href: competitionWorkspaceHref('create'), label: t(COMPETITION_WORKSPACES.create.title.zh, COMPETITION_WORKSPACES.create.title.en), icon: <Plus size={19} /> },
    ...(canSupervise ? [supervisionItem] : []),
    ...(admin ? [
      { id: 'review', href: competitionWorkspaceHref('review'), label: t(review.zh, review.en), icon: <ShieldCheck size={19} /> },
      { id: 'activities', href: COMPETITION_ACTIVITIES_PATH, label: t(COMPETITION_ACTIVITIES_TITLE.zh, COMPETITION_ACTIVITIES_TITLE.en), icon: <CalendarDays size={19} /> },
    ] : []),
  ];

  const navigationItems = canHost ? items : canSupervise ? [supervisionItem] : [];
  const returnTo = pathname + (urlSuffix.match(/[?#].*$/)?.[0] ?? '');
  let body: ReactNode;
  if (!user) {
    body = <PlatformState kind="permission" permissionHref={competitionLoginHref(prefix, returnTo)} />;
  } else if (!ready) {
    body = <PlatformState kind="loading" />;
  } else if (!adminOnly && (judging ? supervisor.failed : organizer.failed)) {
    body = <PlatformState kind="error" message={t('暂时无法读取工作台权限。', 'Could not load workspace access.')}
      onRetry={judging ? supervisor.retry : organizer.retry} />;
  } else if (allowed) {
    body = <CompetitionHostAccessContext key={owner} value={canHost ? 'host' : 'supervisor'}>{children}</CompetitionHostAccessContext>;
    if (weeklyTest) return body;
  } else if (judging || adminOnly) {
    const reason = judging ? t('当前账号没有监督比赛的权限。', 'This account cannot supervise competitions.')
      : active === 'review' ? t('只有网站管理员可以审核赛事。', 'Competition review requires a site administrator.')
        : t('只有网站管理员可以管理活动。', 'Event management requires a site administrator.');
    const returnLabel = canHost ? t('返回办赛概览', 'Back to workspace overview')
      : canSupervise ? t('返回监督场次', 'Back to supervision sessions')
        : t('返回线上比赛', 'Back to online competitions');
    body = <PlatformState kind="permission" message={reason}
      permissionHref={workspaceReturn} permissionLabel={returnLabel} />;
  } else {
    body = <PlatformState kind="permission"
      message={t('通过主办资格审核后可使用办赛工作台。', 'The competition workspace is available to approved organizers.')}
      permissionHref={competitionWorkspaceHref('apply')}
      permissionLabel={t('查看主办资格申请', 'View organizer application')} />;
  }

  return <NavigationShell className="competition-host" mainClassName="competition-host-main competition-center" contentAs="main"
    showNavigation={navigationItems.length > 0} items={navigationItems.map(item => ({ ...item, active: item.id === active }))}
    labels={{
      navigation: t('办赛工作台导航', 'Competition workspace navigation'),
      show: t('展开侧栏', 'Expand sidebar'), hide: t('收起侧栏', 'Collapse sidebar'),
      openMobile: t('打开导航', 'Open navigation'), closeMobile: t('关闭导航', 'Close navigation'),
    }}
    renderLink={props => <AppLink {...props} prefetch={false} />}
    togglePlacement="sidebar"
    header={mobileToggle => <header className="competition-host-header">
      <div>{mobileToggle}<PageBackLink fallback={fallback} acceptEntry={href => href.split(/[?#]/)[0].replace(/^\/(?:en|zh)(?=\/|$)/, '') === fallback} /><strong>{t(COMPETITION_HOST_TITLE.zh, COMPETITION_HOST_TITLE.en)}</strong></div>
      <HeaderToggles />
    </header>}>
    {body}
  </NavigationShell>;
}
