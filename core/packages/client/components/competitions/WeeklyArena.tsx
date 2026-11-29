'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { parseAsString, useQueryStates } from 'nuqs';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import { WEEKLY_ARENA_GRACE_MS, WEEKLY_ARENA_SMART_PROJECTS, currentUtcWeekKey, parseUtcWeekKey, utcWeekWindow, type WeeklyArenaMe, type WeeklyArenaResult, type WeeklyArenaRow } from '@cuberoot/shared/weekly-arena';
import type { Solve } from '@cuberoot/shared/timer';
import { BatteryLevelIcon } from '@cuberoot/timer-ui';
import { Flag } from '@cuberoot/timer-ui/country-flag';
import { CompactSelect } from '@/components/CompactSelect';
import PageBackLink from '@/components/PageBackLink';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { eventDisplayName } from '@/lib/wca-events';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { COMPETITIONS_PATH } from '@/lib/competition-links';
import {
  getWeeklyArenaLeaderboard, getWeeklyArenaMe, getWeeklyArenaReplay, nextWeeklyArenaAttempt,
  setWeeklyArenaPhase, startWeeklyArenaDevice, submitWeeklyArenaDevice, syncWeeklyArenaLocation, type WeeklyArenaScope,
  type WeeklyArenaLeaderboard,
} from '@/lib/weekly-arena-api';
import { ArenaBoardToggle, type Readout } from './CompetitionArenaParts';
import { CompetitionReplayDialog, replaySolve } from './CompetitionReconstruction';
import { useCompetitionCube, type CompetitionCubeTransport } from './useCompetitionCube';
import { canResetCompetitionCube } from './competition-cube-reset';
import { useWeeklyArenaClock, weeklyArenaCountdown } from './useWeeklyArena';
import { WeeklyArenaBoard, WeeklyArenaDetailDialog, WEEKLY_BOARD_PAGE, WEEKLY_CONTINENTS, useWeeklyRegions, useWeeklyScopeLabel, weeklyTime } from './WeeklyArenaBoard';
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

export function WeeklyArena() {
  const user = useAuthUser();
  const owner = useOwnerKey();
  return <WeeklyArenaSurface key={owner} loggedIn={Boolean(user)} owner={owner} />;
}

function WeeklyArenaSurface({ loggedIn, owner }: { loggedIn: boolean; owner: string }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const { meta, now, failed: metaFailed } = useWeeklyArenaClock();
  const [query, setQuery] = useQueryStates(parsers, { history: 'replace' });
  const [focus, setFocus] = useState(false);
  const [pinnedWeek, setPinnedWeek] = useState('');
  const [checkedGrace, setCheckedGrace] = useState('');
  const current = now ? currentUtcWeekKey(new Date(now)) : meta?.current.weekKey ?? '';
  const projectOptions = (meta?.projects ?? WEEKLY_ARENA_SMART_PROJECTS).filter(entry => entry.enabled);
  const project = projectOptions.find(item => item.project === query.event)?.project ?? DEFAULT_PROJECT;
  const week = current && (parseUtcWeekKey(query.week) && query.week <= current ? query.week : pinnedWeek || current);
  const historical = Boolean(current && week && current !== week);
  const knownSeason = [meta?.current, ...(meta?.history ?? [])].find(value => value?.weekKey === week);
  const withinGrace = Boolean(historical && knownSeason && now < Date.parse(knownSeason.endsAt) + WEEKLY_ARENA_GRACE_MS);
  const continent = Object.hasOwn(WEEKLY_CONTINENTS, query.country) ? WEEKLY_CONTINENTS[query.country] : undefined;
  const country = !continent && /^[a-z]{2}$/i.test(query.country) ? query.country.toUpperCase() : undefined;
  const region = country && /^[A-Z0-9-]{1,8}$/i.test(query.region) ? query.region.toUpperCase() : undefined;
  const scope = useMemo<WeeklyArenaScope>(() => ({ project, country, region, continent }), [project, country, region, continent]);
  const scopeKey = `${week}:${project}:${query.country}:${region ?? ''}`;
  const playerKey = `${week}:${project}`;
  const [page, setPage] = useState({ scope: '', offset: 0 });
  const offset = page.scope === scopeKey ? page.offset : 0;
  const [board, setBoard] = useState<{ key: string; data: WeeklyArenaLeaderboard | null; failed: boolean }>();
  const [personal, setPersonal] = useState<{ player: string; scope: string; data: WeeklyArenaMe; clockOffset: number }>();
  const [reload, setReload] = useState(0);
  const [boardReload, setBoardReload] = useState(0);
  const [deferredAttempt, setDeferredAttempt] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [scrambleError, setScrambleError] = useState<{ player: string; message: string }>();
  const [recentResult, setRecentResult] = useState<{ key: string; data: WeeklyFeedback }>();
  const [selected, setSelected] = useState<{ week: string; project: string; row: WeeklyArenaRow }>();
  const [replay, setReplay] = useState<Solve | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const boardElement = useRef<HTMLDivElement>(null);
  const deviceButton = useRef<HTMLButtonElement>(null);
  const activePlayer = useRef(playerKey);
  activePlayer.current = playerKey;
  const activeScope = useRef(scopeKey);
  activeScope.current = scopeKey;

  const me = personal?.player === playerKey ? personal.data : null;
  const personalForScope = personal?.scope === scopeKey ? me : null;
  const feedback = recentResult?.key === playerKey ? recentResult.data : null;
  const active = (historical && !withinGrace ? null : me?.activeAttempt) ?? null;
  const armed = active && active.attemptId !== deferredAttempt ? active : null;
  const boardKey = `${scopeKey}:${offset}`;
  const standings = board?.key === boardKey ? board.data : null;
  const currentWindow = current ? utcWeekWindow(current) : null;
  const previousGraceWeek = meta?.history.find(season =>
    season.status === 'active' && now < Date.parse(season.endsAt) + WEEKLY_ARENA_GRACE_MS)?.weekKey;
  const graceKey = previousGraceWeek ? `${previousGraceWeek}:${project}` : '';
  const checkingGrace = Boolean(loggedIn && !query.week && graceKey && checkedGrace !== graceKey && !pinnedWeek && !active);
  const needsScramble = Boolean(loggedIn && current && !historical && me && !active && !pending && !checkingGrace);

  const saveMe = useCallback((data: WeeklyArenaMe) => {
    if (activePlayer.current !== playerKey || activeScope.current !== scopeKey) return;
    setPersonal({ player: playerKey, scope: scopeKey, data, clockOffset: Date.parse(data.serverNow) - performance.now() });
  }, [playerKey, scopeKey]);

  useEffect(() => {
    try { setFocus(localStorage.getItem(FOCUS_KEY) === '1'); } catch { /* Storage is optional. */ }
  }, []);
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
    fetchBoard();
    const timer = !historical || withinGrace ? window.setInterval(fetchBoard, 10_000) : null;
    return () => { request.abort(); if (timer !== null) window.clearInterval(timer); };
  }, [week, scope, offset, boardKey, historical, withinGrace, boardReload]);
  useEffect(() => {
    if (!week || !loggedIn) return;
    const request = new AbortController();
    void getWeeklyArenaMe(week, scope, request.signal).then(data => {
      if (!request.signal.aborted) saveMe(data);
    }).catch(() => {
      if (!request.signal.aborted) setNotice(t('个人进度暂时无法加载。', 'Could not load your progress.'));
    });
    return () => request.abort();
  }, [week, loggedIn, scope, saveMe, reload, t]);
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
    if (!needsScramble) return;
    let cancelled = false;
    let retry: number;
    const key = crypto.randomUUID();
    async function issue() {
      try {
        const { activeAttempt, serverNow } = await nextWeeklyArenaAttempt(week, { project }, key);
        if (cancelled || activePlayer.current !== playerKey) return;
        setScrambleError(undefined);
        const clockOffset = Date.parse(serverNow) - performance.now();
        setPersonal(snapshot => snapshot?.player === playerKey && !snapshot.data.activeAttempt
          ? { ...snapshot, clockOffset, data: { ...snapshot.data, activeAttempt, serverNow } }
          : snapshot);
      } catch (error) {
        if (cancelled || activePlayer.current !== playerKey) return;
        const cooldown = error instanceof Error && error.message === 'Wait before requesting another scramble';
        const message = cooldown
          ? t('连续放弃过多，冷却结束后会自动显示下一把。', 'Too many consecutive abandons. The next scramble will appear after the cooldown.')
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
  useEffect(() => {
    if (active && !pinnedWeek && !query.week) setPinnedWeek(week);
    if (pinnedWeek && me && !active) setPinnedWeek('');
  }, [active, me, pinnedWeek, query.week, week]);
  useEffect(() => {
    if (!deferredAttempt) return;
    const timer = window.setTimeout(() => setDeferredAttempt(null), 500);
    return () => window.clearTimeout(timer);
  }, [deferredAttempt]);

  const refresh = useCallback(() => setReload(value => value + 1), []);
  const terminal = (data: WeeklyArenaMe) => {
    saveMe(data);
    setBoardReload(value => value + 1);
  };
  const saveDnf = (result: WeeklyArenaResult) => {
    if (activePlayer.current !== playerKey) return;
    setRecentResult({ key: playerKey, data: { result, replay: null } });
    terminal(result.me);
  };
  const transport: CompetitionCubeTransport | undefined = armed ? {
    firstTurnRequired: true, keepScrambleUntilAligned: true, retainInterrupted: true,
    async start(proof, key) {
      const result = await startWeeklyArenaDevice(week, scope, armed.attemptId, proof, key);
      if (result.status === 'DNF') saveDnf(result);
      return result;
    },
    async phase(phase, key, ms, reason) {
      const result = await setWeeklyArenaPhase(week, scope, armed.attemptId, phase, key, ms, reason);
      if ('attempt' in result) saveDnf(result);
    },
    async report(report, key) {
      const result = await submitWeeklyArenaDevice(week, scope, armed.attemptId, report, key);
      if (activePlayer.current !== playerKey) return;
      if (result.me.activeAttempt) setDeferredAttempt(result.me.activeAttempt.attemptId);
      setRecentResult({ key: playerKey, data: {
        result, replay: replaySolve(`weekly:${armed.attemptId}`, { ...report, penalty: result.attempt.penalty, timestamp: result.attempt.recordedAt }),
      } });
      terminal(result.me);
    },
  } : undefined;
  const cube = useCompetitionCube({
    id: `weekly:${owner}:${week}:${project}:${armed?.attemptId ?? ''}`, duel: false, smart: projectOptions.some(item => item.project === project),
    roomId: null, credentials: null, roundNumber: armed?.attemptNumber ?? 1, settled: !armed,
    round: armed ? { number: armed.attemptNumber, issued: armed.issuedAt, scramble: armed.scramble, inspectAt: armed.inspectAt } : null,
    refresh, offset: personal?.player === playerKey ? personal.clockOffset : 0, transport,
  });
  const closePairing = useEffectEvent(() => {
    if (cube.connectAttempt && cube.cube.status.connected) cube.closeDevice();
  });
  useEffect(() => { closePairing(); }, [cube.cube.status.connected]);
  const phase = cube.phase;
  const locked = phase?.kind === 'confirming' || phase?.kind === 'inspecting' || phase?.kind === 'running';
  const mayCalibrate = canResetCompetitionCube('idle', phase?.kind) && !armed?.inspectAt;
  const interrupted = Boolean(armed?.inspectAt && phase?.kind === 'finished' && phase.reason === 'disconnected' && !cube.recap);
  const readout: Readout = phase ? { stage: phase.kind, at: phase.at,
    ...(phase.kind === 'finished' ? { duration: phase.durationMs, reason: phase.reason } : {})
  } : feedback ? { stage: 'finished', result: { centiseconds: feedback.result.attempt.centiseconds, penalty: feedback.result.attempt.penalty } }
    : { stage: 'idle' };
  const step = phase?.kind === 'confirming' ? t('打乱已对齐', 'Scramble matched')
    : phase?.kind === 'inspecting' ? t('观察中', 'Inspecting') : t('复原中', 'Solving');

  function filter(selection: string, regionCode: string) {
    if (locked) return;
    setNotice('');
    void setQuery({ country: selection || null, region: regionCode || null });
  }

  async function abandon() {
    if (!active || locked || pending) return;
    setPending(true);
    setNotice('');
    try {
      const result = await setWeeklyArenaPhase(week, scope, active.attemptId, 'abandoned');
      if ('attempt' in result) saveDnf(result);
      refresh();
    } catch {
      setNotice(t('暂时无法放弃本把，请重试。', 'Could not abandon the solve. Try again.'));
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

  async function openReplay(replayWeek: string, attemptId: string, own: boolean) {
    setNotice('');
    try {
      const raw = await getWeeklyArenaReplay(replayWeek, attemptId, own);
      const solve = replaySolve(`weekly:${attemptId}`, raw);
      if (!solve) throw new Error('Empty replay');
      setSelected(undefined);
      setReplay(solve);
    } catch { setNotice(t('本把复盘暂时无法加载。', 'Could not load this replay.')); }
  }

  const countries = [...new Set([country, me?.locationStatus.countryIso2, ...(standings?.rows ?? []).flatMap(row => row.regionCode ? [row.countryCode] : [])])]
    .filter(Boolean).sort().join(',');
  const zones = useWeeklyRegions(countries);
  const label = useWeeklyScopeLabel(zones);
  const selection = continent ? query.country : country?.toLowerCase() ?? '';
  const entry = me?.entry;
  const rank = personalForScope?.rank;
  const device = cube.cube.status;
  const weekItems = [
    ...(meta ? [{ value: '', label: t(`${current.replace('-', ' ')} · 本周`, `${current.replace('-', ' ')} · This week`) }] : []),
    ...[...new Set([...(meta?.history ?? []).map(item => item.weekKey), ...(historical ? [week] : [])])].map(value => ({ value, label: value.replace('-', ' ') })),
  ];
  const selectedWeek = historical ? week : '';
  const boardView = <WeeklyArenaBoard data={standings} me={personalForScope ?? (me ? { ...me, rank: null, prevCompetitor: null } : null)}
    loggedIn={loggedIn} zones={zones} scope={scope} selection={selection}
    offset={offset} current={!historical} failed={metaFailed || (board?.key === boardKey && board.failed)} locked={locked}
    filter={filter} page={value => setPage({ scope: scopeKey, offset: value })} detail={row => setSelected({ week, project, row })} syncLocation={() => void syncLocation()} />;

  return <main className="competition-arena weekly-arena" data-focus={focus || undefined} data-weekly-stage={readout.stage}>
    <header className="competition-arena-hud weekly-hud">
      <div className="competition-arena-brand weekly-brand">
        <PageBackLink fallback={COMPETITIONS_PATH} acceptEntry={path => path === COMPETITIONS_PATH || path === `/zh${COMPETITIONS_PATH}`}
          label={t('返回比赛大厅', 'Back to competitions')} />
        <h1>{t('周擂台赛', 'Weekly Arena')}</h1>
        {meta && <CompactSelect items={weekItems} label={weekItems.find(item => item.value === selectedWeek)?.label ?? week} value={selectedWeek}
          ariaLabel={t('周次', 'Week')} disabled={locked || pending} onChange={value => {
            if (locked) return;
            setPinnedWeek('');
            setNotice('');
            void setQuery({ week: value || null });
          }} />}
        <div className="weekly-project" inert={locked || pending || undefined}>
          <PuzzlePicker selectedEvent={project} isZh={isZh} showTriggerLabel groups={[{
            id: 'smart', label: t('智能项目', 'Smart events'), items: projectOptions.map(({ project }) => {
              const name = eventDisplayName(project, isZh);
              return { id: project, iconClass: `event-${project}`, label: t(`${name} 智能`, `Smart ${name}`) };
            }),
          }]} onSelect={event => { setNotice(''); void setQuery({ event }); }} />
        </div>
      </div>
      <div className="competition-arena-status weekly-status">
        {locked ? <strong>{step}</strong> : historical && !withinGrace ? <span>{t('历史周次 · 只读', 'Past week · Read only')}</span>
          : currentWindow && now > 0 ? <>
            <span>{withinGrace ? t('跨周提交宽限期', 'Submission grace period') : <>
              {t('距封榜', 'Closes in')} <strong>{weeklyArenaCountdown(currentWindow.endsAt.toISOString(), now)}</strong> UTC</>}</span>
            {loggedIn && <span>· {t(`本周有效 ${entry?.validAttempts ?? 0} 把`, `${entry?.validAttempts ?? 0} valid solves`)}</span>}
          </> : null}
      </div>
      <div className="competition-arena-hardware weekly-hardware">
        <button ref={deviceButton} type="button" className="competition-secondary competition-arena-device" onClick={() => cube.openDevice()}
          disabled={locked} aria-label={device.connected ? t('智能魔方设备', 'Smart cube device') : t('未连接智能魔方', 'Smart cube disconnected')}>
          <i className="competition-arena-connected" data-off={!device.connected || undefined} aria-hidden />
          <span>{device.connected ? device.deviceName : t('未连接', 'Disconnected')}</span>
          {device.connected && device.battery != null && <><BatteryLevelIcon level={device.battery} /><span>{device.battery}%</span></>}
        </button>
        {device.connected && <button type="button" className="competition-secondary" disabled={!mayCalibrate} onClick={() => cube.openDevice()}>{t('校准', 'Calibrate')}</button>}
        <button type="button" className="competition-secondary competition-arena-focus" aria-pressed={focus} disabled={locked} onClick={() => {
          setFocus(!focus); persistItem(FOCUS_KEY, focus ? '0' : '1');
        }}>{t('专注', 'Focus')}</button>
        {(cube.deviceOpen || cube.macPrompt) && <BluetoothModal isZh={isZh} anchorRef={cube.connectAttempt ? undefined : deviceButton}
          cube={cube.cube} allowDeviceCalibration={mayCalibrate} onResetGyro={mayCalibrate ? cube.resetView : undefined}
          connectAttempt={cube.connectAttempt} onClose={cube.closeDevice} onConnect={cube.connectDevice}
          macPrompt={cube.macPrompt} onSubmitMac={cube.resolveMac} onCancelMac={() => cube.resolveMac(null)} />}
      </div>
    </header>
    <div ref={grid} className="weekly-grid">
      <div ref={boardElement} className="weekly-board-desktop" id="weekly-desktop-board" hidden={focus}>{!focus && boardView}</div>
      {!focus && <ResizeDivider className="weekly-divider" aria-controls="weekly-desktop-board"
        label={t('调整榜单宽度', 'Resize standings')} getSize={() => boardElement.current?.getBoundingClientRect().width ?? 356}
        onResize={(_, width) => {
          const clamped = Math.min(460, Math.max(280, Math.round(width)));
          grid.current?.style.setProperty('--weekly-board-width', `${clamped}px`);
          return clamped;
        }} />}
      <div className="weekly-mobile-board">
        <ArenaBoardToggle stage={readout.stage} lock={locked} popupClass=".weekly-region-popup" summary={<>
          {country && <Flag iso2={country} />}
          <span>{label(country, region, continent)}</span>
          {rank != null && <strong>#{rank} / {standings?.totalQualified ?? '—'} · Top-20 {weeklyTime(entry?.top20MeanCs, project, true)}</strong>}
          <span className="weekly-mobile-board-label">{t('榜单', 'Standings')}</span>
        </>}>{boardView}</ArenaBoardToggle>
      </div>
      <WeeklyArenaStage cube={cube} active={active} readout={readout} project={project} me={me} loggedIn={loggedIn}
        historical={historical} inGrace={withinGrace && !!active} busy={pending} error={notice || (needsScramble && scrambleError?.player === playerKey ? scrambleError.message : '')}
        feedback={feedback} onAbandon={() => void abandon()} confirmRestore={interrupted}
        onReplay={id => void openReplay(week, id, true)} onShowReplay={setReplay} />
    </div>
    {metaFailed && !meta && <p className="weekly-error" role="alert">{t('周擂台赛暂时无法加载', 'Could not load Weekly Arena')}</p>}
    {selected && <WeeklyArenaDetailDialog key={selected.row.entryId} week={selected.week} row={selected.row} project={selected.project}
      onClose={() => setSelected(undefined)} onReplay={id => void openReplay(selected.week, id, false)} />}
    {replay && <CompetitionReplayDialog own={replay} onClose={() => setReplay(null)} />}
  </main>;
}
