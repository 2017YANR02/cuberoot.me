'use client';

import MoreToggle from '@/components/MoreToggle';
import { useState } from 'react';
import { formatOffset, localZone, timeKey, wallPartsIn, zoneOffsetMinutes } from '@cuberoot/shared/tz';
import { schoolZoneLabel } from '../../_components/OrgUi';
import { DateInput } from '@/components/DateInput';
import { useT } from '@/hooks/useT';
import { durationUntil, lessonStarts, schoolTime } from '@/lib/teaching/lesson-time';

export interface LessonTime { day: string; time: string; minutes: number; occurrence?: number }

export function resolveLesson(value: LessonTime, zone: string) {
  const choices = lessonStarts(value.day, value.time, zone);
  const start = choices.length === 1 ? choices[0] : choices[value.occurrence ?? -1];
  const end = start && Number.isInteger(value.minutes) && value.minutes > 0 && value.minutes <= 1440
    ? new Date(start.getTime() + value.minutes * 60000) : undefined;
  return { choices, start, end };
}

const lengths = [30, 45, 60, 90, 120];

export default function LessonTimeFields({ value, zone, change }: {
  value: LessonTime; zone: string; change: (value: LessonTime) => void;
}) {
  const t = useT();
  const { day, time, minutes } = value;
  const { choices, start, end } = resolveLesson(value, zone);
  const [custom, setCustom] = useState(false);
  const local = localZone();
  const endTime = end ? timeKey(wallPartsIn(zone, end)) : '';
  const setDateTime = (day: string, time: string) => change({ day, time, minutes });
  const deviceStart = start && schoolTime(start.toISOString(), local);
  const deviceEnd = end && schoolTime(end.toISOString(), local);
  const localEnd = deviceStart && deviceEnd?.startsWith(deviceStart.slice(0, 10)) ? deviceEnd.slice(11) : deviceEnd;
  const fullEnd = end ? schoolTime(end.toISOString(), zone) : '';
  const customLength = custom || !lengths.includes(minutes);
  return <div className="org-field-wide lesson-times">
    <div className="lesson-time-fields">
      <div className="lesson-day">
        <span>{t('上课日期', 'Date')}</span>
        <DateInput clearable={false} value={day} onChange={date => setDateTime(date, time)}
          title={t('上课日期', 'Lesson date')} />
      </div>
      <label>{t('开始时间', 'Start time')}
        <input className="org-form-control" type="time" required name="startTime"
          value={time} onChange={e => setDateTime(day, e.target.value)} />
      </label>
      <label>{t('时长', 'Length')}
        <select className="org-form-control" name="duration" value={customLength ? 'custom' : minutes}
          onChange={e => {
            const other = e.target.value === 'custom';
            setCustom(other);
            if (!other) change({ ...value, minutes: Number(e.target.value) });
          }}>
          {lengths.map(amount => <option key={amount} value={amount}>{t(amount + ' 分钟', amount + ' min')}</option>)}
          <option value="custom">{t('自定义', 'Custom')}</option>
        </select>
      </label>
    </div>
    {customLength && <div className="lesson-line">
      <span>{t('自定义时长', 'Custom length')}</span>
      <input className="org-form-control" type="number" value={minutes || ''} min={1} max={1440} required
        aria-label={t('自定义时长（分钟）', 'Custom length in minutes')} onChange={e => change({ ...value, minutes: Number(e.target.value) })} />
      <span>{t('分钟', 'min')}</span>
    </div>}
    {!!time && !!day && !choices.length && <p role="alert">{t('这个时间在机构所在时区不存在，请换个时间。', 'This local time does not exist. Choose another time.')}</p>}
    {choices.length > 1 && <div className="lesson-line">
      {t('当天时钟回拨，请选一次', 'Clocks go back. Choose which time')}
      {choices.map((at, index) => <button key={index} type="button" className="btn-secondary"
        aria-pressed={start?.getTime() === at.getTime()} onClick={() => change({ ...value, occurrence: index })}>
        {formatOffset(zoneOffsetMinutes(zone, at))}
      </button>)}
    </div>}
    {start && <details className="lesson-end">
      <MoreToggle as="summary">{end ? t('预计下课 ', 'Ends at ') + (fullEnd.startsWith(day) ? endTime : fullEnd) : t('设置下课时间', 'Set end time')}</MoreToggle>
      <label>{t('下课时间', 'End time')}
        <input type="time" className="org-form-control" value={endTime} onChange={e => {
          setCustom(false);
          change({ ...value, minutes: durationUntil(start, e.target.value, zone) });
        }} />
      </label>
    </details>}
    {local !== zone && <p className="org-help lesson-zone"><span>{t('机构时间', 'School time')} {schoolZoneLabel(zone, t)}</span>
      {deviceStart && deviceEnd && <span>{t('本机时间', 'Your time')} {deviceStart} – {localEnd}</span>}
    </p>}
  </div>;
}
