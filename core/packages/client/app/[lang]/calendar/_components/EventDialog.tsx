'use client';

// 新建 / 编辑日程的弹窗。字段顺序照 Google:标题 → 时间 → 重复 → 日历+颜色 →
// 地点 → 提醒 → 参与者 → 说明。
//
// 日期复用 DateInput，时间可滚动选择或输入四位数字。墙上时间 ↔ 绝对时刻的换算
// 全走事件自己的时区(@cuberoot/shared/tz),
// 所以「北京时间 21:00 的会」在洛杉矶的人改起来也不会漂。

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Bell, ChevronDown, Clock, MapPin, Palette, Repeat, Text, Trash2, Users, X, Globe } from '@app-foundation/icons/lucide';
import { usePopoverPosition } from '@cuberoot/timer-ui/popover-position';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { DateInput } from '@/components/DateInput';
import AppLink from '@/components/AppLink';
import { ListSelect } from '@/components/ListSelect';
import { WheelPicker } from '@/components/WheelPicker';
import CalendarColorSelect from '@/components/CalendarColorSelect';
import BoolToggle from '@/components/BoolToggle';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useEffectiveTheme } from '@/lib/theme';
import { colorHex } from '@/lib/calendar-colors';
import { tr, useLang } from '@/i18n/tr';
import { wallPartsIn, wallToUtc, localZone } from '@cuberoot/shared/tz';
import { calendarCompetitionId, competitionCalendarUrl, REMINDER_CHOICES, type CalendarEventStatus, type CalendarMeta, type EventGuest } from '@cuberoot/shared/calendar';
import { EVENT_STATUS_LABELS } from '@/lib/calendar-format';
import { calendarClockZone, calendarZoneLabel, calendarZoneSelectItems } from '@/lib/tz-zones';
import RepeatEditor from './RepeatEditor';
import GuestPicker from './GuestPicker';

export interface DialogDraft {
  /** 已存在的事件 id;新建为 0 */
  id: number;
  calendarId: number;
  status: CalendarEventStatus;
  title: string;
  description: string;
  location: string;
  allDay: boolean;
  start: number;
  end: number;
  tz: string;
  rrule: string;
  color: string;
  reminders: number[];
  guests: EventGuest[];
  /** 编辑重复事件时,当前点的是哪一次 */
  occurrenceMs?: number;
  /** 这条是别人邀请我的:只读 + 显示接受/拒绝 */
  readOnly?: boolean;
  /** 我在这条邀请里的状态 */
  myRsvp?: EventGuest['status'];
}

interface Props {
  draft: DialogDraft;
  supportsEventStatus: boolean;
  calendars: CalendarMeta[];
  meKey: string;
  saving: boolean;
  hour24: boolean;
  onSave: (draft: DialogDraft) => void;
  onDelete?: (draft: DialogDraft) => void;
  onRespond?: (status: 'accepted' | 'declined') => void;
  onClose: () => void;
}

/** 绝对时刻 → `YYYY-MM-DD` / `HH:mm`(按事件时区),喂给原生输入控件。 */
function toInputs(ms: number, tz: string): { date: string; time: string } {
  const w = wallPartsIn(tz, new Date(ms));
  const p = (n: number): string => String(n).padStart(2, '0');
  return { date: `${w.y}-${p(w.mo)}-${p(w.d)}`, time: `${p(w.h)}:${p(w.mi)}` };
}

/** `YYYY-MM-DD` + `HH:mm` + 时区 → 绝对时刻;任一非法就返回原值。 */
function fromInputs(date: string, time: string, tz: string, fallback: number): number {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(time || '00:00');
  if (!d || !t) return fallback;
  return wallToUtc(tz, {
    y: Number(d[1]), mo: Number(d[2]), d: Number(d[3]), h: Number(t[1]), mi: Number(t[2]), s: 0,
  }).getTime();
}

function reminderLabel(min: number): string {
  if (min === 0) return tr({ zh: '开始时', en: 'At start' });
  const [count, zh, en] = min < 60 ? [min, '分钟', 'minute']
    : min < 1440 ? [min / 60, '小时', 'hour']
    : min < 10080 ? [min / 1440, '天', 'day']
    : [min / 10080, '周', 'week'];
  return tr({ zh: `提前 ${count} ${zh}`, en: `${count} ${en}${count === 1 ? '' : 's'} before` });
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

const TIME_WHEEL_PIXELS_PER_STEP = 48;
const MINUTE_STEP = 5;
const MAX_PICKER_MINUTE = 60 - MINUTE_STEP;
const TIME_DIGITS_PATTERN = /^([01]\d|2[0-3])([0-5][05])$/;

function renderMinute(value: number): string {
  return value >= 0 && value <= MAX_PICKER_MINUTE ? twoDigits(value) : '';
}

function EventTimePicker({ label, displayValue, value, hourFormat, readOnly, onChange }: {
  label: string;
  displayValue: string;
  value: string;
  hourFormat: Intl.DateTimeFormat | null;
  readOnly: boolean;
  onChange: (time: string) => void;
}) {
  const [draft, setDraft] = useState<{ hour: number; minute: number } | null>(null);
  const [typedTime, setTypedTime] = useState<string | null>(null);
  const parsedTime = typedTime?.match(TIME_DIGITS_PATTERN);
  const open = draft !== null && !readOnly;
  const panelId = useId();
  const triggerRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelStyle = usePopoverPosition({ open, triggerRef, panelRef, align: 'center', contentKey: label });
  const renderHour = useCallback((value: number) => {
    if (value < 0 || value > 23) return '';
    return hourFormat ? hourFormat.format(Date.UTC(2000, 0, 1, value)) : twoDigits(value);
  }, [hourFormat]);

  usePopoverDismiss(open, (reason) => {
    setDraft(null);
    if (reason === 'escape') setTypedTime(null);
  }, panelRef, triggerRef);

  const openPicker = () => {
    const [hour, minute] = (parsedTime ? `${parsedTime[1]}:${parsedTime[2]}` : value).split(':').map(Number);
    const pickerMinute = Math.min(MAX_PICKER_MINUTE, Math.round(minute / MINUTE_STEP) * MINUTE_STEP);
    setDraft({ hour, minute: pickerMinute });
  };
  const cancel = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || (!open && typedTime === null)) return;
    event.preventDefault();
    event.stopPropagation();
    setDraft(null);
    setTypedTime(null);
    triggerRef.current?.focus({ preventScroll: true });
  };
  const applyTime = (nextTime: string) => {
    setDraft(null);
    setTypedTime(null);
    if (nextTime !== value) onChange(nextTime);
  };

  if (readOnly) return <span className="cal-event-time">{displayValue}</span>;
  return (
    <>
      <input
        ref={triggerRef}
        className="cal-event-time"
        type="text"
        role="combobox"
        size={displayValue.length}
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="done"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-description={tr({
          zh: '输入四位数字，24 小时制，分钟以 0 或 5 结尾',
          en: 'Enter four digits in 24-hour format, with minutes ending in 0 or 5',
        })}
        aria-invalid={typedTime !== null && !parsedTime || undefined}
        value={typedTime ?? displayValue}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => {
          if (typedTime === null) event.currentTarget.select();
          if (!open) openPicker();
        }}
        onChange={(event) => {
          const digits = event.currentTarget.value.replace(/\D/g, '').slice(0, 4);
          setTypedTime(digits);
          const time = digits.match(TIME_DIGITS_PATTERN);
          if (open && time) setDraft({ hour: Number(time[1]), minute: Number(time[2]) });
        }}
        onBlur={(event) => {
          if (panelRef.current?.contains(event.relatedTarget)) return;
          setTypedTime(null);
          if (parsedTime) {
            const nextTime = `${parsedTime[1]}:${parsedTime[2]}`;
            if (nextTime !== value) onChange(nextTime);
          }
          // A touch on a non-focusable part of the wheel can blur the input.
          // Pointer dismissal already handles taps outside the popover.
          if (event.relatedTarget) setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            if (parsedTime || typedTime === null) {
              event.currentTarget.blur();
              setDraft(null);
            }
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (open) panelRef.current?.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true });
            else openPicker();
          } else {
            cancel(event);
          }
        }}
      />
      {open && createPortal(
        <div id={panelId} ref={panelRef} className="cal-event-time-picker" data-site-surface="popover"
          role="dialog" aria-label={label} style={panelStyle} onKeyDown={cancel}
        >
          <div className="cal-event-time-columns">
            <WheelPicker
              className="cal-event-time-wheel"
              width="100%"
              value={draft.hour}
              minValue={0}
              maxValue={23}
              renderSlot={renderHour}
              onChange={(hour) => {
                setTypedTime(null);
                setDraft((current) => current && { ...current, hour });
              }}
              tick={false}
              keyboard
              wheelPixelsPerStep={TIME_WHEEL_PIXELS_PER_STEP}
              ariaLabel={tr({ zh: '小时', en: 'Hour' })}
            />
            <WheelPicker
              className="cal-event-time-wheel"
              width="100%"
              value={draft.minute}
              minValue={0}
              maxValue={MAX_PICKER_MINUTE}
              step={MINUTE_STEP}
              renderSlot={renderMinute}
              onChange={(minute) => {
                setTypedTime(null);
                setDraft((current) => current && { ...current, minute });
              }}
              tick={false}
              keyboard
              wheelPixelsPerStep={TIME_WHEEL_PIXELS_PER_STEP}
              ariaLabel={tr({ zh: '分钟', en: 'Minute' })}
            />
          </div>
          <button type="button" className="cal-btn is-primary" disabled={typedTime !== null && !parsedTime}
            onClick={(event) => {
              applyTime(`${twoDigits(draft.hour)}:${twoDigits(draft.minute)}`);
              if (event.detail === 0) triggerRef.current?.focus({ preventScroll: true });
            }}
          >
            {tr({ zh: '确定', en: 'Apply' })}
          </button>
        </div>, document.body,
      )}
    </>
  );
}

export default function EventDialog(props: Props) {
  const { calendars, meKey } = props;
  const isZh = useLang() === 'zh';
  const isMobile = useIsMobile(900);
  const theme = useEffectiveTheme();
  const [d, setD] = useState<DialogDraft>(props.draft);
  const competitionId = calendarCompetitionId(d.description);
  const competitionUrl = competitionId ? competitionCalendarUrl(competitionId) : '';
  const notes = competitionId
    ? d.description.split(/\r?\n/).filter(line => calendarCompetitionId(line) !== competitionId).join('\n')
    : d.description;
  const titleRef = useRef<HTMLInputElement>(null);
  const [showTz, setShowTz] = useState(false);
  const { motionRef, close } = useDialogMotion(props.onClose, { sheet: true });
  const backdropProps = useModalDismiss(close, props.saving);

  useEffect(() => { setD(props.draft); }, [props.draft]);
  useEffect(() => {
    // 已有日程先展示详情,避免手机打开弹窗时自动弹出键盘。
    if (props.draft.id === 0) titleRef.current?.focus();
  }, [props.draft.id]);

  const remindersRef = useRef<HTMLDivElement>(null);
  const readOnly = !!d.readOnly;
  const nextReminder = d.reminders.length < 5
    ? [1440, ...REMINDER_CHOICES].find(minutes => !d.reminders.includes(minutes))
    : undefined;
  // Keep the series' stored time zone until the user picks a time zone explicitly.
  const clockZone = calendarClockZone(d.tz, new Date(props.draft.start));
  const zoneName = calendarZoneLabel(clockZone, isZh, new Date(d.start));
  const startIn = toInputs(d.start, clockZone);
  const endIn = toInputs(d.allDay ? d.end - 1 : d.end, clockZone);   // 全天的 end 是次日 0 点,显示要减一天
  const locale = tr({ zh: 'zh-CN', en: 'en-US' });
  const hourFormat = useMemo(() => props.hour24 ? null : new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC', hour: 'numeric', hourCycle: 'h12',
  }), [locale, props.hour24]);
  const formatDate = (date: string): string => {
    const day = new Date(`${date}T00:00:00Z`);
    const label = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(day);
    const weekday = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long' }).format(day);
    return `${label} ${weekday}`;
  };
  const formatTime = (ms: number, time: string): string => new Intl.DateTimeFormat(locale, {
    timeZone: clockZone,
    hour: props.hour24 ? '2-digit' : 'numeric',
    minute: props.hour24 || !time.endsWith(':00') ? '2-digit' : undefined,
    hourCycle: props.hour24 ? 'h23' : 'h12',
    dayPeriod: props.hour24 ? undefined : 'short',
  }).format(new Date(ms));

  const patch = (p: Partial<DialogDraft>): void => setD((cur) => ({ ...cur, ...p }));

  function addReminder(minutes: number) {
    patch({ reminders: [...d.reminders, minutes] });
    // The new row can land below the scrollable dialog's footer.
    requestAnimationFrame(() => remindersRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }));
  }

  /** 改开始时间:保持时长不变往后拖尾巴(和 Google 一致)。 */
  const setStart = (ms: number): void => {
    const dur = Math.max(60_000, d.end - d.start);
    patch({ start: ms, end: ms + dur });
  };

  const setEnd = (ms: number): void => {
    patch({ end: Math.max(ms, d.start + 60_000) });
  };

  const setEndTime = (time: string): void => {
    const end = fromInputs(endIn.date, time, clockZone, d.end);
    const { mi, s } = wallPartsIn(clockZone, new Date(d.start));
    const secondsToNextStep = (MINUTE_STEP - mi % MINUTE_STEP) * 60 - s;
    const earliestEnd = (Math.floor(d.start / 1000) + secondsToNextStep) * 1000;
    patch({ end: Math.max(end, earliestEnd) });
  };

  const zoneItems = useMemo(() => calendarZoneSelectItems(isZh, new Date(d.start)), [d.start, isZh]);

  const calItems = calendars.map((c) => ({
    value: String(c.id),
    label: c.name || tr({ zh: '我的日历', en: 'My calendar' }),
  }));

  const canSave = !readOnly && d.calendarId > 0 && d.end > d.start;

  return (
    <div
      ref={motionRef}
      className="cal-modal-backdrop cal-event-backdrop"
      {...backdropProps}
    >
      <div
        className="cal-modal cal-event-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={d.id
          ? (readOnly ? tr({ zh: '日程详情', en: 'Event' }) : tr({ zh: '编辑日程', en: 'Edit event' }))
          : tr({ zh: '新建日程', en: 'New event' })}
      >
        {/* Google 这个弹窗没有标题栏 —— 标题栏那行字重复了下面的输入框(「新建日程」上面
            压着「添加标题」),只留关闭。名字给读屏器,走 aria-label。 */}
        <div className="cal-modal-head">
          <button type="button" className="cal-event-sheet-handle" disabled={props.saving} onClick={close} aria-label={tr({ zh: '关闭日程', en: 'Close event' })}><ChevronDown size={28} aria-hidden /></button>
          <span className="cal-foot-gap" />
          <button type="button" className="cal-icon-btn cal-event-close" disabled={props.saving} onClick={close} aria-label={tr({ zh: '关闭', en: 'Close' })}>
            <X size={18} aria-hidden />
          </button>
          {!readOnly && <button type="button" className="cal-event-done" disabled={!canSave || props.saving} onClick={() => props.onSave(d)}>
            {props.saving ? tr({ zh: '保存中…', en: 'Saving…' }) : tr({ zh: '完成', en: 'Done' })}
          </button>}
        </div>

        <div className="cal-modal-body">
          <input
            autoComplete="off"
            ref={titleRef}
            className="cal-title-input"
            type="text"
            value={d.title}
            readOnly={readOnly}
            maxLength={300}
            placeholder={tr({ zh: '添加标题', en: 'Add title' })}
            onChange={(e) => patch({ title: e.target.value })}
          />

          <div className="cal-field cal-event-dates">
            <Clock size={16} className="cal-field-icon" aria-hidden />
            <div className="cal-field-main">
              <div className="cal-event-all-day">
                <BoolToggle
                  value={d.allDay}
                  disabled={readOnly}
                  label={tr({ zh: '全天', en: 'All day' })}
                  onChange={(v) => {
                    if (v) {
                      // 转全天:起点归到当天 0 点,终点是次日 0 点(半开区间)。
                      const w = wallPartsIn(clockZone, new Date(d.start));
                      const s = wallToUtc(clockZone, { ...w, h: 0, mi: 0, s: 0 }).getTime();
                      patch({ allDay: true, start: s, end: s + 86_400_000 });
                    } else {
                      const w = wallPartsIn(clockZone, new Date(d.start));
                      const s = wallToUtc(clockZone, { ...w, h: 9, mi: 0, s: 0 }).getTime();
                      patch({ allDay: false, start: s, end: s + 3_600_000 });
                    }
                  }}
                />
              </div>
              <div className="cal-event-time-row">
                <DateInput
                  className="cal-event-date"
                  value={startIn.date}
                  displayValue={formatDate(startIn.date)}
                  clearable={false}
                  aria-label={tr({ zh: '开始日期', en: 'Start date' })}
                  readOnly={readOnly}
                  onChange={(value) => setStart(fromInputs(value, d.allDay ? '00:00' : startIn.time, clockZone, d.start))}
                />
                {!d.allDay && (
                  <EventTimePicker
                    label={tr({ zh: '开始时间', en: 'Start time' })}
                    displayValue={formatTime(d.start, startIn.time)}
                    value={startIn.time}
                    hourFormat={hourFormat}
                    readOnly={readOnly}
                    onChange={(time) => setStart(fromInputs(startIn.date, time, clockZone, d.start))}
                  />
                )}
              </div>
              <div className="cal-event-time-row">
                <DateInput
                  className="cal-event-date"
                  value={endIn.date}
                  displayValue={formatDate(endIn.date)}
                  clearable={false}
                  aria-label={tr({ zh: '结束日期', en: 'End date' })}
                  readOnly={readOnly}
                  onChange={(value) => {
                    const base = fromInputs(value, d.allDay ? '00:00' : endIn.time, clockZone, d.end);
                    setEnd(d.allDay ? base + 86_400_000 : base);
                  }}
                />
                {!d.allDay && (
                  <EventTimePicker
                    label={tr({ zh: '结束时间', en: 'End time' })}
                    displayValue={formatTime(d.end, endIn.time)}
                    value={endIn.time}
                    hourFormat={hourFormat}
                    readOnly={readOnly}
                    onChange={setEndTime}
                  />
                )}
              </div>
              <div className="cal-time-opts cal-event-time-options">
                <button type="button" className="cal-link-btn cal-event-zone" disabled={readOnly} onClick={() => setShowTz((v) => !v)}>
                  <Globe size={13} aria-hidden />
                  {zoneName}
                </button>
              </div>
              {showTz && (
                <div className="cal-field-row">
                  <ListSelect
                    items={zoneItems}
                    value={clockZone}
                    allLabel={zoneName}
                    clearable={false}
                    searchable
                    searchPlaceholder={tr({ zh: '搜城市 / 时区', en: 'Search city or zone' })}
                    onChange={(tzNext) => {
                      // 换时区保持**墙上时间**:21:00 的会改成东京时区,就是东京 21:00。
                      const sw = wallPartsIn(clockZone, new Date(d.start));
                      const ew = wallPartsIn(clockZone, new Date(d.end));
                      patch({
                        tz: tzNext,
                        start: wallToUtc(tzNext, sw).getTime(),
                        end: wallToUtc(tzNext, ew).getTime(),
                      });
                    }}
                  />
                  {clockZone !== localZone() && (
                    <span className="cal-hint">
                      {tr({ zh: '本机时区不同,格子里按显示时区摆放', en: 'Differs from your device zone; the grid places it in the display zone' })}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {!readOnly && (
            <div className="cal-field cal-event-repeat">
              <Repeat size={16} className="cal-field-icon" aria-hidden />
              <div className="cal-field-main">
                <RepeatEditor value={d.rrule} start={d.start} tz={d.tz} onChange={(rrule) => patch({ rrule })} />
              </div>
            </div>
          )}

          {props.supportsEventStatus && <div className="cal-event-status">
            <span>{tr({ zh: '状态', en: 'Status' })}</span>
            {readOnly ? <span>{tr(EVENT_STATUS_LABELS[d.status])}</span> : <select className="native-select" value={d.status}
              aria-label={tr({ zh: '状态', en: 'Status' })}
              onChange={(event) => patch({ status: event.currentTarget.value === 'tentative' ? 'tentative' : 'confirmed' })}>
              <option value="confirmed">{tr(EVENT_STATUS_LABELS.confirmed)}</option>
              <option value="tentative">{tr(EVENT_STATUS_LABELS.tentative)}</option>
            </select>}
          </div>}

          <div className="cal-field cal-event-calendars">
            <Palette size={16} className="cal-field-icon" aria-hidden />
            <div className="cal-field-main cal-field-inline">
              {isMobile ? <div className="cal-event-calendar-chips" aria-label={tr({ zh: '日历', en: 'Calendar' })}>
                {calendars.map((calendar) => <button key={calendar.id} className="cal-event-calendar-chip" type="button" disabled={readOnly} aria-pressed={calendar.id === d.calendarId} onClick={() => patch({ calendarId: calendar.id })}>
                  <span className="cal-dot" style={{ background: colorHex(calendar.color, theme) }} aria-hidden />
                  {calendar.name || tr({ zh: '我的日历', en: 'My calendar' })}
                </button>)}
              </div> : <><ListSelect
                items={calItems}
                value={String(d.calendarId)}
                allLabel={tr({ zh: '日历', en: 'Calendar' })}
                clearable={false}
                onChange={(v) => patch({ calendarId: Number(v) })}
              />
              <CalendarColorSelect
                value={d.color}
                defaultColor={calendars.find((c) => c.id === d.calendarId)?.color ?? 'peacock'}
                onChange={(color) => patch({ color })}
              />
              </>}
            </div>
          </div>

          <div className="cal-field cal-event-location">
            <MapPin size={16} className="cal-field-icon" aria-hidden />
            <input
              className="cal-text-input"
              type="text"
              value={d.location}
              readOnly={readOnly}
              maxLength={300}
              placeholder={tr({ zh: '添加地点', en: 'Add location' })}
              onChange={(e) => patch({ location: e.target.value })}
            />
          </div>

          <div className="cal-field cal-event-reminders">
            <Bell size={16} className="cal-field-icon" aria-hidden />
            <div className="cal-field-main" ref={remindersRef}>
              {d.reminders.length === 0 && (
                <button
                  type="button"
                  className="cal-link-btn"
                  disabled={readOnly}
                  onClick={() => addReminder(30)}
                >
                  {tr({ zh: '添加提醒', en: 'Add reminder' })}
                </button>
              )}
              {d.reminders.map((m, i) => (
                <div className="cal-field-row" key={`${m}-${i}`}>
                  <ListSelect
                    items={REMINDER_CHOICES
                      .filter(x => x === m || !d.reminders.includes(x))
                      .map(x => ({ value: String(x), label: reminderLabel(x) }))}
                    value={String(m)}
                    allLabel=""
                    clearable={false}
                    onChange={(v) => {
                      const next = [...d.reminders];
                      next[i] = Number(v);
                      patch({ reminders: [...new Set(next)].sort((a, b) => a - b) });
                    }}
                  />
                  <button
                    type="button"
                    className="cal-icon-btn"
                    disabled={readOnly}
                    aria-label={tr({ zh: '删除提醒', en: 'Remove reminder' })}
                    onClick={() => patch({ reminders: d.reminders.filter((_, j) => j !== i) })}
                  >
                    <X size={14} aria-hidden />
                  </button>
                  {i === d.reminders.length - 1 && nextReminder !== undefined && (
                    <button
                      type="button"
                      className="cal-link-btn cal-event-add-reminder"
                      disabled={readOnly}
                      onClick={() => addReminder(nextReminder)}
                    >
                      {tr({ zh: '再添加一条提醒', en: 'Add another reminder' })}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="cal-field cal-event-guests">
            <Users size={16} className="cal-field-icon" aria-hidden />
            <div className="cal-field-main">
              <GuestPicker
                guests={d.guests}
                meKey={meKey}
                disabled={readOnly}
                placeholder={isMobile ? tr({ zh: '添加邀请对象', en: 'Add guests' }) : undefined}
                onChange={(guests) => patch({ guests })}
              />
            </div>
          </div>

          {isMobile && <div className="cal-field cal-event-colour" inert={readOnly}>
            <CalendarColorSelect value={d.color} defaultColor={calendars.find((c) => c.id === d.calendarId)?.color ?? 'peacock'} onChange={(color) => patch({ color })} />
          </div>}

          <div className="cal-field cal-event-description">
            <Text size={16} className="cal-field-icon" aria-hidden />
            <div className="cal-field-main">
              {competitionUrl && <AppLink href={competitionUrl} prefetch={false} target="_blank" rel="noopener noreferrer" className="cal-competition-link">
                {competitionUrl}
              </AppLink>}
              <textarea
                autoComplete="off"
                className="cal-textarea"
                value={notes}
                readOnly={readOnly}
                maxLength={5000 - (competitionUrl ? competitionUrl.length + 1 : 0)}
                rows={competitionId ? 1 : 3}
                placeholder={tr({ zh: '添加说明', en: 'Add description' })}
                onChange={(e) => patch({ description: competitionUrl ? `${competitionUrl}\n${e.target.value}` : e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="cal-modal-foot">
          {d.id > 0 && !readOnly && props.onDelete && (
            <button
              type="button"
              className="cal-btn is-danger"
              disabled={props.saving}
              onClick={() => props.onDelete?.(d)}
            >
              <Trash2 size={15} aria-hidden />
              {tr({ zh: '删除', en: 'Delete' })}
            </button>
          )}
          {readOnly && props.onRespond && (
            <div className="cal-rsvp">
              <span className="cal-hint">{tr({ zh: '参加吗?', en: 'Going?' })}</span>
              <button
                type="button"
                className={`cal-btn${d.myRsvp === 'accepted' ? ' is-primary' : ''}`}
                onClick={() => props.onRespond?.('accepted')}
              >
                {tr({ zh: '接受', en: 'Yes' })}
              </button>
              <button
                type="button"
                className={`cal-btn${d.myRsvp === 'declined' ? ' is-primary' : ''}`}
                onClick={() => props.onRespond?.('declined')}
              >
                {tr({ zh: '拒绝', en: 'No' })}
              </button>
            </div>
          )}
          <span className="cal-foot-gap" />
          <button type="button" className="cal-btn cal-event-footer-cancel" onClick={close} disabled={props.saving}>
            {tr({ zh: '取消', en: 'Cancel' })}
          </button>
          {!readOnly && (
            <button
              type="button"
              className="cal-btn is-primary cal-event-footer-save"
              disabled={!canSave || props.saving}
              onClick={() => props.onSave(d)}
            >
              {props.saving ? tr({ zh: '保存中…', en: 'Saving…' }) : tr({ zh: '保存', en: 'Save' })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
