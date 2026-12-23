'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, CalendarCheck, Loader2 } from '@app-foundation/icons/lucide';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useAuthUser, nextQuery } from '@/lib/auth-store';
import { fetchCalendarCompetition, type CompetitionEventRef } from '@/lib/calendar-api';
import { dayKeyIn } from '@/lib/calendar-format';
import { useDisplayTimeZone } from '@/lib/display-time-zone';
import { formatDateRangeIso } from '@/lib/wca-date';
import { addCompetitionToCalendar, type CompetitionCalendarInput } from '@/lib/competition-calendar-event';
import { addFollow } from '@/lib/comp-follows';
import { tr } from '@/i18n/tr';
import { Tooltip } from './Tooltip';
import AppLink from './AppLink';

const INTENT_KEY = 'competition-calendar-intent';

export function CompetitionCalendarButton({ competition, cancelled = false, showLabel = false }: { competition: CompetitionCalendarInput; cancelled?: boolean; showLabel?: boolean }) {
  const user = useAuthUser();
  const router = useRouter();
  const owner = user?.wcaId || (user?.uid ? `u${user.uid}` : '');
  const [status, setStatus] = useState<'idle' | 'checking' | 'busy' | 'done' | 'error'>('idle');
  const { zone } = useDisplayTimeZone();
  const [result, setResult] = useState<{ scope: string; event: CompetitionEventRef } | null>(null);
  const running = useRef<string | null>(null);
  const revision = useRef(0);
  const scope = `${owner}:${competition.id}:${cancelled}`;
  const saved = result?.scope === scope ? result.event : null;
  const currentScope = useRef(scope);
  currentScope.current = scope;
  const trigger = useRef<HTMLButtonElement>(null);
  const calendarLink = useRef<HTMLAnchorElement>(null);
  const restoreFocus = useRef(false);
  const add = useCallback(async () => {
    if (!owner || cancelled || running.current === scope) return;
    running.current = scope;
    const requestScope = scope;
    ++revision.current;
    setStatus('busy');
    try {
      const event = await addCompetitionToCalendar(owner, competition);
      if (requestScope !== currentScope.current) return;
      await addFollow(competition.id);
      if (requestScope !== currentScope.current) return;
      restoreFocus.current = document.activeElement === trigger.current;
      setResult({ scope, event });
      setStatus('done');
    } catch {
      if (requestScope === currentScope.current) setStatus('error');
    } finally {
      if (running.current === requestScope) running.current = null;
    }
  }, [owner, competition, scope, cancelled]);

  useEffect(() => {
    const request = ++revision.current;
    setResult(null);
    if (!owner || (!competition.startDate && !cancelled)) { setStatus('idle'); return; }
    if (running.current === scope) return;
    setStatus('checking');
    // The discarded Strict Mode mount must not request the same private entry twice.
    void Promise.resolve().then(async () => {
      if (request !== revision.current) return;
      const event = await fetchCalendarCompetition(competition.id);
      if (request !== revision.current) return;
      setResult(event ? { scope, event } : null);
      setStatus(event ? 'done' : 'idle');
    }).catch(() => {
      // Explicit Add still resolves the saved identity inside the transaction.
      if (request === revision.current) setStatus(cancelled ? 'error' : 'idle');
    });
    return () => { revision.current++; };
  }, [owner, competition.id, competition.startDate, competition.endDate, scope, cancelled]);

  useLayoutEffect(() => {
    if (status === 'done' && restoreFocus.current) {
      restoreFocus.current = false;
      calendarLink.current?.focus({ preventScroll: true });
    }
  }, [status]);

  useEffect(() => {
    if (!owner || (!competition.startDate && !cancelled)) return;
    try {
      const raw = sessionStorage.getItem(INTENT_KEY);
      if (!raw) return;
      const intent = JSON.parse(raw) as { id?: string; expires?: number };
      if (intent.id !== competition.id) return;
      sessionStorage.removeItem(INTENT_KEY);
      if (!cancelled && intent.expires && intent.expires > Date.now()) void add();
    } catch { /* Storage unavailable: the visible button still allows retry. */ }
  }, [owner, competition.id, competition.startDate, add, cancelled]);

  if (status === 'done' && saved && owner) {
    const tz = saved.allDay ? saved.tz : zone;
    const start = dayKeyIn(tz, saved.start);
    const end = dayKeyIn(tz, saved.end - 1);
    const dates = formatDateRangeIso(start, end);
    const differs = start !== competition.startDate.slice(0, 10) || end !== (competition.endDate || competition.startDate).slice(0, 10);
    const note = cancelled ? tr({ zh: `查看原日程 ${dates}`, en: `View saved event ${dates}` })
      : differs ? tr({ zh: `日期不同，查看原日程 ${dates}`, en: `Dates differ. View saved event ${dates}` }) : '';
    const completedLabel = note || tr({ zh: '已添加，查看日历', en: 'Added, view calendar' });
    return <>
      <Tooltip content={completedLabel}>{tip => <AppLink {...tip} ref={calendarLink}
        href={`/calendar?d=${encodeURIComponent(start)}&event=${saved.id}`}
        prefetch={false} aria-label={completedLabel}
        className="comp-title-icon comp-title-icon-lucide comp-calendar-button">
        <CalendarCheck size={18} aria-hidden="true" />
        {showLabel ? completedLabel : note && <span className="comp-calendar-note">{note}</span>}
      </AppLink>}</Tooltip>
      <span role="status" className="sr-only">{completedLabel}</span>
    </>;
  }

  if (cancelled) {
    if (status !== 'error') return null;
    return <AppLink href="/calendar" prefetch={false} className="comp-calendar-note">
      {tr({ zh: '日程查询失败，查看日历', en: 'Could not check event. View calendar' })}
    </AppLink>;
  }

  const label = status === 'checking' ? tr({ zh: '正在检查日历', en: 'Checking calendar' }) : status === 'busy' ? tr({ zh: '正在添加到日历', en: 'Adding to calendar' })
    : tr({ zh: '添加到我的日历', en: 'Add to my calendar' });
  return <>
    <Tooltip content={label}>{tip => <button {...tip} ref={trigger} type="button"
      className="comp-title-icon comp-title-icon-lucide comp-calendar-button"
      aria-label={label} disabled={!competition.startDate || status === 'busy' || status === 'checking'}
      onClick={() => {
        if (user) { void add(); return; }
        try {
          sessionStorage.setItem(INTENT_KEY, JSON.stringify({ id: competition.id, expires: Date.now() + 60 * 60_000 }));
        } catch { setStatus('error'); return; }
        const prefix = window.location.pathname.startsWith('/zh/') ? '/zh' : '';
        router.push(`${prefix}/account${nextQuery(window.location.pathname + window.location.search + window.location.hash)}`);
      }}>
      {status === 'busy' || status === 'checking' ? <Loader2 size={18} /> : <CalendarDays size={18} />}
      {showLabel && label}
    </button>}</Tooltip>
    <span role="status" className={status === 'error' ? 'comp-calendar-error' : 'sr-only'}>
      {status === 'error' ? tr({ zh: '添加失败，请重试', en: 'Could not add. Please retry.' }) : ''}
    </span>
  </>;
}
