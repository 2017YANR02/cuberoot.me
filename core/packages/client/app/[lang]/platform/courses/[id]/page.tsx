import { platformPageMetadata } from '@/lib/platform-metadata';
import { renderPlatformSubpage } from '../../render-subpage';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, id } = await params;
  return platformPageMetadata(lang, ['courses', id]);
}

export default async function CoursePage({ params }: Props) {
  const { lang, id } = await params;
  return renderPlatformSubpage(lang, ['courses', id]);
}
