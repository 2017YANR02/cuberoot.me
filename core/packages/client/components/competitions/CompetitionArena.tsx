'use client';

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { CircleCheck, CircleMinus, Play, Trophy } from 'lucide-react';
import AppLink from '@/components/AppLink';
import { competitionHref, competitionTitle } from '@/lib/competition-links';
import { COMPETITION_CHECK_IN_LEAD_MS, type Solve } from '@cuberoot/shared/timer';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import MoreToggle from '@/components/MoreToggle';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { competitionErrorMessage } from './competition-error';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { competitionDateTime } from '@/lib/competition-date';
import { formatWcaResult } from '@/lib/wca-format-result';
import {
  checkInCompetition, completeCompetitionSelfAttempt, getCompetitionArena, getCompetitionDuel, getCompetitionDuelReplay,
  nextCompetitionSelfAttempt, readyCompetitionDuel, setCompetitionArenaPhase,
  type CompetitionCheckInDevice, type CompetitionCheckInProof, type CompetitionSelfResult,
  type CompetitionArenaAttempt, type CompetitionArenaPlayer, type CompetitionArenaSnapshot, type CompetitionAttemptResult,
  type CompetitionBracketMatch, type CompetitionBracketStanding, type CompetitionDuelGame, type CompetitionRegistration, type CompetitionSolveMetrics, type OnlineCompetition,
} from '@/lib/online-competition-api';
import { persistItem } from '@/lib/safe-storage';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { useCompetitionCube } from './useCompetitionCube';
import { canResetCompetitionCube } from './competition-cube-reset';
import { CompetitionDnfButton } from './CompetitionPriority';
import { SmartScramble, ArenaBoardToggle, ArenaCountdown, ArenaLobby, ArenaReadinessDeadline, ArenaIdentity, ArenaLocalCube, ArenaRemoteCube, ArenaReadout, ArenaStatus, ArenaTop, arenaPersonReadout, type ArenaCube, type Readout } from './CompetitionArenaParts';
import type { CompetitionStageReplaySource } from './CompetitionStageReplay';
import { CompetitionReplayButton, CompetitionReplayDialog, replaySolve } from './CompetitionReconstruction';
import { ao5ReportData, CompetitionRank, CompetitionReport, CompetitionReportShare, useCompetitionResults } from './CompetitionReport';
import { attemptValue, competitionAo5, competitionBracketRound, competitionMatchCode, competitionMatchFeeder, rankArena, validResult } from './competition-results';
import { CompetitionSelfTimer } from './CompetitionSelfTimer';
import { CompetitionMatchEnter, CompetitionMatchFeeder, CompetitionMatchPassport } from './CompetitionMatchPassport';
import { DuelTimer } from './DuelTimer';
import type { CompetitionCameraState } from './CompetitionVideoRoom';
import { CompetitionVideoWindow } from './CompetitionVideoWindow';
import { ArenaStageUpper, CompetitionArenaFrame, animateArenaPosition } from './CompetitionArenaFrame';

const VideoRoom = dynamic(() => import('./CompetitionVideoRoom').then(module => module.CompetitionVideoRoom), { ssr: false });
const SelfCamera = dynamic(() => import('./CompetitionVideoRoom').then(module => module.CompetitionSelfCamera), { ssr: false });

function useSnapshot<T extends { serverNow: string }>(id: string | null, load: (id: string) => Promise<T>) {
  const [snapshot, setSnapshot] = useState<{ id: string; value: T; offset: number } | null>(null);
  const [error, setError] = useState('');
  const read = useRef<() => void>(() => {});
  const refresh = useCallback(() => read.current(), []);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let pending = false;
    let queued = false;
    const get = async (urgent = false) => {
      if (!active) return;
      if (pending) { queued ||= urgent; return; }
      pending = true;
      queued = false;
      const sent = performance.now();
      try {
        const value = await load(id);
        const received = performance.now();
        if (active) {
          const measured = Date.parse(value.serverNow) - (sent + received) / 2;
          setSnapshot(previous => ({ id, value, offset: previous?.id === id && Math.abs(previous.offset - measured) < 100 ? previous.offset : measured }));
          setError('');
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        pending = false;
        if (queued) void get();
      }
    };
    read.current = () => void get(true);
    void get();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void get(); }, 1200);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [id, load, refresh]);
  return { snapshot: snapshot?.id === id ? snapshot : null, error, refresh };
}

function useReveal(at: number | null, refresh: () => void) {
  useEffect(() => {
    if (at === null) return;
    const timer = setTimeout(refresh, Math.max(0, at - performance.now()) + 20);
    return () => clearTimeout(timer);
  }, [at, refresh]);
}

function useReady(enabled: boolean, ready: (key: string) => Promise<unknown>, refresh: () => void, scope?: string | null) {
  const [error, setError] = useState('');
  const action = useEffectEvent(ready);
  useEffect(() => {
    if (!enabled) return;
    setError('');
    const key = crypto.randomUUID();
    let active = true;
    let sending = false;
    const submit = async () => {
      if (!active || sending) return;
      sending = true;
      try { await action(key); if (active) { setError(''); refresh(); } }
      catch (cause) { if (active) setError(cause instanceof Error ? cause.message : String(cause)); }
      finally { sending = false; }
    };
    void submit();
    const retry = setInterval(() => void submit(), 2500);
    return () => { active = false; clearInterval(retry); };
  }, [enabled, refresh, scope]);
  return enabled ? error : '';
}

function useArenaCheckIn(id: string | null, checkedIn: boolean, proof: CompetitionCheckInProof | null, onCheckedIn: () => void) {
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const confirmed = checkedIn || (id !== null && confirmedId === id);
  const pending = !!id && !confirmed;
  const error = useReady(pending && !!proof, async key => {
    if (!id || !proof) return;
    await checkInCompetition(id, proof, key);
    setConfirmedId(id);
  }, onCheckedIn, id);
  return { confirmed, pending, error };
}

function smartCubeCheckInProof(cube: ArenaCube): CompetitionCheckInDevice | null {
  const { connected, brand, deviceName: rawName } = cube.cube.status;
  const facelets = cube.cube.facelets;
  const deviceName = rawName?.trim();
  return connected && brand && brand.length <= 100
    && deviceName && deviceName.length <= 100 && facelets?.length === 54 && /^[URFDLB]{54}$/.test(facelets)
    && [...'URFDLB'].every(face => facelets.split(face).length === 10)
    ? { deviceBrand: brand, deviceName, facelets } : null;
}

function cameraOn(camera: CompetitionCameraState) {
  return camera === 'ready' || camera === 'waiting_for_supervisor';
}

function SmartCubeCheckInPrompt({ cube, pending, released = false }: { cube: ArenaCube; pending: boolean; released?: boolean }) {
  const t = useT();
  const connected = cube.cube.status.connected;
  return <div className="competition-arena-check-in" data-smart>
    {!connected && released && <p>{t('打乱已发放，请在倒计时结束前连接魔方并完成复原。', 'The scramble is out. Connect your cube and finish before the countdown ends.')}</p>}
    {connected ? <p role="status">{t('正在检录…', 'Checking in…')}</p>
      : <button type="button" className="competition-primary" disabled={cube.connecting} onClick={() => cube.openDevice(true, true)}>
        {pending ? t('连接魔方并检录', 'Connect cube and check in') : t('连接魔方', 'Connect cube')}
      </button>}
  </div>;
}

function ArenaReadiness({ preparing, videoId, supervisorIdentity, camera, onCameraState, localCamera = false, error, syncing, duel = false, checkingIn = false }: {
  preparing: boolean; videoId?: string | null; supervisorIdentity?: string | null; camera: CompetitionCameraState;
  onCameraState(state: CompetitionCameraState): void;
  localCamera?: boolean;
  error: string; syncing?: boolean; duel?: boolean; checkingIn?: boolean;
}) {
  const t = useT();
  const cameraMessage = (videoId || localCamera) && preparing ? {
    disconnected: t('开启摄像头即可检录。', 'Turn on your camera to check in.'),
    connecting: t('正在连接监督视频…', 'Connecting to supervision video…'),
    camera_off: t('点「我的取景」开启摄像头。', 'Open My camera view to turn on your camera.'),
    waiting_for_supervisor: checkingIn ? t('正在检录…', 'Checking in…') : '',
    ready: checkingIn ? t('正在检录…', 'Checking in…') : '',
  }[camera] : '';
  return <div className="competition-arena-support" data-preparing={preparing || undefined}>
    {(videoId || localCamera) && <CompetitionVideoWindow key={videoId ?? "local-camera"}>
      {cameraMessage && <p className="competition-arena-readiness-message" role="status">{cameraMessage}</p>}
      {videoId ? <VideoRoom {...(duel ? { matchId: videoId, supervisorIdentity } : { registrationId: videoId })}
        onCameraState={onCameraState} prominent={preparing} /> : <SelfCamera onCameraState={onCameraState} />}
    </CompetitionVideoWindow>}
    {error && <p role="status">{competitionErrorMessage(error, t('赛场状态暂未更新，正在重试。', 'Arena status could not be updated. Retrying…'))}</p>}
    {!error && syncing && <p role="status">{t('等待同步…', 'Syncing…')}</p>}
  </div>;
}

function localReadout(cube: ArenaCube, fallback: Readout): Readout {
  const phase = cube.phase;
  if (fallback.result || !phase) return fallback;
  if (phase.kind === 'finished') return { stage: phase.kind, at: phase.at, reason: phase.reason, duration: phase.durationMs };
  return { stage: phase.kind, at: phase.at, ...(phase.kind === 'running' ? { inspectionMs: phase.inspectionMs } : {}) };
}

function attemptText(result: CompetitionAttemptResult | CompetitionArenaAttempt | null, project: string) {
  return result?.penalty ? formatWcaResult(attemptValue(result), project, 'single') + (result.penalty === '+2' ? ' (+2)' : '') : '—';
}

function rankAo5Arena(value: CompetitionArenaSnapshot | undefined, registration: CompetitionRegistration, checkedIn: boolean, number: number) {
  const pending = new Map<string, CompetitionArenaPlayer>();
  for (const player of value?.lobbyPlayers ?? []) {
    pending.set(player.id, { ...player, wcaId: player.wcaId ?? null, countryCode: player.countryCode ?? null, attempts: [] });
  }
  const self = pending.get(registration.id);
  pending.set(registration.id, {
    id: registration.id, name: self?.name ?? registration.displayName,
    wcaId: self?.wcaId ?? registration.wcaId ?? null, countryCode: self?.countryCode ?? registration.countryCode ?? null,
    attempts: [], checkedIn, ready: value?.ownReady ?? self?.ready,
  });
  const live = (value?.players ?? []).map(player => {
    const waiting = pending.get(player.id);
    pending.delete(player.id);
    return {
      ...player, wcaId: player.wcaId ?? waiting?.wcaId ?? null, countryCode: player.countryCode ?? waiting?.countryCode ?? null,
      checkedIn: true, ready: waiting?.ready,
    };
  });
  // Appending lobby-only entrants leaves the live group's rank order intact.
  return [...rankArena(live, number, registration.project), ...rankArena([...pending.values()], number, registration.project)];
}

function ArenaRankings({ rows, id, project, finished, final = false, overall = false, publishedRanks }: {
  rows: ReturnType<typeof rankArena>; id: string; project: string; finished: number; final?: boolean; overall?: boolean; publishedRanks?: ReadonlyMap<string, number | null | undefined>;
}) {
  const t = useT();
  const table = useRef<HTMLTableSectionElement>(null);
  const previous = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    for (const row of Array.from(table.current?.rows ?? [])) {
      if (!row.dataset.player || row.offsetHeight === 0) continue;
      const top = row.offsetTop;
      const before = previous.current.get(row.dataset.player);
      if (!reduce && before !== undefined && before !== top && row.dataset.own === undefined) {
        row.animate?.([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
          { duration: 220, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      }
      next.set(row.dataset.player, top);
    }
    previous.current = next;
  }, [rows]);
  return <aside className="competition-arena-board">
    <header data-site-surface="heading">
      <strong>{final ? t('最终排名', 'Final standings') : t('实时排名', 'Live standings')}</strong><span>{finished}/{rows.length}</span>
      <progress value={finished} max={rows.length || 1} aria-label={t('本轮完赛进度', 'Round completion')} />
    </header>
    <table><colgroup><col className="competition-arena-rank-column" /><col /><col className="competition-arena-result-column" /></colgroup>
      <thead><tr><th scope="col">{t('名次', 'Rank')}</th><th scope="col">{t('选手', 'Competitor')}</th><th scope="col">{t('成绩', 'Result')}</th></tr></thead>
      <tbody ref={table}>{rows.map(({ player, metrics, count, current }, index) => {
        const value = overall && count === 5 ? formatWcaResult(metrics.average, project, 'average')
          : current?.penalty ? attemptText(current, project) : current?.solveAt ? t('复原中', 'Solving')
            : current?.inspectAt ? t('观察中', 'Inspecting') : current ? t('打乱中', 'Scrambling')
              : player.attempts.length || player.checkedIn === undefined ? '—'
                : player.ready ? t('已就绪', 'Ready') : player.checkedIn ? t('已检录', 'Checked in') : t('待检录', 'Awaiting check-in');
        return <tr key={player.id} data-player={player.id} data-own={player.id === id || undefined}>
          <td><CompetitionRank rank={publishedRanks ? publishedRanks.get(player.id) : index + 1} final={final} /></td>
          <th scope="row"><ArenaIdentity person={player} /></th>
          <td><strong data-dnf={current?.penalty === 'DNF' || undefined}>
            {value}
          </strong>
            {count > 0 && <small>{overall ? `${t('最佳', 'Best')} ${formatWcaResult(metrics.best, project, 'single')}`
              : count === 5 ? `Ao5 ${formatWcaResult(metrics.average, project, 'average')}`
              : count >= 3 ? `BPA ${formatWcaResult(metrics.bpa, project, 'average')}`
                : `${t('最佳', 'Best')} ${formatWcaResult(metrics.best, project, 'single')}`}</small>}
          </td>
        </tr>;
      })}</tbody>
    </table>
  </aside>;
}

function AttemptsDock({ id, project, number, attempts, recentReplay, replayAllowed }: {
  id: string; project: string; number: number; attempts: CompetitionArenaAttempt[];
  recentReplay: ArenaCube['recentReplay']; replayAllowed: boolean;
}) {
  const t = useT();
  const scores = attempts.flatMap(attempt => validResult(attempt) ?? []);
  const summary = competitionAo5(scores, project);
  const projectingFinalAttempt = number === 5 && scores.length === 4;
  return <div className="competition-arena-dock">
    <ol aria-label={t('个人五把成绩', 'Your five attempts')}>
      {Array.from({ length: 5 }, (_, index) => {
        const n = index + 1;
        const attempt = attempts.find(a => a.attemptNumber === n);
        const label = attempt?.penalty === '+2' ? formatWcaResult(attemptValue(attempt), project, 'single') : attemptText(attempt ?? null, project);
        const candidate = recentReplay?.number === n ? recentReplay.solve : undefined;
        const localReplay = attempt?.penalty === 'DNF' && candidate?.penalty !== 'DNF' ? undefined : candidate;
        return <li key={n} data-current={number === n || undefined} data-recorded={!!attempt?.penalty || undefined}
          aria-current={number === n ? 'step' : undefined}>
          <span>#{n}</span><strong data-dnf={attempt?.penalty === 'DNF' || undefined}>
            {replayAllowed && (attempt?.replay || localReplay)
              ? <CompetitionReplayButton registrationId={id} number={n} localReplay={localReplay}>{label}</CompetitionReplayButton>
              : label}
          </strong>
          {attempt?.penalty === '+2' && <small>+2</small>}
        </li>;
      })}
    </ol>
    <div className="competition-arena-summary">
      {scores.length > 0 && <span>{t('最佳', 'Best')} <strong>{formatWcaResult(summary.best, project, 'single')}</strong></span>}
      {scores.length >= 3 && (scores.length === 5 ? <span>Ao5 <strong>{formatWcaResult(summary.average, project, 'average')}</strong></span>
        : <span className="competition-arena-projection" data-final-attempt={projectingFinalAttempt || undefined}>
          {projectingFinalAttempt && <span>{t('第五把平均范围', 'Ao5 range before attempt 5')}</span>}
          <span>BPA <strong>{formatWcaResult(summary.bpa, project, 'average')}</strong></span>
          <span>WPA <strong>{formatWcaResult(summary.wpa, project, 'average')}</strong></span>
        </span>)}
    </div>
  </div>;
}

export function CompetitionAo5Arena({ competition, registration, legacySeat, reviewActions, onCheckedIn, onFinished, resultRevision = 0 }: {
  competition: OnlineCompetition; registration: CompetitionRegistration; legacySeat: ReactNode; reviewActions?: ReactNode;
  onCheckedIn?: () => void; onFinished?: () => void; resultRevision?: number;
}) {
  const t = useT();
  const focusStorageKey = 'cuberoot:competition:arena-focus:v1';
  const [focusMode, setFocusMode] = useState(false);
  const arenaGrid = useRef<HTMLDivElement>(null);
  const desktopBoard = useRef<HTMLDivElement>(null);
  const stageCore = useRef<HTMLDivElement>(null);
  const focusOrigin = useRef<DOMRect | null>(null);
  const focusAnimation = useRef<Animation | undefined>(undefined);
  useLayoutEffect(() => {
    const before = focusOrigin.current;
    focusOrigin.current = null;
    if (before && stageCore.current) focusAnimation.current = animateArenaPosition(stageCore.current, before, true);
  }, [focusMode]);
  useEffect(() => () => focusAnimation.current?.cancel(), []);
  useEffect(() => {
    try { setFocusMode(localStorage.getItem(focusStorageKey) === '1'); } catch { /* Storage can be disabled. */ }
  }, []);
  const toggleFocus = () => {
    focusOrigin.current = stageCore.current?.getBoundingClientRect() ?? null;
    focusAnimation.current?.cancel();
    const next = !focusMode;
    setFocusMode(next);
    persistItem(focusStorageKey, next ? '1' : '0');
  };
  const id = registration.id;
  const smart = registration.device === 'smart';
  const supervised = registration.sessionKind === 'supervised';
  const { snapshot, error, refresh } = useSnapshot(id, getCompetitionArena);
  const [camera, setCamera] = useState<CompetitionCameraState>('disconnected');
  const value = snapshot?.value;
  const offset = snapshot?.offset ?? 0;
  const number = value?.roundNumber ?? 1;
  const own = value?.players.find(player => player.id === id);
  const attempt = own?.attempts.find(item => item.attemptNumber === number);
  const result = validResult(attempt);
  const recorded = !!registration.resultRecordedAt;
  const completed = !!value && (recorded || (value.legacy ? value.completed : (!!value.checkedIn && !!own?.attempts.some(item => item.attemptNumber === 5 && !!item.penalty))));
  const opened = value?.startsAt && value.scramble && value.seated ? value.startsAt : null;
  const countdownAt = !completed && !value?.completed && value?.startsAt && !value.scramble && value.seated
    ? Date.parse(value.startsAt) - offset : null;
  const displayNumber = countdownAt !== null && number > 1 ? number - 1 : number;
  const displayedAttempt = own?.attempts.find(item => item.attemptNumber === displayNumber);
  const displayedResult = validResult(displayedAttempt);
  const wasPlaying = useRef(false);
  const [settled, setSettled] = useState(false);
  const finish = useEffectEvent(() => {
    if (wasPlaying.current || !recorded) onFinished?.();
  });
  const playing = !!value?.seated && !completed;
  useEffect(() => {
    if (playing) wasPlaying.current = true;
  }, [playing]);
  useEffect(() => {
    if (!completed) return;
    finish();
    if (wasPlaying.current) {
      const timer = setTimeout(() => setSettled(true), 1800);
      return () => clearTimeout(timer);
    }
  }, [completed]);
  const settling = completed && wasPlaying.current && !settled;
  const lobbyStart = value?.sessionStartsAt ? Date.parse(value.sessionStartsAt) : NaN;
  const lobbyAt = value?.waitingForStart && lobbyStart > Date.parse(value.serverNow) ? lobbyStart - offset : null;
  useReveal(completed ? null : countdownAt ?? lobbyAt, refresh);
  const cube = useCompetitionCube({
    id, duel: false, smart, roomId: completed || value?.completed ? null : value?.roomId ?? null,
    credentials: value?.credentials ?? null, roundNumber: number,
    round: opened && value?.scramble ? { number, issued: opened, scramble: value.scramble, inspectAt: value.inspectAt } : null,
    settled: completed || !!result || !value?.seated, offset, refresh,
  });
  const checkedIn = value?.checkedIn ?? !!registration.checkedInAt;
  const cubeProof = smart ? smartCubeCheckInProof(cube) : null;
  const cameraReady = cameraOn(camera);
  const onCheckIn = useCallback(() => { refresh(); onCheckedIn?.(); }, [refresh, onCheckedIn]);
  const checkIn = useArenaCheckIn(value && registration.canCheckIn ? id : null, checkedIn,
    smart ? cubeProof : cameraReady ? { cameraReady: true } : null, onCheckIn);
  const ready = checkIn.confirmed && (smart ? !!cubeProof : cameraReady);
  const legacyReady = !!value?.legacy && smart && !value.scramble && ready && registration.sessionKind === 'self_service';
  const readyError = useReady(legacyReady && !completed && !value?.completed, () => nextCompetitionSelfAttempt(id), refresh);
  const serverReadout = arenaPersonReadout(opened, value?.inspectAt, value?.solveAt, offset, result, attempt?.dnfReason, smart);
  const readout = countdownAt === null
    ? localReadout(cube, serverReadout)
    : arenaPersonReadout(null, null, null, offset, displayedResult, displayedAttempt?.dnfReason);
  const rows = useMemo(() => rankAo5Arena(value, registration, checkIn.confirmed, displayNumber),
    [value, registration, checkIn.confirmed, displayNumber]);
  const finished = rows.filter(row => row.current?.penalty).length;
  const priorBest = own?.attempts.filter(item => item.attemptNumber < displayNumber && attemptValue(item) > 0)
    .reduce((best, item) => Math.min(best, attemptValue(item)), Infinity) ?? Infinity;
  const best = !!displayedResult && attemptValue(displayedResult) > 0 && attemptValue(displayedResult) < priorBest;

  const recentReplay = cube.recentReplay;
  const localReplay = recentReplay?.number === displayNumber ? recentReplay.solve : null;
  const canUseLocalReplay = localReplay && (!displayedResult || attemptValue(displayedResult) > 0 || localReplay.penalty === 'DNF');
  const replaySource: CompetitionStageReplaySource | null = readout.stage === 'finished' && (canUseLocalReplay || displayedAttempt?.replay)
    ? { key: `${id}:${displayNumber}`, solve: canUseLocalReplay ? localReplay : null, entryId: id,
        number: displayNumber, nextAt: countdownAt }
    : null;

  if (completed && !settling) {
    return <CompetitionArenaFrame report
      header={<ArenaTop competition={competition} project={registration.project} round="Ao5" status={null} />}>
      <div className="competition-arena-report-scroll">
        <Ao5Settlement competition={competition} registration={registration} attempts={own?.attempts ?? []}
          players={value?.roomId ? value.players : []} resultRevision={resultRevision} reviewActions={reviewActions} />
      </div>
    </CompetitionArenaFrame>;
  }
  if (value?.legacy && !smart) {
    return <CompetitionArenaFrame header={<ArenaTop competition={competition} project={registration.project} round="Ao5" status={null} />}>
      <div className="competition-arena-report-scroll">{legacySeat}</div>
    </CompetitionArenaFrame>;
  }

  const leaderboard = <ArenaRankings rows={rows} id={id} project={registration.project}
    finished={finished} />;
  const ownRank = rows.findIndex(row => row.player.id === id);
  const beforeSolve = !opened || readout.stage === 'scrambling';
  const preparing = !smart && !checkIn.confirmed && !value?.completed && !completed;
  const showCheckIn = !!value && !completed && !value.completed && smart && !displayedResult && readout.stage !== 'finished'
    && (checkIn.pending || (beforeSolve && !cube.cube.status.connected));
  const showScramble = !!opened && !settling && countdownAt === null && !result && readout.stage !== 'finished';
  const showReadout = !!opened || !!displayedResult || settling;
  const ordinaryTimer = showScramble && !smart && !completed && checkIn.confirmed;
  const readiness = !!value && !completed && !value.completed && <ArenaReadiness preparing={preparing} videoId={supervised ? id : null}
    camera={camera} onCameraState={setCamera} localCamera={!smart && !supervised} checkingIn={checkIn.pending}
    error={error || checkIn.error || readyError} syncing={!!cube.syncError} />;
  const readoutView = showReadout && <ArenaReadout value={readout} project={registration.project}
    moves={cube.moves} best={best} automatic={smart} />;
  return <CompetitionArenaFrame fitViewport running={readout.stage === 'running'}
    header={<ArenaTop competition={competition} project={registration.project} round={value ? t(`第 ${displayNumber} 把（共 5 把）`, `Attempt ${displayNumber} of 5`) : 'Ao5'} cube={smart && value ? cube : undefined}
      allowDeviceCalibration={canResetCompetitionCube(readout.stage, cube.phase?.kind) && canResetCompetitionCube(serverReadout.stage)}
      showConnectionPrompt={showCheckIn} focusMode={focusMode} onFocusMode={toggleFocus} status={showCheckIn && !opened ? null : <ArenaStatus readout={readout} countdownAt={countdownAt} finished={finished} total={rows.length}
        completed={completed || !!value?.completed} ready={ready} correction={cube.guidance.correctionActive} cube={smart ? cube : undefined} />} />}>

      <div ref={arenaGrid} data-arena-content className="competition-arena-grid" data-board data-focus={focusMode || undefined}>
        {!focusMode && <>
          <div ref={desktopBoard} className="competition-arena-desktop-board" id="competition-arena-rankings">{leaderboard}</div>
          <ResizeDivider className="competition-arena-divider" label={t('调整实时榜宽度', 'Resize live standings')}
            aria-controls="competition-arena-rankings" getSize={() => desktopBoard.current?.getBoundingClientRect().width ?? 320}
            onResize={(_, width) => {
              const clamped = Math.min(420, Math.max(240, Math.round(width)));
              arenaGrid.current?.style.setProperty('--competition-arena-board-width', `${clamped}px`);
              return clamped;
            }} />
        </>}
        <ArenaBoardToggle stage={readout.stage} summary={<>
          {ownRank >= 0 && <strong>{t(`第 ${ownRank + 1} / ${rows.length} 名`, `Rank ${ownRank + 1} / ${rows.length}`)}</strong>}
          <span>{t('榜首', 'Leader')} {attemptText(rows[0].current ?? null, registration.project)}</span>
          <span>{t('完赛', 'Finished')} {finished}/{rows.length}</span>
        </>}>{leaderboard}</ArenaBoardToggle>
        <section className="competition-arena-stage" data-stage={readout.stage}>
          {readiness}
          <div ref={stageCore} className="competition-stage-core">
            <ArenaStageUpper>
              {showScramble && <SmartScramble round={number} scramble={value?.scramble ?? ''} cube={cube} readout={readout} smart={smart} />}
              {showCheckIn && lobbyAt !== null && value?.waitingForStart && <ArenaLobby at={lobbyAt}
                total={value.totalEntrants} ready={value.readyCount} />}
              {countdownAt !== null && <ArenaCountdown key={number} at={countdownAt} number={number} />}
              {settling && <p className="competition-arena-finish" role="status">{t('五把完成', 'Five attempts complete')}</p>}
            </ArenaStageUpper>
            {ordinaryTimer ? <OrdinaryAo5Attempt key={number} id={id} number={number} project={registration.project}
              preview={<ArenaLocalCube project={registration.project} scramble={value?.scramble ?? ''} />}
              supervised={supervised} refresh={refresh} />
              : <>
                <div className="competition-stage-center" data-timer={!smart || undefined}>
                  {smart ? <ArenaLocalCube cube={cube} project={registration.project} scramble={value?.scramble ?? ''}
                    replay={showCheckIn ? null : replaySource} /> : readoutView}
                </div>
                <div className="competition-stage-reading">
                  {!value && (error ? <p role="alert">{competitionErrorMessage(error, t('赛场加载失败，正在重试。', 'Could not load the arena. Retrying…'))}</p> : <LoadingIndicator>{t('正在打开赛场…', 'Opening arena…')}</LoadingIndicator>)}
                  {showCheckIn && <SmartCubeCheckInPrompt cube={cube} pending={checkIn.pending} released={!!opened} />}
                  {smart && !showCheckIn && readoutView}
                  {smart && !showCheckIn && cube.phase?.kind === 'running' &&
                    <CompetitionDnfButton key={number} onConfirm={cube.abandon} />}
                  {!showCheckIn && !showReadout && lobbyAt !== null && value?.waitingForStart && <ArenaLobby at={lobbyAt}
                    total={value.totalEntrants} ready={value.readyCount} />}
                  {!showCheckIn && !showReadout && value?.completed && !value.seated && <p role="status">{t('本场轮次已结束', 'All rounds have ended')}</p>}
                </div>
              </>}
            <div className="competition-stage-dock">
              <AttemptsDock id={id} project={registration.project} number={displayNumber} attempts={own?.attempts ?? []}
                recentReplay={recentReplay} replayAllowed={!['running', 'inspecting', 'confirming'].includes(readout.stage)} />
            </div>
          </div>
        </section>
      </div>
    </CompetitionArenaFrame>;

}

function Ao5Settlement({ competition, registration, attempts, players, resultRevision, reviewActions }: {
  competition: OnlineCompetition; registration: CompetitionRegistration; attempts: CompetitionArenaAttempt[];
  players: CompetitionArenaPlayer[];
  resultRevision: number; reviewActions?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const { results, error } = useCompetitionResults(competition.id, resultRevision);
  const { id, project, device } = registration;
  const published = results.find(row => row.id === id);
  const division = results.filter(row => row.project === project && row.device === device);
  const final = !!competition.finalizedAt;
  const publishedStandings = division.length > 0 && (final || !players.length);
  const rows = rankArena(publishedStandings ? division.map(row => ({
    id: row.id, name: row.displayName, wcaId: row.wcaId ?? null, countryCode: row.countryCode ?? null,
    attempts: row.attempts.map((attempt, index) => ({
      ...attempt, attemptNumber: index + 1, inspectAt: null, solveAt: null, dnfReason: null, replay: false,
    })),
  })) : players, 5, project);
  const ownRank = rows.findIndex(row => row.player.id === id);
  const scores = published?.attempts ?? registration.attempts ?? attempts.flatMap(attempt => validResult(attempt) ?? []);
  const report = scores.length === 5 ? ao5ReportData(competition, {
    ...registration, attempts: scores, rank: published ? published.rank : ownRank >= 0 ? ownRank + 1 : null,
    recordedAt: registration.resultRecordedAt ?? undefined, finalizedAt: published?.finalizedAt ?? competition.finalizedAt ?? null,
  }, t, lang) : null;
  const finished = rows.filter(row => row.count === 5).length;
  return <div className="competition-arena-settlement" data-arena-content>
      <div className="competition-arena-settlement-summary">
        {report ? <CompetitionReport data={report} share={false} renderAttempt={(label, number) => {
          const privateReplay = attempts.some(attempt => attempt.attemptNumber === number && attempt.replay);
          const publicReplay = !!published?.replayAttempts?.includes(number);
          return privateReplay || publicReplay
            ? <CompetitionReplayButton registrationId={id} number={number} settlement
                publicReplay={!privateReplay && publicReplay && !!published?.finalizedAt && !competition.isTest}>{label}</CompetitionReplayButton>
            : label;
        }} /> : <p role="status">{t('已完赛，成绩已记录。', 'Finished. Your result is recorded.')}</p>}
        <div className="competition-toolbar competition-arena-settlement-actions">
          {report && <CompetitionReportShare data={report} />}
          <AppLink className="competition-primary" href={`${competitionHref(competition.slug || competition.id)}#competition-results`} prefetch={false}>
            {t('查看比赛总榜', 'View overall results')}
          </AppLink>
        </div>
        {reviewActions && <details className="competition-rules">
          <MoreToggle as="summary">{t('成绩复核', 'Result review')}</MoreToggle>
          {reviewActions}
        </details>}
      </div>
      {rows.length > 0 && <ArenaRankings rows={rows} id={id} project={project} finished={finished}
        final={final} overall publishedRanks={publishedStandings ? new Map(division.map(row => [row.id, row.rank])) : undefined} />}
      {error && <p className="competition-error" role="alert">{error}</p>}
    </div>;
}

type Ao5Submission = { key: string; result: CompetitionSelfResult; abandoned?: false }
  | { key: string; result: CompetitionAttemptResult; abandoned: true };

function OrdinaryAo5Attempt({ id, number, project, preview, supervised, refresh }: {
  id: string; number: number; project: string; preview: ReactNode; supervised: boolean; refresh(): void;
}) {
  const t = useT();
  const [pending, setPending] = useState<Ao5Submission | null>(null);
  const [error, setError] = useState(false);
  const [external, setExternal] = useState(false);
  const [seconds, setSeconds] = useState('');
  const [penalty, setPenalty] = useState<'none' | '+2' | 'DNF'>('none');
  const saving = useRef(false);
  const storageKey = `competition-arena-time:${id}:${number}`;
  const phaseWrite = useRef(Promise.resolve<unknown>(null));
  useEffect(() => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (value?.key && value?.result) setPending(value);
    } catch { /* The tab can still time a new attempt. */ }
  }, [storageKey]);
  async function save(submission: NonNullable<typeof pending>) {
    if (saving.current) return;
    saving.current = true;
    try {
      await phaseWrite.current.catch(() => {});
      if (submission.abandoned) await setCompetitionArenaPhase(id, number, 'abandoned', submission.key);
      else await completeCompetitionSelfAttempt(id, number, submission.result, submission.key);
      try { localStorage.removeItem(storageKey); } catch { /* Already recorded. */ }
      setError(false);
      refresh();
    } catch { setError(true); }
    finally { saving.current = false; }
  }
  function record(result: CompetitionAttemptResult) {
    if (!supervised) submit({ key: crypto.randomUUID(), result });
  }
  function submit(submission: Ao5Submission) {
    setPending(submission);
    persistItem(storageKey, JSON.stringify(submission));
    void save(submission);
  }
  const valid = /^\d+(?:\.\d{1,2})?$/.test(seconds) && Number(seconds) > 0 && Number(seconds) < 120;
  const timingMode = !pending && !supervised && <select className="platform-field-control" aria-label={t('计时方式', 'Timing mode')}
      value={external ? 'external' : 'built_in'} onChange={event => setExternal(event.target.value === 'external')}>
      <option value="built_in">{t('内置计时', 'Built-in timer')}</option>
      <option value="external">{t('外接计时器', 'External timer')}</option>
    </select>;
  if (!external && !pending) return <CompetitionSelfTimer project={project} disabled={false}
    arena={{ preview, controls: timingMode, stoppedHint: supervised ? t('等待监督员确认成绩', 'Waiting for the supervisor to confirm the result') : undefined }}
    onPhase={phase => {
      phaseWrite.current = phaseWrite.current.catch(() => {}).then(() => setCompetitionArenaPhase(id, number, phase, crypto.randomUUID()));
      void phaseWrite.current.catch(() => setError(true));
    }} onResult={record} onAbandon={result => submit({ key: crypto.randomUUID(), result, abandoned: true })} />;

  return <>
    <div className="competition-stage-center" data-timer data-hide-scramble={!!pending || undefined}>
      {pending ? <div className="competition-duel-clock"><output aria-live="off">{formatWcaResult(attemptValue(pending.result), project, 'single')}</output></div> : preview}
    </div>
    <div className="competition-stage-reading competition-ordinary-controls">
    {external && !pending && <div className="competition-score-form">
      <label>{t('用时（秒）', 'Time (seconds)')}<input className="platform-field-control" type="number" inputMode="decimal"
        min="0.01" max="119.99" step="0.01" value={seconds} disabled={penalty === 'DNF'} onChange={event => setSeconds(event.target.value)} /></label>
      <label>{t('罚时', 'Penalty')}<select className="platform-field-control" value={penalty}
        onChange={event => setPenalty(event.target.value as typeof penalty)}>
        <option value="none">{t('无', 'None')}</option><option value="+2">+2</option><option value="DNF">DNF</option>
      </select></label>
      <button type="button" className="competition-primary" disabled={!valid && penalty !== 'DNF'}
        onClick={() => record({ centiseconds: penalty === 'DNF' ? null : Math.round(Number(seconds) * 100), penalty })}>
        {t('提交成绩', 'Submit result')}
      </button>
    </div>}
    {error && pending && <button className="competition-secondary" type="button" onClick={() => void save(pending)}>{t('重试提交', 'Retry submission')}</button>}
      {timingMode}
    </div>
  </>;
}

function DuelCubeSeats({ cube, project, scramble, own, opponent, remote, playerId, readouts, ownMetrics, opponentMetrics, opponentMoves, replay }: {
  cube: ArenaCube; project: string; scramble: string; own: Readout; opponent: Readout;
  remote?: ArenaCube['live']['players'][string]; playerId?: string | null; readouts?: boolean; opponentMoves?: number;
  ownMetrics?: CompetitionSolveMetrics | null; opponentMetrics?: CompetitionSolveMetrics | null;
  replay?: CompetitionStageReplaySource | null;
}) {
  return <div className="competition-arena-duel-grid">
    <section className="competition-arena-seat competition-arena-seat--own" data-stage={own.stage}>
      <div className="competition-seat-model">
        <header><SeatStatus value={own} /></header>
        <ArenaLocalCube cube={cube} project={project} scramble={scramble} replay={replay} />
      </div>
      {readouts && own.stage !== 'scrambling' && <ArenaReadout value={own} project={project} moves={cube.moves} finishedMetrics={ownMetrics} plain />}
    </section>
    <section className="competition-arena-seat competition-arena-seat--opponent" data-stage={opponent.stage}>
      <div className="competition-seat-model">
        <header><SeatStatus value={opponent} /></header>
        <ArenaRemoteCube project={project} scramble={scramble} smart remote={remote} playerId={playerId} stage={opponent.stage} />
      </div>
      {readouts && ['running', 'inspecting', 'confirming', 'finished'].includes(opponent.stage) &&
        <ArenaReadout value={opponent} project={project} moves={opponentMoves} finishedMetrics={opponentMetrics} plain spectator />}
    </section>
  </div>;
}

export function CompetitionDuelArena({ id = '', competition, checkInEntry, matches, standings, reviewActions, onCheckedIn, onMatchSettled, onNextMatch }: {
  id?: string; competition: OnlineCompetition; checkInEntry?: CompetitionRegistration; onCheckedIn?: () => void;
  matches?: CompetitionBracketMatch[];
  standings?: CompetitionBracketStanding[];
  reviewActions?: (registrationId: string) => ReactNode;
  onMatchSettled?: () => void;
  onNextMatch: (id: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const { snapshot, error, refresh } = useSnapshot(id || null, getCompetitionDuel);
  const [localTimer, setLocalTimer] = useState<{ key: string; value: Readout } | null>(null);
  const [camera, setCamera] = useState<CompetitionCameraState>('disconnected');
  const [replay, setReplay] = useState<{ own: Solve | null; opponent: Solve | null; gameNumber: number } | null>(null);
  const [replayError, setReplayError] = useState(false);
  const duel = snapshot?.value;
  const offset = snapshot?.offset ?? 0;
  const smart = (duel?.device ?? checkInEntry?.device) === 'smart';
  const game = duel?.activeGame;
  const number = duel?.gameNumber ?? 1;
  const timerKey = `${id}:${number}`;
  const onTimerReadout = useCallback((value: Readout | null) => setLocalTimer(current =>
    value ? { key: timerKey, value } : current?.key === timerKey ? null : current), [timerKey]);
  const timerReadout = localTimer?.key === timerKey ? localTimer.value : null;
  const requiresLocal = !smart && (duel?.supervisionMode ?? competition.supervisionMode) === 'self_service';
  const cameraGate = requiresLocal && !cameraOn(camera) && !game?.inspectAt && !game?.solveAt && !duel?.ownResult && !timerReadout;
  const opened = !cameraGate && duel?.startAt && duel.scramble ? duel.startAt : null;
  const done = duel?.status === 'completed' || duel?.status === 'bye';
  useEffect(() => {
    if (id && done) onMatchSettled?.();
  }, [id, done, onMatchSettled]);
  const countdownAt = !cameraGate && duel?.startAt && !duel.scramble ? Date.parse(duel.startAt) - offset : null;
  const lobbyAt = !done && !duel?.startAt && duel?.ownReady && duel.opponentReady && duel.sessionStartsAt
    && Date.parse(duel.sessionStartsAt) > Date.parse(duel.serverNow)
    ? Date.parse(duel.sessionStartsAt) - offset : null;
  useReveal(countdownAt ?? lobbyAt, refresh);
  const cube = useCompetitionCube({
    id: id || checkInEntry?.id || '', duel: true, smart, roomId: !done && duel?.eventId === competition.id ? id : null, credentials: duel?.credentials ?? null,
    roundNumber: number, round: opened && duel?.scramble ? { number, issued: opened, scramble: duel.scramble, inspectAt: game?.inspectAt ?? null } : null,
    settled: !!duel?.ownResult || !!done || duel?.eventId !== competition.id, offset, refresh,
  });
  const registrationId = duel?.eventId === competition.id ? duel.registrationId : checkInEntry?.id;
  const canCheckIn = !!(duel?.canPlay || checkInEntry?.canCheckIn);
  const cubeProof = smart ? smartCubeCheckInProof(cube) : null;
  const ordinaryProof = duel && cameraOn(camera)
    ? { cameraReady: true as const, matchId: duel.id } : null;
  const onCheckIn = useCallback(() => { refresh(); onCheckedIn?.(); }, [refresh, onCheckedIn]);
  const checkIn = useArenaCheckIn(canCheckIn ? registrationId ?? null : null,
    duel?.checkedIn ?? !!checkInEntry?.checkedInAt, smart ? cubeProof : ordinaryProof, onCheckIn);
  const ready = duel?.supervisionMode === 'offline' || (checkIn.confirmed && (smart ? !!cubeProof
    : cameraOn(camera)));
  const readyError = useReady(!!duel && duel.eventId === competition.id && duel.canPlay && duel.status === 'ready' && !duel.ownReady && !duel.startAt && ready,
    key => readyCompetitionDuel(id, number, key), refresh, timerKey);
  const serverReadout = arenaPersonReadout(opened, game?.inspectAt, game?.solveAt, offset, duel?.ownResult, duel?.ownResult?.dnfReason, smart);
  const own = localReadout(cube, duel?.ownResult || smart ? serverReadout : timerReadout ?? serverReadout);
  const opponent = arenaPersonReadout(duel?.scramble ? duel.startAt : null, game?.opponentInspectAt, game?.opponentSolveAt, offset, game?.opponentResult, game?.opponentResult?.dnfReason, smart);
  const last = duel?.lastGame;
  const resting = !done && !opened && !!last;
  const displayNumber = resting ? last.gameNumber : number;
  const recordedReadout: Readout | null = resting && last.ownResult ? { stage: 'finished', result: last.ownResult }
    : opened && duel?.ownResult ? own : null;
  const remote = duel?.opponentPlayerId ? cube.live.players[duel.opponentPlayerId] : undefined;
  const target = useMemo(() => duel?.scramble ? smartCubeTargetFacelets(duel.scramble) : null, [duel?.scramble]);
  const remoteAnchor = useRef<{ round: number; seq: number } | null>(null);
  const liveOpponent = smart && remote?.round === number && remote.connected && remote.smart && remote.facelets ? remote : undefined;
  if (liveOpponent) {
    const anchored = remoteAnchor.current?.round === number;
    if (target && liveOpponent.facelets === target && (opponent.stage === 'scrambling' || opponent.stage === 'confirming' || !anchored)) {
      remoteAnchor.current = { round: number, seq: liveOpponent.seq };
    } else if (opponent.stage === 'running' && !anchored) {
      remoteAnchor.current = { round: number, seq: Math.max(0, liveOpponent.seq - 1) };
    }
  }
  const opponentMoves = (opponent.stage === 'running' || opponent.stage === 'finished') && remoteAnchor.current?.round === number && liveOpponent
    ? Math.max(0, liveOpponent.seq - remoteAnchor.current.seq) : 0;

  const replayAllowed = !['running', 'inspecting', 'confirming'].includes(own.stage);
  useEffect(() => { if (!replayAllowed) setReplay(null); }, [replayAllowed]);
  useEffect(() => {
    setReplay(null);
    setReplayError(false);
    remoteAnchor.current = null;
  }, [id]);
  async function openReplay(gameNumber: number) {
    setReplayError(false);
    try {
      const streams = await getCompetitionDuelReplay(id, gameNumber);
      const own = replaySolve(`${id}:${gameNumber}:own`, streams.own);
      const opponent = replaySolve(`${id}:${gameNumber}:opponent`, streams.opponent);
      if (!own && !opponent) setReplayError(true);
      else setReplay({ own, opponent, gameNumber });
    } catch { setReplayError(true); }
  }
  const waitingForMatch = !duel && !!checkInEntry;
  const showWaitingConnection = smart && (checkIn.pending || !cube.cube.status.connected);
  const waitingArea = smart ? 'competition-stage-dock' : 'competition-stage-reading';
  const frame = (header: ReactNode, content: ReactNode, overlays?: ReactNode) =>
    <CompetitionArenaFrame duel stage={done ? 'report' : resting ? 'rest' : own.stage}
      header={header} report={done} fitViewport={!done} overlays={overlays}>{content}</CompetitionArenaFrame>;

  if (waitingForMatch) return frame(
    <ArenaTop competition={competition} project={checkInEntry.project} round="" cube={smart ? cube : undefined} showConnectionPrompt={showWaitingConnection}
      allowDeviceCalibration={canResetCompetitionCube('idle', cube.phase?.kind)}
      status={<span className="competition-arena-status">{checkIn.confirmed ? t('已检录，等待对阵', 'Checked in and waiting for a match') : t('等待检录', 'Waiting for check-in')}</span>} />,
    <div className="competition-duel-layout" data-smart={smart || undefined} data-arena-content>
      <main className="competition-duel-stage">
        <div className="competition-stage-core">
          <ArenaStageUpper />
          {smart ? <DuelCubeSeats cube={cube} project={checkInEntry.project} scramble="" own={own} opponent={opponent} />
            : <div className="competition-stage-center" data-timer />}
          <div className={waitingArea}>
            {showWaitingConnection && <SmartCubeCheckInPrompt cube={cube} pending={checkIn.pending} released={!!opened} />}
            {!smart && <p role="status">{t('对阵确定后，可开启摄像头检录。', 'Once your match is assigned, turn on your camera to check in.')}</p>}
            {checkIn.error && <p role="alert">{competitionErrorMessage(checkIn.error, t('检录失败，正在重试…', 'Check-in failed. Retrying…'))}</p>}
            {error && <p role="alert">{competitionErrorMessage(error, t('对战加载失败，正在重试。', 'Could not load the match. Retrying…'))}</p>}
          </div>
        </div>
      </main>
    </div>,
  );
  if (!duel || duel.eventId !== competition.id) return frame(
    <ArenaTop competition={competition} project={competition.projects[0]?.project ?? '333'} round="" status={null} />,
    <div className="competition-arena-loading">
      {error || duel ? <p role="alert">{error ? competitionErrorMessage(error, t('对战加载失败，正在重试。', 'Could not load the match. Retrying…')) : t('对战席不可用', 'Match seat unavailable')}</p>
        : <LoadingIndicator>{t('正在打开对战席…', 'Opening match…')}</LoadingIndicator>}
    </div>,
  );

  const bestOf = duel.bestOf ?? 3;
  const match = matches?.find(item => item.id === id);
  const code = duel.bracketSide ? competitionMatchCode(match ?? { side: duel.bracketSide, round: duel.bracketRound ?? 1, number: duel.bracketNumber ?? 1 }) : '';
  const titleGame = done ? duel.lastGame?.gameNumber ?? number : displayNumber;
  const recentReplay = cube.recentReplay;
  const currentResult = resting || done ? last?.ownResult : duel.ownResult;
  const localReplay = recentReplay?.number === titleGame ? recentReplay.solve : null;
  const canUseLocalReplay = localReplay && (!currentResult || attemptValue(currentResult) > 0 || localReplay.penalty === 'DNF');
  const hasStoredReplay = !!currentResult && smart && attemptValue(currentResult) > 0;
  const replaySource: CompetitionStageReplaySource | null = (own.stage === 'finished' || resting)
    && (canUseLocalReplay || hasStoredReplay)
    ? { key: `${id}:${titleGame}`, entryId: id, duel: true, number: titleGame, nextAt: countdownAt,
        solve: canUseLocalReplay ? localReplay : null }
    : null;
  const title = [code, t(`第 ${titleGame} 局`, `Game ${titleGame}`)].filter(Boolean).join(' ');
  const next = duel.nextStep;
  const nextMatch = matches?.find(item => item.id === next?.nextMatchId);
  const nextCode = nextMatch && competitionMatchCode(nextMatch);
  const nextRound = next?.nextMatchSide && next.nextMatchRound ? competitionBracketRound(next.nextMatchSide, next.nextMatchRound, t) : '';
  const nextPlayable = next?.nextMatchStatus === 'ready' || next?.nextMatchStatus === 'in_progress';
  const feeder = nextMatch && duel.registrationId ? competitionMatchFeeder(matches ?? [], nextMatch.id, duel.registrationId) : null;
  const competitionFinished = next?.outcome === 'champion' || next?.outcome === 'runner_up' || next?.outcome === 'eliminated';
  const won = duel.ownScore > duel.opponentScore || ['champion', 'advanced'].includes(next?.outcome ?? '') || (!!match?.winner && match.winner === duel.registrationId);
  const champion = next?.outcome === 'champion';
  const finished = Number(own.stage === 'finished') + Number(opponent.stage === 'finished');
  const beforeSolve = !opened || own.stage === 'scrambling';
  const opensAt = Date.parse(duel.sessionStartsAt ?? competition.startsAt) - COMPETITION_CHECK_IN_LEAD_MS;
  const showEarlyCheckIn = !duel.canPlay && !done && Date.parse(duel.serverNow) < opensAt;
  const preparing = !done && !smart && !checkIn.confirmed;
  const showCheckIn = !done && duel.canPlay && smart && !duel.ownResult && own.stage !== 'finished'
    && (checkIn.pending || (beforeSolve && !cube.cube.status.connected));
  const history = duel.history ?? (last ? [last] : []);
  const draws = history.filter(game => game.winner === 'draw').length;
  const ownIdentity = duel.ownIdentity ?? { name: duel.ownName, wcaId: null, countryCode: null };
  const opponentIdentity = duel.opponentIdentity ?? { name: duel.opponentName, wcaId: null, countryCode: null };
  const showScramble = opened && (own.stage === 'scrambling' || (smart && !['finished', 'idle'].includes(own.stage)));
  const showTimer = opened && !smart && !duel.ownResult;
  const showCameraGate = cameraGate && !done;
  const ownStanding = standings?.find(row => row.id === duel.registrationId);
  const certificate = !!competition.finalizedAt && competitionFinished;
  const opponentProgress = { idle: 0, scrambling: 1, confirming: 2, inspecting: 2, running: 3, finished: 4 }[opponent.stage];
  const points = (score: number) => <span className="competition-arena-points" aria-hidden="true">
    {Array.from({ length: Math.floor(bestOf / 2) + 1 }, (_, index) => <i key={index} data-scored={index < score || undefined} />)}
  </span>;
  const games = (rows: CompetitionDuelGame[]) => <table className="competition-duel-games">
    <thead><tr><th scope="col">{t('局次', 'Game')}</th>
      <th scope="col">{displayCuberName(ownIdentity.name, lang === 'zh')}</th>
      <th scope="col">{t('胜负差', 'Margin')}</th>
      <th scope="col">{displayCuberName(opponentIdentity.name, lang === 'zh')}</th>
    </tr></thead>
    <tbody>{rows.map(game => <GameRow key={game.gameNumber} game={game} project={duel.project}
      replay={replayAllowed && (game.ownReplay || game.opponentReplay) ? <button className="competition-secondary competition-replay-button" type="button"
        onClick={() => void openReplay(game.gameNumber)} aria-label={t('查看本局复盘', 'Replay this game')}><Play size={14} /></button> : undefined} />)}</tbody>
  </table>;
  const score = <div className="competition-arena-score">
    <div data-leading={duel.ownScore > duel.opponentScore || undefined}><ArenaIdentity person={ownIdentity} />{points(duel.ownScore)}</div>
    <strong>{duel.ownScore} : {duel.opponentScore}</strong>
    <div data-leading={duel.opponentScore > duel.ownScore || undefined}><ArenaIdentity person={opponentIdentity} />{points(duel.opponentScore)}</div>
  </div>;
  const readiness = duel.canPlay && (duel.requiresSupervision || requiresLocal || error || checkIn.error || readyError || cube.syncError) &&
    <ArenaReadiness preparing={preparing} videoId={duel.requiresSupervision ? duel.id : null} checkingIn={checkIn.pending}
      supervisorIdentity={duel.supervisorVideoIdentity} camera={camera} onCameraState={setCamera} localCamera={requiresLocal}
      error={error || checkIn.error || readyError} syncing={!!cube.syncError} duel />;
  const lastMargin = resting ? gameMargin(last, duel.project) : null;
  const matchStatus = next?.outcome === 'dropped_to_losers' ? t('落入败者组', 'Dropped to the losers bracket')
    : next?.outcome === 'eliminated' ? t('已淘汰', 'Eliminated')
      : next?.outcome === 'runner_up' ? t('总决赛亚军', 'Grand final runner-up')
        : won ? t('晋级', 'Advanced') : t('本场落败', 'Match lost');
  return frame(
    <ArenaTop competition={competition} project={duel.project} round={title} cube={smart && duel.canPlay && !done ? cube : undefined} showConnectionPrompt={showCheckIn}
      allowDeviceCalibration={canResetCompetitionCube(own.stage, cube.phase?.kind) && canResetCompetitionCube(serverReadout.stage)}
      status={resting ? <span className="competition-arena-status">{t('局间休息', 'Intermission')}</span>
        : showCameraGate ? <span className="competition-arena-status">{t('等待开启摄像头', 'Waiting for camera')}</span>
          : <ArenaStatus readout={own} countdownAt={countdownAt} finished={finished} total={2} showSolveLimit={false}
            completed={done} matchOnly={!competitionFinished} ready={ready} correction={cube.guidance.correctionActive} cube={smart ? cube : undefined} />} />,
    <div className="competition-duel-layout" data-smart={smart || undefined} data-ordinary={!smart && !done || undefined}
      data-report={done || undefined} data-arena-content={!done || undefined}>
    {done ? <div className="competition-arena-report-scroll"><div className="competition-duel-report" data-arena-content>
      <section className="competition-duel-result" data-outcome={champion ? 'champion' : won ? 'won' : 'lost'}>
        <div>{champion ? <Trophy size={29} aria-hidden /> : won ? <CircleCheck size={26} aria-hidden /> : <CircleMinus size={26} aria-hidden />}
          <h1>{champion ? t('总决赛夺冠', 'Grand final champion') : won ? t('本场获胜', 'Match won') : t('本场落败', 'Match lost')}</h1>
        </div>
        <p className="competition-muted"><span className="competition-code">{code} (BO{bestOf})</span>{draws > 0 && ` (${t(`含 ${draws} 局平局加赛`, `includes ${draws} tied replay games`)})`}</p>
        {score}
      </section>
      {history.length > 0 && games(history)}
      {replayError && <p role="alert">{t('复盘加载失败', 'Replay unavailable')}</p>}
      <CompetitionMatchPassport title={next?.nextMatchId ? t('下一场赛程', 'Next match passport') : t('最终结果', 'Final result')}
        code={nextCode ? `${nextCode} (${nextRound})` : undefined}
        status={champion ? t('冠军', 'Champion') : nextPlayable ? t('下一场对手已就位', 'Next opponent seated') : matchStatus}
        tone={competitionFinished ? won ? 'done' : 'lost' : nextPlayable ? 'ready' : 'waiting'}
        action={next?.nextMatchId && nextPlayable ? <CompetitionMatchEnter onEnter={() => onNextMatch(next.nextMatchId!)} /> : undefined}>
        {feeder ? <CompetitionMatchFeeder feeder={feeder} /> : next?.nextMatchStatus === 'pending' && <p>{t(`等待${nextRound}对手产生`, `Waiting for a ${nextRound} opponent`)}</p>}
        {next?.nextOpponentName && <p>{displayCuberName(next.nextOpponentName, lang === 'zh')}</p>}
        {duel.forfeitReason && <p>{duel.forfeitReason === 'double_no_show' ? t('双方弃权', 'Double walkover') : t('本场以弃权判定', 'Match decided by walkover')}</p>}
      </CompetitionMatchPassport>
      <div className="competition-duel-report-dock">
        <AppLink className="competition-secondary" href={`${competitionHref(competition.slug || competition.id)}#competition-bracket`}>
          {t('返回对阵图', 'Back to bracket')}
        </AppLink>
        <CompetitionReportShare label={certificate ? t('下载完赛证书', 'Download finisher certificate') : undefined} data={{
          competition: competitionTitle(competition, t),
          organizer: competition.organizationName, division: `${code} (BO${bestOf})`, name: displayCuberName(ownIdentity.name, lang === 'zh'),
          matchOnly: !certificate, final: certificate,
          rank: ownStanding?.rank, date: competitionDateTime(ownStanding?.recordedAt ?? competition.finalizedAt ?? duel.serverNow).slice(0, 10),
          metrics: [{ label: t('局分', 'Score'), value: `${duel.ownScore} : ${duel.opponentScore}` }],
        }} />
        {competitionFinished && !competition.finalizedAt && <span className="competition-muted">{t('成绩定稿后可下载完赛证书', 'Certificate available after results are finalized')}</span>}
        {duel.registrationId && !competition.finalizedAt && reviewActions?.(duel.registrationId)}
      </div>
    </div></div> : <>
      {score}
      {(!smart || readiness) && <div className="competition-duel-support">
        {!smart && <div className="competition-opponent-strip">
          <span>{t('对手状态', 'Opponent status')}</span>
          <progress value={resting ? 4 : opponentProgress} max={4} aria-label={t('对手本局进度', 'Opponent game progress')} />
          <div>{resting ? <small>{t('本局已完成', 'Game complete')}</small>
            : opponent.stage === 'idle' && duel.opponentReady ? <small>{t('已就绪', 'Ready')}</small> : <SeatStatus value={opponent} />}
            {resting && last.opponentResult && <strong>{attemptText(last.opponentResult, duel.project)}</strong>}
            {!resting && ['running', 'finished'].includes(opponent.stage) && <ArenaReadout value={opponent} project={duel.project} automatic={false} plain spectator />}
          </div>
        </div>}
        {readiness}
      </div>}
      <main className="competition-duel-stage">
        <div className="competition-stage-core">
          <ArenaStageUpper>
            {showScramble && <SmartScramble round={number} scramble={duel.scramble ?? ''} cube={cube} readout={own} smart={smart} />}
            {lobbyAt !== null && !showCameraGate && <ArenaLobby at={lobbyAt} duel />}
            {!opened && !showCameraGate && countdownAt !== null && <ArenaCountdown key={number} at={countdownAt} number={number} duel />}
          </ArenaStageUpper>
          {smart && <DuelCubeSeats cube={cube} project={duel.project} scramble={duel.scramble ?? ''}
            own={resting && recordedReadout ? recordedReadout : own}
            opponent={resting && last?.opponentResult ? { stage: 'finished', result: last.opponentResult } : opponent}
            ownMetrics={resting ? last.ownMetrics : game?.ownMetrics} opponentMetrics={resting ? last.opponentMetrics : game?.opponentMetrics}
            readouts={!!opened || resting} remote={remote} playerId={duel.opponentPlayerId} opponentMoves={opponentMoves}
            replay={showCheckIn ? null : replaySource} />}
          {showTimer ? <DuelTimer key={timerKey} duel={duel} clockOffset={offset} onSaved={refresh} onReadout={onTimerReadout}
            preview={<ArenaLocalCube project={duel.project} scramble={duel.scramble ?? ''} />} /> : <>
            {!smart && <div className="competition-stage-center" data-timer>
              {recordedReadout && <ArenaReadout value={recordedReadout} project={duel.project} automatic={false} />}
            </div>}
            <div className={waitingArea}>
              {!smart && opened && duel.ownResult && <div className="competition-ordinary-controls" aria-hidden="true">
                <div className="competition-ordinary-hints" />
                <div className="competition-toolbar competition-duel-actions" />
              </div>}
              {showCheckIn && <SmartCubeCheckInPrompt cube={cube} pending={checkIn.pending} released={!!opened} />}
              {smart && opened && own.stage === 'running' && cube.phase?.kind === 'running' &&
                <CompetitionDnfButton key={timerKey} onConfirm={cube.abandon} />}
              {!opened && !showCameraGate && <div className="competition-duel-wait">
                {showEarlyCheckIn && <p role="status">{t('开赛前 5 分钟开放检录', 'Check-in opens 5 minutes before start')}</p>}
                {lobbyAt === null && !duel.startAt && duel.ownReady && duel.opponentReady &&
                  <p role="status">{t('双方已检录，正在发放打乱。', 'Both players are checked in. Preparing the scramble.')}</p>}
                {!duel.startAt && duel.canPlay && duel.noShowDeadlineAt && !(duel.ownReady && duel.opponentReady) &&
                  <ArenaReadinessDeadline at={Date.parse(duel.noShowDeadlineAt) - offset} />}
                {resting && last && <p className="competition-duel-intermission">{lastMargin
                  ? <>{t('胜负差', 'Margin')} <strong>{lastMargin}</strong></>
                  : last.winner === 'draw' ? t('平局加赛', 'Tiebreak game')
                    : last.winner === 'own' ? t('本局获胜', 'Game won') : t('本局落败', 'Game lost')}</p>}
                {!duel.startAt && duel.ownReady && !duel.opponentReady && <p role="status">{t('已就绪，等待对手', 'Ready and waiting for your opponent')}</p>}
              </div>}
            </div>
          </>}
        </div>
        {replayError && <p role="alert">{t('复盘加载失败', 'Replay unavailable')}</p>}
      </main>

    </>}
    </div>,
    replayAllowed && replay && <CompetitionReplayDialog key={replay.gameNumber}
      own={replay.own} opponent={replay.opponent} number={replay.gameNumber} duel settlement={done} onClose={() => setReplay(null)} />,
  );
}

function SeatStatus({ value }: { value: Readout }) {
  const t = useT();
  const labels = { idle: t('等待', 'Waiting'), scrambling: t('打乱中', 'Scrambling'),
    confirming: t('准备观察', 'Ready to inspect'), inspecting: t('观察中', 'Inspecting'), running: t('复原中', 'Solving'), finished: t('已完成', 'Finished') };
  return <small data-dnf={value.result?.penalty === 'DNF' || !!value.reason || undefined}>
    {value.result?.penalty === 'DNF' || value.reason ? 'DNF' : labels[value.stage]}
  </small>;
}

function gameMargin(game: CompetitionDuelGame, project: string) {
  const own = game.ownResult ? attemptValue(game.ownResult) : -1;
  const opponent = game.opponentResult ? attemptValue(game.opponentResult) : -1;
  if (game.winner === 'draw' || own <= 0 || opponent <= 0 || own === opponent) return null;
  return `${game.winner === 'own' ? '−' : '+'}${formatWcaResult(Math.abs(own - opponent), project, 'single')}`;
}

function GameRow({ game, project, replay }: { game: CompetitionDuelGame; project: string; replay?: ReactNode }) {
  const t = useT();
  const outcome = game.winner === 'draw' ? t('平局加赛', 'Tiebreak game')
    : gameMargin(game, project) ?? (game.winner === 'own' ? t('胜', 'Won') : t('负', 'Lost'));
  return <tr data-winner={game.winner}>
    <th scope="row" className="competition-code">G{game.gameNumber} {replay}</th>
    <td data-winner={game.winner === 'own' || undefined}>{attemptText(game.ownResult, project)}</td>
    <td>{outcome}</td>
    <td data-winner={game.winner === 'opponent' || undefined}>{attemptText(game.opponentResult, project)}</td>
  </tr>;
}
