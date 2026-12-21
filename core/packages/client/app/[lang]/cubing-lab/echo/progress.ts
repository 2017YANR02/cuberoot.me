'use client';

import oll from '@cuberoot/shared/data/oll.json';
import { useT } from '@/hooks/useT';
import { phrase } from '@/lib/echo-phrase';
import { practiceStore } from '../practiceStore';
import { defaultGaps, previousSheets, validSheet, type Practice, type Sheet } from './phrase';

const sample = phrase(oll['OLL 27'].alg)!;
export const initial: Sheet = { ...sample, gaps: defaultGaps(sample.moves.length), hidden: [] };
export const useSheet = practiceStore<Practice>('echo', initial, validSheet);

export default function EchoProgress({ fallback }: { fallback: string }) {
  const t = useT();
  const { data, saved } = useSheet();
  if (data === initial) return fallback;
  if (!saved) return t('可以继续练上次的公式。仅本页保留，刷新后可能丢失。',
    'Resume your algorithm in this tab. Reloading may lose your progress.');
  const n = previousSheets(data).length + 1;
  const count = `${data.hidden.length} / ${data.cuts.length}`;
  return n > 1
    ? t(`上次藏了 ${count} 段。继续练，或看图抽练最近 ${n} 条。`, `Resume with ${count} chunks hidden, or review your last ${n} algorithms.`)
    : t(`继续练上次的公式，已藏 ${count} 段。`, `Resume your algorithm with ${count} chunks hidden.`);
}
