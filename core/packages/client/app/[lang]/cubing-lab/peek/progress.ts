'use client';

import { useT } from '@/hooks/useT';
import { practiceStore } from '../practiceStore';
import { validConfusions, type Confusion } from './positions';

export const useMisses = practiceStore<Confusion[]>('peek', [], validConfusions);

export default function PeekProgress({ fallback }: { fallback: string }) {
  const t = useT();
  const { data, saved } = useMisses();
  const n = data.length;
  if (n && !saved) return t('易混 PLL 仅本页保留，刷新后可能丢失。',
    'Your pairs are only in this tab. Reloading may lose them.');
  return n ? t(`已保留 ${n} 组易混 PLL，可在页末换角度复练。`,
    `Retry ${n === 1 ? 'your saved pair' : `your ${n} saved pairs`} from new angles at the bottom of the page.`) : fallback;
}
