'use client';

import { useMemo } from 'react';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { platformPuzzleGroups } from '@/lib/platform-skill-puzzles';

export default function CoursePuzzlePicker({ puzzle, puzzles, onPuzzle }: {
  puzzle: string;
  puzzles: ReadonlySet<string>;
  onPuzzle: (value: string) => void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const groups = useMemo(() => [
    { id: 'all', label: '', items: [{ id: '', label: t('全部项目', 'All puzzles') }] },
    ...platformPuzzleGroups(isZh, puzzles),
  ], [isZh, puzzles, t]);
  return <PuzzlePicker
    isZh={isZh} selectedEvent={puzzle}
    groups={groups}
    discovery={{ searchLabel: t('搜索项目', 'Search puzzles'), clearLabel: t('清除搜索', 'Clear search'),
      emptyLabel: t('没有匹配项目', 'No matching puzzles'), resultsLabel: '' }}
    placeholderLabel={t('全部项目', 'All puzzles')} triggerVariant="pill" showTriggerLabel showArrow onSelect={onPuzzle}
  />;
}
