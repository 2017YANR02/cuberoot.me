'use client';

import { Suspense, useState } from 'react';
import { CircleUserRound, LayoutDashboard } from '@app-foundation/icons/lucide';
import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { usePathname } from 'next/navigation';
import AppLink from '@/components/AppLink';
import { WeeklyArenaLobbyCard } from '@/components/competitions/WeeklyArenaLobbyCard';
import { CompetitionListSkeleton, OnlineCompetitions, type CompetitionLobbyRecommendation } from '@/components/competitions/OnlineCompetitions';
import { useCompetitionRole } from '@/hooks/useCompetitionRole';
import { useT } from '@/hooks/useT';
import { hasAdminAccess, nextQuery, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { COMPETITION_HOST_PATH, COMPETITION_HOST_TITLE, COMPETITION_WORKSPACES, competitionWorkspaceHref, type CompetitionWorkspaceMode } from '@/lib/competition-links';
import { platformPathname } from '@/lib/platform-navigation';
import { CompetitionHeader } from './_components/CompetitionHeader';
import { FeaturedCompetition, MY_COMPETITIONS_PANEL_ID, MyCompetitions, useMyCompetitions } from './_components/MyCompetitions';

export default function CompetitionCenter() {
  const owner = useOwnerKey();
  return <CompetitionLobby key={owner} />;
}

function CompetitionLobby() {
  const t = useT();
  const currentPath = usePathname() ?? '/competitions';
  const pathname = platformPathname(currentPath);
  const user = useAuthUser();
  const entries = useMyCompetitions(!!user);
  const [personalOpen, setPersonalOpen] = useState(false);
  const admin = hasAdminAccess(user);
  const organizer = useCompetitionRole(admin ? null : 'organizer');
  const supervisor = useCompetitionRole('supervisor');
  const canHost = Boolean(user) && (admin || organizer.allowed);
  const applicant = useCompetitionRole(!canHost && organizer.ready ? 'applicant' : null);
  const links: CompetitionWorkspaceMode[] = [];
  if (admin) links.push('review');
  if (supervisor.allowed) links.push('supervise');
  if (applicant.allowed) links.push('apply');

  const actions = <>
    {user ? <button type="button" className="competition-secondary competition-lobby-personal"
      aria-controls={MY_COMPETITIONS_PANEL_ID} aria-expanded={personalOpen} onClick={() => setPersonalOpen(open => !open)}>
      <CircleUserRound size={16} aria-hidden="true" />{t('我的比赛', 'My competitions')}
    </button> : <AppLink href={`/account${nextQuery(currentPath)}`} prefetch={false} className="competition-secondary competition-lobby-personal">
      {t('登录', 'Sign in')}
    </AppLink>}
  </>;
  const workspaceActions = (canHost || links.length > 0) ? <>
    {canHost && <AppLink href={COMPETITION_HOST_PATH} className="competition-primary" prefetch={false}>
      <LayoutDashboard size={16} aria-hidden="true" />{t(COMPETITION_HOST_TITLE.zh, COMPETITION_HOST_TITLE.en)}
    </AppLink>}
    {links.length > 0 && <nav className="competition-workspace-links" aria-label={t('赛事工作台', 'Competition workspaces')}>
      {links.map(mode => {
        const target = competitionWorkspaceHref(mode);
        return <AppLink key={mode} href={target} prefetch={false} aria-current={pathname === target ? 'page' : undefined}>
          {t(COMPETITION_WORKSPACES[mode].title.zh, COMPETITION_WORKSPACES[mode].title.en)}
        </AppLink>;
      })}
    </nav>}
  </> : undefined;

  function renderLobbyLead(recommendation: CompetitionLobbyRecommendation | null | undefined) {
    return <>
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
