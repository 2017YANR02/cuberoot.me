import IframePage from '@/components/IframePage';
import { PAGE_META } from '@/lib/page-meta';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <IframePage
    trainingGroup="legacy:alg-trainers"
    src="/tools/alg_trainers/"
    title={PAGE_META['alg-trainers'].title[lang === 'zh' ? 'zh' : 'en']}
    syncDocumentTitle={false}
  />;
}
