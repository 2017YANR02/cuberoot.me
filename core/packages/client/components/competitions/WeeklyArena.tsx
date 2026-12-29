'use client';

import { pollWhileVisible } from './competition-polling';
import { competitionLoginHref, useCompetitionPath } from './useCompetitionPath';
import { useCallback, useContext, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { parseAsString, useQueryStates } from 'nuqs';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import { ACCOUNT_LOCATION_REQUIREMENTS, WEEKLY_ARENA_GRACE_MS, WEEKLY_ARENA_SMART_PROJECTS, currentUtcWeekKey, parseUtcWeekKey, utcWeekWindow, type WeeklyArenaActiveAttempt, type WeeklyArenaDnf, type WeeklyArenaMe, type WeeklyArenaResult, type WeeklyArenaRow } from '@cuberoot/shared/weekly-arena';
import { COMPETITION_INTERMISSION_MS, type Solve } from '@cuberoot/shared/timer';
import { BatteryLevelIcon, TimerDeviceCenter, TIMER_DEVICE_CENTER_LABELS } from '@cuberoot/timer-ui';
import { Bluetooth } from 'lucide-react';
import { Flag } from '@cuberoot/timer-ui/country-flag';
import { CompactSelect } from '@/components/CompactSelect';
import PageBackLink from '@/components/PageBackLink';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { eventDisplayName } from '@/lib/wca-events';
import { CompetitionHostAccessContext } from '@/hooks/useCompetitionRole';
import { useT } from '@/hooks/useT';
import { useIsMobile } from '@/hooks/useIsMobile';
import { tr, useLang } from '@/i18n/tr';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { COMPETITION_HOST_PATH, COMPETITIONS_PATH, WEEKLY_ARENA_PATH } from '@/lib/competition-links';
import {
  getWeeklyArenaLeaderboard, getWeeklyArenaMe, getWeeklyArenaReplay, nextWeeklyArenaAttempt,
  setWeeklyArenaPhase, startWeeklyArenaDevice, submitWeeklyArenaDevice, syncWeeklyArenaLocation, type WeeklyArenaScope,
  type WeeklyArenaLeaderboard,
} from '@/lib/weekly-arena-api';
import { ArenaBoardToggle, type ArenaCube, type Readout } from './CompetitionArenaParts';
import { CompetitionReplayDialog, replaySolve } from './CompetitionReconstruction';
import { useCompetitionCube, type CompetitionCubeTransport } from './useCompetitionCube';
import { canResetCompetitionCube } from './competition-cube-reset';
import { CompetitionLoadError } from './CompetitionLoadError';
import { useWeeklyArenaClock, weeklyArenaCountdown } from './useWeeklyArena';
import { WeeklyArenaBoard, WeeklyArenaDetailDialog, WEEKLY_BOARD_PAGE, WEEKLY_CONTINENTS, useWeeklyRegions, useWeeklyScopeLabel, weeklySeconds } from './WeeklyArenaBoard';
import { WeeklyArenaTestSession } from './weekly-arena-test-session';
import { WeeklyArenaStage, type WeeklyFeedback } from './WeeklyArenaStage';
import '@app-foundation/navigation-ui/resize-divider.css';
import './competition-arena.css';
import './weekly-arena.css';

const BluetoothModal = dynamic(() => import('@/components/BluetoothModal'), { ssr: false });
const DEFAULT_PROJECT = WEEKLY_ARENA_SMART_PROJECTS.find(entry => entry.enabled)!.project;
const FOCUS_KEY = 'weekly-arena-focus';
const parsers = {
  week: parseAsString.withDefault(''),
  event: parseAsString.withDefault(DEFAULT_PROJECT),
  country: parseAsString.withDefault(''),
  region: parseAsString.withDefault(''),
};

export function WeeklyArena({ testMode = false }: { testMode?: boolean }) {
  const user = useAuthUser();
  const owner = useOwnerKey();
  const access = useContext(CompetitionHostAccessContext);
  if (testMode) return user && access === 'host' ? <WeeklyTestSurface key={owner} /> : null;
  return <WeeklyArenaSurface key={owner} loggedIn={Boolean(user)} owner={owner} />;
}

function WeeklyArenaSurface({ loggedIn, owner }: { loggedIn: boolean; owner: string }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const narrow = useIsMobile(959);
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const accountHref = competitionLoginHref(useCompetitionPath(isZh), WEEKLY_ARENA_PATH + (search ? `?${search}` : ''));
  const { meta, now, failed: metaFailed, retry: retryMeta } = useWeeklyArenaClock();
  const [query, setQuery] = useQueryStates(parsers, { history: 'replace' });
  const [focus, setFocus] = useState(false);
  const [pinnedWeek, setPinnedWeek] = useState('');
  const [checkedGrace, setCheckedGrace] = useState('');
  const current = now ? currentUtcWeekKey(new Date(now)) : meta?.current.weekKey ?? '';
  const projectOptions = WEEKLY_ARENA_SMART_PROJECTS.filter(entry => entry.enabled &&
    (!meta || meta.projects.some(item => item.project === entry.project && item.enabled)));
  const requestedProject = projectOptions.find(item => item.project === query.event)?.project;
  const project = requestedProject ?? projectOptions[0]?.project ?? DEFAULT_PROJECT;
  const invalidProject = searchParams.has('event') && !requestedProject;
  const requestedWeek = current && parseUtcWeekKey(query.week) && query.week <= current ? query.week : '';
  const week = current && (requestedWeek || pinnedWeek || current);
  const historical = Boolean(current && week && current !== week);
  const knownSeason = [meta?.current, ...(meta?.history ?? [])].find(value => value?.weekKey === week);
  const withinGrace = Boolean(historical && knownSeason && now < Date.parse(knownSeason.endsAt) + WEEKLY_ARENA_GRACE_MS);
  const continent = Object.hasOwn(WEEKLY_CONTINENTS, query.country) ? WEEKLY_CONTINENTS[query.country] : undefined;
  const countryCode = query.country.toUpperCase();
  const country = !continent && Object.hasOwn(ACCOUNT_LOCATION_REQUIREMENTS, countryCode) ? countryCode : undefined;
  const regionCode = query.region.toUpperCase();
  const region = country && Object.hasOwn(ACCOUNT_LOCATION_REQUIREMENTS[country], regionCode) ? regionCode : undefined;
  const selection = continent ? query.country : country?.toLowerCase() ?? '';
  const scope = useMemo<WeeklyArenaScope>(() => ({ project, country, region, continent }), [project, country, region, continent]);
  const scopeKey = `${week}:${project}:${selection}:${region ?? ''}`;
  const playerKey = `${week}:${project}`;
  const [page, setPage] = useState({ scope: '', offset: 0 });
  const offset = page.scope === scopeKey ? page.offset : 0;
  const [board, setBoard] = useState<{ key: string; data: WeeklyArenaLeaderboard | null; failed: boolean }>();
  const [personal, setPersonal] = useState<{ player: string; scope: string; data: WeeklyArenaMe; clockOffset: number }>();
  const [failedProgress, setFailedProgress] = useState('');
  const [reload, setReload] = useState(0);
  const [boardReload, setBoardReload] = useState(0);
  const [deferredAttempt, setDeferredAttempt] = useState<{ id: string; after: string; at: number; countdown: boolean } | null>(null);
  const [skippedIntermission, setSkippedIntermission] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [scrambleError, setScrambleError] = useState<{ player: string; message: string }>();
  const [recentResult, setRecentResult] = useState<{ key: string; data: WeeklyFeedback }>();
  const [selected, setSelected] = useState<{ week: string; project: string; row: WeeklyArenaRow }>();
  const [replay, setReplay] = useState<{ solve: Solve; number: number } | null>(null);
  const personalRequest = useRef<AbortController | null>(null);
  const abandonRequest = useRef<{ attemptId: string; key: string } | null>(null);
  const replayRequest = useRef<AbortController | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const boardElement = useRef<HTMLDivElement>(null);
  const activePlayer = useRef(playerKey);
  activePlayer.current = playerKey;
  const activeScope = useRef(scopeKey);
  activeScope.current = scopeKey;

  const me = personal?.player === playerKey ? personal.data : null;
  const personalForScope = personal?.scope === scopeKey ? me : null;
  const feedback = recentResult?.key === playerKey ? recentResult.data : null;
  const active = (historical && !withinGrace ? null : me?.activeAttempt) ?? null;
  const waiting = active && active.attemptId === deferredAttempt?.id && deferredAttempt.after !== skippedIntermission
    ? deferredAttempt : null;
  const armed = waiting ? null : active;
  const boardKey = `${scopeKey}:${offset}`;
  const standings = board?.key === boardKey ? board.data : null;
  const currentWindow = current ? utcWeekWindow(current) : null;
  const previousGraceWeek = meta?.history.find(season =>
    season.status === 'active' && now < Date.parse(season.endsAt) + WEEKLY_ARENA_GRACE_MS)?.weekKey;
  const graceKey = previousGraceWeek ? `${previousGraceWeek}:${project}` : '';
  const checkingGrace = Boolean(loggedIn && !requestedWeek && graceKey && checkedGrace !== graceKey && !pinnedWeek && !active);

  const saveMe = useCallback((data: WeeklyArenaMe, authoritative = false) => {
    if (activePlayer.current !== playerKey || activeScope.current !== scopeKey) return;
    setFailedProgress('');
    const serverTime = Date.parse(data.serverNow);
    const clockOffset = serverTime - performance.now();
    setPersonal(previous => {
      if (!authoritative && previous?.player === playerKey) {
        // An in-flight read can still return the attempt a terminal write just closed.
        const readOlder = serverTime < Date.parse(previous.data.serverNow);
        const openId = data.activeAttempt?.attemptId;
        const alreadyRecorded = openId && previous.data.recentAttempts.some(attempt => attempt.attemptId === openId);
        if (readOlder || alreadyRecorded) return previous;
      }
      return { player: playerKey, scope: scopeKey, data, clockOffset };
    });
  }, [playerKey, scopeKey]);

  useEffect(() => {
    try { setFocus(localStorage.getItem(FOCUS_KEY) === '1'); } catch { /* Storage is optional. */ }
  }, []);
  useEffect(() => {
    if (!meta) return;
    if (query.week !== requestedWeek || invalidProject ||
      query.country !== selection || query.region !== (region ?? '')) {
      void setQuery({
        ...(query.week !== requestedWeek && { week: requestedWeek || null }),
        ...(invalidProject && { event: null }),
        ...(query.country !== selection && { country: selection || null }),
        ...(query.region !== (region ?? '') && { region: region ?? null }),
      });
    }
  }, [meta, query, requestedWeek, invalidProject, selection, region, setQuery]);
  useEffect(() => () => replayRequest.current?.abort(), []);
  useEffect(() => {
    if (!week) return;
    let request = new AbortController();
    const fetchBoard = () => {
      request.abort();
      request = new AbortController();
      const { signal } = request;
      void getWeeklyArenaLeaderboard(week, scope, WEEKLY_BOARD_PAGE, offset, signal).then(data => {
        if (!signal.aborted) setBoard({ key: boardKey, data, failed: false });
      }).catch(() => {
        if (!signal.aborted) setBoard(value => ({ key: boardKey, data: value?.key === boardKey ? value.data : null, failed: true }));
      });
    };
    const stop = pollWhileVisible(fetchBoard, !historical || withinGrace ? 10_000 : 0);
    return () => { request.abort(); stop(); };
  }, [week, scope, offset, boardKey, historical, withinGrace, boardReload]);
  useEffect(() => {
    if (!week || !loggedIn) return;
    const request = new AbortController();
    personalRequest.current = request;
    setFailedProgress('');
    void getWeeklyArenaMe(week, scope, request.signal).then(data => {
      if (!request.signal.aborted) saveMe(data);
    }).catch(() => {
      if (!request.signal.aborted) setFailedProgress(scopeKey);
    });
    return () => request.abort();
  }, [week, loggedIn, scope, scopeKey, saveMe, reload]);
  useEffect(() => {
    if (!checkingGrace || !previousGraceWeek) return;
    const request = new AbortController();
    void getWeeklyArenaMe(previousGraceWeek, scope, request.signal).then(data => {
      if (!request.signal.aborted && data.activeAttempt) setPinnedWeek(previousGraceWeek);
    }).catch(() => {}).finally(() => {
      if (!request.signal.aborted) setCheckedGrace(graceKey);
    });
    return () => request.abort();
  }, [checkingGrace, previousGraceWeek, graceKey, scope]);
  useEffect(() => {
    if (active && !pinnedWeek && !requestedWeek) setPinnedWeek(week);
    if (pinnedWeek && me && !active) setPinnedWeek('');
  }, [active, me, pinnedWeek, requestedWeek, week]);
  useEffect(() => {
    if (!deferredAttempt) return;
    const timer = window.setTimeout(() => setDeferredAttempt(null), Math.max(0, deferredAttempt.at - performance.now()));
    return () => window.clearTimeout(timer);
  }, [deferredAttempt]);

  const refresh = useCallback(() => setReload(value => value + 1), []);
  const terminal = (data: WeeklyArenaMe) => {
    if (activePlayer.current !== playerKey) return;
    if (activeScope.current === scopeKey) {
      personalRequest.current?.abort();
      saveMe(data, true);
    } else {
      refresh();
    }
    setBoardReload(value => value + 1);
  };
  const saveDnf = (result: WeeklyArenaResult, replay: Solve | null = null) => {
    if (activePlayer.current !== playerKey) return;
    setRecentResult({ key: playerKey, data: { result, replay } });
    terminal(result.me);
  };
  const transport: CompetitionCubeTransport | undefined = armed ? {
    keepScrambleUntilAligned: true, retainInterrupted: true,
    async start(proof, key) {
      const result = await startWeeklyArenaDevice(week, scope, armed.attemptId, proof, key);
      if (result.status === 'DNF') saveDnf(result);
      return result;
    },
    async phase(phase, key, ms, reason, replay) {
      const result = await setWeeklyArenaPhase(week, scope, armed.attemptId, phase, key, ms, reason);
      if ('attempt' in result) saveDnf(result, replay);
    },
    async report(report, key) {
      const result = await submitWeeklyArenaDevice(week, scope, armed.attemptId, report, key);
      if (activePlayer.current !== playerKey) return;
      const replay = replaySolve(`weekly:${armed.attemptId}`, { ...report, penalty: result.attempt.penalty, timestamp: result.attempt.recordedAt });
      if (result.me.activeAttempt) setDeferredAttempt({
        id: result.me.activeAttempt.attemptId, after: armed.attemptId,
        at: performance.now() + (replay ? COMPETITION_INTERMISSION_MS : 500), countdown: !!replay,
      });
      setRecentResult({ key: playerKey, data: { result, replay } });
      terminal(result.me);
    },
  } : undefined;
  const cube = useCompetitionCube({
    id: `weekly:${owner}:${week}:${project}:${armed?.attemptId ?? ''}`, duel: false, smart: projectOptions.some(item => item.project === project),
    roomId: null, credentials: null, roundNumber: armed?.attemptNumber ?? 1, settled: !armed,
    round: armed ? { number: armed.attemptNumber, issued: armed.issuedAt, scramble: armed.scramble, inspectAt: armed.inspectAt } : null,
    refresh, offset: personal?.player === playerKey ? personal.clockOffset : 0, transport, rememberDevice: true,
  });
  const device = cube.cube.status;
  const phase = cube.phase;
  const locked = phase?.kind === 'confirming' || phase?.kind === 'inspecting' || phase?.kind === 'running';
  useEffect(() => {
    if (!locked) return;
    replayRequest.current?.abort();
    setSelected(undefined);
    setReplay(null);
  }, [locked]);
  const holdAfterDnf = useEffectEvent((attemptId: string) => {
    if (feedback?.result.attempt.penalty === 'DNF' && feedback.result.attempt.dnfReason !== 'abandoned' && feedback.replay) {
      setDeferredAttempt({ id: attemptId, after: feedback.result.attempt.attemptId,
        at: performance.now() + COMPETITION_INTERMISSION_MS, countdown: true });
    }
  });
  const needsScramble = Boolean(device.connected && loggedIn && current && !historical && me && !active && !pending && !checkingGrace);
  useEffect(() => {
    if (!needsScramble) return;
    let cancelled = false;
    let retry: number;
    const key = crypto.randomUUID();
    async function issue() {
      try {
        const { activeAttempt, serverNow } = await nextWeeklyArenaAttempt(week, { project }, key);
        if (cancelled || activePlayer.current !== playerKey) return;
        setScrambleError(undefined);
        holdAfterDnf(activeAttempt.attemptId);
        const clockOffset = Date.parse(serverNow) - performance.now();
        setPersonal(snapshot => snapshot?.player === playerKey && !snapshot.data.activeAttempt
          ? { ...snapshot, clockOffset, data: { ...snapshot.data, activeAttempt, serverNow } }
          : snapshot);
      } catch (error) {
        if (cancelled || activePlayer.current !== playerKey) return;
        const cooldown = error instanceof Error && error.message === 'Wait before requesting another scramble';
        const message = cooldown
          ? t('连续放弃过多，冷却结束后会自动显示下一把。', 'You\'ve abandoned too many solves in a row. The next scramble will appear after the cooldown.')
          : t('打乱暂时无法加载，正在重试。', 'Could not load the scramble. Retrying…');
        setScrambleError({ player: playerKey, message });
        retry = window.setTimeout(issue, cooldown ? 30_000 : 5_000);
      }
    }
    retry = window.setTimeout(issue, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
    };
  }, [needsScramble, week, project, playerKey, t]);
  const mayCalibrate = canResetCompetitionCube('idle', phase?.kind) && !armed?.inspectAt;
  const interrupted = cube.interrupted;
  const readout = weeklyReadout(cube, armed, feedback);
  const intermission = readout.stage === 'finished'
    ? armed ? (cube.recap ? armed.attemptId : null) : (feedback?.replay ? feedback.result.attempt.attemptId : null)
    : null;
  const advancing = intermission !== null && intermission === skippedIntermission;
  const advance = intermission && !advancing && (!historical || withinGrace) ? {
    key: intermission,
    start() {
      setSkippedIntermission(intermission);
      replayRequest.current?.abort();
      setReplay(null);
    },
  } : undefined;
  const step = phase?.kind === 'confirming' ? t('打乱已对齐', 'Scramble matched')
    : phase?.kind === 'inspecting' ? t('观察中', 'Inspecting') : t('复原中', 'Solving');

  function filter(selection: string, regionCode: string) {
    if (locked) return;
    setNotice('');
    void setQuery({ country: selection || null, region: regionCode || null });
  }

  async function endInterrupted() {
    if (!interrupted || !active || !device.connected || locked || pending) return;
    setPending(true);
    setNotice('');
    if (abandonRequest.current?.attemptId !== active.attemptId) {
      abandonRequest.current = { attemptId: active.attemptId, key: crypto.randomUUID() };
    }
    try {
      const result = await setWeeklyArenaPhase(week, scope, active.attemptId, 'abandoned', abandonRequest.current.key);
      if ('attempt' in result) saveDnf(result);
      else refresh();
    } catch {
      if (activePlayer.current === playerKey) setNotice(t('暂时无法结束本把，请重试。', 'Could not end the attempt. Try again.'));
      refresh();
    } finally { setPending(false); }
  }

  async function syncLocation() {
    if (locked || pending) return;
    setPending(true);
    setNotice('');
    try { terminal(await syncWeeklyArenaLocation(week, scope)); }
    catch { setNotice(t('暂时无法同步地区，请重试。', 'Could not sync your region. Try again.')); }
    finally { setPending(false); }
  }

  async function openReplay(replayWeek: string, attemptId: string, number: number, own: boolean) {
    if (locked) return;
    replayRequest.current?.abort();
    const request = new AbortController();
    replayRequest.current = request;
    setNotice('');
    try {
      const raw = await getWeeklyArenaReplay(replayWeek, attemptId, own, request.signal);
      if (request.signal.aborted) return;
      const solve = replaySolve(`weekly:${attemptId}`, raw);
      if (!solve) throw new Error('Empty replay');
      setSelected(undefined);
      setReplay({ solve, number });
    } catch {
      if (!request.signal.aborted) setNotice(t('本把复盘暂时无法加载。', 'Could not load this replay.'));
    }
  }

  const countries = [...new Set([country, me?.locationStatus.countryIso2, ...(standings?.rows ?? []).flatMap(row => row.regionCode ? [row.countryCode] : [])])]
    .filter(Boolean).sort().join(',');
  const zones = useWeeklyRegions(countries);
  const label = useWeeklyScopeLabel(zones);
  const entry = me?.entry;
  const rank = personalForScope?.rank;
  const weekItems = [
    ...(meta ? [{ value: '', label: t(`本周（${current}）`, `This week (${current})`) }] : []),
    ...[...new Set([...(meta?.history ?? []).map(item => item.weekKey), ...(historical ? [week] : [])])].map(value => ({ value, label: value.replace('-', ' ') })),
  ];
  const selectedWeek = historical ? week : '';
  const progressError = loggedIn && failedProgress === scopeKey
    ? <CompetitionLoadError message={t('个人进度暂时无法加载。', 'Could not load your progress.')} retry={refresh} />
    : null;
  const boardView = <WeeklyArenaBoard progressError={progressError} data={standings} me={personalForScope ?? (me ? { ...me, rank: null, prevCompetitor: null } : null)}
    loggedIn={loggedIn} accountHref={accountHref} zones={zones} scope={scope} selection={selection}
    offset={offset} current={!historical} failed={board?.key === boardKey && board.failed} locked={locked}
    retry={() => { setBoard(value => value && { ...value, failed: false }); setBoardReload(value => value + 1); }}
    filter={filter} page={value => setPage({ scope: scopeKey, offset: value })} detail={row => setSelected({ week, project, row })} syncLocation={() => void syncLocation()} />;

  return <main className="competition-arena weekly-arena" data-focus={focus || undefined} data-weekly-stage={readout.stage}>
    <header className="competition-arena-hud weekly-hud">
      <div className="competition-arena-brand weekly-brand">
        <PageBackLink fallback={COMPETITIONS_PATH} acceptEntry={path => path.split(/[?#]/)[0].replace(/^\/(?:zh|en)(?=\/)/, '') === COMPETITIONS_PATH}
          label={t('返回线上比赛', 'Back to online competitions')} />
        <h1>{t('周擂台赛', 'Weekly Arena')}</h1>
        {meta && <CompactSelect items={weekItems} label={weekItems.find(item => item.value === selectedWeek)?.label ?? week} value={selectedWeek}
          showArrow triggerClassName="weekly-week-trigger"
          ariaLabel={t('周次', 'Week')} disabled={locked || pending} onChange={value => {
            if (locked) return;
            setPinnedWeek('');
            setNotice('');
            void setQuery({ week: value || null });
          }} />}
        <div className="weekly-project" inert={locked || pending || undefined} aria-disabled={locked || pending || undefined}>
          <PuzzlePicker key={String(locked)} selectedEvent={project} isZh={isZh} showTriggerLabel showArrow groups={[{
            id: 'smart', label: t('智能项目', 'Smart events'), items: projectOptions.map(({ project }) => {
              const name = eventDisplayName(project, isZh);
              return { id: project, iconClass: `event-${project}`, label: t(`${name} 智能`, `Smart ${name}`) };
            }),
          }]} onSelect={event => {
            if (locked || pending) return;
            setNotice('');
            void setQuery({ event });
          }} />
        </div>
      </div>
      <div className="competition-arena-status weekly-status">
        {locked ? <strong>{step}</strong> : historical && !withinGrace ? <span>{t('往期成绩', 'Past results')}</span>
          : currentWindow && now > 0 ? <>
            <span>{withinGrace ? t('跨周提交宽限期', 'Submission grace period') : <>
              {t('本周参赛还剩', 'Time left to compete')} <strong>{weeklyArenaCountdown(currentWindow.endsAt.toISOString(), now)}</strong></>}</span>
            {entry?.qualified && <span>{t(`本周有效 ${entry.validAttempts} 把`, `${entry.validAttempts} valid solves`)}</span>}
          </> : null}
      </div>
      <WeeklyHardware cube={cube} locked={locked} mayCalibrate={mayCalibrate} focus={focus} setFocus={setFocus} />
    </header>
    {metaFailed && !meta ? <div className="competition-arena-loading">
      <CompetitionLoadError message={t('周擂台赛暂时无法加载', 'Could not load Weekly Arena')} retry={retryMeta} />
    </div> : <div ref={grid} className="weekly-grid">
      {!narrow && !focus && <div ref={boardElement} className="weekly-board-desktop" id="weekly-desktop-board">{boardView}</div>}
      {!narrow && !focus && <ResizeDivider className="weekly-divider" aria-controls="weekly-desktop-board"
        label={t('调整榜单宽度', 'Resize standings')} getSize={() => boardElement.current?.getBoundingClientRect().width ?? 356}
        onResize={(_, width) => {
          const boardGrid = grid.current;
          if (!boardGrid) return;
          const maxWidth = Math.min(640, Math.floor((boardGrid.clientWidth - 12) / 2));
          const clamped = Math.min(maxWidth, Math.max(280, Math.round(width)));
          boardGrid.style.setProperty('--weekly-board-width', `${clamped}px`);
          return clamped;
        }} />}
      {narrow && <div className="weekly-mobile-board">
        <ArenaBoardToggle stage={readout.stage} lock={locked} popupClass=".weekly-region-popup" summary={<>
          {country && <Flag iso2={country} />}
          <span>{label(country, region, continent)}</span>
          {rank != null && <span className="weekly-mobile-position"><strong>#{rank} / {standings?.totalQualified ?? '—'}</strong>
            <span>{t('最快 20 把均值', 'Fastest 20 average')} <strong>{weeklySeconds(entry?.top20MeanCs, project, true)}</strong></span></span>}
          <span className="weekly-mobile-board-label">{t('榜单', 'Standings')}</span>
        </>}>{boardView}</ArenaBoardToggle>
      </div>}
      <WeeklyArenaStage cube={cube} active={armed} nextAt={waiting?.at ?? null}
        nextNumber={waiting?.countdown ? active?.attemptNumber : undefined} readout={readout} project={project} me={me} loggedIn={loggedIn}
        accountHref={accountHref} showProgress={narrow || focus} progressError={progressError}
        historical={historical} inGrace={withinGrace && !!active} busy={pending} error={notice || (needsScramble && scrambleError?.player === playerKey ? scrambleError.message : '')}
        feedback={feedback} advance={advance} advancing={advancing} onEndInterrupted={() => void endInterrupted()} confirmRestore={interrupted}
        onReplay={(id, number) => void openReplay(week, id, number, true)}
        onShowReplay={(solve, number) => setReplay({ solve, number })} />
    </div>}
    {!locked && selected && <WeeklyArenaDetailDialog key={selected.row.entryId} week={selected.week} row={selected.row} project={selected.project}
      error={notice} onClose={() => { replayRequest.current?.abort(); setSelected(undefined); setNotice(''); }}
      onReplay={(id, number) => void openReplay(selected.week, id, number, false)} />}
    {!locked && replay && <CompetitionReplayDialog own={replay.solve} number={replay.number}
      settlement={historical && !withinGrace} onClose={() => setReplay(null)} />}
  </main>;
}

function weeklyReadout({ interrupted, phase }: ArenaCube, armed: WeeklyArenaActiveAttempt | null, feedback: WeeklyFeedback | null): Readout {
  return interrupted ? { stage: 'idle' } : phase ? { stage: phase.kind, at: phase.at,
    ...(phase.kind === 'finished' ? { duration: phase.durationMs, reason: phase.reason } : {})
  } : !armed && feedback ? { stage: 'finished', result: feedback.result.attempt, reason: feedback.result.attempt.dnfReason }
    : { stage: armed ? 'scrambling' : 'idle' };
}

function WeeklyHardware({ cube, locked, mayCalibrate, focus, setFocus }: {
  cube: ArenaCube; locked: boolean; mayCalibrate: boolean; focus?: boolean; setFocus?(value: boolean): void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const deviceButton = useRef<HTMLButtonElement>(null);
  const device = cube.cube.status;
  const closeDeviceForSolve = useEffectEvent(() => {
    if (locked && (cube.deviceOpen || cube.macPrompt)) cube.closeDevice();
  });
  useEffect(() => { closeDeviceForSolve(); }, [locked]);
  const deviceName = device.deviceName || tr(TIMER_DEVICE_CENTER_LABELS.connected);
  const connectLabel = t('连接智能魔方', 'Connect smart cube');
  return <div className="competition-arena-hardware weekly-hardware">
    <TimerDeviceCenter triggerRef={deviceButton} className="weekly-device-center" directSingleItem hideTooltip
      ariaLabel={tr(TIMER_DEVICE_CENTER_LABELS.title)} menuLabel={tr(TIMER_DEVICE_CENTER_LABELS.menu)} triggerLabel={tr(TIMER_DEVICE_CENTER_LABELS.trigger)}
      items={[{
        id: 'smart-cube', kind: 'smart-cube', active: device.connected, disabled: locked,
        label: device.connected ? `${deviceName}${device.battery == null ? '' : `, ${device.battery}%`}` : connectLabel,
        onSelect: () => cube.openDevice(true, true),
      }]}
      triggerContent={<>
        {device.connected ? <i className="competition-arena-connected" aria-hidden /> : <Bluetooth size={15} aria-hidden />}
        <span className="weekly-device-name">{device.connected ? deviceName : t('未连接', 'Disconnected')}</span>
        {device.connected && device.battery != null && <><BatteryLevelIcon level={device.battery} width={20} height={14} /><span>{device.battery}%</span></>}
      </>} />
    {focus !== undefined && <button type="button" className="competition-secondary competition-arena-focus" aria-pressed={focus} disabled={locked} onClick={() => {
      setFocus?.(!focus); persistItem(FOCUS_KEY, focus ? '0' : '1');
    }}>{t('专注', 'Focus')}</button>}
    {!locked && (cube.deviceOpen || cube.macPrompt) && <BluetoothModal isZh={isZh} anchorRef={deviceButton} anchorAlign="end" closeOnDisconnect={false}
      cube={cube.cube} allowDeviceCalibration={mayCalibrate} onResetGyro={mayCalibrate ? cube.resetView : undefined}
      onSkipRememberedReconnect={cube.onSkipRememberedReconnect} fallbackPicker={cube.fallbackPicker}
      connectAttempt={cube.connectAttempt} onClose={cube.closeDevice} onConnect={cube.connectDevice}
      macPrompt={cube.macPrompt} onSubmitMac={cube.resolveMac} onCancelMac={() => cube.resolveMac(null)} />}
  </div>;
}

// Keep the live clock, leaderboard, location and active-attempt effects entirely unmounted.
function WeeklyTestSurface() {
  const t = useT();
  const [session] = useState(() => new WeeklyArenaTestSession());
  const [active, setActive] = useState<WeeklyArenaActiveAttempt | null>(null);
  const [feedback, setFeedback] = useState<WeeklyFeedback | null>(null);
  const [nextAt, setNextAt] = useState<number | null>(null);
  const [replay, setReplay] = useState<{ solve: Solve; number: number } | null>(null);

  function finish(round: WeeklyArenaActiveAttempt, outcome: number | WeeklyArenaDnf, solve: Solve | null) {
    const result = session.finish(round, outcome, solve);
    if (!result) return;
    setFeedback({ result, replay: solve });
    setActive(null);
    if (solve && outcome !== 'abandoned') setNextAt(performance.now() + COMPETITION_INTERMISSION_MS);
  }

  const transport: CompetitionCubeTransport = {
    ephemeral: true, keepScrambleUntilAligned: true,
    async start() { return { runId: active?.attemptId }; },
    async phase(phase, _key, _ms, reason, partial) {
      if (!active || phase === 'inspecting' || phase === 'solving') return;
      finish(active, phase === 'timeout' ? reason ?? 'solve_timeout' : phase, partial ?? null);
    },
    async report(report) {
      if (!active) return;
      const solve = replaySolve(active.attemptId, { ...report, timestamp: new Date().toISOString() });
      finish(active, report.disconnected ? 'disconnected' : report.durationMs, solve);
    },
  };
  const cube = useCompetitionCube({
    id: 'weekly-test', duel: false, smart: true, roomId: null, credentials: null,
    roundNumber: active?.attemptNumber ?? 1, settled: !active, transport, refresh() {},
    round: active ? { number: active.attemptNumber, issued: active.issuedAt, scramble: active.scramble, inspectAt: null } : null,
    offset: performance.timeOrigin,
  });
  const connected = cube.cube.status.connected;
  useEffect(() => {
    if (active || !connected) return;
    const timer = window.setTimeout(() => {
      setActive(session.next());
      setNextAt(null);
    }, nextAt === null ? 0 : Math.max(0, nextAt - performance.now()));
    return () => window.clearTimeout(timer);
  }, [session, active, connected, nextAt]);

  const readout = weeklyReadout(cube, active, feedback);
  const locked = readout.stage === 'confirming' || readout.stage === 'inspecting' || readout.stage === 'running';
  useEffect(() => { if (locked) setReplay(null); }, [locked]);
  const last = feedback?.result.attempt;
  return <main className="competition-arena weekly-arena" data-focus data-weekly-stage={readout.stage}>
    <header className="competition-arena-hud weekly-hud">
      <div className="competition-arena-brand weekly-brand">
        <PageBackLink fallback={COMPETITION_HOST_PATH}
          acceptEntry={path => path.split(/[?#]/)[0].replace(/^\/(?:zh|en)(?=\/)/, '') === COMPETITION_HOST_PATH}
          label={t('退出测试，返回办赛工作台', 'Exit test and return to the competition workspace')} />
        <h1>{t('周擂台赛测试', 'Weekly Arena test')}</h1>
      </div>
      <div className="competition-arena-status weekly-status">
        <span>{t('成绩不上榜，退出后清空', 'Results are unranked and cleared on exit.')}</span>
      </div>
      <WeeklyHardware cube={cube} locked={locked} mayCalibrate={canResetCompetitionCube('idle', cube.phase?.kind)} />
    </header>
    <div className="weekly-grid">
      <WeeklyArenaStage testMode cube={cube} active={active} nextAt={nextAt} nextNumber={nextAt !== null && last ? last.attemptNumber + 1 : undefined}
        readout={readout} project={DEFAULT_PROJECT} me={feedback?.result.me ?? null} loggedIn accountHref="" showProgress
        historical={false} inGrace={false} busy={false} error="" feedback={feedback} advancing={false}
        advance={nextAt !== null && last ? { key: last.attemptId, start() { setReplay(null); setNextAt(null); } } : undefined}
        confirmRestore={false} onEndInterrupted={() => {}}
        onReplay={(id, number) => { const solve = session.replay(id); if (solve) setReplay({ solve, number }); }}
        onShowReplay={(solve, number) => setReplay({ solve, number })} />
    </div>
    {!locked && replay && <CompetitionReplayDialog own={replay.solve} number={replay.number}
      settlement={false} onClose={() => setReplay(null)} />}
  </main>;
}
