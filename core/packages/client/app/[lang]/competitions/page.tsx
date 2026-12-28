'use client';

import { competitionLoginHref, useCompetitionPath } from '@/components/competitions/useCompetitionPath';
import MoreToggle from '@/components/MoreToggle';
import { Suspense } from 'react';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { CircleUserRound, LayoutDashboard } from '@app-foundation/icons/lucide';
import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { usePathname } from 'next/navigation';
import AppLink from '@/components/AppLink';
import { WeeklyArenaLobbyCard } from '@/components/competitions/WeeklyArenaLobbyCard';
import { CompetitionListSkeleton, OnlineCompetitions, type CompetitionLobbyRecommendation } from '@/components/competitions/OnlineCompetitions';
import { useCompetitionRole } from '@/hooks/useCompetitionRole';
import { useT } from '@/hooks/useT';
import { hasAdminAccess, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { COMPETITION_HOST_PATH, COMPETITION_HOST_TITLE, COMPETITION_WORKSPACES, competitionWorkspaceHref } from '@/lib/competition-links';
import { CompetitionHeader } from './_components/CompetitionHeader';
import { FeaturedCompetition, MY_COMPETITIONS_PANEL_ID, MyCompetitions, useMyCompetitions } from './_components/MyCompetitions';

export default function CompetitionCenter() {
  const owner = useOwnerKey();
  return <Suspense fallback={<CompetitionListSkeleton standalone />}><CompetitionLobby key={owner} /></Suspense>;
}

function CompetitionLobby() {
  const t = useT();
  const currentPath = usePathname() ?? '/competitions';
  const prefix = useCompetitionPath(currentPath.startsWith('/zh/'));
  const user = useAuthUser();
  const entries = useMyCompetitions(!!user);
  const [personalOpen, setPersonalOpen] = useQueryState('mine', parseAsBoolean.withDefault(false));
  const admin = hasAdminAccess(user);
  const organizer = useCompetitionRole(admin ? null : 'organizer');
  const canHost = Boolean(user) && (admin || organizer.allowed);
  const supervisor = useCompetitionRole(canHost ? null : 'supervisor');
  const workspaceHref = canHost ? COMPETITION_HOST_PATH : supervisor.allowed ? competitionWorkspaceHref('supervise') : null;
  const applicant = useCompetitionRole(!canHost && organizer.ready && !organizer.failed ? 'applicant' : null);

  const failedRoles = [organizer, supervisor, applicant].filter(role => role.failed);
  const actions = <>
    {user ? <MoreToggle type="button" className="competition-secondary competition-lobby-personal"
      aria-controls={MY_COMPETITIONS_PANEL_ID} expanded={personalOpen} onClick={() => { void setPersonalOpen(!personalOpen); }}>
      <CircleUserRound size={16} aria-hidden="true" />{t('我的比赛', 'My competitions')}
    </MoreToggle> : <AppLink href={competitionLoginHref(prefix, currentPath)} prefetch={false} className="competition-secondary competition-lobby-personal">
      {t('登录', 'Sign in')}
    </AppLink>}
  </>;
  const workspaceActions = (workspaceHref || applicant.allowed) ? <>
    {workspaceHref && <AppLink href={workspaceHref} className="competition-primary" prefetch={false}>
      <LayoutDashboard size={16} aria-hidden="true" />{t(COMPETITION_HOST_TITLE.zh, COMPETITION_HOST_TITLE.en)}
    </AppLink>}
    {applicant.allowed && <nav className="competition-workspace-links" aria-label={t('赛事工作台', 'Competition workspaces')}>
      <AppLink href={competitionWorkspaceHref('apply')} prefetch={false}>
        {t(COMPETITION_WORKSPACES.apply.title.zh, COMPETITION_WORKSPACES.apply.title.en)}
      </AppLink>
    </nav>}
  </> : undefined;

  function renderLobbyLead(recommendation: CompetitionLobbyRecommendation | null | undefined) {
    return <>
      {!!failedRoles.length && <div className="competition-toolbar" role="alert">
        {t('暂时无法读取部分办赛权限。', 'Some workspace roles could not be loaded.')}
        <button type="button" className="competition-secondary" onClick={() => failedRoles.forEach(role => role.retry())}>{t('重试', 'Retry')}</button>
      </div>}
      <div className="competition-lobby-lead">
        <FeaturedCompetition state={entries} recommendation={recommendation} loadingEntries={!!user && !entries.loaded && !entries.loadFailed} />
        <WeeklyArenaLobbyCard />
      </div>
      {user && <MyCompetitions state={entries} expanded={personalOpen} />}
    </>;
  }

  const title = SITE_DIRECTORY_TEXTS.onlineCompetitions;
  return <main className="competition-center competition-lobby">
    <CompetitionHeader title={t(title.zh, title.en)} actions={actions} workspaceActions={workspaceActions} lobby />
    <Suspense fallback={<>{renderLobbyLead(undefined)}<CompetitionListSkeleton standalone /></>}>
      <OnlineCompetitions mode="browse" registeredIds={entries.registeredIds} renderLobbyLead={renderLobbyLead} />
    </Suspense>
  </main>;
}
