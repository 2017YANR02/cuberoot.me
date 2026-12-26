import type { Metadata } from 'next';
import { metadataFromEntry } from '@/lib/page-meta';
import en from '@/i18n/en.json';
import zh from '@/i18n/zh.json';

export async function generateMetadata({ params }: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return metadataFromEntry(
    {
      title: { zh: zh.recon.addAlternative, en: en.recon.addAlternative },
      description: { zh: '为这个打乱添加你自己的解法。', en: 'Add your own solution to this scramble.' },
    },
    lang,
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
