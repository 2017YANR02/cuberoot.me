import { platformPageMetadata } from '@/lib/platform-metadata';
import { renderPlatformSubpage } from '../../render-subpage';

// Keep the public application entry independent of the teacher profile renderer.
const segments = ['teachers', 'apply'];

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  return platformPageMetadata((await params).lang, segments);
}

export default function TeacherApplicationPage() {
  return renderPlatformSubpage(segments);
}
