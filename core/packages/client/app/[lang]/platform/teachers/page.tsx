import { TeacherDirectory } from '@/components/teacher-directory/TeacherDirectory';
import { platformPageMetadata } from '@/lib/platform-metadata';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  return platformPageMetadata((await params).lang, ['teachers']);
}

export default function TeachersPage() {
  return <TeacherDirectory platform />;
}
