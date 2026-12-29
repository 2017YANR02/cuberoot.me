import type { Metadata } from 'next';
import { FORMULA_RECOGNITION_IDS, RECOGNITION_TRAINING_SETS } from '@cuberoot/shared/timer/training-set-metadata';
import { metadataFromEntry } from '@/lib/page-meta';

const caseCounts: Record<typeof FORMULA_RECOGNITION_IDS[number], number> = {
  pll: 21, oll: 57, coll: 40, ell: 25, zbll: 472, '1lll': 3397,
  cll: 40, eg1: 40, eg2: 40, f2l: 41, zbls: 305, ollcp: 342, cmll: 42, pbl: 967,
};

export async function generateMetadata({ params }: {
  params: Promise<{ lang: string; algSetId: string }>;
}): Promise<Metadata> {
  const { lang, algSetId } = await params;
  const id = FORMULA_RECOGNITION_IDS.find(key => key === algSetId);
  if (!id) return {};
  const title = RECOGNITION_TRAINING_SETS[id];
  const name = id === 'pbl' ? 'SQ1 PBL' : id.toUpperCase();
  return metadataFromEntry(
    {
      title: {
        zh: `${title.zh}训练`,
        en: `${name} Recognition Trainer`,
      },
      description: {
        zh: `练习识别 ${caseCounts[id]} 个 ${name} 情况，无需还原。每个情况单独统计反应时间。`,
        en: `Practise recognising all ${caseCounts[id]} ${name} cases without solving them. Track your reaction time for each case.`,
      },
    },
    lang,
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
