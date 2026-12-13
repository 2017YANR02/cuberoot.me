import { notFound } from 'next/navigation';
import { platformPageMetadata } from '@/lib/platform-metadata';
import { renderPlatformSubpage } from '../render-subpage';

// Course and teacher details have separate dynamic routes for their uncached reads.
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
  return renderPlatformSubpage(lang, segments);
}
