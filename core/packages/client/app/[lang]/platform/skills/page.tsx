import { PlatformSkills } from '@/components/platform/PlatformSkills';
import { platformPageMetadata } from '@/lib/platform-metadata';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  return platformPageMetadata((await params).lang, ['skills']);
}

export default function SkillsPage() {
  return <PlatformSkills />;
}
