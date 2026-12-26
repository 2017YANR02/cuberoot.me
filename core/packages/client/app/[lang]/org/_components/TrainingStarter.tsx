'use client';

import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import type { TrainingEvidenceSource } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';

type Starter = {
  id: string;
  source: TrainingEvidenceSource;
  title: string;
  instructions: string;
};

export function useTrainingStarter() {
  const t = useT();
  const starters: Starter[] = [
    { id: 'preset-timer', source: 'timer', title: t('计时练习', 'Timed practice'),
      instructions: t('打开计时器，记录每次还原的成绩。', 'Use the timer and record each solve.') },
    { id: 'preset-predict', source: 'predict', title: t(SITE_DIRECTORY_TEXTS.predict.zh, SITE_DIRECTORY_TEXTS.predict.en),
      instructions: t('完成预判练习，再试一次做错的题。', 'Finish the lookahead exercises and retry any you missed.') },
    { id: 'preset-alg', source: 'alg-trainer', title: t('公式练习', 'Algorithm practice'),
      instructions: t('选一个需要巩固的公式，练习到能顺畅完成。', 'Pick one algorithm and practise until you can execute it smoothly.') },
  ];
  return starters;
}
