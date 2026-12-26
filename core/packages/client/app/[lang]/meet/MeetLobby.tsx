'use client';
import { copyClipboardText } from '@/lib/clipboard';
import PageHeading from '@/components/PageHeading';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { ArrowRight, CalendarClock, CalendarDays, CalendarX, ChevronLeft, ChevronRight, Copy, Keyboard, Pencil, RefreshCw, Users, Video } from '@app-foundation/icons/lucide';
import { meetingOccurrences, type MeetingPlan } from '@cuberoot/shared/meeting';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { ClearButton } from '@/components/ClearButton';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MeetClock, { meetingZoneLabel, useMeetingTime } from './MeetClock';
import { meetingCode } from './meetingCode';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { cancelMeetingPlan, fetchMeetingPlans } from '@/lib/meeting-api';
import { isMeetCode, MEET_CODE_LEN } from '@/lib/video-room-api';
import MeetScheduleEditor from './MeetScheduleEditor';
import { describeRule } from '../calendar/_components/RepeatEditor';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export default function MeetLobby({ maxParticipants, busy, error, onCreate, onJoin }: {
  maxParticipants: number; busy: boolean; error: string | null;
  onCreate: () => void; onJoin: (code: string) => void;
}) {
  const t = useT();
  const [view, setView] = useQueryState('view', parseAsStringEnum(['upcoming', 'past', 'join', 'schedule'])
    .withDefault('upcoming').withOptions({ history: 'push' }));
  const [input, setInput] = useState('');
  const code = meetingCode(input);
  const codeHint = t(`${MEET_CODE_LEN} 位会议码或邀请链接`, `${MEET_CODE_LEN}-digit code or invite link`);
  const codeField = useRef<HTMLInputElement>(null);
  useEffect(() => { if (view === 'join') codeField.current?.focus(); }, [view]);
  const [plans, setPlans] = useState<MeetingPlan[]>([]);
  const [editing, setEditing] = useState<MeetingPlan | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const now = useMeetingTime();
  const [offset, setOffset] = useState(0);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++generation.current;
    setLoading(true); setLoadError(false);
    try { const rows = await fetchMeetingPlans(); if (request === generation.current) setPlans(rows); }
    catch { if (request === generation.current) setLoadError(true); }
    finally { if (request === generation.current) setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    return () => { generation.current++; };
  }, [refresh]);
  const closeEditor = useCallback(() => { void setView('upcoming', { history: 'replace' }); setEditing(null); setOffset(0); }, [setView]);
  const past = view === 'past';
  const range = past ? -offset - 1 : offset;
  const windowStart = now + range * 30 * 86_400_000;
  const windowEnd = now + (range + 1) * 30 * 86_400_000;
  const entries = useMemo(() => plans.flatMap(plan => meetingOccurrences(plan, windowStart, windowEnd))
    .filter(entry => past ? entry.end <= windowEnd : !offset || entry.start >= windowStart)
    .sort((a, b) => past ? b.start - a.start : a.start - b.start), [plans, windowStart, windowEnd, past, offset]);
  const groups = new Map<string, typeof entries>();
  for (const entry of entries) {
    const date = toLocalIsoDate(new Date(entry.start));
    const group = groups.get(date) ?? []; group.push(entry); groups.set(date, group);
  }
  const clock = (value: number) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return <main className="meet-page meet-lobby">
    <header className="meet-lobby-heading">
      <PageHeading titleClassName="meet-title">{t('会议', 'Meetings')}</PageHeading>
      {!!maxParticipants && <span className="meet-capacity"><Users size={16} />{t(`最多 ${maxParticipants} 人`, `Up to ${maxParticipants} people`)}<Video size={16} />{t('画质可选', 'Video quality options')}</span>}
    </header>
    {view === 'schedule' ? <MeetScheduleEditor plan={editing} onClose={closeEditor} onSaved={() => { closeEditor(); void refresh(); }} /> :
      <section className="meet-start" aria-label={t('发起或加入会议', 'Start or join a meeting')}>
        <div className="meet-launch">
          <div className="meet-actions">
            <button type="button" className="meet-go" disabled={busy} onClick={onCreate}><Video size={20} />{busy ? t('创建中…', 'Creating…') : t('快速会议', 'New meeting')}</button>
            <button type="button" className="meet-join" disabled={busy} onClick={() => { setEditing(null); void setView('schedule'); }}><CalendarClock size={20} />{t('预约会议', 'Schedule')}</button>
          </div>
          <form className="meet-enter" onSubmit={event => { event.preventDefault(); if (!busy && isMeetCode(code)) onJoin(code); }}>
            <div className="meet-code-field">
              <Keyboard size={19} aria-hidden="true" />
              <input ref={codeField} className="meet-code-input" inputMode="numeric" autoComplete="off" enterKeyHint="go"
                aria-label={codeHint}
                placeholder={codeHint}
                value={input} onChange={event => {
                  const value = event.target.value;
                  const normalized = meetingCode(value);
                  setInput(isMeetCode(normalized) ? normalized : value);
                }} />
              {input && <ClearButton onClick={() => { setInput(''); codeField.current?.focus(); }} />}
            </div>
            <button className="meet-join" type="submit" disabled={busy || !isMeetCode(code)}>{t('加入会议', 'Join')}<ArrowRight size={16} /></button>
          </form>
          {input && !isMeetCode(code) && <p role="status" className="meet-sub">{t(`请输入 ${MEET_CODE_LEN} 位会议码或粘贴完整邀请链接`, `Enter a ${MEET_CODE_LEN}-digit code or paste the full invitation link.`)}</p>}
          {error && <p className="vc-err" role="alert">{error}</p>}
        </div>
        <MeetClock now={now} />
      </section>}
    {view !== 'schedule' && <section className="meet-agenda" aria-label={t('我的预约', 'My meetings')}>
      <header className="meet-section-heading">
        <h2>{t('我的预约', 'My meetings')}</h2>
        <div className="meet-row">
          <LiquidGlassChips value={past ? 'past' : 'upcoming'} ariaLabel={t('预约时间', 'Meeting period')}
            items={[{ value: 'upcoming', label: t('即将开始', 'Upcoming') }, { value: 'past', label: t('已结束', 'Past') }]}
            onChange={value => { setOffset(0); setConfirmCancel(null); void setView(value as 'past' | 'upcoming', { history: 'replace' }); }} />
          <button className="meet-icon-button" type="button" disabled={loading} onClick={() => { void refresh(); }} aria-label={t('刷新预约', 'Refresh meetings')}><RefreshCw size={17} /></button>
        </div>
      </header>
      {now > 0 && <div className="meet-range">
        <div className="meet-row">
          <button type="button" className="meet-icon-button" aria-label={t('前 30 天', 'Previous 30 days')} disabled={!past && !offset}
            onClick={() => setOffset(n => past ? n + 1 : n - 1)}><ChevronLeft size={18} /></button>
          <span>{toLocalIsoDate(new Date(windowStart))} – {toLocalIsoDate(new Date(windowEnd))}</span>
          <button type="button" className="meet-icon-button" aria-label={t('后 30 天', 'Next 30 days')} disabled={past && !offset}
            onClick={() => setOffset(n => past ? n - 1 : n + 1)}><ChevronRight size={18} /></button>
        </div>
        <span>{meetingZoneLabel(Intl.DateTimeFormat().resolvedOptions().timeZone)}</span>
      </div>}
      {loading && <p className="meet-sub" role="status"><LoadingIndicator>{tr({ zh: '加载预约中…', en: 'Loading meetings…' })}</LoadingIndicator></p>}
      {loadError && <p className="vc-err" role="alert">{tr({ zh: '无法加载预约，请刷新重试。', en: 'Could not load meetings. Please refresh.' })}</p>}
      {!loading && !loadError && entries.length === 0 && <div className="meet-empty"><CalendarDays size={32} /><p>{tr({ zh: '这段时间没有预约会议', en: 'No meetings scheduled in this period' })}</p></div>}
      {!loading && !loadError && [...groups].map(([date, items]) => <section key={date} className="meet-agenda-day">
        <h3><CalendarDays size={16} />{date}</h3>
        {items.map(({ plan, start, end }) => <article className="meet-agenda-item" key={`${plan.id}:${start}`}>
          <div className="meet-agenda-summary"><h4>{plan.title}{start <= now && end > now && <span className="meet-now">{t('进行中', 'In progress')}</span>}</h4><p>{clock(start)}–{toLocalIsoDate(new Date(end)) !== date && `${toLocalIsoDate(new Date(end))} `}{clock(end)}&ensp;{plan.code}{plan.rrule && ` ${describeRule(plan.rrule, plan.tz)}`}</p></div>
          <div className="meet-row">
            {!past && <button type="button" className="meet-go" disabled={busy} onClick={() => onJoin(plan.code)}>{tr({ zh: '进入', en: 'Join' })}</button>}
            <button type="button" className="meet-icon-button" aria-label={tr({ zh: `复制邀请：${plan.title}`, en: `Copy invite: ${plan.title}` })} onClick={async () => {
              const invite = new URL(window.location.href); invite.search = ''; invite.searchParams.set('room', plan.code);
              const copied = await copyClipboardText(`${plan.title}\n${date} ${clock(start)}–${clock(end)} (${meetingZoneLabel(Intl.DateTimeFormat().resolvedOptions().timeZone)})\n${invite}`);
              setActionMessage(tr(copied ? { zh: '邀请已复制', en: 'Invite copied' }
                : { zh: '复制失败，请重试。', en: 'Could not copy. Please retry.' }));
            }}><Copy size={17} /></button>
            <button type="button" className="meet-icon-button" aria-label={tr({ zh: `编辑预约：${plan.title}`, en: `Edit meeting: ${plan.title}` })} disabled={busy} onClick={() => { setEditing(plan); void setView('schedule'); }}><Pencil size={17} /></button>
            <button type="button" className="meet-icon-button" aria-label={tr({ zh: `取消预约：${plan.title}`, en: `Cancel meeting: ${plan.title}` })} onClick={() => setConfirmCancel(`${plan.id}:${start}`)}><CalendarX size={17} /></button>
          </div>
          {confirmCancel === `${plan.id}:${start}` && <div className="meet-cancel-confirm" role="group" aria-label={tr({ zh: '确认取消预约', en: 'Confirm cancellation' })}>
            <p>{plan.rrule ? tr({ zh: '取消整个周期会议？已有通话不会被强制挂断。', en: 'Cancel the entire series? Calls already in progress will continue.' }) : tr({ zh: '取消这场预约？', en: 'Cancel this meeting?' })}</p>
            <button type="button" className="meet-join" disabled={cancelling} onClick={() => setConfirmCancel(null)}>{tr({ zh: '保留预约', en: 'Keep meeting' })}</button>
            <button type="button" className="meet-join" disabled={cancelling} onClick={async () => {
              setCancelling(true);
              try { await cancelMeetingPlan(plan.id); setConfirmCancel(null); await refresh(); }
              catch { setActionMessage(tr({ zh: '取消失败，请重试。', en: 'Could not cancel. Please retry.' })); }
              finally { setCancelling(false); }
            }}>{tr({ zh: '确认取消', en: 'Confirm cancellation' })}</button>
          </div>}
        </article>)}
      </section>)}
    </section>}
    {actionMessage && <p className="meet-sub" role="status">{actionMessage}</p>}
  </main>;
}
