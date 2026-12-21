'use client';

import { ChevronLeft, ChevronRight } from '@app-foundation/icons/lucide';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { schoolZoneLabel } from './OrgUi';
import { DateInput } from '@/components/DateInput';
import { useT } from '@/hooks/useT';
import { addDaysToKey, dayKeyIn } from '@/lib/calendar-format';

export function OrgScheduleDate({ date, timezone, onChange, children }: {
  children?: React.ReactNode;
  date: string;
  timezone: string;
  onChange: (date: string) => void;
}) {
  const t = useT();
  const zone = schoolZoneLabel(timezone, t);
  const previous = date ? addDaysToKey(date, -1) : '';
  const next = date ? addDaysToKey(date, 1) : '';
  const weekday = date && new Intl.DateTimeFormat(t('zh-CN', 'en-US'), {
    weekday: 'short', timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

  return <div className="org-list-toolbar org-schedule-toolbar">
    <div className="org-schedule-scope">
      <h2>{date || children ? t('课表', 'Schedule') : t('全部课次', 'All lessons')}</h2>
      <button type="button" className="btn-secondary" onClick={() => onChange(date ? '' : dayKeyIn(timezone, Date.now()))}>
        {date ? (children ? t('全部日期', 'All dates') : t('全部课次', 'All lessons')) : t('今天', 'Today')}
      </button>
    </div>
    {children}
    <div className="org-schedule-date">
      {date && <button type="button" className="org-schedule-step" disabled={!isValidIsoDate(previous)} aria-label={t('前一天', 'Previous day')}
        onClick={() => onChange(previous)}><ChevronLeft size={17} aria-hidden /></button>}
      <DateInput size="compact" value={date} onChange={onChange} clearable={false}
        displayValue={`${date} ${weekday}`} placeholder={t('按日期查看', 'Choose date')}
        title={t(`按机构时区查看课次（${zone}）`, `View lessons in school time (${zone})`)} />
      {date && <button type="button" className="org-schedule-step" disabled={!isValidIsoDate(next)} aria-label={t('后一天', 'Next day')}
        onClick={() => onChange(next)}><ChevronRight size={17} aria-hidden /></button>}
    </div>
  </div>;
}
