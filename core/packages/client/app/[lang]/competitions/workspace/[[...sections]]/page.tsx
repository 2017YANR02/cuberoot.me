import { Suspense } from 'react';
import { WeeklyArena } from '@/components/competitions/WeeklyArena';
import { notFound } from 'next/navigation';
import { CompetitionTestCreateButton } from '@/components/competitions/CompetitionTestActions';
import { OnlineCompetitions } from '@/components/competitions/OnlineCompetitions';
import { PlatformRouteView } from '@/components/platform/PlatformRouteView';
import { WEEKLY_TEST_SECTION, COMPETITION_ACTIVITIES_PATH, COMPETITION_HOST_TITLE, COMPETITION_WORKSPACES, matchCompetitionHostRoute } from '@/lib/competition-links';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { metadataFromEntry } from '@/lib/page-meta';
import { CompetitionHostCreateButton, CompetitionHostOverview } from '../_components/CompetitionHostOverview';

type RouteParams = { params: Promise<{ lang: string; sections?: string[] }> };
const overview = { zh: '概览', en: 'Overview' } as const;

function activityRoute(id?: string) {
  const route = matchPlatformRoute(id ? ['admin', 'events', id] : ['admin', 'events']);
  if (!route) notFound();
  return route;
}

export function generateStaticParams() {
  return [[], [WEEKLY_TEST_SECTION], ['manage'], ['create'], ['supervise'], ['review'], ['activities'], ['activities', 'new']].map(sections => ({ sections }));
}

export async function generateMetadata({ params }: RouteParams) {
  const { lang, sections = [] } = await params;
  const match = matchCompetitionHostRoute(sections);
  if (!match) notFound();
  const workspace = match.mode === 'activities' ? activityRoute(match.id).definition
    : match.mode === 'overview' || match.mode === WEEKLY_TEST_SECTION ? { title: COMPETITION_HOST_TITLE } : COMPETITION_WORKSPACES[match.mode];
  const title = match.id && 'detailTitle' in workspace ? workspace.detailTitle : workspace.title;
  return { ...metadataFromEntry({ title }, lang), robots: { index: false, follow: false } };
}

export default async function CompetitionHostPage({ params, searchParams }: RouteParams & {
  searchParams?: Promise<{ tab?: string | string[] }>;
}) {
  const { lang, sections = [] } = await params;
  const match = matchCompetitionHostRoute(sections);
  if (!match) notFound();
  if (match.mode === WEEKLY_TEST_SECTION) return <Suspense><WeeklyArena testMode /></Suspense>;
  if (match.mode === 'activities') return <PlatformRouteView {...activityRoute(match.id)} activityManagementHref={COMPETITION_ACTIVITIES_PATH} />;
  const locale = lang === 'zh' ? 'zh' : 'en';
  if (match.mode === 'overview') return <>
    <header className="competition-host-page-heading">
      <h1>{overview[locale]}</h1>
      <div className="competition-host-heading-actions"><CompetitionTestCreateButton /><CompetitionHostCreateButton /></div>
    </header>
    <CompetitionHostOverview />
  </>;
  const initialReview = match.mode === 'review' && (await searchParams)?.tab === 'organizers' ? 'organizers' : 'events';
  return <>
    {!match.id && <header className="competition-host-page-heading"><h1>{COMPETITION_WORKSPACES[match.mode].title[locale]}</h1></header>}
    <OnlineCompetitions key={initialReview} mode={match.mode} id={match.id} initialReview={initialReview} />
  </>;
}
