import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Camera, ChevronRight, GripVertical } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { Flag } from '@/components/Flag';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useT } from '@/hooks/useT';
import { competitionErrorMessage } from './competition-error';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { eventDisplayName } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';
import { getCompetitionSupervisionCameras, superviseCompetitionMatch, type CompetitionBracketMatch, type CompetitionJudgeAction, type CompetitionRegistration } from '@/lib/online-competition-api';
import { competitionDeviceName } from './CompetitionDraftForm';
import { attemptValue, competitionBracketRound, competitionMatchCode } from './competition-results';
import { competitionRulingState, CompetitionSeatRuling } from './CompetitionSeatRuling';
import type { SupervisionCameraGrid } from './CompetitionVideoRoom';

type Entry = CompetitionRegistration;
const finished = (entry: Entry) => !!entry.resultRecordedAt || entry.status === 'attended';
const phases = [
  (entry: Entry) => !finished(entry) && !!entry.checkedInAt && !entry.attemptNumber,
  (entry: Entry) => !finished(entry) && !!entry.checkedInAt && !!entry.attemptNumber,
  (entry: Entry) => !finished(entry) && !entry.checkedInAt,
  finished,
];

function useSupervisionSelection(selectedId: string | undefined, mobile: boolean) {
  const stage = useRef<HTMLElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobile) return;
    if (selectedId) {
      stage.current?.scrollIntoView?.({ block: 'start' });
      stage.current?.focus({ preventScroll: true });
    } else {
      origin.current?.focus();
      origin.current = null;
    }
  }, [mobile, selectedId]);
  return { stage, origin };
}

function useSupervisionWidth(label: string, mobile: boolean) {
  const workspace = useRef<HTMLDivElement>(null);
  const queue = useRef<HTMLElement>(null);
  const queueId = useId();
  const divider = !mobile && <ResizeDivider className="competition-supervision-divider" aria-controls={queueId}
    label={label} getSize={() => queue.current?.getBoundingClientRect().width ?? 0}
    onResize={(_, width) => {
      workspace.current?.style.setProperty('--competition-queue-width', `${Math.round(width)}px`);
      return queue.current?.getBoundingClientRect().width;
    }}><GripVertical size={15} aria-hidden /></ResizeDivider>;
  return { workspace, queue, queueId, divider };
}

export function CompetitionDuelSupervisionDesk({ competitionId, matches, entries, activeId, onSelect, onRuling, renderRoom }: {
  competitionId: string; matches: CompetitionBracketMatch[]; entries: Entry[]; activeId: string;
  onSelect(id: string | null): void; onRuling: () => void;
  renderRoom(match: CompetitionBracketMatch, grid: SupervisionCameraGrid, listen: boolean): ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const mobile = useIsMobile(859);
  const assigned = new Set(entries.map(entry => entry.id));
  const [filter, setFilter] = useState<'all' | 'action' | 'ready'>('all');
  const [rulings, setRulings] = useState<Awaited<ReturnType<typeof getCompetitionSupervisionCameras>>['rulings']>({});
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [rulingRevision, setRulingRevision] = useState(0);
  const [seat, setSeat] = useState<{ matchId: string; side: 'a' | 'b' } | null>(null);
  const [focus, setFocus] = useState(false);
  const [cameras, setCameras] = useState<Record<string, { a: boolean; b: boolean }>>({});
  const [participants, setParticipants] = useState<Record<string, { a: string; b: string }>>({});
  const [now, setNow] = useState(0);
  const [action, setAction] = useState<{ id: string; busy: boolean; message: string; error?: boolean } | null>(null);
  const [confirmation, setConfirmation] = useState<{ id: string; action: CompetitionJudgeAction; side?: 'a' | 'b'; game?: number } | null>(null);
  const { workspace, queue, queueId, divider } = useSupervisionWidth(t('调整桌台队列宽度', 'Resize match queue'), mobile);
  useEffect(() => {
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        const response = await getCompetitionSupervisionCameras(competitionId);
        if (active) { setRefreshFailed(false); setCameras(response.cameras); setParticipants(response.participants); setRulings(response.rulings ?? {}); }
      } catch { if (active) setRefreshFailed(true); }
      finally { pending = false; }
    };
    void load();
    const timer = setInterval(() => void load(), 5000);
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [competitionId, rulingRevision]);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const phase = { ready: 0, in_progress: 1, pending: 2, completed: 3, bye: 4 };
  const sideOrder = { winners: 0, losers: 1, grand_final: 2 };
  const tables = matches.filter(match => match.status !== 'bye'
    && ((match.playerA && assigned.has(match.playerA)) || (match.playerB && assigned.has(match.playerB))))
    .sort((a, b) => phase[a.status] - phase[b.status] || sideOrder[a.side] - sideOrder[b.side] || a.round - b.round
      || (a.readyAt ?? '').localeCompare(b.readyAt ?? '') || a.number - b.number || a.id.localeCompare(b.id));
  const rows = tables.filter(match => filter === 'all' || match.status === filter || (filter === 'action'
    && (!!rulings[match.id]?.a.claim || !!rulings[match.id]?.b.claim
      || match.status === 'in_progress' && (cameras[match.id]?.a === false || cameras[match.id]?.b === false))));
  const selected = tables.find(match => match.id === activeId) ?? (!mobile ? rows[0] : undefined);
  const { stage, origin } = useSupervisionSelection(selected?.id, mobile);
  const canJoin = (id: string) => entries.some(entry => entry.matchId === id && entry.canJoinVideo);
  const another = tables.find(match => match.id !== selected?.id && match.status === 'in_progress' && canJoin(match.id))
    ?? tables.find(match => match.id !== selected?.id && match.status === 'ready' && canJoin(match.id));
  const visibleTables = tables.filter(match => match === selected || (!focus && !mobile && match === another));

  const name = (value: string | null) => value ? displayCuberName(value, lang === 'zh') : t('待定', 'TBD');
  function table(match: CompetitionBracketMatch) {
    const code = competitionMatchCode(match);
    if (match.status === 'pending' || !match.playerA || !match.playerB) return code;
    return `${t('桌', 'Table')} T${String(match.number).padStart(2, '0')} (${code})`;
  }
  const clock = (ms: number) => {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const players = (match: CompetitionBracketMatch) => ([
    { side: 'a', id: match.playerA, name: name(match.nameA), country: match.countryA, checked: match.checkedInA, camera: cameras[match.id]?.a, ready: match.readyA, penalty: match.penaltyA },
    { side: 'b', id: match.playerB, name: name(match.nameB), country: match.countryB, checked: match.checkedInB, camera: cameras[match.id]?.b, ready: match.readyB, penalty: match.penaltyB },
  ] as const);
  function blocker(match: CompetitionBracketMatch) {
    if (match.status === 'completed') return t('本场结束', 'Match complete');
    const scores = rulings[match.id];
    const pending = [scores?.a.claim, scores?.b.claim].filter(claim => claim?.state === 'submitted').length;
    if (pending) return t(`${pending} 人待确认`, `${pending} awaiting confirmation`);
    if (scores?.a.claim || scores?.b.claim) return t('有成绩待复核', 'Results under review');
    if (match.status === 'in_progress') return t('监督中', 'Supervising');
    const seats = players(match);
    if (seats.some(seat => !seat.id)) return t('等待选手落位', 'Waiting for seats');
    const checkIn = seats.find(seat => !seat.checked);
    if (checkIn) return t(`等 ${checkIn.name} 检录`, `Waiting for ${checkIn.name} to check in`);
    const offline = seats.find(seat => seat.camera === false);
    if (offline) return t(`等 ${offline.name} 开摄像头`, `Waiting for ${offline.name} to turn on their camera`);
    if (seats.some(seat => seat.camera === undefined)) return t('等待摄像头状态', 'Waiting for camera status');
    const waiting = seats.find(seat => !seat.ready);
    return waiting ? t(`等 ${waiting.name} 就绪`, `Waiting for ${waiting.name} to get ready`) : t('可开赛', 'Ready to start');
  }
  const participant = (person: ReturnType<typeof players>[number]) => <span className="competition-judge-identity">
    {person.country ? <Flag iso2={person.country} spanClassName="country-flag" imgClassName="country-flag-ct" />
      : <span className="competition-empty-flag" aria-hidden />}{person.name}
  </span>;
  function indicators(person: ReturnType<typeof players>[number]) {
    const checked = person.checked ? t('已检录', 'Checked in') : t('未检录', 'Not checked in');
    const camera = person.camera == null ? t('摄像头状态未知', 'Camera status unknown')
      : person.camera ? t('摄像头在线', 'Camera online') : t('摄像头离线', 'Camera offline');
    return <small className="competition-judge-indicators">
      <span data-online={person.checked || undefined}>{checked}</span><span data-online={person.camera || undefined}>{camera}</span>
    </small>;
  }
  async function apply(request: NonNullable<typeof confirmation>) {
    setConfirmation(null);
    setAction({ id: request.id, busy: true, message: '' });
    try {
      await superviseCompetitionMatch(request.id, request.action, request.side, request.game);
      setAction({ id: request.id, busy: false, message: request.action === 'remind' ? t('已发送提醒', 'Reminder sent') : t('裁决已记录', 'Ruling recorded') });
      setRulingRevision(value => value + 1);
      onRuling();
    } catch (error) {
      setAction({ id: request.id, busy: false, error: true, message: competitionErrorMessage(error, t('裁决提交失败，请重试。', 'Could not submit the ruling. Try again.')) });
    }
  }
  const waitingSince = selected?.noShowDeadlineAt && now ? Date.parse(selected.noShowDeadlineAt) - now : null;
  const liveGame = !!selected?.gameNumber && !!selected.gameStartsAt && Date.parse(selected.gameStartsAt) <= now;
  const actionLabels = { remind: t('提醒未就绪选手', 'Remind entrant'), '+2': '+2', DNF: 'DNF',
    replay: t('重赛本局', 'Replay this game'), absence: t('处理本桌缺席', 'Rule on an absence at this table') };
  const chosen = selected && players(selected).find(person => person.side ===
    (seat?.matchId === selected.id ? seat?.side : players(selected).find(item => item.id && assigned.has(item.id))?.side));
  const scoring = selected && rulings[selected.id];
  const currentSeat = scoring && chosen ? scoring[chosen.side] : null;
  const cameraGrid = (match: CompetitionBracketMatch): SupervisionCameraGrid => camera => <div className="competition-judge-cameras">
    {players(match).map(person => {
      const identity = participants[match.id]?.[person.side];
      const video = identity && camera ? camera(identity) : null;
      const matchRulings = rulings[match.id];
      const score = matchRulings?.game === match.gameNumber ? matchRulings?.[person.side] : undefined;
      const result = score?.result ?? score?.claim?.result;
      const current = selected?.id === match.id && chosen?.side === person.side;
      const text = t(`${table(match)} ${person.side.toUpperCase()} 席 ${person.name}`, `${table(match)} Seat ${person.side.toUpperCase()} ${person.name}`);
      return <section key={person.side}>
        <button type="button" className="competition-judge-camera-select" aria-pressed={current} aria-label={text} onClick={() => {
          setSeat({ matchId: match.id, side: person.side }); setConfirmation(null); onSelect(match.id);
        }}>
          <strong>{person.side.toUpperCase()}&ensp;{participant(person)}</strong>
          <span className="competition-judge-camera-view">{video || <Camera size={25} aria-hidden />}</span>
          <span className="competition-judge-camera-status">{indicators(person)}
            {result && <strong>{formatWcaResult(attemptValue(result), match.project, 'single')}</strong>}
          </span>
          {score?.claim && <small>{competitionRulingState(score, t)}</small>}
        </button>
      </section>;
    })}
  </div>;
  const retry = refreshFailed && <div role="status" className="competition-judge-context">
    <span>{t('机位与成绩刷新失败，信息可能已过期。', 'Camera and result updates failed. Information may be out of date.')}</span>
    <button type="button" className="competition-secondary" onClick={() => setRulingRevision(value => value + 1)}>{t('重试', 'Retry')}</button>
  </div>;
  const confirm = selected && confirmation?.id === selected.id && confirmation;
  return <div ref={workspace} className="competition-supervision competition-supervision-resizable competition-judge-desk" data-selected={!!selected || undefined}>
    <aside ref={queue} id={queueId} className="competition-supervision-queue" aria-label={t('按桌排队', 'Match queue')}>
      <h2>{t('按桌排队', 'Match queue')}</h2>
      {!selected && retry}
      <LiquidGlassChips
        ariaLabel={t('筛选桌台状态', 'Filter tables by status')}
        items={[
          { value: 'all', label: t('全部', 'All') },
          { value: 'action', label: t('待处理', 'To review') },
          { value: 'ready', label: t('候场', 'Ready seats') },
        ] as const}
        value={filter}
        onChange={key => { setFilter(key); onSelect(null); }}
      />
      {!rows.length && <p className="competition-muted">{t('此状态下暂无已分配桌台。', 'No assigned tables with this status.')}</p>}
      <ul>{rows.map(match => <li key={match.id}>
        <button type="button" className="competition-queue-entry competition-judge-entry" aria-current={match.id === selected?.id ? 'true' : undefined}
          onClick={event => { origin.current = event.currentTarget; setConfirmation(null); setSeat(null); onSelect(match.id); }}>
          <span><strong className="competition-code">{table(match)}</strong>
            {match.status === 'ready' && match.readyAt && now > 0 && <time className="competition-code">{clock(now - Date.parse(match.readyAt))}</time>}</span>
          <span>{players(match).map(person => <span key={person.side}>{participant(person)}{indicators(person)}</span>)}</span>
          <small>{blocker(match)}</small>
        </button>
      </li>)}</ul>
    </aside>
    {divider}
    <section ref={stage} className="competition-supervision-stage competition-judge-stage" tabIndex={-1} aria-label={t('监督席', 'Supervision desk')}>
      {selected ? <>
        <header>
          <button type="button" className="competition-secondary competition-queue-back" aria-label={t('返回对局桌次', 'Back to match tables')}
            onClick={() => onSelect(null)}><ArrowLeft size={18} aria-hidden /></button>
          <div><h2 className="competition-code">{table(selected)}</h2>
            <p>{competitionBracketRound(selected.side, selected.round, t)} (BO{selected.bestOf}){selected.gameNumber ? t(` 第 ${selected.gameNumber} 局`, ` Game ${selected.gameNumber}`) : ''}</p></div>
        </header>
        <div className="competition-judge-context">
          <strong>{blocker(selected)}</strong>
          {(selected.status === 'in_progress' || selected.status === 'completed') && <span className="competition-code">{selected.scoreA} : {selected.scoreB}</span>}
        {another && !mobile && <button type="button" className="competition-secondary"
          onClick={() => setFocus(value => !value)}>{focus ? t('看两桌', 'View two tables') : t('聚焦本桌', 'Focus this table')}</button>}
        {waitingSince !== null && !(selected.readyA && selected.readyB) && <span>{t('自动判缺席', 'Automatic absence ruling')} <time className="competition-code">{clock(waitingSince)}</time></span>}
        </div>
        {retry}
        <div className="competition-judge-workarea">
          <div className="competition-judge-feeds" data-multiview={visibleTables.length > 1 || undefined}>
            {visibleTables.map(match => <section key={match.id} className="competition-judge-feed">
              <header><strong>{table(match)}</strong><span className="competition-muted">
                {match.gameNumber ? t(`第 ${match.gameNumber} 局`, `Game ${match.gameNumber}`) : blocker(match)}
              </span></header>
              {canJoin(match.id) ? renderRoom(match, cameraGrid(match), match.id === selected.id) : cameraGrid(match)()}
            </section>)}
          </div>
          {scoring && scoring.verification && scoring.game != null && scoring.game === selected.gameNumber && liveGame && chosen?.id && assigned.has(chosen.id) && currentSeat &&
            <CompetitionSeatRuling key={`${selected.id}:${scoring.game}:${chosen.side}:${currentSeat.claim?.revision ?? ''}`}
              target={t(`${table(selected)} 第 ${scoring.game} 局 ${chosen.side.toUpperCase()} 席 ${chosen.name}`,
                `${table(selected)} Game ${scoring.game} Seat ${chosen.side.toUpperCase()} ${chosen.name}`)}
              matchId={selected.id} gameNumber={scoring.game} side={chosen.side} registrationId={chosen.id} seat={currentSeat}
              ordinary={selected.device === 'ordinary'} project={selected.project} connected={chosen.camera === true}
              onApplied={() => { setRulingRevision(value => value + 1); onRuling(); }} />}
          {liveGame && chosen?.id && !assigned.has(chosen.id) &&
            <p className="competition-muted">{t(`${chosen.name} 由其他裁判负责`, `Another judge is assigned to ${chosen.name}.`)}</p>}
        </div>
        {(selected.status === 'ready' || selected.status === 'in_progress') && <div className="competition-judge-controls">
          {players(selected).filter(person => person.id && assigned.has(person.id)).map(person => <div key={person.side} data-side={person.side}>
            <span>{participant(person)}</span>
            <div className="competition-toolbar">
            {(!person.ready || person.camera === false) && selected.status === 'ready' &&
              <button type="button" className="competition-secondary" disabled={action?.busy} onClick={() => {
                void apply({ id: selected.id, action: 'remind', side: person.side });
              }}>{actionLabels.remind}</button>}
            {scoring && !scoring.verification && (['+2', 'DNF'] as const).map(key => <button key={key} type="button" className="competition-secondary"
              disabled={action?.busy || !liveGame || (key === '+2' && person.penalty !== 'none')} onClick={() => {
                setConfirmation({ id: selected.id, action: key, side: person.side, game: selected.gameNumber ?? undefined });
              }}>{actionLabels[key]}</button>)}
            </div>
          </div>)}
          <div className="competition-toolbar">
            <span className="competition-muted">{t('桌台操作', 'Table actions')}</span>
            <button type="button" className="competition-secondary" disabled={action?.busy || !liveGame || scoring?.a.claim?.state === 'suspected'
              || scoring?.b.claim?.state === 'suspected' || !players(selected).every(person => person.id && assigned.has(person.id))}
              onClick={() => setConfirmation({ id: selected.id, action: 'replay', game: selected.gameNumber ?? undefined })}>{actionLabels.replay}</button>
            <button type="button" className="competition-secondary" disabled={action?.busy || waitingSince === null || waitingSince > 0 || (!!selected.readyA && !!selected.readyB)}
              onClick={() => setConfirmation({ id: selected.id, action: 'absence' })}>{actionLabels.absence}</button>
          </div>
          {confirm && <div className="competition-judge-confirm">
            <strong>{actionLabels[confirm.action]}&ensp;{table(selected)}
              {confirm.game && t(` 第 ${confirm.game} 局`, ` Game ${confirm.game}`)}
              {confirm.side && ` ${confirm.side.toUpperCase()} ${players(selected).find(person => person.side === confirm.side)?.name}`}</strong>
            {confirm.action === 'replay' && <p className="competition-muted">
              {t('本局双方成绩作废，双方使用新打乱重赛。', 'Void both results and give both entrants a new scramble.')}
            </p>}
            <button type="button" className="competition-primary" onClick={() => void apply(confirm)}>{t('确认', 'Confirm')}</button>
            <button type="button" className="competition-secondary" onClick={() => setConfirmation(null)}>{t('取消', 'Cancel')}</button>
          </div>}
          {action?.id === selected.id && action.message && <p role={action.error ? 'alert' : 'status'}>{action.message}</p>}
        </div>}
      </> : <p className="competition-muted">{t('选择一桌开始监督。', 'Choose a table to supervise.')}</p>}
    </section>
  </div>;
}

export function CompetitionSupervisionDesk({ entries, activeId, onSelect, renderSeat }: {
  entries: Entry[]; activeId: string; onSelect: (id: string | null) => void;
  renderSeat: (entry: Entry) => ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const mobile = useIsMobile(859);
  const labels = [t('已检录，等待开赛', 'Checked in and waiting to start'), t('进行中', 'In progress'),
    t('未检录', 'Awaiting check-in'), t('已完赛', 'Finished')];
  const groups = phases.map((match, index) => ({ label: labels[index], entries: entries.filter(match) }));
  const selected = entries.find(entry => entry.id === activeId) ??
    (!mobile ? groups.find(group => group.entries.length)?.entries[0] : undefined);
  const { stage, origin } = useSupervisionSelection(selected?.id, mobile);
  const { workspace, queue, queueId, divider } = useSupervisionWidth(t('调整候场队列宽度', 'Resize competitor queue'), mobile);

  return <div ref={workspace} className="competition-supervision competition-supervision-resizable" data-selected={!!selected || undefined}>
    <aside ref={queue} id={queueId} className="competition-supervision-queue" aria-label={t('候场队列', 'Competitor queue')}>
      <h2>{t('候场队列', 'Competitor queue')}</h2>
      {!entries.length && <p className="competition-muted">{t('还没有报名记录。', 'No registrations yet.')}</p>}
      {groups.filter(group => group.entries.length).map(group => <section key={group.label}>
        <h3>{group.label}</h3>
        <ul>{group.entries.map(entry => <li key={entry.id}>
          <button type="button" className="competition-queue-entry" aria-current={entry.id === selected?.id ? 'true' : undefined} onClick={event => { origin.current = event.currentTarget; onSelect(entry.id); }}>
            <EventIcon event={entry.project} />
            <span><strong>{displayCuberName(entry.displayName, lang === 'zh')}</strong><small>{eventDisplayName(entry.project, lang === 'zh')} ({competitionDeviceName(entry.device, t)})</small></span>
            {entry.checkedInAt && !!entry.attemptNumber && !finished(entry) ? <span className="competition-queue-progress">{entry.attemptNumber}/5</span>
              : <ChevronRight size={15} aria-hidden />}
          </button>
        </li>)}</ul>
      </section>)}
    </aside>
    {divider}
    <section ref={stage} className="competition-supervision-stage" tabIndex={-1} aria-label={t('监督席', 'Supervision desk')}>
      {selected ? <>
        <button type="button" className="competition-secondary competition-queue-back" aria-label={t('候场队列', 'Competitor queue')} onClick={() => onSelect(null)}><ArrowLeft size={18} aria-hidden /></button>
        {selected.checkedInAt || finished(selected) ? renderSeat(selected)
          : <div className="competition-supervision-empty" data-site-surface="panel">
            <h2>{displayCuberName(selected.displayName, lang === 'zh')}</h2>
            <p className="competition-muted">{t('等待选手检录', 'Waiting for competitor to check in')}</p>
          </div>}
      </> : <p className="competition-muted">{t('选择选手开始监督。', 'Choose a competitor to supervise.')}</p>}
    </section>
  </div>;
}
