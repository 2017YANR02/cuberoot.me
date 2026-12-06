import { notFound } from 'next/navigation';
import { PlatformRouteView } from '@/components/platform/PlatformRouteView';
import { platformPageMetadata, teacherProfileJsonLd } from '@/lib/platform-metadata';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { TeacherProfileUpdates } from '@/components/teacher-directory/TeacherProfileUpdates';
import { TeacherDirectory, ClassicTeacherProfile } from '@/components/teacher-directory/TeacherDirectory';
import { TeacherProfilePage } from '@/components/teacher-directory/TeacherProfilePage';
import JsonLd from '@/components/JsonLd';
import { getTeacherProfile, getTeacherProfileResources } from '@/lib/teacher-profile-data';

// Public details are generated on demand and cached; builds never enumerate remote records.
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: {
  params: Promise<{ lang: string; segments: string[] }>;
}) {
  const { lang, segments } = await params;
  if (segments[0] === 'shop') notFound();
  return platformPageMetadata(lang, segments);
}

export default async function PlatformSubpage({ params }: {
  params: Promise<{ lang?: string; segments: string[] }>;
}) {
  const { lang = 'en', segments } = await params;
  if (segments[0] === 'shop') notFound();
  const match = matchPlatformRoute(segments);
  if (!match) notFound();
  // Mount inside the native Platform layout on both SSR and hydration.
  if (match.definition.id === 'teachers') return <TeacherDirectory platform />;
  if (match.definition.id === 'teacher-detail') {
    const profile = await getTeacherProfile(match.params.id);
    if (profile?.kind === 'organization') return <TeacherDirectory platform teacherId={match.params.id} />;
    if (!profile) return <><TeacherProfileUpdates id={match.params.id} /><TeacherProfilePage profile={null} /></>;
    const { courses, scripts } = await getTeacherProfileResources(profile.id);
    return <>
      <JsonLd data={teacherProfileJsonLd(profile, lang)} />
      <TeacherProfileUpdates id={match.params.id} updatedAt={profile.updatedAt} />
      {profile.profileLayout?.displayMode === 'classic'
        ? <ClassicTeacherProfile entry={profile} courses={courses} scripts={scripts} />
        : <TeacherProfilePage profile={profile} courses={courses} scripts={scripts} />}
    </>;
  }
  return <PlatformRouteView definition={match.definition} params={match.params} />;
}
