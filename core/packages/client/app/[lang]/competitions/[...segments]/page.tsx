import { notFound, redirect } from 'next/navigation';
import { OnlineCompetitions } from '@/components/competitions/OnlineCompetitions';
import { CompetitionPublicHeader } from '@/components/competitions/CompetitionPublicDetail';
import { COMPETITIONS_PATH, COMPETITION_WORKSPACES, competitionWorkspaceHref, isCompetitionTestSlug, matchCompetitionRoute } from '@/lib/competition-links';
import { apiUrl, SITE_READER_HEADERS } from '@/lib/api-base';
import { metadataFromEntry, pageMetadata } from '@/lib/page-meta';
import { CompetitionHeader } from '../_components/CompetitionHeader';

type RouteParams = { params: Promise<{ lang: string; segments: string[] }> };
const publicMetadata = pageMetadata('competitions/[...segments]');

export async function generateMetadata({ params }: RouteParams) {
  const { lang, segments } = await params;
  const match = matchCompetitionRoute(segments);
  if (!match) notFound();
  if (match.mode === 'browse') {
    const metadata = await publicMetadata({ params });
    const key = match.id;
    // Shared test links use the reserved slug. Verify UUID aliases anonymously before indexing.
    const isUuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key);
    const listed = !isUuid || await fetch(apiUrl(`/v1/platform/competitions/${key}`), { headers: SITE_READER_HEADERS, method: 'HEAD', signal: AbortSignal.timeout(3000) })
      .then(response => response.ok, () => false);
    return isCompetitionTestSlug(key) || !listed ? { ...metadata, robots: { index: false, follow: false } } : metadata;
  }
  const workspace = COMPETITION_WORKSPACES[match.mode];
  const title = match.id && 'detailTitle' in workspace ? workspace.detailTitle : workspace.title;
  return { ...metadataFromEntry({ title }, lang), robots: { index: false, follow: false } };
}

export default async function CompetitionPage({ params, searchParams }: RouteParams & {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang, segments } = await params;
  const match = matchCompetitionRoute(segments);
  if (!match) notFound();
  if (match.mode === 'supervise' || match.mode === 'review') {
    const query = new URLSearchParams();
    for (const [key, values] of Object.entries(await searchParams ?? {})) {
      for (const value of Array.isArray(values) ? values : [values]) {
        if (value !== undefined) query.append(key, value);
      }
    }
    if (segments[1] === 'organizer-applications') query.set('tab', 'organizers');
    const prefix = lang === 'zh' ? '/zh' : '/en';
    redirect(`${prefix}${competitionWorkspaceHref(match.mode, match.id)}${query.size ? `?${query}` : ''}`);
  }
  const title = match.mode === 'apply' ? COMPETITION_WORKSPACES.apply.title[lang === 'zh' ? 'zh' : 'en'] : undefined;
  return <main className={match.mode === 'browse' ? 'competition-center competition-public-page' : 'competition-center'}>
    {match.mode === 'browse' ? <CompetitionPublicHeader /> : <CompetitionHeader fallback={COMPETITIONS_PATH} title={title} />}
    <OnlineCompetitions mode={match.mode} id={match.id} />
  </main>;
}
