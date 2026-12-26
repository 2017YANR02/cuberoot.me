import type { RefObject } from 'react';
import { ChevronLeft, ChevronRight } from '@app-foundation/icons/lucide';
import type { GridHandle } from '@/components/calendar/CalendarGrid';
import { tr } from '@/i18n/tr';

export default function CalendarNavigation({ gridRef, title }: {
  gridRef: RefObject<GridHandle | null>;
  title: string;
}) {
  return (
    <div className="cal-navigation">
      <div className="cal-navigation-buttons">
        <button type="button" className="cal-btn" onClick={() => gridRef.current?.today()}>
          {tr({ zh: '今天', en: 'Today' })}
        </button>
        <button type="button" className="cal-icon-btn" onClick={() => gridRef.current?.prev()} aria-label={tr({ zh: '上一页', en: 'Previous' })}>
          <ChevronLeft size={18} aria-hidden />
        </button>
        <button type="button" className="cal-icon-btn" onClick={() => gridRef.current?.next()} aria-label={tr({ zh: '下一页', en: 'Next' })}>
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>
      <span className="cal-range-title">{title}</span>
    </div>
  );
}
