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
      title: { zh: zh.recon.editAlternative, en: en.recon.editAlternative },
      description: { zh: '修改你提交的另解。', en: 'Edit the alternative solution you submitted.' },
    },
    lang,
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
