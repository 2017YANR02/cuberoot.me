import { platformPageMetadata, teacherProfileJsonLd } from '@/lib/platform-metadata';
import { TeacherProfileUpdates } from '@/components/teacher-directory/TeacherProfileUpdates';
import { TeacherDirectory, ClassicTeacherProfile } from '@/components/teacher-directory/TeacherDirectory';
import { TeacherProfilePage } from '@/components/teacher-directory/TeacherProfilePage';
import JsonLd from '@/components/JsonLd';
import { getTeacherProfile, getTeacherProfileResources } from '@/lib/teacher-profile-data';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { renderPlatformSubpage } from '../../render-subpage';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, id } = await params;
  return platformPageMetadata(lang, ['teachers', id]);
}

export default async function TeacherPage({ params }: Props) {
  const { lang, id } = await params;
  // Canonical teacher endpoints take precedence over a profile ID.
  const segments = ['teachers', id];
  if (matchPlatformRoute(segments)?.definition.id !== 'teacher-detail') return renderPlatformSubpage(segments);
  const profile = await getTeacherProfile(id);
  if (profile?.kind === 'organization') return <TeacherDirectory platform teacherId={id} />;
  if (!profile) return <><TeacherProfileUpdates id={id} /><TeacherProfilePage profile={null} /></>;
  const { courses, scripts } = await getTeacherProfileResources(profile.id);
  return <>
    <JsonLd data={teacherProfileJsonLd(profile, lang)} />
    <TeacherProfileUpdates id={id} updatedAt={profile.updatedAt} />
    {profile.profileLayout?.displayMode === 'classic'
      ? <ClassicTeacherProfile entry={profile} courses={courses} scripts={scripts} />
      : <TeacherProfilePage profile={profile} courses={courses} scripts={scripts} />}
  </>;
}
