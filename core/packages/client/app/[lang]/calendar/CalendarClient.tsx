'use client';

// /calendar —— 登录用户的个人日历。
//
// 结构和 Google 日历一致:左栏(迷你月历 + 我的日历 + 邀请)、顶栏(今天 / 翻页 / 标题 /
// 搜索 / 视图)、主区是 FullCalendar 的月 / 周 / 日 / 4 天 / 年 / 日程六个视图。
//
// 三条边界值得记住:
//   1. 数据源是「主事件 + 重复规则」,格子里的块是客户端展开的(lib/calendar-store);
//   2. 改重复事件一定先问作用域(此次 / 此后 / 全部),拖拽也一样 —— 不问就等于替用户
//      做了不可逆的决定;
//   3. 事件自带时区,设置可以切「显示时区」,两者不是一回事:出差时把显示时区切到当地,
//      北京时间的会自动落到当地钟点上,事件本身不动。

import BackHome from '@/components/BackHome';
import { userErrorMessage } from '@/lib/user-error';
import MoreToggle from '@/components/MoreToggle';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryState, parseAsString, parseAsStringEnum } from 'nuqs';
import { CalendarDays, ChevronLeft, ChevronRight, Columns3, Download, ExternalLink, List, Menu, Plus, Search, Settings, Share2, Square, Undo2, Upload, X } from '@app-foundation/icons/lucide';
import { ContinuousInsetCorner, SidebarToggle } from '@app-foundation/navigation-ui';
import '@app-foundation/navigation-ui/navigation.css';
import AppLink from '@/components/AppLink';
import { ListSelect } from '@/components/ListSelect';
import { ClearButton } from '@/components/ClearButton';
import { getAuthUser, useAuthUser, nextQuery } from '@/lib/auth-store';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useModalBackdrop } from '@/hooks/useModalDismiss';
import { DateTime } from 'luxon';
import { tr, useLang } from '@/i18n/tr';
import { useDisplayTimeZone } from '@/lib/display-time-zone';
import { isValidZone, formatOffset, zoneOffsetMinutes } from '@cuberoot/shared/tz';
import { calendarCompetitionId, eventsToIcs, type CalEvent, type CalendarImport, type EditScope } from '@cuberoot/shared/calendar';
import { colorHex, readableInk } from '@/lib/calendar-colors';
import { useEffectiveTheme } from '@/lib/theme';
import { calendarClockZone, calendarZoneLabel, calendarZoneSelectItems } from '@/lib/tz-zones';
import { useStore } from 'zustand';
import { expandRange, parseOccurrenceKey, createCalendarStore } from '@/lib/calendar-store';
import { exportIcs, fetchEvents, listImports, undoEventDeletion, undoImport } from '@/lib/calendar-api';
import { importCalendarFile, type ImportProgress } from './_lib/import';
import CalendarGrid, { type GridHandle, type GridRange } from '@/components/calendar/CalendarGrid';
import EventDialog, { type DialogDraft } from './_components/EventDialog';
import ShareDialog from './_components/ShareDialog';
import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
import ScopePrompt from './_components/ScopePrompt';
import Sidebar from './_components/Sidebar';
import MobileMonthPicker from './_components/MobileMonthPicker';
import CalendarSearch from './_components/CalendarSearch';
import { EMPTY_SEARCH_FILTERS, searchOccurrences, searchWindow, type SearchFilters } from './_lib/search';
import CalendarSettings, { SETTINGS_SECTIONS } from './_components/CalendarSettings';
import GoogleBackupPanel from './_components/GoogleBackupPanel';
import { readGoogleBackup, reviewGoogleBackup, type GoogleImportReview } from '@/lib/google-calendar-backup';
import { localizeCompName } from '@/lib/comp-localize';
import { useWcaCalendar } from './_lib/useWcaCalendar';
import {
  dayKeyIn, dayStart, defaultEventEnd, formatClock, formatLongDate, rangeTitle, toFcEvents,
  VIEW_KEYS, VIEW_LABELS, isViewKey, type ViewKey,
} from '@/lib/calendar-format';
import './calendar.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const DAY = 86_400_000;

/** 拖拽 / 缩放后待确认的改动(重复事件要先问作用域)。 */
interface PendingMove {
  id: number;
  occurrence: number;
  start: number;
  end: number;
  allDay: boolean;
  revert: () => void;
}

export default function CalendarClient() {
  const user = useAuthUser();
  return <AccountCalendar key={user?.uid ?? user?.wcaId} user={user} />;
}

function AccountCalendar({ user }: { user: ReturnType<typeof useAuthUser> }) {
  const lang = useLang();
  const isZh = lang === 'zh';
  const theme = useEffectiveTheme();
  const eventColor = useCallback((key: string) => colorHex(key, theme), [theme]);
  const isMobile = useIsMobile(900);
  const gridRef = useRef<GridHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [calendarStore] = useState(createCalendarStore);
  const store = useStore(calendarStore);
  const isCurrentOwner = useCallback(() => {
    const current = getAuthUser();
    if (!user || !current) return false;
    return user.uid !== undefined ? current.uid === user.uid : !!user.wcaId && current.wcaId === user.wcaId;
  }, [user]);
  const { calendars, events, hidden, prefs, share, me } = store;

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const { zone: displayTz } = useDisplayTimeZone();

  // ── URL 状态 ────────────────────────────────────────────────────────────
  const [viewParam, setViewParam] = useQueryState(
    'view',
    parseAsStringEnum([...VIEW_KEYS]).withDefault('timeGridWeek').withOptions({ history: 'replace' }),
  );
  const [eventParam, setEventParam] = useQueryState('event', parseAsString);
  const [dateParam, setDateParam] = useQueryState('d', parseAsString.withDefault(''));
  const view: ViewKey = isViewKey(viewParam) ? viewParam : 'timeGridWeek';

  // URL 未指定视图时使用保存的偏好，默认周视图；replace 不增加返回历史。
  const pickedStartView = useRef(false);
  useEffect(() => {
    if (!mounted || !store.ready || pickedStartView.current) return;
    pickedStartView.current = true;
    if (new URLSearchParams(window.location.search).has('view')) return;
    const startView = isViewKey(prefs.view) ? prefs.view : 'timeGridWeek';
    void setViewParam(startView, { history: 'replace' });
  }, [mounted, store.ready, prefs.view, setViewParam]);

  // 首帧用 URL 里的日期,之后的跳转走 FullCalendar 自己的 API(不重建视图)。
  const initialDate = useMemo(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) return dayStart(displayTz, dateParam);
    return mounted ? Date.now() : Date.UTC(2000, 0, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只取首帧值:之后靠 gotoDate 跳,重算会把视图弹回今天
  }, [mounted]);

  const [range, setRange] = useState<GridRange>({ start: Date.UTC(2000, 0, 1), end: Date.UTC(2000, 0, 2), anchor: Date.UTC(2000, 0, 1) });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mobileSidebarOpen = isMobile && sidebarOpen;
  const sidebarBackdrop = useModalBackdrop(() => setSidebarOpen(false));
  const [mobileSearch, setMobileSearch] = useState(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const [pickerMonth, setPickerMonth] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState('');
  const monthExpanded = isMobile && pickerMonth !== null;
  const dataFrom = monthExpanded ? Math.min(range.start, dayStart(displayTz, pickerMonth)) : range.start;
  const dataTo = monthExpanded ? Math.max(range.end, dayStart(displayTz, DateTime.fromISO(pickerMonth).plus({ months: 1 }).toISODate()!)) : range.end;
  const [settingsSection, setSettingsSection] = useQueryState('settings', parseAsStringEnum([...SETTINGS_SECTIONS]));
  const settingsOpen = settingsSection !== null;
  const closeSettings = useCallback(() => { void setSettingsSection(null); }, [setSettingsSection]);
  const setBtnRef = useRef<HTMLButtonElement>(null);
  // 导入记录只在真去看设置时才拉 —— 首屏没人关心,不该多一个请求。
  useEffect(() => {
    if (settingsSection !== 'import') return;
    void listImports().then(setImports).catch(() => { /* 没登录 / 离线时不打扰 */ });
  }, [settingsSection]);

  const [query, setQuery] = useState('');
  const [desktopSearch, setDesktopSearch] = useState(false);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [searchData, setSearchData] = useState<{ key: string; events: CalEvent[]; error: string }>({ key: '', events: [], error: '' });
  const closeSearch = useCallback(() => {
    setDesktopSearch(false); setMobileSearch(false); setQuery('');
    setSearchFilters(EMPTY_SEARCH_FILTERS); setFiltersApplied(false);
  }, []);
  useEffect(() => {
    if (mobileSearch && isMobile) mobileSearchRef.current?.focus();
  }, [mobileSearch, isMobile]);
  const [dialog, setDialog] = useState<DialogDraft | null>(null);
  const todayKey = now ? dayKeyIn(displayTz, now) : '';
  const owner = user?.wcaId || (user?.uid ? `u${user.uid}` : '');
  const wca = useWcaCalendar(mounted && store.ready && store.loadedTo > 0 && me?.key === owner ? owner : '', todayKey, store.reload);
  const [shareOpen, setShareOpen] = useState(false);
  const communityDisabled = useInstalledCommunityDisabled();
  const currentShare = useRef(share);
  currentShare.current = share;
  const sharedCalendarWriteBlocked = useCallback(() => {
    if (!installedCommunityDisabled() || !currentShare.current?.enabled) return false;
    setToast(tr({ zh: '关闭对外展示后即可编辑。', en: 'Turn off public sharing to edit.' }));
    return true;
  }, []);
  useEffect(() => {
    if (communityDisabled) setShareOpen(false);
  }, [communityDisabled]);
  const [saving, setSaving] = useState(false);
  const [scopeAsk, setScopeAsk] = useState<{ mode: 'edit' | 'delete'; run: (s: EditScope) => void } | null>(null);
  const [lastChange, setLastChange] = useState<{
    kind: 'move'; updated: CalEvent; start: number; end: number; allDay: boolean; occurrence: number;
  } | { kind: 'delete'; token: string; occurrence: number } | null>(null);
  const moveLock = useRef(false);
  const [moving, setMoving] = useState(false);
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const [toast, setToast] = useState('');
  /** 导入中的进度;非 null = 正在导。几千条要跑十几批,没进度会以为卡死了。 */
  const [importing, setImporting] = useState<ImportProgress | null>(null);
  /** 最近几次导入,用来整批撤销(导错时区 / 导错文件时不必一条条删)。 */
  const [imports, setImports] = useState<CalendarImport[]>([]);
  const [undoingId, setUndoingId] = useState<number | null>(null);

  // ── 加载 ────────────────────────────────────────────────────────────────
  const signedIn = !!user;
  useEffect(() => {
    if (mounted && signedIn) void store.init(displayTz);
  }, [mounted, signedIn, displayTz, store.init]);

  useEffect(() => {
    if (!store.ready) return;
    void store.ensureRange(dataFrom, dataTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.ready, dataFrom, dataTo]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  // ── 展开成格子里的块 ────────────────────────────────────────────────────
  const occurrences = useMemo(() => expandRange({
    events, hidden, from: dataFrom, to: dataTo,
    meKey: me?.key, showDeclined: prefs.showDeclined,
  }), [events, hidden, dataFrom, dataTo, me?.key, prefs.showDeclined]);

  const calColor = useCallback((id: number) => {
    const c = calendars.find((x) => x.id === id);
    return eventColor(c?.color ?? 'peacock');
  }, [calendars, eventColor]);

  const fcEvents = useMemo(() => {
    const names = new Map(wca.competitions.map((c) => [
      c.id,
      { raw: c.name, display: localizeCompName(c.id, c.name, isZh, { date: c.start_date }) },
    ]));
    return toFcEvents({
      occurrences, calendarColor: calColor, colorHex: eventColor, readableInk, meKey: me?.key ?? '',
      eventTitle: (e) => {
        const match = names.get(calendarCompetitionId(e.description) ?? '');
        return match?.raw === e.title ? match.display : e.title;
      },
    });
  }, [occurrences, calColor, eventColor, me?.key, wca.competitions, isZh]);

  // 迷你月历上的「这天有事」小点:按显示时区归日。
  const busyDays = useMemo(() => {
    const set = new Set<string>();
    for (const o of occurrences) set.add(dayKeyIn(displayTz, o.start));
    return set;
  }, [occurrences, displayTz]);

  const invites = useMemo(
    () => events.filter((e) => e.guests.some((g) => g.key === me?.key && g.status === 'pending')),
    [events, me?.key],
  );

  // ── 搜索 ────────────────────────────────────────────────────────────────
  const searchActive = !!query.trim() || filtersApplied;
  const searchDates = searchWindow(searchFilters, todayKey || '2000-01-01', displayTz);
  const searchKey = `${owner}:${searchDates.from}:${searchDates.to}`;
  const searchLoading = searchActive && searchDates.valid && searchData.key !== searchKey;
  useEffect(() => {
    if (!searchActive || !store.ready || !owner || !searchDates.valid) return;
    const controller = new AbortController();
    void fetchEvents(searchDates.from, searchDates.to, controller.signal).then(data => {
      if (!controller.signal.aborted) setSearchData({ key: searchKey, events: data.events, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setSearchData({ key: searchKey, events: [], error: String(error instanceof Error ? error.message : error) });
    });
    return () => controller.abort();
  }, [searchActive, store.ready, owner, searchDates.valid, searchDates.from, searchDates.to, searchKey]);
  const results = useMemo(() => {
    if (!searchActive || !searchDates.valid || searchData.key !== searchKey || searchData.error) return [];
    return searchOccurrences(searchData.events, query, searchFilters, hidden, searchDates.from, searchDates.to);
  }, [searchActive, searchDates.valid, searchDates.from, searchDates.to, searchData, searchKey, query, searchFilters, hidden]);

  // ── 打开弹窗 ────────────────────────────────────────────────────────────
  const defaultCalendarId = calendars[0]?.id ?? 0;

  const openCreate = useCallback((start: number, end: number, allDay: boolean) => {
    setDialog({
      id: 0,
      calendarId: defaultCalendarId,
      status: 'confirmed',
      title: '', description: '', location: '',
      allDay, start, end,
      tz: displayTz,
      rrule: '', color: '', reminders: [30], guests: [],
    });
  }, [defaultCalendarId, displayTz]);

  const openEventByKey = useCallback((key: string) => {
    const parsed = parseOccurrenceKey(key);
    if (!parsed) return;
    const e = events.find((x) => x.id === parsed.id) ?? searchData.events.find((x) => x.id === parsed.id);
    if (!e) return;
    const dur = e.end - e.start;
    const mine = e.guests.find((g) => g.key === me?.key);
    setDialog({
      id: e.id,
      calendarId: e.calendarId,
      status: e.status ?? 'confirmed',
      title: e.title,
      description: e.description,
      location: e.location,
      allDay: e.allDay,
      // 点的是哪一次就编辑哪一次的时间,而不是序列首次的时间。
      start: parsed.start,
      end: parsed.start + dur,
      tz: e.tz,
      rrule: e.rrule,
      color: e.color,
      reminders: e.reminders,
      guests: e.guests,
      occurrenceMs: parsed.start,
      readOnly: !!e.ownerKey && !!me?.key && e.ownerKey !== me.key,
      myRsvp: mine?.status,
    });
  }, [events, searchData.events, me?.key]);

  const openSavedEvent = useCallback((e: CalEvent) => {
    openEventByKey(`${e.id}:${e.start}`);
  }, [openEventByKey]);

  // WCA links point to the saved event, including events on a hidden calendar.
  // Consume once after this owner's events load. Only an explicit save can change it.
  useEffect(() => {
    if (!eventParam || !owner || me?.key !== owner || !store.ready) return;
    const target = events.find(e => String(e.id) === eventParam && e.ownerKey === owner);
    if (!target && (!store.loadedTo || !/^\d{4}-\d{2}-\d{2}$/.test(dateParam) || store.loading || store.error)) return;
    if (!target) {
      const day = dayStart(displayTz, dateParam);
      if (!(day >= store.loadedFrom && day < store.loadedTo)) return;
      setToast(tr({ zh: '未找到原日程', en: 'Saved event not found' }));
    } else if (!dialog) openSavedEvent(target);
    void setEventParam(null);
  }, [eventParam, owner, me?.key, store.ready, events, store.loadedTo, dateParam, store.loading,
    store.error, displayTz, store.loadedFrom, dialog, openSavedEvent, setEventParam]);

  // ── 落库 ────────────────────────────────────────────────────────────────
  const draftToPayload = (d: DialogDraft) => ({
    calendarId: d.calendarId,
    status: d.status,
    title: d.title,
    description: d.description,
    location: d.location,
    allDay: d.allDay,
    start: d.start,
    end: d.end,
    tz: d.tz,
    rrule: d.rrule,
    color: d.color,
    reminders: d.reminders,
    guestKeys: d.guests.map((g) => g.key),
    occurrenceMs: d.occurrenceMs,
  });

  const doSave = useCallback(async (d: DialogDraft, scope: EditScope) => {
    if (sharedCalendarWriteBlocked()) return;
    setSaving(true);
    try {
      if (d.id === 0) await store.addEvent(draftToPayload(d));
      else await store.patchEvent(d.id, draftToPayload(d), scope);
      setLastChange(null);
      setDialog(null);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedCalendarWriteBlocked]);

  const onSave = useCallback((d: DialogDraft) => {
    const original = events.find((x) => x.id === d.id);
    // 已有的重复事件才需要问作用域;新建的、单次的直接存。
    if (d.id > 0 && original?.rrule && original.seriesId == null) {
      setScopeAsk({ mode: 'edit', run: (scope) => { setScopeAsk(null); void doSave(d, scope); } });
      return;
    }
    void doSave(d, 'all');
  }, [events, doSave]);

  const onDelete = useCallback((d: DialogDraft) => {
    const original = events.find((x) => x.id === d.id);
    const remove = async (scope: EditScope): Promise<void> => {
      if (moveLock.current || sharedCalendarWriteBlocked()) return;
      moveLock.current = true;
      setSaving(true);
      try {
        const token = await store.removeEvent(d.id, scope, d.occurrenceMs);
        setLastChange({ kind: 'delete', token, occurrence: d.occurrenceMs ?? d.start });
        setDialog(null);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        moveLock.current = false;
        setSaving(false);
      }
    };
    if (original?.rrule && original.seriesId == null) {
      setScopeAsk({ mode: 'delete', run: (scope) => { setScopeAsk(null); void remove(scope); } });
      return;
    }
    void remove('all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, sharedCalendarWriteBlocked]);

  /** 拖拽 / 缩放落地。重复事件先问作用域,取消就把块弹回原位。 */
  const applyMove = useCallback(async (mv: PendingMove, scope: EditScope) => {
    if (moveLock.current || sharedCalendarWriteBlocked()) { mv.revert(); return; }
    const e = events.find((x) => x.id === mv.id);
    if (!e) return;
    // 全天块的落点由显示时区给出,但事件的「整日」锚在它自己的时区上,换算回去再存。
    const start = mv.allDay ? dayStart(e.tz, dayKeyIn(displayTz, mv.start)) : mv.start;
    const end = mv.allDay ? dayStart(e.tz, dayKeyIn(displayTz, mv.end)) : mv.end;
    moveLock.current = true;
    setMoving(true);
    try {
      const updated = await store.patchEvent(mv.id, {
        calendarId: e.calendarId,
        start,
        end: Math.max(end, start + (mv.allDay ? DAY : 60_000)),
        allDay: mv.allDay,
        occurrenceMs: mv.occurrence,
      }, scope);
      // A single occurrence or a split series has its own row after the move.
      const originalStart = updated.id === e.id ? e.start : mv.occurrence;
      setLastChange({ kind: 'move', updated, start: originalStart, end: originalStart + e.end - e.start,
        allDay: e.allDay, occurrence: mv.occurrence });
    } catch (err) {
      mv.revert();
      setToast((err as Error).message);
    } finally {
      moveLock.current = false;
      setMoving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, displayTz, sharedCalendarWriteBlocked]);

  async function undoLastChange() {
    if (!lastChange || moveLock.current || !isCurrentOwner() || sharedCalendarWriteBlocked()) return;
    moveLock.current = true;
    setMoving(true);
    try {
      if (lastChange.kind === 'delete') {
        await undoEventDeletion(lastChange.token);
        await store.reload();
        setToast(tr({ zh: '已恢复删除的日程', en: 'Deleted event restored' }));
      } else {
        const { updated, start, end, allDay } = lastChange;
        const current = events.find(event => event.id === updated.id);
        if (current && (current.start !== updated.start || current.end !== updated.end || current.allDay !== updated.allDay)) {
          setLastChange(null);
          setToast(tr({ zh: '日程时间已再次更改', en: 'The event time has changed again' }));
          return;
        }
        await store.patchEvent(updated.id, { calendarId: current?.calendarId ?? updated.calendarId, start, end, allDay }, 'all');
        setToast(tr({ zh: '已恢复原来的日程时间', en: 'Original event time restored' }));
      }
      setLastChange(null);
      gotoDate(lastChange.occurrence);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      moveLock.current = false;
      setMoving(false);
    }
  }

  const onEventMove = useCallback((key: string, start: number, end: number, allDay: boolean, revert: () => void) => {
    const parsed = parseOccurrenceKey(key);
    if (!parsed) { revert(); return; }
    const e = events.find((x) => x.id === parsed.id);
    if (!e) { revert(); return; }
    const mv: PendingMove = { id: parsed.id, occurrence: parsed.start, start, end, allDay, revert };
    if (e.rrule && e.seriesId == null) {
      setPendingMove(mv);
      setScopeAsk({
        mode: 'edit',
        run: (scope) => { setScopeAsk(null); setPendingMove(null); void applyMove(mv, scope); },
      });
      return;
    }
    void applyMove(mv, 'all');
  }, [events, applyMove]);

  // ── 导入 / 导出 ──────────────────────────────────────────────────────────
  const [backupReview, setBackupReview] = useState<{ file: File; review: GoogleImportReview } | null>(null);
  useEffect(() => { setBackupReview(null); }, [settingsOpen, user?.uid]);
  const onImportFile = useCallback(async (file: File, confirmed = false) => {
    if (sharedCalendarWriteBlocked()) return;
    setImporting({ done: 0, total: 0 });
    try {
      if (!confirmed) {
        const backup = await readGoogleBackup(file);
        if (backup) {
          setBackupReview({ file, review: reviewGoogleBackup(backup) });
          return;
        }
      }
      setBackupReview(null);
      const r = await importCalendarFile({
        file,
        tz: displayTz,
        calendars,
        defaultCalendarId,
        isCurrentOwner,
        onProgress: setImporting,
      });
      if (r.added === 0 && r.failed === 0) {
        setToast(tr({ zh: '没读出任何日程', en: 'No events found in that file' }));
        return;
      }
      await store.reload();
      setImports(await listImports().catch(() => []));
      // 落进哪几个日历要说 —— 一份 Google 导出会铺开成好几列,不讲一声会以为没导进来。
      const into = r.calendars.length
        ? tr({ zh: ` → ${r.calendars.join('、')}`, en: ` → ${r.calendars.join(', ')}` })
        : '';
      setToast(tr({
        zh: `导入 ${r.added} 条${r.failed ? `,${r.failed} 条跳过` : ''}${into}`,
        en: `Imported ${r.added}${r.failed ? `, skipped ${r.failed}` : ''}${into}`,
      }));
    } catch (e) {
      const message = (e as Error).message;
      setToast(message === 'calendar_event_status_upgrade_required'
        ? tr({ zh: '服务器尚不支持待定状态，未开始导入。', en: 'Import did not start because the server does not yet support tentative events.' })
        : message === 'calendar_color_upgrade_required' || message === 'calendar_color_not_supported'
        ? tr({ zh: '服务器尚未更新到支持完整颜色的版本，已停止导入以免丢色。请更新后重试。', en: 'The server needs the full-color update. Import stopped to avoid losing colors. Please retry after it is updated.' })
        : message.startsWith('google_')
          ? tr({ zh: '备份不完整、格式不兼容或包含无法恢复的数据，请重新导出；尚未开始导入。', en: 'The backup is incomplete, incompatible or cannot be restored. Export it again; import has not started.' })
          : message);
    } finally {
      setImporting(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultCalendarId, displayTz, calendars, sharedCalendarWriteBlocked, isCurrentOwner]);

  // 撤销一次导入。整批走服务端一条 DELETE —— 几千条事件靠前端逐条删既慢又会半途而废。
  const onUndoImport = useCallback(async (im: CalendarImport) => {
    setUndoingId(im.id);
    try {
      const r = await undoImport(im.id);
      await store.reload();
      setImports(await listImports().catch(() => []));
      setToast(tr({
        zh: `已撤销 ${r.removedEvents} 条${r.removedCalendars ? `,并删掉 ${r.removedCalendars} 个空日历` : ''}`,
        en: `Removed ${r.removedEvents} events${r.removedCalendars ? `, and ${r.removedCalendars} now-empty calendars` : ''}`,
      }));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUndoingId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onExport = useCallback(async () => {
    try {
      // 服务端出的 ICS 才带完整 VTIMEZONE 与全部日历;拿不到就用当前窗口兜底。
      const text = await exportIcs().catch(() => eventsToIcs({
        name: 'CubeRoot', tz: displayTz, events,
      }));
      if (!isCurrentOwner()) return;
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cuberoot-calendar.ics';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast((e as Error).message);
    }
  }, [events, displayTz, isCurrentOwner]);

  // ── 导航 ────────────────────────────────────────────────────────────────
  const gotoDate = useCallback((ms: number) => {
    setSelectedDay(dayKeyIn(displayTz, ms));
    gridRef.current?.gotoDate(ms);
    void setDateParam(dayKeyIn(displayTz, ms));
  }, [displayTz, setDateParam]);

  const onRangeChange = useCallback((r: GridRange) => {
    setRange(r);
    void setDateParam(dayKeyIn(displayTz, r.anchor));
  }, [displayTz, setDateParam]);

  // 点一下空白格。年视图的格子只有二十几像素,点它多半是想去那天看看,不是想在那儿
  // 建个全天日程(Google 同样是跳转);其余视图按点中的位置起一条 —— 时间格 1 小时,
  // 全天 / 月格一整天,和拖一格出来的时长一致。
  /** 「创建」/ 悬浮钮 / C：从下一个整点起，应用默认时长。 */
  const openCreateNow = useCallback(() => {
    const base = new Date();
    base.setMinutes(0, 0, 0);
    const start = base.getTime() + 3600_000;
    openCreate(start, defaultEventEnd(start, false, prefs.defaultDuration, displayTz), false);
  }, [openCreate, prefs.defaultDuration, displayTz]);

  /** 表头日期数字:切到日视图并停在那天。 */
  const onDayLink = useCallback((ms: number) => {
    void setViewParam('timeGridDay');
    gotoDate(ms);
  }, [setViewParam, gotoDate]);

  const onDateClick = useCallback((ms: number, allDay: boolean) => {
    if (view === 'multiMonthYear') {
      void setViewParam('timeGridDay');
      gotoDate(ms);
      return;
    }
    openCreate(ms, defaultEventEnd(ms, allDay, prefs.defaultDuration, displayTz), allDay);
  }, [view, setViewParam, gotoDate, openCreate, prefs.defaultDuration, displayTz]);

  const calendarOverlayOpen = Boolean(dialog || shareOpen || scopeAsk || settingsOpen);
  const closeCalendarOverlay = () => {
    if (mobileSearch || desktopSearch) { closeSearch(); return; }
    if (calendarOverlayOpen) return;
    if (sidebarOpen) setSidebarOpen(false);
    else if (monthExpanded) setPickerMonth(null);
  };

  const zoneItems = useMemo(() => calendarZoneSelectItems(isZh, new Date()), [isZh]);
  const timeZones = useMemo(() => {
    if (!prefs.showOtherZones || !prefs.secondaryTz) return undefined;
    const candidates = [
      { tz: prefs.thirdTz, label: prefs.thirdTzLabel },
      { tz: prefs.secondaryTz, label: prefs.secondaryTzLabel },
    ].filter(zone => zone.tz && isValidZone(zone.tz) && zone.tz !== displayTz);
    const seen = new Set<string>();
    return [...candidates, { tz: displayTz, label: prefs.tzLabel }]
      .filter(zone => { if (seen.has(zone.tz)) return false; seen.add(zone.tz); return true; })
      .map(zone => {
        const at = new Date(range.anchor);
        return { tz: zone.tz, label: zone.label.trim() || calendarZoneLabel(calendarClockZone(zone.tz, at), isZh, at) };
      });
  }, [prefs.showOtherZones, prefs.secondaryTz, prefs.secondaryTzLabel, prefs.thirdTz, prefs.thirdTzLabel, prefs.tzLabel, displayTz, isZh, range.anchor]);

  // ── 未登录 ──────────────────────────────────────────────────────────────
  const loginHref = `/account${nextQuery(`${lang === 'zh' ? '/zh' : ''}/calendar`)}`;
  const rangeStartKey = dayKeyIn(displayTz, range.start);
  const rangeEndKey = dayKeyIn(displayTz, range.end);
  const focusKey = selectedDay >= rangeStartKey && selectedDay < rangeEndKey ? selectedDay
    : todayKey >= rangeStartKey && todayKey < rangeEndKey ? todayKey : dayKeyIn(displayTz, range.anchor);
  const mobileMonthDate = DateTime.fromISO(pickerMonth ?? focusKey);
  const mobileMonthLabel = tr({ zh: `${mobileMonthDate.month}月`, en: mobileMonthDate.setLocale('en').toFormat('LLLL') });
  const mobileViews = [
    { key: 'listMonth', icon: List }, { key: 'timeGridDay', icon: Square },
    { key: 'threeDay', icon: Columns3 }, { key: 'timeGridWeek', icon: Columns3 },
    { key: 'dayGridMonth', icon: CalendarDays },
  ] as const;
  const undoButton = (mobile: boolean) => (
    <button type="button" className={mobile ? 'cal-mobile-action cal-mobile-tool cal-undo-move' : 'cal-icon-btn cal-undo-move'}
      disabled={!lastChange || moving || saving} onClick={undoLastChange}
      aria-label={lastChange?.kind === 'delete'
        ? tr({ zh: '撤回删除日程', en: 'Undo event deletion' })
        : tr({ zh: '撤回日程改动', en: 'Undo calendar change' })}>
      <Undo2 size={mobile ? 23 : 18} aria-hidden />
    </button>
  );

  if (mounted && !user) {
    return (
      <div className="cal-page">
        <div className="cal-topbar">
          <BackHome />
          <h1 className="cal-brand"><CalendarDays size={20} aria-hidden />{tr({ zh: '日历', en: 'Calendar' })}</h1>
          <span className="cal-foot-gap" />
        </div>
        <div className="cal-empty">
          <p>{tr({ zh: '登录后就能用自己的日历,并按需公开分享。', en: 'Log in to keep your own calendar and share it when you want to.' })}</p>
          <AppLink className="cal-btn is-primary" href={loginHref} prefetch={false}>
            {tr({ zh: '去登录', en: 'Log in' })}
          </AppLink>
        </div>
      </div>
    );
  }

  return (
    <div className={`cal-page${settingsOpen ? ' cal-page--settings' : ''}${prefs.sidebarCollapsed ? ' sidebar-collapsed' : ''}${mobileSearch && isMobile ? ' cal-page--search' : ''}${monthExpanded ? ' cal-page--month-expanded' : ''}`}>
      <div className="cal-mobile-topbar" inert={mobileSidebarOpen}>
        {mobileSearch ? <>
          {/* allow-manual-search: 仅关闭搜索页面，结果已由输入实时更新。 */}
          <button type="button" className="cal-mobile-action cal-mobile-glass cal-mobile-back" aria-label={tr({ zh: '关闭搜索', en: 'Close search' })} onClick={closeSearch}><ChevronLeft size={26} aria-hidden /></button>
          <input autoComplete="off" ref={mobileSearchRef} className="cal-mobile-search-input" type="search" value={query} placeholder={tr({ zh: '搜索', en: 'Search' })} aria-label={tr({ zh: '搜索日程', en: 'Search events' })} onChange={(e) => setQuery(e.target.value)} />
          {query && <ClearButton onClick={() => setQuery('')} />}
        </> : <>
          <BackHome className="cal-mobile-action" />
          <button type="button" className="cal-mobile-action cal-mobile-glass cal-mobile-menu" aria-label={tr({ zh: '侧栏', en: 'Sidebar' })} aria-controls="calendar-sidebar" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu size={25} aria-hidden /></button>
          <MoreToggle type="button" className="cal-mobile-action cal-mobile-month-toggle" expanded={monthExpanded} aria-controls="cal-mobile-month" onClick={() => setPickerMonth(monthExpanded ? null : `${focusKey.slice(0, 7)}-01`)}>
            <span>{mounted ? mobileMonthLabel : ''}</span>
          </MoreToggle>
          <div className="cal-mobile-glass cal-mobile-tools">
            {undoButton(true)}
            {/* allow-manual-search: 仅打开搜索页面，输入 onChange 实时筛选日程。 */}
            <button type="button" className="cal-mobile-action cal-mobile-tool" aria-label={tr({ zh: '搜索日程', en: 'Search events' })} onClick={() => { setMobileSearch(true); setPickerMonth(null); }}><Search size={25} aria-hidden /></button>
            <button type="button" className="cal-mobile-action cal-mobile-tool cal-mobile-today" aria-label={tr({ zh: '今天', en: 'Today' })} onClick={() => { if (now) gotoDate(now); setPickerMonth(null); }}><span>{todayKey ? Number(todayKey.slice(-2)) : ''}</span></button>
          </div>
          <AppLink href="/account" className="cal-mobile-avatar" prefetch={false} aria-label={tr({ zh: '账号', en: 'Account' })}>
            {user?.avatar ? <img src={user.avatar} alt="" /> : <span>{user?.name?.slice(0, 1) || 'C'}</span>}
          </AppLink>
        </>}
      </div>
      {monthExpanded && <MobileMonthPicker inert={mobileSidebarOpen} monthKey={pickerMonth} selectedKey={focusKey} todayKey={todayKey} tz={displayTz} weekStart={prefs.weekStart} events={fcEvents} onMonth={setPickerMonth}
        onPick={(key) => { gotoDate(dayStart(displayTz, key)); setPickerMonth(null); }} />}
      <div className={`cal-topbar cal-desktop-topbar${desktopSearch ? ' is-searching' : ''}`}>
        <BackHome />
        <SidebarToggle collapsed={prefs.sidebarCollapsed}
          onToggle={() => store.setPrefs({ sidebarCollapsed: !prefs.sidebarCollapsed })}
          showLabel={tr({ zh: '显示侧栏', en: 'Show sidebar' })}
          hideLabel={tr({ zh: '隐藏侧栏', en: 'Hide sidebar' })} controls="calendar-sidebar" />
        <h1 className="cal-brand">
          <CalendarDays size={20} aria-hidden />
          {tr({ zh: '日历', en: 'Calendar' })}
        </h1>

        <button type="button" className="cal-btn" onClick={() => gridRef.current?.today()}>
          {tr({ zh: '今天', en: 'Today' })}
        </button>
        <button type="button" className="cal-icon-btn" onClick={() => gridRef.current?.prev()} aria-label={tr({ zh: '上一页', en: 'Previous' })}>
          <ChevronLeft size={18} aria-hidden />
        </button>
        <button type="button" className="cal-icon-btn" onClick={() => gridRef.current?.next()} aria-label={tr({ zh: '下一页', en: 'Next' })}>
          <ChevronRight size={18} aria-hidden />
        </button>
        <span className="cal-range-title">
          {mounted ? rangeTitle(view, range.anchor, displayTz, isZh, range.start, range.end) : ''}
        </span>

        {undoButton(false)}
        <CalendarSearch open={desktopSearch} onOpen={() => setDesktopSearch(true)} onClose={closeSearch}
          query={query} onQuery={setQuery} filters={searchFilters} calendars={calendars}
          defaultFrom={searchWindow(EMPTY_SEARCH_FILTERS, todayKey || '2000-01-01', displayTz).fromKey}
          defaultTo={searchWindow(EMPTY_SEARCH_FILTERS, todayKey || '2000-01-01', displayTz).toKey}
          onApply={(value, filters) => { setQuery(value); setSearchFilters(filters); setFiltersApplied(true); }} />

        <ListSelect
          className="cal-view-select"
          items={VIEW_KEYS.map((v) => ({ value: v, label: tr(VIEW_LABELS[v]) }))}
          value={view}
          allLabel=""
          clearable={false}
          onChange={(v) => { if (isViewKey(v)) void setViewParam(v); }}
        />

        <button
          ref={setBtnRef}
          type="button"
          className="cal-icon-btn"
          aria-label={tr({ zh: '设置', en: 'Settings' })}
          aria-expanded={settingsOpen}
          onClick={() => { void setSettingsSection(settingsOpen ? null : 'general'); }}
        >
          <Settings size={17} aria-hidden />
        </button>
        {!communityDisabled && <button
          type="button"
          className="cal-icon-btn"
          aria-label={tr({ zh: '对外展示', en: 'Share' })}
          onClick={() => setShareOpen(true)}
        >
          <ExternalLink size={17} aria-hidden />
        </button>}
      </div>

      {communityDisabled && share?.enabled && <div role="status">
        <p>{tr({ zh: '关闭对外展示后即可编辑。', en: 'Turn off public sharing to edit.' })}</p>
        <button type="button" className="cal-btn" onClick={() => {
          void store.updateShare({ enabled: false }).catch((error: unknown) => setToast(userErrorMessage(error)));
        }}>{tr({ zh: '关闭对外展示', en: 'Turn off public sharing' })}</button>
      </div>}
      {settingsSection && (
        <CalendarSettings
          section={settingsSection}
          onSection={(section) => { void setSettingsSection(section); }}
          prefs={prefs}
          onPrefs={store.setPrefs}
          displayTz={displayTz}
          zoneItems={zoneItems}
          onClose={closeSettings}
        >
          <GoogleBackupPanel key={me?.key} disabled={importing != null} onFile={(file) => void onImportFile(file)} />
          {backupReview && <section className="cal-google-backup" aria-label={tr({ zh: '导入预览', en: 'Import preview' })}>
            <h4>{tr({ zh: '导入预览', en: 'Import preview' })}</h4>
            <p>{tr({ zh: `备份含 ${backupReview.review.archived} 条原始记录，其中 ${backupReview.review.cancelled} 条为取消记录。可导入 ${backupReview.review.sources.reduce((n, s) => n + s.events.length, 0)} 条日程。`, en: `The backup has ${backupReview.review.archived} raw records, including ${backupReview.review.cancelled} cancelled records. ${backupReview.review.sources.reduce((n, s) => n + s.events.length, 0)} events can be imported.` })}</p>
            <ul>{backupReview.review.sources.map((s, i) => <li key={i}>{s.name} — {s.tz}</li>)}</ul>
            <p className="cal-pop-hint">{tr({ zh: '导入时间、地点、标题、说明、支持的重复规则、弹窗提醒和活动颜色。参与人、会议、附件、扩展字段等原始信息保存在备份文件中，本站暂不恢复为对应功能；不会向参与人发送邀请。请保留备份包。', en: 'Imports times, locations, titles, descriptions, supported recurrence, popup reminders and event colors. Attendees, conferences, attachments and extra fields remain in the backup file and are not restored as active features. No invitations are sent. Keep the backup.' })}</p>
            {backupReview.review.skipped > 0 && <p role="alert">{tr({ zh: `${backupReview.review.skipped} 条记录的重复规则或时间暂不支持，将仅保留在备份中，不导入。`, en: `${backupReview.review.skipped} records use unsupported recurrence or times and will remain in the backup without being imported.` })}</p>}
            {backupReview.review.warnings.includes('legacy_calendar_palette') && <p role="alert">{tr({ zh: '部分日历使用 Google 旧版默认配色：原始色值已保留，但与 Google 现代主题的显示可能不同，需要核对。', en: 'Some calendars use legacy Google default colors. Original values are preserved, but their appearance may differ from Google’s modern theme and needs review.' })}</p>}
            {backupReview.review.warnings.some(w => ['text_limits', 'reminder_methods', 'reminder_limits'].includes(w)) && <p role="alert">{tr({ zh: '部分内容超过本站长度或提醒限制：标题/地点最多 300 字、说明 5000 字、最多 5 个提前 28 天以内的弹窗提醒。完整内容仍在备份文件中。', en: 'Some fields exceed site limits: titles/locations 300 characters, descriptions 5,000, and up to 5 popup reminders within 28 days. Full content remains in the backup file.' })}</p>}
            <p className="cal-pop-hint">{tr({ zh: '这是追加导入，重复导入会产生重复活动。可在下方“最近导入”撤销整批。', en: 'This adds events; importing again creates duplicates. Undo the batch under Recent imports below.' })}</p>
            <div className="cal-pop-actions">
              <button type="button" className="cal-btn" disabled={importing != null || !backupReview.review.sources.some(s => s.events.length)} onClick={() => void onImportFile(backupReview.file, true)}>{tr({ zh: '确认导入', en: 'Confirm import' })}</button>
              <button type="button" className="cal-btn" disabled={importing != null} onClick={() => setBackupReview(null)}>{tr({ zh: '取消', en: 'Cancel' })}</button>
            </div>
          </section>}
          <div className="cal-pop-actions">
            <button
              type="button"
              className="cal-btn"
              disabled={importing != null}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} aria-hidden />
              {/* total 还是 0 = 文件刚点开、zip 还没拆完,这时候报「0/0」像是坏了。 */}
              {importing && importing.total > 0
                ? tr({ zh: `导入中 ${importing.done}/${importing.total}`, en: `Importing ${importing.done}/${importing.total}` })
                : importing
                  ? <LoadingIndicator>{tr({ zh: '读取中…', en: 'Reading…' })}</LoadingIndicator>
                  : tr({ zh: '导入 .ics / .zip', en: 'Import .ics / .zip' })}
            </button>
            <button type="button" className="cal-btn" onClick={() => void onExport()}>
              <Download size={15} aria-hidden />
              {tr({ zh: '导出 .ics', en: 'Export .ics' })}
            </button>
          </div>
          <p className="cal-pop-hint">
            {tr({
              zh: '在电脑浏览器打开 Google 日历：⚙️ → 导入和导出 → 导出。手机 App 不支持导出。下载的 .zip 不用解压，直接导入即可，里面每个日历会各自成一列。',
              en: 'Open Google Calendar in a browser on your computer: ⚙️ → Import & export → Export. The mobile app does not support export. Import the downloaded .zip without unzipping it; each calendar inside becomes its own list.',
            })}
          </p>

          <p className="cal-pop-hint">
            {tr({
              zh: 'Google 网页普通导出的 .ics / .zip 没有颜色信息；需要保留颜色时，请使用上方“带颜色导出”。普通文件中新建日历使用灰色，已有日历保留当前配色。重复上传会追加活动，不会覆盖或去重。',
              en: 'Standard Google .ics / .zip exports omit colors. Use Export with colors above to preserve them. Ordinary file imports create gray calendars and keep existing calendar colors. Uploading again adds events without replacing or deduplicating them.',
            })}
          </p>

          {imports.length > 0 && (
            <div className="cal-imports">
              <span className="cal-field-label">{tr({ zh: '最近导入', en: 'Recent imports' })}</span>
              {imports.map((im) => (
                <div key={im.id} className="cal-import-row">
                  <span className="cal-import-what">
                    {im.source || tr({ zh: '未命名文件', en: 'Unnamed file' })}
                    <span className="cal-import-meta">
                      {tr({ zh: `${im.eventCount} 条`, en: `${im.eventCount} events` })}
                      {'  '}
                      {dayKeyIn(displayTz, im.createdAt)} {formatClock(im.createdAt, displayTz, prefs.hour24, isZh)}
                    </span>
                  </span>
                  {im.undone ? (
                    <span className="cal-import-meta">{tr({ zh: '已撤销', en: 'Undone' })}</span>
                  ) : (
                    <button
                      type="button"
                      className="cal-btn"
                      disabled={undoingId === im.id}
                      onClick={() => void onUndoImport(im)}
                    >
                      <Undo2 size={15} aria-hidden />
                      {undoingId === im.id
                        ? tr({ zh: '撤销中…', en: 'Undoing…' })
                        : tr({ zh: '撤销', en: 'Undo' })}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CalendarSettings>
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".ics,.zip,text/calendar,application/zip"
        className="cal-file-input"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void onImportFile(f);
        }}
      />

      <div className="cal-body">
        <div className="cal-sidebar-slot" data-expanded={isMobile ? sidebarOpen : !prefs.sidebarCollapsed} inert={isMobile ? !sidebarOpen : prefs.sidebarCollapsed}>
        <Sidebar
          mobile={isMobile}
          open={sidebarOpen}
          mobileHeader={<div className="cal-mobile-sidebar-head">
            <h2>CubeRoot {tr({ zh: '日历', en: 'Calendar' })}</h2>
            <nav className="cal-mobile-views" aria-label={tr({ zh: '日历视图', en: 'Calendar view' })}>
              {mobileViews.map(({ key, icon: Icon }) => <button key={key} type="button" className={`cal-mobile-view${view === key ? ' is-active' : ''}`} aria-pressed={view === key}
                onClick={() => { void setViewParam(key); store.setPrefs({ view: key }); setSidebarOpen(false); }}>
                <Icon size={21} aria-hidden />{tr(VIEW_LABELS[key])}
              </button>)}
            </nav>
            <AppLink href="/account" className="cal-mobile-account" prefetch={false}>
              <span className="cal-mobile-avatar">{user?.avatar ? <img src={user.avatar} alt="" /> : user?.name?.slice(0, 1)}</span>
              <span>{user?.name}</span>
            </AppLink>
          </div>}
          mobileFooter={<div className="cal-mobile-sidebar-foot">
            <button type="button" className="cal-mobile-footer-action" onClick={() => { setSidebarOpen(false); setPickerMonth(null); void setSettingsSection('general'); }}><Settings size={22} aria-hidden />{tr({ zh: '设置', en: 'Settings' })}</button>
            {!communityDisabled && <button type="button" className="cal-mobile-footer-action" onClick={() => { setSidebarOpen(false); setShareOpen(true); }}><Share2 size={22} aria-hidden />{tr({ zh: '对外展示', en: 'Share' })}</button>}
          </div>}
          calendars={calendars}
          hidden={hidden}
          anchor={range.anchor}
          tz={displayTz}
          weekStart={prefs.weekStart}
          todayKey={todayKey}
          busyDays={busyDays}
          invites={invites}
          onCreate={() => { openCreateNow(); if (isMobile) setSidebarOpen(false); }}
          onPickDate={(ms) => { gotoDate(ms); if (isMobile) setSidebarOpen(false); }}
          onToggle={store.toggleHidden}
          onAdd={() => { if (!sharedCalendarWriteBlocked()) void store.addCalendar({
            name: tr({ zh: '新日历', en: 'New calendar' }), color: 'flamingo', tz: displayTz,
          }).catch((e: unknown) => setToast(userErrorMessage(e))); }}
          onRename={(id, name) => { if (!sharedCalendarWriteBlocked()) void store.patchCalendar(id, { name }).catch((e: unknown) => setToast(userErrorMessage(e))); }}
          onRecolor={(id, color) => { if (!sharedCalendarWriteBlocked()) void store.patchCalendar(id, { color }).catch((e: unknown) => setToast(userErrorMessage(e))); }}
          onRemove={(id) => void store.removeCalendar(id).catch((e: unknown) => setToast(userErrorMessage(e)))}
          onOpenInvite={openSavedEvent}
        />
        </div>

        {mobileSidebarOpen && <div className="cal-scrim" aria-hidden {...sidebarBackdrop} />}

        <main className="cal-main" inert={mobileSidebarOpen}>
          <ContinuousInsetCorner className="cal-sidebar-corner" />
          {mounted && (
            <CalendarGrid
              ref={gridRef}
              view={view}
              tzLabel={
                // Google 那里写 GMT+08;站内一律 UTC+8(时区选择器就在上面一行,别两种写法)
                prefs.tzLabel.trim() || formatOffset(zoneOffsetMinutes(displayTz, new Date(range.anchor)))
              }
              timeZones={timeZones}
              initialDate={initialDate}
              events={fcEvents}
              tz={displayTz}
              isZh={isZh}
              hour24={prefs.hour24}
              weekStart={prefs.weekStart}
              weekends={prefs.weekends}
              weekNumbers={isMobile || prefs.weekNumbers}
              mobile={isMobile}
              headerExpanded={monthExpanded}
              trackpadZoom={!calendarOverlayOpen && !searchActive && !mobileSidebarOpen}
              keyboardShortcuts={{
                enabled: () => prefs.keyboardShortcuts && !calendarOverlayOpen && !sidebarOpen && !mobileSearch,
                onViewChange: (view) => { void setViewParam(view); },
                onCreate: openCreateNow,
                onSearch: () => { if (isMobile) setMobileSearch(true); else setDesktopSearch(true); },
                onHelp: () => { void setSettingsSection('shortcuts'); },
                onEscape: closeCalendarOverlay,
              }}
              editable
              onSelect={openCreate}
              onDayLink={onDayLink}
              onDateClick={onDateClick}
              onEventClick={openEventByKey}
              onEventMove={onEventMove}
              onRangeChange={onRangeChange}
            />
          )}

          {searchActive && (
            <div className="cal-results" data-site-surface="popover">
              <div className="cal-results-head">
                <span>{searchLoading ? tr({ zh: '正在搜索…', en: 'Searching…' }) : tr({ zh: `搜索结果 ${results.length}`, en: `${results.length} results` })}&ensp;{searchDates.fromKey} – {searchDates.toKey}</span>
                <button type="button" className="cal-icon-btn" onClick={closeSearch} aria-label={tr({ zh: '关闭', en: 'Close' })}>
                  <X size={16} aria-hidden />
                </button>
              </div>
              <ul>
                {results.slice(0, 200).map((o) => (
                  <li key={o.key}>
                    <button
                      type="button"
                      className="cal-result-row"
                      onClick={() => { gotoDate(o.start); openEventByKey(o.key); closeSearch(); }}
                    >
                      <span
                        className="cal-dot"
                        style={{ background: o.event.color ? eventColor(o.event.color) : calColor(o.event.calendarId) }}
                        aria-hidden
                      />
                      <span className="cal-result-when">
                        {formatLongDate(o.start, displayTz, isZh)}
                        {!o.event.allDay && ` ${formatClock(o.start, displayTz, prefs.hour24, isZh)}`}
                      </span>
                      <span className="cal-result-title">{o.event.title || tr({ zh: '(无标题)', en: '(No title)' })}</span>
                    </button>
                  </li>
                ))}
                {!searchDates.valid && <li className="cal-hint" role="alert">{tr({ zh: '请选择有效的日期范围，一次最多搜索 750 天。', en: 'Choose a valid date range of up to 750 days.' })}</li>}
                {searchData.key === searchKey && searchData.error && <li className="cal-hint" role="alert">{searchData.error}</li>}
                {results.length > 200 && <li className="cal-hint">{tr({ zh: '显示前 200 条结果，可缩小日期范围或增加筛选条件。', en: 'Showing the first 200 results. Narrow the date range or add filters.' })}</li>}
                {searchDates.valid && !searchLoading && !searchData.error && results.length === 0 && (
                  <li className="cal-hint">{tr({ zh: '所选日期范围内没有匹配的日程', en: 'No matching events in this date range' })}</li>
                )}
              </ul>
            </div>
          )}
        </main>
      </div>

      <button
        type="button"
        className="cal-fab"
        inert={mobileSidebarOpen}
        aria-label={tr({ zh: '新建日程', en: 'New event' })}
        onClick={openCreateNow}
      >
        <Plus size={22} aria-hidden />
      </button>

      {dialog && (
        <EventDialog
          draft={dialog}
          supportsEventStatus={store.supportsEventStatus}
          hour24={prefs.hour24}
          calendars={calendars}
          meKey={me?.key ?? ''}
          saving={saving}
          onSave={onSave}
          onDelete={onDelete}
          onRespond={dialog.readOnly ? (status) => {
            void store.respond(dialog.id, status).then(() => setDialog(null)).catch((e: unknown) => setToast(userErrorMessage(e)));
          } : undefined}
          onClose={() => setDialog(null)}
        />
      )}

      {!communityDisabled && shareOpen && share && (
        <ShareDialog
          share={share}
          calendars={calendars}
          lang={lang}
          onSave={async (patch) => { if (!installedCommunityDisabled()) await store.updateShare(patch); }}
          onRotate={async () => { if (!installedCommunityDisabled()) await store.rotateShare(); }}
          onClose={() => setShareOpen(false)}
        />
      )}

      {scopeAsk && (
        <ScopePrompt
          mode={scopeAsk.mode}
          onPick={scopeAsk.run}
          onClose={() => {
            pendingMove?.revert();
            setPendingMove(null);
            setScopeAsk(null);
          }}
        />
      )}

      {toast && <div className="cal-toast" role="status">{toast}</div>}
      {!toast && !calendarOverlayOpen && (store.error || (wca.incomplete && !wca.loading)) && (
        <div className="cal-toast is-error" role="status">
          {store.error || <>
            <span>{tr({ zh: '部分比赛未能加入日程', en: 'Some competitions could not be added' })}</span>
            <button type="button" className="cal-link-btn touch-target" onClick={wca.refresh}>{tr({ zh: '重试', en: 'Retry' })}</button>
          </>}
        </div>
      )}
    </div>
  );
}
