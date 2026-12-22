'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { COMPETITION_INSPECTION_MS, COMPETITION_OBSERVATION_WINDOW_MS, COMPETITION_SCRAMBLE_CONFIRM_MS, COMPETITION_INTERMISSION_MS, COMPETITION_STAGE_LIMIT_MS, COMPETITION_START_BUFFER_MS, timerEventIdFromSelector } from '@cuberoot/shared/timer';
import { BatteryLevelIcon, SegmentTime, TimerCubePreview, TimerLiveMoveMetrics, TimerScrambleStrip, type NetBattleLiveCubePlayer } from '@cuberoot/timer-ui';
import { Flag } from '@cuberoot/timer-ui/country-flag';
import { SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { mirrorForBrand, sensorBasisForBrand } from '@cuberoot/shared/smart-cube/orientation';
import { projectSmartCubeScrambleDisplay, type SmartCubeScrambleDisplayState, type SmartCubeScrambleHint } from '@cuberoot/shared/smart-cube/scramble-hint';
import { competitionHref, competitionTitle } from '@/lib/competition-links';
import AppLink from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import PersonLink from '@/components/PersonLink';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import MoreToggle from '@/components/MoreToggle';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import type { CompetitionArenaIdentity, CompetitionAttemptResult, CompetitionSolveMetrics, OnlineCompetition } from '@/lib/online-competition-api';
import type { CompetitionDnfReason } from '@cuberoot/shared/timer';
import { animateArenaMotion } from './CompetitionArenaFrame';
import { CompetitionStageReplay, type CompetitionIntermissionAdvance, type CompetitionStageReplaySource } from './CompetitionStageReplay';
import { CompetitionTestBadge } from './CompetitionTestActions';
import { attemptText, attemptValue } from './competition-results';
import type { useCompetitionCube } from './useCompetitionCube';

const BluetoothModal = dynamic(() => import('@/components/BluetoothModal'), { ssr: false });
const LiveCubeState = dynamic(() => import('@cuberoot/timer-ui/LiveCubeState'), { ssr: false });
const NO_MOVES: readonly string[] = [];

export type ArenaCube = ReturnType<typeof useCompetitionCube>;
export type Readout = { stage: 'scrambling' | 'confirming' | 'inspecting' | 'running' | 'finished' | 'idle'; at?: number; duration?: number; result?: CompetitionAttemptResult | null; reason?: CompetitionDnfReason | null; inspectionMs?: number };

export function ArenaIdentity({ person, subtitle }: { person: CompetitionArenaIdentity; subtitle?: ReactNode }) {
  const lang = useLang();
  return <PersonLink wcaId={person.wcaId ?? ''} name={person.name} isZh={lang === 'zh'} className="competition-arena-name"
    flag={person.countryCode ? <Flag iso2={person.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" /> : undefined}>
    {subtitle ? <span className="competition-arena-identity-lines"><span>{displayCuberName(person.name, lang === 'zh')}</span>{subtitle}</span> : undefined}
  </PersonLink>;
}

export function ArenaDuelScore({ a, b, scoreA, scoreB, bestOf }: {
  a: CompetitionArenaIdentity; b: CompetitionArenaIdentity; scoreA: number; scoreB: number; bestOf: number;
}) {
  const points = (score: number) => <span className="competition-arena-points" aria-hidden="true">
    {Array.from({ length: Math.floor(bestOf / 2) + 1 }, (_, index) => <i key={index} data-scored={index < score || undefined} />)}
  </span>;
  return <div className="competition-arena-score">
    <div data-leading={scoreA > scoreB || undefined}><ArenaIdentity person={a} />{points(scoreA)}</div>
    <strong>{scoreA} : {scoreB}</strong>
    <div data-leading={scoreB > scoreA || undefined}><ArenaIdentity person={b} />{points(scoreB)}</div>
  </div>;
}

export function ArenaSeatStatus({ value, ready = false }: { value: Readout; ready?: boolean }) {
  const t = useT();
  const labels = { idle: ready ? t('已就绪', 'Ready') : t('等待', 'Waiting'), scrambling: t('打乱中', 'Scrambling'),
    confirming: t('准备观察', 'Ready to inspect'), inspecting: t('观察中', 'Inspecting'), running: t('复原中', 'Solving'), finished: t('已完成', 'Finished') };
  return <small data-dnf={value.result?.penalty === 'DNF' || !!value.reason || undefined}>
    {value.result?.penalty === 'DNF' || value.reason ? 'DNF' : labels[value.stage]}
  </small>;
}

export function ArenaOpponentStrip({ readout, project, ready, resting = false, lastResult }: {
  readout: Readout; project: string; ready: boolean; resting?: boolean; lastResult?: CompetitionAttemptResult | null;
}) {
  const t = useT();
  const progress = { idle: 0, scrambling: 1, confirming: 2, inspecting: 2, running: 3, finished: 4 }[readout.stage];
  return <div className="competition-opponent-strip">
    <span>{t('对手状态', 'Opponent status')}</span>
    <progress value={resting ? 4 : progress} max={4} aria-label={t('对手本局进度', 'Opponent game progress')} />
    <div>{resting ? <small>{t('本局已完成', 'Game complete')}</small> : <ArenaSeatStatus value={readout} ready={ready} />}
      {resting && lastResult && <strong>{attemptText(lastResult, project)}</strong>}
      {!resting && progress >= 3 && <ArenaReadout value={readout} project={project} automatic={false} plain spectator />}
    </div>
  </div>;
}

type ArenaCubeSeat = { value: Readout; cube: ReactNode; reading?: ReactNode; label?: string };

export function ArenaDuelCubeGrid({ a, b, focusSide }: { a: ArenaCubeSeat; b: ArenaCubeSeat; focusSide?: 'a' | 'b' }) {
  const seats = [['a', 'own', a], ['b', 'opponent', b]] as const;
  return <div className="competition-arena-duel-grid" data-single-seat={!!focusSide || undefined}>
    {seats.filter(([key]) => !focusSide || key === focusSide).map(([, side, seat]) =>
      <section key={side} className={`competition-arena-seat competition-arena-seat--${side}`}
        data-stage={seat.value.stage} aria-label={seat.label}>
        <div className="competition-seat-model">
          <header><ArenaSeatStatus value={seat.value} /></header>
          {seat.cube}
        </div>
        {seat.reading}
      </section>)}
  </div>;
}

export function arenaPersonReadout(entered: string | null, inspect: string | null | undefined, solve: string | null | undefined,
  offset: number, result?: CompetitionAttemptResult | null, reason?: CompetitionDnfReason | null, smart = false): Readout {
  if (result) return { stage: 'finished', result, reason };
  if (!entered) return { stage: 'idle' };
  const issued = Date.parse(entered) - offset;
  if (!inspect) return { stage: 'scrambling', at: issued };
  const at = Date.parse(inspect) - offset;
  if (solve) return { stage: 'running', at: Date.parse(solve) - offset };
  return { stage: smart ? 'confirming' : 'inspecting', at };
}

function effectiveStage(readout: Readout, now: number, automatic = true) {
  if (!automatic || (readout.stage !== 'confirming' && readout.stage !== 'inspecting') || readout.at === undefined) return readout;
  const at = readout.stage === 'confirming' ? readout.at + COMPETITION_SCRAMBLE_CONFIRM_MS : readout.at;
  if (now < at) return readout;
  if (now >= at + COMPETITION_INSPECTION_MS) {
    return { stage: 'running' as const, at: at + COMPETITION_INSPECTION_MS, inspectionMs: COMPETITION_OBSERVATION_WINDOW_MS };
  }
  return { stage: 'inspecting' as const, at };
}

function useAnimationClock(active: boolean, interval: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let last = -Infinity;
    const tick = (time: number) => {
      if (time >= last + interval) { last = time; setNow(time); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, interval]);
  return now;
}

export function ArenaReadout({ value, project, moves = 0, finishedMetrics, automatic = true, best = false, spectator = false, plain = false, firstTurnRequired = false }: {
  value: Readout; project: string; moves?: number; finishedMetrics?: CompetitionSolveMetrics | null;
  automatic?: boolean; best?: boolean; spectator?: boolean; plain?: boolean; firstTurnRequired?: boolean;
}) {
  const t = useT();
  const now = useAnimationClock(value.stage === 'running' || value.stage === 'inspecting' || value.stage === 'confirming', 28);
  const readout = effectiveStage(value, now, automatic && !firstTurnRequired);
  const elapsed = Math.max(0, Math.min(COMPETITION_STAGE_LIMIT_MS, now - (readout.at ?? now)));
  const duration = readout.duration ?? (readout.result?.centiseconds == null ? 0 : readout.result.centiseconds * 10);
  const inspecting = readout.stage === 'inspecting';
  const confirming = readout.stage === 'confirming';
  const remaining = Math.max(0, COMPETITION_INSPECTION_MS - elapsed);
  const seconds = Math.ceil(remaining / 1000);
  const note = confirming ? t('准备观察', 'Get ready to inspect')
    : automatic && inspecting ? seconds <= 3 ? firstTurnRequired
      ? t('立即转动魔方，否则判 DNF', 'Turn now to avoid a DNF')
      : t('即将自动起表', 'Timer starts automatically soon')
      : spectator ? t('观察中', 'Inspecting') : t('转动魔方开始计时', 'Turn the cube to start the timer')
      : readout.stage === 'finished' && readout.result?.penalty === '+2' ? '+2' : '';
  const time = readout.stage === 'finished' ? readout.result ? formatWcaResult(attemptValue(readout.result), project, 'single')
    : readout.reason ? 'DNF' : formatWcaResult(Math.max(1, Math.floor(duration / 10)), project, 'single')
    : inspecting ? automatic ? String(seconds) : (Math.ceil(remaining / 100) / 10).toFixed(1)
      : elapsed < 10 || readout.stage !== 'running' ? '0.00' : formatWcaResult(Math.floor(elapsed / 10), project, 'single');
  const recorded = readout.stage === 'finished' ? finishedMetrics : null;
  const metricTime = readout.stage === 'finished' ? recorded?.durationMs ?? duration : elapsed;
  const metricMoves = recorded?.moveCount ?? moves;
  const color = time === 'DNF' ? 'dnf'
    : inspecting && remaining <= (automatic ? 3000 : 4000) ? 'warn12'
      : inspecting && remaining <= (automatic ? 7000 : 8000) ? 'warn8' : undefined;
  return <div className="competition-arena-reading" data-stage={readout.stage} data-smart={automatic || undefined}>
    <div className="competition-arena-clock">
      {!confirming && <output key={`time:${readout.stage}`} aria-label={inspecting && automatic ? t('剩余观察秒数', 'Inspection seconds remaining') : t('计时', 'Timer')}
        className="competition-arena-time" data-color={color} aria-live="off">
        {plain || (automatic && inspecting) ? time : <SegmentTime text={time} />}
      </output>}
      {note && <span key={`note:${readout.stage}`} className="competition-arena-phase-note" role="status">{note}</span>}
    </div>
    <div className="competition-arena-metrics">{best && <span className="competition-arena-best">{t('本场最佳', 'Session best')}</span>}{metricMoves > 0 && metricTime > 0 && time !== 'DNF' &&
      <TimerLiveMoveMetrics count={metricMoves} tps={metricMoves * 1000 / metricTime} localize={copy => t(copy.zh, copy.en)} />}
      {readout.reason && <span>{readout.reason === 'disconnected' ? t('蓝牙连接中断', 'Bluetooth disconnected')
        : readout.reason === 'abandoned' ? t('主动放弃', 'Abandoned')
        : readout.reason === 'scramble_timeout' ? t('打乱超时', 'Scramble timed out')
        : firstTurnRequired && duration === 0 ? t('观察超时', 'Inspection timed out') : t('复原超时', 'Solve timed out')}</span>}
    </div>
  </div>;
}

const SCRAMBLE_QUEUE_SIZE = 8;

function CompetitionScrambleQueue({ scramble, hint, matched }: {
  scramble: string; hint: SmartCubeScrambleHint | null; matched: boolean;
}) {
  const t = useT();
  const list = useRef<HTMLOListElement>(null);
  const previous = useRef<SmartCubeScrambleDisplayState | null>(null);
  const previousSlots = useRef(new Map<number, number>());
  const [first, ...rest] = scramble.trim().split(/\s+/);
  const projection = projectSmartCubeScrambleDisplay(previous.current, hint ?? {
    done: [], current: first || null, pending: rest, complete: false,
  }, scramble);
  const visible = matched ? [] : projection.moves.filter(move => move.state !== 'done').slice(0, SCRAMBLE_QUEUE_SIZE);

  useLayoutEffect(() => {
    previous.current = projection;
    const before = previousSlots.current;
    previousSlots.current = new Map(visible.map((move, index) => [move.id, index]));
    if (!before.size) return;
    visible.forEach(({ id }, index) => {
      const slot = list.current?.children.item(index);
      if (!(slot instanceof HTMLElement)) return;
      const previousIndex = before.get(id);
      if (previousIndex === index) return;
      const distance = previousIndex === undefined ? (index >= before.size - 1 ? 1 : 0) : previousIndex - index;
      slot.getAnimations?.().forEach(animation => animation.cancel());
      animateArenaMotion(slot,
        { transform: `translateX(${distance * 100}%)`, opacity: previousIndex === undefined ? 0 : 1 },
        { transform: 'none', opacity: 1 });
    });
  });

  return <ol ref={list} className="competition-scramble-queue" role="list" aria-label={t('打乱步骤', 'Scramble moves')}>
    {visible.map(({ id, token, state }, index) => <li key={id} aria-current={index === 0 ? 'step' : undefined}>
      <span className="scramble-move" data-hint={state}>{token}</span>
    </li>)}
  </ol>;
}

export function SmartScramble({ scramble, cube, readout, round, smart }: { scramble: string; cube: ArenaCube; readout: Readout; round: number; smart: boolean }) {
  const t = useT();
  const scrambleKey = `${round}:${scramble}`;
  return <div className="competition-arena-scramble" data-stage={readout.stage} data-long={!smart && scramble.length > 160 || undefined}>
    {scramble && (smart ? <CompetitionScrambleQueue key={scrambleKey} scramble={scramble}
      hint={cube.guidance.hint} matched={cube.guidance.match === true} />
      : <TimerScrambleStrip key={scrambleKey} scramble={scramble} compact copiedLabel={t('已复制', 'Copied')}
        verificationLabels={{ copiedCorrection: t('已复制纠错步', 'Correction copied') }} />)}
  </div>;
}

const remainingText = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};

export function ArenaCountdown({ at, number, duel = false }: { at: number; number: number; duel?: boolean }) {
  const t = useT();
  const now = useAnimationClock(true, 80);
  const duration = number === 1 ? COMPETITION_START_BUFFER_MS : COMPETITION_INTERMISSION_MS;
  const remaining = now ? Math.min(duration, Math.max(0, at - now)) : duration;
  const label = number === 1
    ? duel ? t('准备开始第 1 局', 'Get ready for game 1') : t('准备开始第 1 把', 'Get ready for attempt 1')
    : duel ? t(`即将发放第 ${number} 局打乱`, `Game ${number} scramble coming up`)
      : t(`即将发放第 ${number} 把打乱`, `Attempt ${number} scramble coming up`);
  return <div className="competition-arena-countdown">
    <span role="status">{label}</span>
    <strong aria-label={t('剩余时间', 'Time remaining')}>{remainingText(remaining)}</strong>
    <progress value={remaining} max={duration} aria-label={t('距离打乱揭晓', 'Time until scramble reveal')} />
  </div>;
}

export function ArenaStatus({ readout, countdownAt, finished, total, correction, completed, ready, cube, automatic = !!cube, matchOnly = false, showSolveLimit = true }: {
  readout: Readout; countdownAt: number | null; finished: number; total: number;
  correction: boolean; completed: boolean; ready: boolean; cube?: ArenaCube; automatic?: boolean; matchOnly?: boolean; showSolveLimit?: boolean;
}) {
  const t = useT();
  const now = useAnimationClock(countdownAt === null && ['scrambling', 'confirming', 'inspecting', 'running'].includes(readout.stage), 100);
  const remaining = COMPETITION_STAGE_LIMIT_MS - (now - (readout.at ?? now));
  if (countdownAt !== null) return null;
  const current = effectiveStage(readout, now, automatic);
  let label: string;
  let clock: string | null = null;
  if (completed) {
    label = matchOnly ? t('本场结束', 'Match complete') : t('比赛结束', 'Competition complete');
  } else if (current.stage === 'finished') {
    label = current.reason === 'disconnected' && cube
      ? t('连接中断，判 DNF', 'DNF due to disconnection')
      : total > 0 ? t(`等待本轮完赛 ${finished}/${total}`, `Waiting for results ${finished}/${total}`)
        : t('本把已完成', 'Attempt complete');
  } else if (current.stage === 'confirming') {
    label = t('准备观察', 'Ready to inspect');
  } else if (current.stage === 'inspecting') {
    label = t('观察中', 'Inspecting');
  } else if (current.stage === 'running') {
    label = current.inspectionMs === COMPETITION_OBSERVATION_WINDOW_MS && now - (current.at ?? now) < 2500
      ? t('已自动起表', 'Timer started automatically') : t('复原中', 'Solving');
    if (showSolveLimit) clock = remainingText(COMPETITION_STAGE_LIMIT_MS - (now - (current.at ?? now)));
  } else if (current.stage === 'scrambling') {
    label = correction ? t('按高亮步纠错', 'Follow the highlighted correction') : t('打乱中', 'Scrambling');
    clock = remainingText(remaining);
  } else {
    label = ready ? t('等待开赛', 'Waiting to start') : t('等待就绪', 'Waiting for readiness');
  }
  if (cube?.lateDeadline != null && ['scrambling', 'confirming', 'inspecting', 'running'].includes(current.stage)) {
    clock = remainingText(cube.lateDeadline - now);
  }
  return <div className="competition-arena-status">
    <span key={label} className="competition-arena-fade" data-dnf={current.reason === 'disconnected' && !completed || undefined}>{label}</span>{clock && <strong>{clock}</strong>}
    {current.stage === 'finished' && !completed && total > 0 &&
      <progress value={finished} max={total} aria-label={t('本轮完赛进度', 'Round completion')} />}
  </div>;
}

export function ArenaTop({ competition, project, round, status, cube, showConnectionPrompt = false, allowDeviceCalibration = false, focusMode, onFocusMode, spectating, actions }: {
  competition: OnlineCompetition; project: string; round: string; status: ReactNode; cube?: ArenaCube; showConnectionPrompt?: boolean;
  allowDeviceCalibration?: boolean;
  focusMode?: boolean; onFocusMode?: () => void;
  spectating?: boolean; actions?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const anchor = useRef<HTMLButtonElement>(null);
  const device = cube?.cube.status;
  const title = competitionTitle(competition, t);
  return <header className="competition-arena-hud">
    <div className="competition-arena-brand">
      <AppLink href={competitionHref(competition.slug || competition.id)} aria-label={t('返回赛事详情', 'Back to competition')}><ArrowLeft size={19} /></AppLink>
      <EventIcon event={project} />
      <strong>{title}</strong>
      {competition.isTest && <CompetitionTestBadge title={title} />}
      {spectating && <h1 className="competition-state competition-arena-mode">{t('观赛', 'Watch')}</h1>}
      {round && <span className="competition-state">{round}</span>}
    </div>
    {status}
    {(cube && device || focusMode !== undefined || actions) && <div className="competition-arena-hardware">
      {actions}
      {focusMode !== undefined && <button type="button" className="competition-secondary competition-arena-focus" aria-pressed={focusMode} onClick={onFocusMode}>
        {t('专注模式', 'Focus mode')}
      </button>}
      {cube && device && (!showConnectionPrompt || device.connected) && <button ref={anchor} type="button" onClick={() => cube.openDevice()}
        className={`competition-arena-device ${device.connected ? 'competition-secondary' : 'competition-primary'}`}>
        {device.connected && <i className="competition-arena-connected" aria-hidden="true" />}<span>{device.connected ? device.deviceName : t('连接魔方', 'Connect cube')}</span>
        {device.connected && device.battery !== null && <><BatteryLevelIcon level={device.battery} /><span>{device.battery}%</span></>}
      </button>}
      {cube && device && (cube.deviceOpen || cube.macPrompt) && <BluetoothModal isZh={lang === 'zh'}
        anchorRef={showConnectionPrompt && !device.connected ? undefined : anchor} anchorAlign="end" cube={cube.cube}
        allowDeviceCalibration={allowDeviceCalibration} onResetGyro={allowDeviceCalibration ? cube.resetView : undefined}
        connectAttempt={cube.connectAttempt} onClose={cube.closeDevice} onConnect={cube.connectDevice}
        macPrompt={cube.macPrompt} onSubmitMac={cube.resolveMac} onCancelMac={() => cube.resolveMac(null)} />}
    </div>}
  </header>;
}

function ArenaPreview({ project, scramble }: { project: string; scramble: string }) {
  const t = useT();
  return <TimerCubePreview event={timerEventIdFromSelector(project) ?? '333'} scramble={scramble}
    visualization="2D" fill ariaLabel={t('魔方展开图', 'Cube net')} />;
}

function ArenaSmartCube({ disconnected, syncing, children, tools }: {
  disconnected: boolean; syncing: boolean; children: ReactNode; tools?: ReactNode;
}) {
  const t = useT();
  return <div className="competition-arena-cube" data-disconnected={disconnected || undefined}>
    <div className="competition-arena-cube-model">{children}</div>
    {disconnected && <span className="competition-arena-cube-status">
      {syncing ? t('同步中', 'Syncing') : t('未连接', 'Disconnected')}
    </span>}
    {tools}
  </div>;
}

export function ArenaLocalCube({ cube, project, scramble, replay, advance }: {
  cube?: ArenaCube; project: string; scramble: string; replay?: CompetitionStageReplaySource | null; advance?: CompetitionIntermissionAdvance;
}) {
  const t = useT();
  const language = useLang();
  if (!cube) return <div className="competition-arena-cube"><ArenaPreview project={project} scramble={scramble} /></div>;
  const device = cube.cube.status;
  const ready = device.connected && !!cube.cube.facelets && cube.anchor.algAnchored;
  return <ArenaSmartCube disconnected={!ready} syncing={device.connected} tools={ready && cube.hasGyro &&
    <div className="competition-arena-cube-tools">
      <Tooltip content={t('视角回正', 'Reset orientation')}>{tip =>
        <button {...tip} className="competition-icon-button" type="button" aria-label={t('视角回正', 'Reset orientation')} onClick={cube.resetView}><RotateCcw size={16} /></button>}
      </Tooltip>
    </div>}>
    <CompetitionStageReplay source={device.connected ? replay : null} advance={device.connected ? advance : undefined} subscribe={cube.subscribeReplayTurns}>
      <LiveCubeState deviceName={device.deviceName} facelets={ready ? cube.cube.facelets : SOLVED_SMART_CUBE_FACELETS}
        moves={ready ? cube.anchor.moves : NO_MOVES} algAnchored={true} liveSource={ready ? cube.anchor.anchor : undefined}
        mode="3d" language={language} quatRef={cube.quatRef}
        useGyro={ready && cube.hasGyro} calibrateToken={cube.calibration} mirror={mirrorForBrand(device.brand)}
        sensorBasis={sensorBasisForBrand(device.brand)} />
    </CompetitionStageReplay>
  </ArenaSmartCube>;
}

export function ArenaRemoteCube({ project, scramble, smart, remote, playerId, stage = 'idle', hasPenalty }: {
  project: string; scramble: string; smart?: boolean; remote?: NetBattleLiveCubePlayer;
  playerId?: string | null; stage?: Readout['stage']; hasPenalty?: boolean;
}) {
  const t = useT();
  const language = useLang();
  if (!smart) {
    const showScramble = stage === 'scrambling';
    const status = stage === 'running' ? t('对手复原中', 'Solving') : stage === 'finished' && hasPenalty ? 'DNF' : null;
    return <div className="competition-arena-cube">
      <div className="competition-arena-cube-model"><ArenaPreview project={project} scramble={showScramble ? scramble : ''} /></div>
      {status && <span className="competition-arena-cube-status" role="status">{status}</span>}
    </div>;
  }
  const live = remote?.connected && remote.smart && !!remote.facelets ? remote : null;
  return <ArenaSmartCube disconnected={!live} syncing={!!remote?.connected}>
    <LiveCubeState key={`${playerId ?? remote?.playerId ?? 'opponent'}:${live?.round ?? 0}`}
      facelets={live?.facelets ?? SOLVED_SMART_CUBE_FACELETS}
      moves={live?.moves ?? NO_MOVES} algAnchored={live?.algAnchored ?? true} liveSource={live?.liveSource} mode="3d" language={language}
      useGyro={!!live?.quatRef?.current} quatRef={live?.quatRef}
      sensorBasis="identity" mirror={false} orientationTauMs={20} />
  </ArenaSmartCube>;
}

export function ArenaReadinessDeadline({ at }: { at: number }) {
  const t = useT();
  const now = useAnimationClock(true, 250) || performance.now();
  const seconds = Math.max(0, Math.ceil((at - now) / 1000));
  return <p className="competition-arena-readiness-message">
    {t('准备时间还剩', 'Time left to get ready')} <time>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</time>
  </p>;
}

export function ArenaLobby({ at, total = 0, ready = 0, duel, cameraCheckIn }: {
  at: number; total?: number; ready?: number; duel?: boolean; cameraCheckIn?: boolean;
}) {
  const t = useT();
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((at - performance.now()) / 1000)));
  useEffect(() => {
    const update = () => setSeconds(Math.max(0, Math.ceil((at - performance.now()) / 1000)));
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [at]);
  const remaining = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const status = cameraCheckIn ? t(`已检录 ${ready} / ${total} 人`, `${ready} of ${total} checked in`)
    : duel ? t('双方已检录，等待开赛。', 'Both players are checked in. Waiting for the match to start.')
    : total === 1 ? ready === 1 ? t('已就绪', 'Ready') : t('等待就绪', 'Waiting for readiness')
      : t(`已就绪 ${ready} / ${total} 人。全员就绪或到开赛时间后发放打乱。`, `${ready} / ${total} ready. Scrambles appear when everyone is ready or when the competition starts.`);
  return <section className="competition-arena-lobby" aria-label={t('赛前候场', 'Pre-start lobby')}>
    <p role="status">{status}</p>
    {seconds > 0 && <div>{t('距离开赛', 'Starts in')} <strong>{remaining}</strong></div>}
  </section>;
}

export function ArenaBoardToggle({ children, summary, stage, lock = false, popupClass }: {
  children: ReactNode; summary: ReactNode; stage: Readout['stage']; lock?: boolean; popupClass?: string;
}) {
  const drawer = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const element = drawer.current;
    if (!element) return;
    if (lock || stage === 'confirming' || stage === 'inspecting' || stage === 'running') element.open = false;

    function dismiss(event: PointerEvent) {
      if (popupClass && event.target instanceof Element && event.target.closest(popupClass)) return;
      if (element?.open && event.target instanceof Node && !element.contains(event.target)) element.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [stage, lock, popupClass]);

  return <details ref={drawer} className="competition-arena-board-toggle">
    <MoreToggle as="summary" animate={false} aria-disabled={lock || undefined} onClick={lock ? event => event.preventDefault() : undefined}>{summary}</MoreToggle>
    <div className="competition-arena-board-drawer" data-site-surface="popover">{children}</div>
  </details>;
}
