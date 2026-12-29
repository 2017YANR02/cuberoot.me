'use client';

import MoreToggle from '@/components/MoreToggle';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { parseAsBoolean, parseAsString, useQueryState } from 'nuqs';
import FullCalendar from '@fullcalendar/react';
import type { EventApi } from '@fullcalendar/core';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import luxonPlugin from '@fullcalendar/luxon3';
import zhCn from '@fullcalendar/core/locales/zh-cn';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { ArrowRight, ChevronLeft, ChevronRight, Copy, X } from '@app-foundation/icons/lucide';
import { dateKey, dayDelta, isValidZone, parseDateTime, timeKey, wallPartsIn } from '@cuberoot/shared/tz';
import { DateInput } from '@/components/DateInput';
import { ListSelect, type ListSelectItem } from '@/components/ListSelect';
import { useCopy } from '@/hooks/useCopy';
import { tr, useLang } from '@/i18n/tr';
import { zoneLabel } from '@/lib/tz-zones';
import CopyFallback from './CopyFallback';
import { MAX_RANGES, mergeRanges, readRangeState, resolveRange, shiftDate, wallAt, weekMinute, weekOf, writeRanges, type AvailabilityRange } from '../_lib/availability';

const BEIJING = 'Asia/Shanghai';
const PLUGINS = [timeGridPlugin, interactionPlugin, luxonPlugin];
const CLOCK = { hour: '2-digit', minute: '2-digit', hour12: false } as const;

function AvailabilityBlock({ time, label, deleting, onEdit, onDelete }: {
  time: string; label: string; deleting: boolean; onEdit: () => void; onDelete: () => void;
}) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const cancelHold = () => { if (hold.current !== null) clearTimeout(hold.current); hold.current = null; };
  useEffect(() => cancelHold, []);

  return <div className="tz-availability-block" onContextMenu={(event) => event.preventDefault()}>
    <button type="button" className="tz-availability-body"
      aria-label={tr({ zh: `${label}，长按删除`, en: `${label}, hold to delete` })}
      onPointerDown={(event) => {
        cancelHold();
        if (!event.isPrimary || event.button !== 0 || deleting) return;
        origin.current = { x: event.clientX, y: event.clientY };
        hold.current = setTimeout(() => { hold.current = null; onEdit(); }, 550);
      }}
      onPointerMove={(event) => { if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 6) cancelHold(); }}
      onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold} onBlur={cancelHold}
      onClick={(event) => { if (event.detail === 0) onEdit(); }}>
      {time}
    </button>
    {deleting && <button type="button" className="tz-availability-delete"
      aria-label={tr({ zh: `删除时段 ${label}`, en: `Delete range ${label}` })}
      onMouseDown={(event) => event.stopPropagation()} onTouchStart={(event) => event.stopPropagation()}
      onClick={(event) => { event.stopPropagation(); onDelete(); }}><X size={14} aria-hidden="true" /></button>}
  </div>;
}

/** Local availability is a weekly pattern; changing the week recalculates its UTC instants. */
function AvailabilityPlanner({ today, zoneItems }: { today: string; zoneItems: ListSelectItem[] }) {
  const isZh = useLang() === 'zh';
  const [sourceRaw, setSource] = useQueryState('from', parseAsString.withDefault('Europe/Berlin'));
  const [weekRaw, setWeek] = useQueryState('week', parseAsString.withDefault(''));
  const [rangesRaw, setRanges] = useQueryState('slots', parseAsString.withDefault(''));
  const [convertedRaw, setConverted] = useQueryState('cn', parseAsBoolean.withDefault(false));
  const [manualDay, setManualDay] = useState(6);
  const [manualStart, setManualStart] = useState('09:00');
  const [manualEnd, setManualEnd] = useState('12:00');
  const [error, setError] = useState('');
  const [deleteMode, setDeleteMode] = useState(false);
  const calendar = useRef<FullCalendar>(null);
  const source = isValidZone(sourceRaw) ? sourceRaw : isValidZone('Europe/Berlin') ? 'Europe/Berlin' : 'UTC';
  const week = weekOf(weekRaw) || weekOf(today) || weekOf(new Date().toISOString().slice(0, 10))!;
  const previousWeek = weekOf(shiftDate(week, -7));
  const nextWeek = weekOf(shiftDate(week, 7));
  const { ranges, overflow } = useMemo(() => readRangeState(rangesRaw), [rangesRaw]);
  const empty = ranges.length === 0;
  const resolved = useMemo(() => ranges.map((range) => ({ range, instant: resolveRange(week, source, range) })), [ranges, week, source]);
  const invalid = resolved.some((r) => !r.instant);
  const converted = convertedRaw && !empty && !invalid;
  useEffect(() => {
    if (convertedRaw && invalid) void setConverted(false);
  }, [convertedRaw, invalid, setConverted]);
  const { copiedKey, copy, feedback, reset } = useCopy({
    scope: `${source}|${week}|${isZh}|${rangesRaw}`,
    persist: 'failure',
  });
  const zone = converted ? BEIJING : source;
  const deleting = deleteMode && !empty && !overflow;
  const editable = !converted && !deleting && !overflow;
  useEffect(() => { setDeleteMode(false); }, [week, source, converted, overflow, empty]);
  useEffect(() => {
    if (!deleting) return;
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.tz-availability-block, .tz-delete-done')) setDeleteMode(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setDeleteMode(false); };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [deleting]);
  // A single offset can be misleading even within the selected week.
  const sourceItems = useMemo<ListSelectItem[]>(() => {
    const items = zoneItems.map(({ value, label, menuLabel, searchTerms }) => ({
      value, label: menuLabel ?? label, searchTerms,
    }));
    if (!items.some((item) => item.value === source)) {
      items.push({ value: source, label: zoneLabel(source, isZh), searchTerms: source });
    }
    return items;
  }, [isZh, source, zoneItems]);
  const zoneName = (tz: string) => tz === BEIJING ? tr({ zh: '北京时间', en: 'Beijing time' }) : zoneLabel(tz, isZh);
  const weekdayFormat = useMemo(() => new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-GB', {
    timeZone: 'UTC', weekday: 'short',
  }), [isZh]);
  const weekday = (date: string) => weekdayFormat.format(new Date(`${date}T12:00:00Z`));
  const dateLabel = (date: string) => `${weekday(date)} ${date}`;
  const instantLabel = (at: Date, tz: string) => {
    const p = wallPartsIn(tz, at);
    return `${dateLabel(dateKey(p))} ${timeKey(p)}`;
  };
  const rangeLabel = (start: Date, end: Date, tz: string) => {
    const a = wallPartsIn(tz, start);
    const b = wallPartsIn(tz, end);
    return `${instantLabel(start, tz)} – ${dateKey(a) === dateKey(b) ? timeKey(b) : instantLabel(end, tz)}`;
  };
  const sourceLabel = (range: AvailabilityRange) => {
    const a = wallAt(week, range.start);
    const b = wallAt(week, range.end);
    return `${dateLabel(dateKey(a))} ${timeKey(a)} – ${dateKey(a) === dateKey(b) ? timeKey(b) : `${dateLabel(dateKey(b))} ${timeKey(b)}`}`;
  };
  const dstError = tr({ zh: '该时段的起止时间遇到夏令时跳时或重复，请调整边界时间。', en: 'A boundary falls in a skipped or repeated DST hour. Adjust that boundary.' });
  const rangeError = tr({ zh: '请选择本周开始的时段，最晚可延续到下周一午夜。', en: 'Start within this week; a range can extend through the following Monday.' });

  function save(next: AvailabilityRange[]) {
    const merged = mergeRanges(next);
    if (overflow && next.length) return false;
    if (merged.length > MAX_RANGES) {
      setError(tr({ zh: `最多可保存 ${MAX_RANGES} 个时段，请先合并或删除已有时段。`, en: `You can save up to ${MAX_RANGES} ranges. Merge or remove existing ranges first.` }));
      return false;
    }
    void setWeek(week); // Freeze the date so shared selections never drift with “today”.
    void setRanges(writeRanges(merged) || null);
    setError('');
    if (!merged.length) setDeleteMode(false);
    if (!merged.length || !ranges.length) void setConverted(false);
    return true;
  }
  function add(range: AvailabilityRange) {
    calendar.current?.getApi().unselect();
    if (converted || overflow) return;
    const valid = mergeRanges([range]);
    if (!valid.length) { setError(rangeError); return; }
    if (!resolveRange(week, source, range)) { setError(dstError); return; }
    save([...ranges, range]);
  }
  function move({ event, revert }: { event: EventApi; revert: () => void }) {
    if (!editable) { revert(); return; }
    if (!event.start || !event.end) { revert(); return; }
    const range = { start: weekMinute(week, source, event.start), end: weekMinute(week, source, event.end) };
    if (!mergeRanges([range]).length) { revert(); setError(rangeError); return; }
    if (!resolveRange(week, source, range)) { revert(); setError(dstError); return; }
    if (!save(ranges.map((old, i) => i === Number(event.id) ? range : old))) revert();
  }
  const events = useMemo(() => resolved.flatMap(({ range, instant }, index) => instant ? [{
    id: String(index), start: instant.start, end: instant.end,
    title: '', extendedProps: { range },
  }] : []), [resolved]);
  if (!isValidZone(BEIJING)) {
    return <p role="alert" className="tz-planner-error">{tr({ zh: '此浏览器不支持北京时间，无法换算可用时段。', en: 'This browser does not support Beijing time, so availability conversion is unavailable.' })}</p>;
  }
  // Keep any converted Sunday→Monday (or Monday→Sunday) spill visible.
  const visibleDates = resolved.flatMap(({ instant }) => instant ? [
    dateKey(wallPartsIn(zone, instant.start)), dateKey(wallPartsIn(zone, new Date(+instant.end - 1))),
  ] : []);
  const first = [week, ...visibleDates].sort()[0];
  const last = [shiftDate(week, 6), ...visibleDates].sort().at(-1)!;
  const dayCount = dayDelta(parseDateTime(first, '00:00')!, parseDateTime(last, '00:00')!) + 1;
  const scrollHour = converted && events.length
    ? Math.max(0, wallPartsIn(zone, events[0].start).h - 1) : 7;
  const summary = resolved.map(({ range, instant }) => `${zoneName(source)} ${sourceLabel(range)}\n${zoneName(BEIJING)} ${instant ? rangeLabel(instant.start, instant.end, BEIJING) : dstError}`).join('\n\n');

  return (
    <section className="tz-planner" aria-labelledby="tz-planner-title">
      <div className="tz-planner-heading">
        <h2 id="tz-planner-title">{tr({ zh: '画出可用时段', en: 'Draw your availability' })}</h2>
        <span className="tz-planner-step">{tr({ zh: '当地时间 → 北京时间', en: 'Local time → Beijing time' })}</span>
      </div>
      <div className="tz-planner-controls">
        <div className="tz-field">
          <span className="tz-field-label">{tr({ zh: '对方所在时区', en: 'Their time zone' })}</span>
          <ListSelect items={sourceItems} value={source} searchable clearable={false}
            allLabel={tr({ zh: '选择时区', en: 'Choose time zone' })}
            searchPlaceholder={tr({ zh: '搜索国家 / 城市', en: 'Search country / city' })}
            onChange={(value) => { if (value) { void setSource(value); void setConverted(false); setError(''); } }} />
        </div>
        <div className="tz-field">
          <span className="tz-field-label">{tr({ zh: '查看哪一周', en: 'Week to compare' })}</span>
          <div className="tz-week-nav">
            <button type="button" className="tz-now-btn" disabled={!previousWeek} aria-label={tr({ zh: '上一周', en: 'Previous week' })} onClick={() => { if (previousWeek) { void setWeek(previousWeek); setError(''); } }}><ChevronLeft size={16} /></button>
            <DateInput value={week} onChange={(value) => { const next = weekOf(value); if (next) { void setWeek(next); setError(''); } }} />
            <button type="button" className="tz-now-btn" disabled={!nextWeek} aria-label={tr({ zh: '下一周', en: 'Next week' })} onClick={() => { if (nextWeek) { void setWeek(nextWeek); setError(''); } }}><ChevronRight size={16} /></button>
          </div>
        </div>
        <button type="button" className="tz-convert-btn" disabled={!converted && (!ranges.length || invalid)} onClick={() => void setConverted(!converted)}>
          <ArrowRight size={16} aria-hidden="true" />
          {converted ? tr({ zh: '回到当地时间编辑', en: 'Edit in local time' }) : tr({ zh: '换算为北京时间', en: 'Convert to Beijing time' })}
        </button>
      </div>
      <div className="tz-planner-caption">
        <strong>{zoneName(zone)}</strong>
        <span><time dateTime={first}>{dateLabel(first)}</time> – <time dateTime={last}>{dateLabel(last)}</time></span>
        {deleting && <button type="button" className="tz-window-pick tz-delete-done" onClick={() => setDeleteMode(false)}>{tr({ zh: '完成', en: 'Done' })}</button>}
        <button type="button" className="tz-window-pick" disabled={!ranges.length} onClick={() => save([])}>{overflow ? tr({ zh: '清空全部时段', en: 'Clear all ranges' }) : tr({ zh: '清空', en: 'Clear' })}</button>
      </div>
      {overflow && <p role="alert" className="tz-planner-error">{tr({ zh: `链接中的时段超出上限，仅预览合并后的前 ${MAX_RANGES} 段。请缩短链接中的时段列表或清空全部时段后再编辑。`, en: `This link exceeds the limit. Only the first ${MAX_RANGES} merged ranges are shown. Shorten the list in the link or clear all ranges to edit.` })}</p>}
      <div className={`tz-planner-scroll${converted ? ' is-converted' : ''}`}>
        <div className={`tz-planner-calendar${deleting ? ' is-deleting' : ''}`} style={{ minWidth: `${3 + dayCount * 5.75}rem` }}>
          <FullCalendar ref={calendar} key={`${week}:${zone}:${converted}`} plugins={PLUGINS}
            initialView="timeGrid" initialDate={week} visibleRange={{ start: first, end: shiftDate(last, 1) }}
            timeZone={zone} locale={isZh ? zhCn : 'en'} headerToolbar={false} height={460}
            allDaySlot={false} nowIndicator={false}
            dayHeaderContent={({ date }) => {
              const localDate = dateKey(wallPartsIn(zone, date));
              return <time dateTime={localDate}>{weekday(localDate)}<br />{localDate}</time>;
            }}
            slotDuration="00:30:00" snapDuration="00:15:00" slotLabelInterval="01:00:00"
            slotLabelFormat={CLOCK} eventTimeFormat={CLOCK} scrollTime={`${String(scrollHour).padStart(2, '0')}:00:00`}
            selectable={editable} selectMirror selectMinDistance={3} selectLongPressDelay={250}
            editable={editable} eventLongPressDelay={750} eventResizableFromStart events={events}
            eventContent={(arg) => arg.isMirror || overflow ? <span className="fc-event-time">{arg.timeText}</span> : <AvailabilityBlock time={arg.timeText}
              label={sourceLabel(arg.event.extendedProps.range as AvailabilityRange)} deleting={deleting}
              onEdit={() => setDeleteMode(true)}
              onDelete={() => save(ranges.filter((_, index) => index !== Number(arg.event.id)))} />}
            select={(arg) => add({ start: weekMinute(week, source, arg.start), end: weekMinute(week, source, arg.end) })}
            eventDrop={move} eventResize={move}
          />
        </div>
      </div>
      {(error || invalid) && <p role="alert" className="tz-planner-error">{error || dstError}</p>}
      <div className="tz-planner-tools">
        <details>
          <MoreToggle as="summary">{tr({ zh: '精确添加 / 操作说明', en: 'Exact times / help' })}</MoreToggle>
          <p className="tz-note">{tr({ zh: '在空白处拖出时段，可连续添加；拖动色块或边缘可调整。长按色块进入删除模式，点空白处或按 Esc 退出；键盘聚焦色块后按 Enter 也可进入。每格半小时，拖选精确到 15 分钟。换周保留当地时段，按新日期重新换算；结束早于开始表示跨夜。', en: 'Drag empty space to add ranges; drag blocks or edges to adjust. Hold a block, or focus it and press Enter, to show delete buttons. Click outside or press Esc to finish. Half-hour grid with 15-minute snapping. Changing weeks preserves local hours and recalculates the conversion. An earlier end means overnight.' })}</p>
          <form className="tz-manual-range" onSubmit={(event) => {
            event.preventDefault();
            if (converted || overflow) return;
            const minutes = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
            const a = minutes(manualStart); const b = minutes(manualEnd);
            if (a === b) { setError(tr({ zh: '开始和结束时间不能相同。', en: 'Start and end must differ.' })); return; }
            const range = { start: manualDay * 1440 + a, end: manualDay * 1440 + b + (b < a ? 1440 : 0) };
            add(range);
          }}>
            <label className="tz-field"><span className="tz-field-label">{tr({ zh: '日期', en: 'Day' })}</span>
              <select className="tz-input" value={manualDay} onChange={(e) => setManualDay(Number(e.target.value))}>{Array.from({ length: 7 }, (_, i) => <option key={i} value={i}>{dateLabel(shiftDate(week, i))}</option>)}</select>
            </label>
            <label className="tz-field"><span className="tz-field-label">{tr({ zh: '开始', en: 'Start' })}</span><input className="tz-input" type="time" required value={manualStart} onChange={(e) => setManualStart(e.target.value)} /></label>
            <label className="tz-field"><span className="tz-field-label">{tr({ zh: '结束', en: 'End' })}</span><input className="tz-input" type="time" required value={manualEnd} onChange={(e) => setManualEnd(e.target.value)} /></label>
            <button className="tz-now-btn" disabled={converted || overflow} type="submit">{tr({ zh: '添加时段', en: 'Add range' })}</button>
          </form>
        </details>
        {ranges.length > 0 && <button type="button" className="tz-copy-btn" disabled={invalid || overflow}
          onClick={() => { reset(); void copy(summary, summary); }}>
          {copiedKey === summary ? <CopySuccessIcon size={14} /> : <Copy size={14} />}
          {copiedKey === summary ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制两地时段', en: 'Copy both time zones' })}
        </button>}
      </div>
      <span className="tz-copy-status" role="status" aria-atomic="true">
        {copiedKey === summary && tr({ zh: '已复制两地时段', en: 'Copied both time zones' })}
      </span>
      <CopyFallback multiline text={feedback?.copied === false && feedback.target === summary && !invalid && !overflow ? feedback.target : ''} />
      <ul className="tz-planner-results" aria-live="polite">
        {resolved.map(({ range, instant }, index) => <li key={`${range.start}-${range.end}`}>
          <div><span>{zoneName(source)}</span><strong>{sourceLabel(range)}</strong></div>
          <ArrowRight size={16} aria-hidden="true" />
          <div className="tz-planner-result-cn"><span>{zoneName(BEIJING)}</span><strong>{instant ? rangeLabel(instant.start, instant.end, BEIJING) : dstError}</strong></div>
          <button type="button" className="tz-now-btn" disabled={overflow} aria-label={tr({ zh: `删除时段 ${sourceLabel(range)}`, en: `Remove ${sourceLabel(range)}` })} onClick={() => save(ranges.filter((_, i) => i !== index))}><X size={14} /></button>
        </li>)}
      </ul>
    </section>
  );
}

export default memo(AvailabilityPlanner);
