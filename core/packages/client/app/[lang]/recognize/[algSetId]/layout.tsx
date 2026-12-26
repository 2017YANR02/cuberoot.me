import type { Metadata } from 'next';
import { metadataFromEntry } from '@/lib/page-meta';

// Dynamic recognition sets derive metadata from the set id so every
// prerendered trainer gets a specific title and description.
const SETS: Record<string, { zh: string; en: string; caseCount: number }> = {
  pll: { zh: 'PLL', en: 'PLL', caseCount: 21 },
  oll: { zh: 'OLL', en: 'OLL', caseCount: 57 },
  coll: { zh: 'COLL', en: 'COLL', caseCount: 40 },
  ell: { zh: 'ELL', en: 'ELL', caseCount: 25 },
  zbll: { zh: 'ZBLL', en: 'ZBLL', caseCount: 472 },
  '1lll': { zh: '1LLL', en: '1LLL', caseCount: 3397 },
};

export async function generateMetadata({ params }: {
  params: Promise<{ lang: string; algSetId: string }>;
}): Promise<Metadata> {
  const { lang, algSetId } = await params;
  const set = SETS[algSetId];
  if (!set) return {};
  return metadataFromEntry(
    {
      title: {
        zh: `${set.zh} 识别训练`,
        en: `${set.en} Recognition Trainer`,
      },
      description: {
        zh: `练习识别 ${set.caseCount} 个 ${set.zh} 情况，无需还原。每个情况单独统计反应时间。`,
        en: `Practise recognising all ${set.caseCount} ${set.en} cases without solving them. Track your reaction time for each case.`,
      },
    },
    lang,
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
