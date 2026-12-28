'use client';

// 别人分享出来的日历(只读)。
//
// 两档信息量由**服务端**决定:full 发完整内容,busy 只发时间段(标题等字段根本不在
// 响应里)。所以这一页不需要、也没法「小心不要渲染标题」—— 拿到什么就画什么。
//
// token 从 window.location 读(哨兵壳,服务端拿不到路由参数)。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronDown } from '@app-foundation/icons/lucide';
import PageBackLink from '@/components/PageBackLink';
import { userErrorMessage } from '@/lib/user-error';
import { ListSelect } from '@/components/ListSelect';
import { UserContactLink } from '@/components/UserIdLabel';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { tr, useLang } from '@/i18n/tr';
import { localZone, isValidZone, formatOffset, zoneOffsetMinutes } from '@cuberoot/shared/tz';
import { colorHex, readableInk } from '@/lib/calendar-colors';
import { useEffectiveTheme } from '@/lib/theme';
import { expandRange, readCalendarPrefs } from '@/lib/calendar-store';
import { fetchPublicCalendar, type PublicCalendar } from '@/lib/calendar-api';
import CalendarNavigation from '../../_components/CalendarNavigation';
import CalendarGrid, { type GridHandle, type GridRange } from '@/components/calendar/CalendarGrid';
import {
  EVENT_STATUS_LABELS, rangeTitle, toFcEvents, VIEW_KEYS, VIEW_LABELS, isViewKey, type ViewKey,
} from '@/lib/calendar-format';
import '../../calendar.css';

const DAY = 86_400_000;

/** 从 /calendar/s/<token>(可能带 /zh 前缀)里取 token。 */
function tokenFromPath(): string {
  if (typeof window === 'undefined') return '';
  const m = /\/calendar\/s\/([^/?#]+)/.exec(window.location.pathname);
  const raw = m ? decodeURIComponent(m[1]) : '';
  return /^[A-Za-z0-9_-]{8,32}$/.test(raw) ? raw : '';
}

export default function SharedCalendarClient() {
  const isZh = useLang() === 'zh';
  const theme = useEffectiveTheme();
  const eventColor = useCallback((key: string) => colorHex(key, theme), [theme]);
  const gridRef = useRef<GridHandle>(null);

  const [mounted, setMounted] = useState(false);
  const [token, setToken] = useState('');
  const [data, setData] = useState<PublicCalendar | null>(null);
  const [error, setError] = useState('');
  const [request, setRequest] = useState<{ from: number; to: number } | null>(null);
  const [view, setView] = useState<ViewKey>('timeGridWeek');
  const [timeZoneChoice, setTimeZoneChoice] = useState<'mine' | 'source'>('mine');
  // allow-hydration-volatile-state: every range-dependent calendar subtree is gated by mounted.
  const [range, setRange] = useState<GridRange>(() => ({
    start: Date.now() - 30 * DAY, end: Date.now() + 30 * DAY, anchor: Date.now(),
  }));

  useEffect(() => {
    setMounted(true);
    setToken(tokenFromPath());
  }, []);

  const onRangeChange = useCallback((next: GridRange) => {
    setRange(next);
    // Include the grid's timezone margin. Even a full year plus both buffers fits the API's 750 days.
    setRequest(current => current && next.start - 2 * DAY >= current.from && next.end + 2 * DAY <= current.to
      ? current
      : { from: next.start - 90 * DAY, to: next.end + 90 * DAY });
  }, []);

  useEffect(() => {
    if (!token || !request) return;
    const controller = new AbortController();
    setError('');
    fetchPublicCalendar(token, request.from, request.to, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(e instanceof Error && e.message === 'not found'
          ? tr({ zh: '这个分享链接无效或已关闭。', en: 'This share link is invalid or has been turned off.' })
          : userErrorMessage(e, { zh: '共享日历加载失败，请重试。', en: 'Could not load the shared calendar.' }));
      });
    return () => controller.abort();
  }, [token, request]);

  const viewerTz = useMemo(() => {
    if (!mounted) return 'UTC';
    return localZone();
  }, [mounted]);

  const sourceTz = data && isValidZone(data.tz) ? data.tz : viewerTz;
  const displayTz = timeZoneChoice === 'source' ? sourceTz : viewerTz;
  const offsetAt = new Date(range.anchor);
  const viewerOffset = formatOffset(zoneOffsetMinutes(viewerTz, offsetAt));
  const sourceOffset = sourceTz === viewerTz ? viewerOffset : formatOffset(zoneOffsetMinutes(sourceTz, offsetAt));

  // 分享页的标题只有客户端知道(服务端拿不到 token),所以这里保留 useDocumentTitle。
  const pageTitle = data?.title
    || (data?.ownerName ? tr({ zh: `${data.ownerName} 的日历`, en: `${data.ownerName}’s calendar` }) : '');
  useDocumentTitle(
    pageTitle || tr({ zh: '共享日历', en: 'Shared calendar' }),
    pageTitle || 'Shared calendar',
  );

  const calColor = useCallback((id: number) => {
    const c = data?.calendars.find((x) => x.id === id);
    return eventColor(c?.color ?? 'graphite');
  }, [data, eventColor]);

  const busyLabel = tr({ zh: '忙碌', en: 'Busy' });
  const tentativeSlotLabel = tr({ zh: '待定时段', en: 'Tentative time' });

  const fcEvents = useMemo(() => {
    if (!data) return [];
    const occurrences = expandRange({
      // All-day events use their source calendar date, even at opposite UTC offsets.
      events: data.events, hidden: [], from: range.start - 2 * DAY, to: range.end + 2 * DAY,
    });
    return toFcEvents({
      occurrences,
      calendarColor: calColor,
      colorHex: eventColor,
      readableInk,
      meKey: '',
      readOnly: true,
      slotLabels: data.detail === 'busy' ? { confirmed: busyLabel, tentative: tentativeSlotLabel } : undefined,
    });
  }, [data, range.start, range.end, calColor, eventColor, busyLabel, tentativeSlotLabel]);

  if (mounted && !token) {
    return (
      <div className="cal-page">
        <div className="cal-topbar">
          <PageBackLink fallback="/calendar" />
          <h1 className="cal-brand"><CalendarDays size={20} aria-hidden />{tr({ zh: '共享日历', en: 'Shared calendar' })}</h1>
          <span className="cal-foot-gap" />
        </div>
        <div className="cal-empty">{tr({ zh: '链接不完整。', en: 'That link looks incomplete.' })}</div>
      </div>
    );
  }

  return (
    <div className="cal-page">
      <div className="cal-topbar">
        <PageBackLink fallback="/calendar" />
        <h1 className="cal-brand">
          <CalendarDays size={20} aria-hidden />
          <UserContactLink className="cal-share-title" userId={data?.ownerUserId}>{pageTitle || tr({ zh: '共享日历', en: 'Shared calendar' })}</UserContactLink>
        </h1>
        {data?.detail === 'busy' && (
          <span className="cal-badge">{tr({ zh: '仅显示时段', en: 'Time slots only' })}</span>
        )}

        <CalendarNavigation gridRef={gridRef}
          title={mounted ? rangeTitle(view, range.anchor, displayTz, isZh, range.start, range.end) : ''} />

        <ListSelect
          className="cal-view-select"
          items={VIEW_KEYS.map((v) => ({ value: v, label: tr(VIEW_LABELS[v]) }))}
          value={view}
          allLabel=""
          clearable={false}
          onChange={(v) => { if (isViewKey(v)) setView(v); }}
        />
      </div>

      {data?.detail === 'full' && fcEvents.some(event => event.extendedProps.status === 'tentative') && (
        <div className="cal-share-status-legend">
          <span>{tr(EVENT_STATUS_LABELS.confirmed)}</span>
          <span className="is-tentative">{tr(EVENT_STATUS_LABELS.tentative)}</span>
        </div>
      )}
      {error && (
        <div className="cal-share-status-legend" role="alert">
          {error}
          <button type="button" className="cal-link-btn" onClick={() => setRequest(current => current && { ...current })}>
            {tr({ zh: '重试', en: 'Retry' })}
          </button>
        </div>
      )}
      <div className="cal-body">
        <main className="cal-main">
          {mounted && (
            <CalendarGrid
              ref={gridRef}
              view={view}
              // 分享页更需要这个:看的人多半不在发布者的时区。
              tzLabel={timeZoneChoice === 'source' ? sourceOffset : viewerOffset}
              initialDate={Date.now()}
              events={fcEvents}
              tz={displayTz}
              isZh={isZh}
              hour24
              weekStart={1}
              weekends
              trackpadZoom
              keyboardShortcuts={{ enabled: () => readCalendarPrefs().keyboardShortcuts, onViewChange: setView }}
              editable={false}
              onEventClick={() => { /* 只读:点击不展开详情 */ }}
              onRangeChange={onRangeChange}
            />
          )}
        </main>
      </div>

      {data && (
        <div className="cal-share-foot">
          <div className="cal-share-zone">
            <select className="native-select" aria-label={tr({ zh: '显示时区', en: 'Display time zone' })}
              value={timeZoneChoice} onChange={event => setTimeZoneChoice(event.currentTarget.value === 'source' ? 'source' : 'mine')}>
              <option value="mine">{tr({ zh: `我的时区 ${viewerOffset}`, en: `My time zone ${viewerOffset}` })}</option>
              <option value="source">{tr({ zh: `原始时区 ${sourceOffset}`, en: `Original time zone ${sourceOffset}` })}</option>
            </select>
            <ChevronDown size={14} aria-hidden />
          </div>
        </div>
      )}
    </div>
  );
}
