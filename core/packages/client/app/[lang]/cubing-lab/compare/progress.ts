'use client';

import { useT } from '@/hooks/useT';
import { practiceStore } from '../practiceStore';
import { validMatch, type Match } from './match';

export const useMatch = practiceStore<Match | null>('match', null, validMatch);

export default function MatchProgress({ fallback }: { fallback: string }) {
  const t = useT();
  const { data, saved } = useMatch();
  if (!data) return fallback;
  if (!saved) return t('对照记录仅本页保留，刷新后可能丢失。',
    'Comparison saved in this tab only. Reloading may lose your results.');
  const count = data.results.length, total = data.scrambles.length * 2;
  if (count === total) return data.previous
    ? t('两轮都已完成，查看复测结果。', 'Both sessions complete. Review the retest.')
    : t('本轮已完成，查看结果或换题复测。', 'Session complete. View results or try fresh scrambles.');
  if (data.pending !== undefined) return t('上一把已停表，回来确认用时。', 'A stopped time is waiting for confirmation.');
  if (data.makeups) return t(`继续补测，已录入 ${count % 2} / 2 把。`, `Continue the extra pair. ${count % 2} / 2 solves recorded.`);
  return data.previous
    ? t(`继续复测，已录入 ${count} / ${total} 把。`, `Continue your retest. ${count} / ${total} solves recorded.`)
    : t(`继续对照，已录入 ${count} / ${total} 把。`, `Continue comparing. ${count} / ${total} solves recorded.`);
}
