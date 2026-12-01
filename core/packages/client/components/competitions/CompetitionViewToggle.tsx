'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { CalendarDays, Earth, LayoutGrid, List } from 'lucide-react';
import { tr } from '@/i18n/tr';
import { COMPETITION_VIEWS, type CompetitionView } from '@/lib/competition-calendar';

const VIEWS = {
  calendar: { Icon: CalendarDays, label: { zh: '日历', en: 'Calendar' } },
  card: { Icon: LayoutGrid, label: { zh: '卡片', en: 'Cards' } },
  list: { Icon: List, label: { zh: '列表', en: 'List' } },
  globe: { Icon: Earth, label: { zh: '地球', en: 'Globe' } },
};

export function CompetitionViewToggle({ view, onViewChange }: {
  view: CompetitionView;
  onViewChange: (view: CompetitionView) => void;
}) {
  return (
    <LiquidGlassChips
      ariaLabel={tr({ zh: '视图切换', en: 'View toggle' })}
      items={COMPETITION_VIEWS.map(value => {
        const { Icon, label } = VIEWS[value];
        return { value, label: <Icon size={16} strokeWidth={1.75} />, iconOnly: true, title: tr(label) };
      })}
      value={view}
      onChange={onViewChange}
    />
  );
}
