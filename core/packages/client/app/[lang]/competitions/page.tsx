'use client';

import { Suspense, useCallback, useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { usePathname } from 'next/navigation';
import AppLink from '@/components/AppLink';
import { WeeklyArenaLobbyCard } from '@/components/competitions/WeeklyArenaLobbyCard';
import { CompetitionListSkeleton, OnlineCompetitions } from '@/components/competitions/OnlineCompetitions';
import { useCompetitionRole } from '@/hooks/useCompetitionRole';
import { useT } from '@/hooks/useT';
import { hasAdminAccess, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { COMPETITION_HOST_PATH, COMPETITION_HOST_TITLE, COMPETITION_WORKSPACES, competitionWorkspaceHref, type CompetitionWorkspaceMode } from '@/lib/competition-links';
import { CompetitionHeader } from './_components/CompetitionHeader';
import { platformPathname } from '@/lib/platform-navigation';
import { MyCompetitions } from './_components/MyCompetitions';

export default function CompetitionCenter() {
  const t = useT();
  const pathname = platformPathname(usePathname() ?? '/competitions');
  const user = useAuthUser();
  const owner = useOwnerKey();
  const [registered, setRegistered] = useState<{ owner: string; ids: ReadonlySet<string> }>();
  const updateRegistered = useCallback((ids: ReadonlySet<string>) => setRegistered({ owner, ids }), [owner]);
  const admin = hasAdminAccess(user);
  const organizer = useCompetitionRole(admin ? null : 'organizer');
  const supervisor = useCompetitionRole('supervisor');
  const canHost = Boolean(user) && (admin || organizer.allowed);
  const applicant = useCompetitionRole(!canHost && organizer.ready ? 'applicant' : null);
  const links: CompetitionWorkspaceMode[] = [];
  if (admin) links.push('review');
  if (supervisor.allowed) links.push('supervise');
  if (applicant.allowed) links.push('apply');

  const hostAction = canHost ? (
    <AppLink href={COMPETITION_HOST_PATH} className="competition-primary" prefetch={false}>
      <LayoutDashboard size={16} aria-hidden />{t(COMPETITION_HOST_TITLE.zh, COMPETITION_HOST_TITLE.en)}
    </AppLink>
  ) : undefined;

  return <main className="competition-center competition-lobby">
    <CompetitionHeader title={t('线上比赛与线下合作赛', 'Online and in-person partner competitions')} actions={hostAction} />
    <WeeklyArenaLobbyCard />
    {links.length > 0 && <nav className="competition-workspace-links" aria-label={t('赛事工作台', 'Competition workspaces')}>
      {links.map(mode => {
        const target = competitionWorkspaceHref(mode);
        return <AppLink key={mode} href={target} prefetch={false} aria-current={pathname === target ? 'page' : undefined}>
          {t(COMPETITION_WORKSPACES[mode].title.zh, COMPETITION_WORKSPACES[mode].title.en)}
        </AppLink>;
      })}
    </nav>}
    {user && <MyCompetitions key={owner} onRegisteredChange={updateRegistered} />}
    <Suspense fallback={<CompetitionListSkeleton />}><OnlineCompetitions mode="browse" registeredIds={user && registered?.owner === owner ? registered.ids : undefined} /></Suspense>
  </main>;
}
