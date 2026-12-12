'use client';

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import {
  CompetitionCubeAttempt, COMPETITION_INSPECTION_MS, COMPETITION_LIVE_PATH,
  type CompetitionDnfReason,
  type CompetitionCubePhase, type NetBattleCredentials, type Solve,
} from '@cuberoot/shared/timer';
import { fromFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { createSmartCubeGuidanceController, type SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { mirrorForBrand, sensorBasisForBrand, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import { useNetBattleLiveCube } from '@cuberoot/timer-ui';
import { mayUseMiniProgramBridge, useBluetoothCube, type ConnectPickOptions } from '@/lib/bluetooth';
import { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';
import { installedBleAvailable } from '@/lib/installed-ble-bridge';
import { websocketApiUrl } from '@/lib/api-base';
import { persistItem } from '@/lib/safe-storage';
import { useLiveCubeAnchor } from '@/app/[lang]/timer/_shared/useLiveCubeAnchor';
import { fixupScramble } from '@/app/[lang]/timer/_lib/bluetooth/scramble_fixup';
import { play, playInspectionBeep, warmupSound } from '@/app/[lang]/timer/_lib/sound';
import {
  reportCompetitionTelemetry, setCompetitionArenaPhase, setCompetitionDuelPhase, startCompetitionTelemetry,
  type CompetitionArenaPhase, type CompetitionReplay, type CompetitionTelemetryReport,
} from '@/lib/online-competition-api';
import { preloadCompetitionReconstruction, replaySolve } from './CompetitionReconstruction';
import { canResetCompetitionCube } from './competition-cube-reset';
import { solveCompetitionCubeAnchor } from './competition-live-cube';

type CompetitionTimeoutReason = Extract<CompetitionDnfReason, 'scramble_timeout' | 'solve_timeout'>;
type ReplayTurnListener = (move: string | null, at: number, solved: boolean) => void;
export type SubscribeCompetitionReplayTurns = (listener: ReplayTurnListener) => () => void;

type CubeRound = { number: number; issued: string; scramble: string; inspectAt: string | null };
type PendingReport = { key: string; report: Omit<CompetitionTelemetryReport, 'runId'> };
type Run = { id: string; startKey: string; runId?: string; solveKey?: string; solveSent?: boolean; abandonedInspectionMs?: number; terminalKey?: string; terminalSending?: boolean; terminalSent?: boolean; terminalReplay?: Solve; lateConnection?: boolean };
type Attempt = { id: string; round: CubeRound; target: string; machine: CompetitionCubeAttempt; transport?: CompetitionCubeTransport };

export type CompetitionCubeTransport = {
  start(body: { serverIssuedAt: string; scramble: string; startFacelets: string }, key: string): Promise<{ runId?: string; status?: string }>;
  phase(phase: CompetitionArenaPhase, key: string, inspectionMs?: number, reason?: CompetitionTimeoutReason, replay?: Solve): Promise<unknown>;
  report(body: CompetitionTelemetryReport, key: string): Promise<unknown>;
  firstTurnRequired?: boolean;
  keepScrambleUntilAligned?: boolean;
  retainInterrupted?: boolean;
  /** Local tests never need a persistent retry queue. */
  ephemeral?: boolean;
};

const defaultGuidance: SmartCubeGuidanceState = { correctionActive: false, hint: null, match: null };
export function useCompetitionCube({ id, duel, smart, roomId, credentials, roundNumber, round, settled, offset, refresh, transport, rememberDevice = false }: {
  id: string; duel: boolean; smart: boolean; roomId: string | null; credentials: NetBattleCredentials | null;
  roundNumber: number; round: CubeRound | null; settled: boolean; offset: number; refresh(): void; transport?: CompetitionCubeTransport; rememberDevice?: boolean;
}) {
  const settledRef = useRef(settled);
  settledRef.current = settled;
  const [guidance, setGuidance] = useState(defaultGuidance);
  const [phaseState, setPhase] = useState<{ id: string; phase: CompetitionCubePhase; interrupted?: boolean } | null>(null);
  const [recentReplay, setRecentReplay] = useState<{
    entryId: string; roundId: string; number: number; solve: NonNullable<ReturnType<typeof replaySolve>>;
  } | null>(null);
  const [moves, setMoves] = useState(0);
  const [calibration, setCalibration] = useState(0);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const dismissAfterPair = useRef(false);
  const joinedAt = useRef(-Infinity);
  const droppedAt = useRef(-Infinity);
  const [syncError, setSyncError] = useState(false);
  const [hasGyro, setHasGyro] = useState(false);
  const macResolver = useRef<((value: string | null) => void) | null>(null);
  const resolveMac = useCallback((value: string | null) => {
    macResolver.current?.(value);
    macResolver.current = null;
    setMacPrompt(null);
  }, []);
  const cancelMac = useCallback(() => {
    if (macResolver.current) resolveMac(null);
  }, [resolveMac]);
  const quatRef = useRef<Quat | null>(null);
  const calibrationRef = useRef<Quat | null>(null);
  const gripRef = useRef<Quat | null>(null);
  const active = useRef<Attempt | null>(null);
  const pending = useRef<PendingReport | null>(null);
  const run = useRef<Run | null>(null);
  const draining = useRef(false);
  const lastFacelets = useRef<string | null>(null);
  const replayTurnListeners = useRef(new Set<ReplayTurnListener>());
  const subscribeReplayTurns: SubscribeCompetitionReplayTurns = useCallback(listener => {
    replayTurnListeners.current.add(listener);
    return () => { replayTurnListeners.current.delete(listener); };
  }, []);
  const resetRound = useRef<string | null>(null);
  const mounted = useRef(false);
  const beep = useRef(0);
  const roundId = round ? `${id}:${round.number}:${round.issued}` : '';
  const [controller] = useState(() => createSmartCubeGuidanceController({
    onChange: setGuidance,
    solve: async (from, target) => {
      const a = fromFaceletString(from);
      const b = fromFaceletString(target);
      return a && b ? fixupScramble(a, b) : null;
    },
  }));
  const latest = useRef({ onMove: (_move: string, _at: number, _facelets: string, _metadata?: { futureHistory?: boolean }, _clock?: Parameters<CompetitionCubeAttempt['move']>[0]['clock']) => {},
    onDisconnect: () => {}, onGyro: (_pose: Quat) => {} });
  const cube = useBluetoothCube({
    allowSimulated: false,
    onMove: (...args) => latest.current.onMove(...args),
    onGyro: smart ? pose => latest.current.onGyro(pose) : undefined,
    onConnectionEvent: event => {
      if (event.kind === 'disconnected') latest.current.onDisconnect();
    },
    onNeedMac: (deviceName, isWrongKey) => new Promise(resolve => {
      macResolver.current = resolve;
      setMacPrompt({ deviceName, isWrongKey });
    }),
  });
  const connection = useSmartCubeConnection(cube, cancelMac, rememberDevice);

  const anchor = useLiveCubeAnchor(cube.status.connected ? cube.status.deviceId || cube.status.deviceName || 'cube' : null, cube.facelets);
  const credentialRef = useRef<{ roomId: string | null; credentials: NetBattleCredentials | null }>({ roomId: null, credentials: null });
  const expiry = Number(credentialRef.current.credentials?.playerToken.split('_', 1)[0]) * 1000;
  if (credentialRef.current.roomId !== roomId || !credentialRef.current.credentials || expiry < Date.now() + 60_000) {
    credentialRef.current = { roomId, credentials };
  }
  const live = useNetBattleLiveCube({
    code: roomId, credentials: credentialRef.current.credentials, round: Math.max(1, roundNumber),
    localConnected: smart && cube.status.connected, localFacelets: cube.facelets,
    websocketUrl: websocketApiUrl(COMPETITION_LIVE_PATH), solve: solveCompetitionCubeAnchor, onInvalidate: refresh,
  });
  const status = useRef(cube.status);
  status.current = cube.status;
  const phase = phaseState?.id === roundId ? phaseState.phase : null;
  useEffect(() => {
    if (active.current?.id === roundId) active.current.transport = transport;
  }, [roundId, transport]);

  async function submitPhase(attempt: Attempt, value: CompetitionArenaPhase, key: string, inspectionMs?: number, reason?: CompetitionTimeoutReason, replay?: Solve) {
    if (attempt.transport) return attempt.transport.phase(value, key, inspectionMs, reason, replay);
    const number = attempt.round.number;
    return duel ? setCompetitionDuelPhase(id, number, value, key, inspectionMs)
      : setCompetitionArenaPhase(id, number, value, key, inspectionMs);
  }

  async function flush() {
    const attempt = active.current;
    const context = run.current;
    if (!attempt || !context || context.id !== attempt.id || context.terminalSent || settledRef.current) return;
    const current = attempt.machine.phase;
    if (current.kind === 'scrambling') return;
    const stillCurrent = () => mounted.current && active.current === attempt;
    if (current.kind === 'finished' && current.reason && current.reason !== 'abandoned') {
      if (context.terminalSending) return;
      context.terminalSending = true;
      context.terminalKey ??= crypto.randomUUID();
      try {
        if (current.reason === 'disconnected') {
          await submitPhase(attempt, 'disconnected', context.terminalKey, undefined, undefined, context.terminalReplay);
        } else {
          await submitPhase(attempt, 'timeout', context.terminalKey, undefined, current.reason, context.terminalReplay);
        }
        context.terminalSent = true;
        if (stillCurrent()) setSyncError(false);
      } catch {
        if (stillCurrent()) setSyncError(true);
      } finally {
        context.terminalSending = false;
        refresh();
      }
      return;
    }
    if (draining.current) return;
    draining.current = true;
    try {
      if (!context.runId) {
        const proof = { serverIssuedAt: attempt.round.issued, scramble: attempt.round.scramble, startFacelets: attempt.target,
          lateConnection: context.lateConnection };
        const transport = attempt.transport;
        const response = await (transport ? transport.start(proof, context.startKey)
          : startCompetitionTelemetry(id, duel, attempt.round.number, proof, context.startKey));
        if (!stillCurrent() || !response.runId) return;
        context.runId = response.runId;
      }
      const now = attempt.machine.phase;
      const inspectionMs = now.kind === 'running' ? now.inspectionMs : context.abandonedInspectionMs;
      if (inspectionMs !== undefined && !context.solveSent) {
        context.solveKey ??= crypto.randomUUID();
        await submitPhase(attempt, 'solving', context.solveKey, Math.round(inspectionMs));
        context.solveSent = true;
      }
      if (!stillCurrent()) return;
      if (attempt.machine.phase.kind === 'finished' && attempt.machine.phase.reason === 'abandoned') {
        context.terminalKey ??= crypto.randomUUID();
        await submitPhase(attempt, 'abandoned', context.terminalKey, undefined, undefined, context.terminalReplay);
        context.terminalSent = true;
        if (stillCurrent()) setSyncError(false);
        return;
      }
      const queued = pending.current;
      if (queued && stillCurrent()) {
        const report = { ...queued.report, runId: context.runId };
        const transport = attempt.transport;
        if (transport) await transport.report(report, queued.key);
        else await reportCompetitionTelemetry(id, duel, attempt.round.number, report, queued.key);
        if (stillCurrent()) pending.current = null;
        if (!transport?.ephemeral) {
          try { localStorage.removeItem(`competition-arena-report:${attempt.id}`); } catch { /* Already recorded. */ }
        }
      }
      if (stillCurrent()) setSyncError(false);
    } catch {
      if (stillCurrent()) setSyncError(true);
    } finally {
      draining.current = false;
      refresh();
    }
  }

  const service = useEffectEvent(() => {
    const attempt = active.current;
    if (!attempt || settledRef.current) return;
    const now = performance.now();
    attempt.machine.tick(now);
    const current = attempt.machine.phase;
    if (current.kind === 'inspecting') {
      const elapsed = now - current.at;
      if (elapsed >= 12_000 && beep.current < 12) { beep.current = 12; playInspectionBeep(); }
      else if (elapsed >= 8_000 && beep.current < 8) { beep.current = 8; playInspectionBeep(); }
    }
  });
  const retry = useEffectEvent(() => {
    const current = active.current?.machine.phase;
    if (current?.kind === 'finished' && !current.reason && !pending.current) return;
    if ((current?.kind === 'confirming' || current?.kind === 'inspecting') && run.current?.runId) return;
    if (current?.kind === 'running' && run.current?.solveSent) return;
    void flush();
  });

  useEffect(() => {
    mounted.current = true;
    const clock = setInterval(() => service(), 33);
    const retryTimer = setInterval(() => retry(), 1500);
    return () => {
      mounted.current = false;
      clearInterval(clock);
      clearInterval(retryTimer);
      macResolver.current?.(null);
    };
  }, []);
  useLayoutEffect(() => {
    if (cube.status.connected) joinedAt.current = performance.now();
  }, [cube.status.connected]);
  useEffect(() => {
    controller.setConnected(cube.status.connected);
    if (cube.status.connected) return preloadCompetitionReconstruction();
  }, [controller, cube.status.connected]);

  useEffect(() => {
    // Fast Refresh can rerun effects while the active device stream and attempt are still live.
    if (smart && !settledRef.current && active.current?.id === roundId) return;
    active.current = null;
    resetRound.current = null;
    pending.current = null;
    run.current = null;
    if (round) setMoves(0);
    setSyncError(false);
    beep.current = 0;
    gripRef.current = null;
    controller.setRunning(false);
    const target = round && smart ? smartCubeTargetFacelets(round.scramble) : null;
    controller.setContext(round && target ? { id: roundId, scramble: round.scramble, targetFacelets: target } : null);
    if (!round || !target || settledRef.current) return;
    const issued = Date.parse(round.issued) - offset;
    const connectionKey = `competition-arena-cube:${roundId}`;
    let priorConnection: { late: boolean; joined: boolean; disconnected?: boolean } | null = null;
    if (!transport) {
      try { priorConnection = JSON.parse(sessionStorage.getItem(connectionKey) ?? 'null'); }
      catch { /* Private browsing can make storage unavailable. */ }
    }
    const late = !transport && (priorConnection?.late ?? (!status.current.connected || joinedAt.current > issued));
    const context: Run = { id: roundId, startKey: crypto.randomUUID(), ...(transport ? {} : { lateConnection: late }) };
    run.current = context;
    function rememberReplay(report: CompetitionReplay, partial = false) {
      const solve = replaySolve(roundId, report, partial);
      if (solve) setRecentReplay({ entryId: id, roundId, number: roundNumber, solve });
      return solve;
    }
    const machine = new CompetitionCubeAttempt(issued, target, {
      change(next) {
        setPhase({ id: roundId, phase: next });
        if (next.kind === 'confirming') gripRef.current = quatRef.current;
        if (next.kind === 'inspecting') play('inspection-start');
        if (next.kind === 'running') controller.setRunning(true);
        if (next.kind === 'confirming' || next.kind === 'running') void flush();
      },
      device() {
        const sample = quatRef.current;
        const reference = gripRef.current;
        return { device: { model: status.current.brand, name: status.current.deviceName },
          ...(sample && reference ? { grip: { reference, initial: sample } } : {}) };
      },
      finish(finished, inspectionMs, recording) {
        setMoves(recording.moves.length);
        if (finished.reason === 'abandoned') context.abandonedInspectionMs = inspectionMs;
        if (!finished.reason || recording.moves.length) {
          const report = {
            serverIssuedAt: round.issued, scramble: round.scramble, startFacelets: target,
            endFacelets: lastFacelets.current ?? target, deviceBrand: recording.device?.model || status.current.brand,
            deviceName: recording.device?.name || status.current.deviceName, disconnected: false,
            inspectionMs: Math.round(inspectionMs), durationMs: finished.durationMs, gyro: recording.gyro,
            moves: recording.moves.map(({ m, ts }) => ({ move: m, elapsedMs: Math.floor(ts) })),
          };
          const timestamp = new Date().toISOString();
          if (finished.reason) context.terminalReplay = rememberReplay({ ...report, penalty: 'DNF', timestamp }, true) ?? undefined;
          else {
            pending.current = { key: crypto.randomUUID(), report };
            rememberReplay({ ...report, timestamp });
            if (!transport?.ephemeral) {
              persistItem(`competition-arena-report:${roundId}`, JSON.stringify({ startKey: context.startKey, pending: pending.current }));
            }
          }
        }
        void flush();
      },
    }, { ...transport, lateConnection: late });
    try {
      const stored = transport?.ephemeral ? null :
        JSON.parse(localStorage.getItem(`competition-arena-report:${roundId}`) ?? 'null') as { startKey: string; pending: PendingReport } | null;
      if (stored?.pending?.report.serverIssuedAt === round.issued && typeof stored.startKey === 'string') {
        context.startKey = stored.startKey;
        pending.current = stored.pending;
        machine.phase = { kind: 'finished', at: performance.now(), durationMs: stored.pending.report.durationMs };
        rememberReplay(stored.pending.report);
      }
    } catch { /* Storage can be unavailable. */ }
    const interrupted = !transport && (droppedAt.current >= issued || priorConnection?.disconnected || (priorConnection?.joined && !status.current.connected));
    const lostRun = !pending.current && Boolean(round.inspectAt || interrupted);
    const retainedRun = lostRun && transport?.retainInterrupted;
    if (lostRun) {
      // A server-side run can survive a reload after its local recording is gone.
      machine.phase = { kind: 'finished', at: performance.now(), durationMs: 0, ...(retainedRun ? {} : { reason: 'disconnected' }) };
      if (retainedRun) context.terminalSent = true;
    }
    active.current = { id: roundId, round, target, machine, transport };
    setPhase({ id: roundId, phase: machine.phase, interrupted: retainedRun });
    if (pending.current || (lostRun && !retainedRun)) void flush();
    // Snapshot updates must not replace a live attempt or rebase its monotonic clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controller, roundId, smart]);

  latest.current = {
    onMove(move, at, facelets, metadata, clock) {
      if (deviceOpen && !connection.connecting && !macPrompt && cube.status.connected && !metadata?.futureHistory) closeDevice();
      anchor.anchor.move(move, at);
      live.publishMove(move);
      lastFacelets.current = facelets;
      const attempt = active.current;
      if (!attempt || settledRef.current || attempt.machine.phase.kind === 'finished') {
        const liveMove = metadata?.futureHistory ? null : move;
        const solved = liveMove !== null && facelets === SOLVED_SMART_CUBE_FACELETS;
        for (const listener of replayTurnListeners.current) listener(liveMove, at, solved);
        return;
      }
      const machine = attempt.machine;
      if (machine.phase.kind === 'scrambling') {
        if (metadata?.futureHistory) return;
        resetRound.current = null;
        const observation = controller.observe(facelets, move);
        machine.aligned(facelets, observation.completedNow, at);
      } else {
        machine.move({ move, at, facelets, clock });
        if (machine.phase.kind === 'running') setMoves(machine.recording.snapshotMoves().length);

      }
    },
    onDisconnect() {
      for (const listener of replayTurnListeners.current) listener(null, performance.now(), false);
      controller.setConnected(false);
      const at = performance.now();
      if (joinedAt.current > droppedAt.current) {
        droppedAt.current = at;
        if (!settledRef.current) active.current?.machine.disconnected(at);
      }
      quatRef.current = null;
      calibrationRef.current = null;
      setHasGyro(false);
    },
    onGyro(pose) {
      if (!quatRef.current) setHasGyro(true);
      quatRef.current = pose;
      active.current?.machine.gyro(pose, performance.now());
      if (duel) live.publishGyro(pose, { basis: sensorBasisForBrand(status.current.brand),
        mirror: mirrorForBrand(status.current.brand), reference: calibrationRef.current });
    },
  };

  useEffect(() => {
    if (!cube.status.connected || !cube.facelets) return;
    const previous = lastFacelets.current;
    lastFacelets.current = cube.facelets;
    const attempt = active.current;
    if (!attempt || settledRef.current || attempt.machine.phase.kind !== 'scrambling') return;
    // Calibration can emit multiple state frames. Only a subsequent turn may complete the scramble.
    if (resetRound.current === attempt.id) {
      if (cube.facelets === previous) return;
      if (cube.facelets === SOLVED_SMART_CUBE_FACELETS) controller.restartFromFacelets(cube.facelets);
      else controller.syncFacelets(cube.facelets);
      return;
    }
    const observation = controller.observe(cube.facelets);
    attempt.machine.aligned(cube.facelets, observation.completedNow, performance.now());
  }, [controller, cube.facelets, cube.status.connected, roundId]);

  useEffect(() => {
    const attempt = active.current;
    if (transport || !roundId) return;
    const key = `competition-arena-cube:${roundId}`;
    try {
      if (settled) sessionStorage.removeItem(key);
      else if (attempt) sessionStorage.setItem(key, JSON.stringify({
        joined: cube.status.connected,
        late: attempt.machine.lateDeadline !== null,
        disconnected: attempt.machine.phase.kind === 'finished' && attempt.machine.phase.reason === 'disconnected',
      }));
    } catch { /* Storage is optional across reloads. */ }
  }, [cube.status.connected, phase?.kind, roundId, settled, transport]);

  const dismissPairing = useEffectEvent(() => closeDevice());
  const pairingReady = cube.status.connected && !connection.connecting;
  useEffect(() => {
    if (dismissAfterPair.current && pairingReady && cube.facelets && !macPrompt) dismissPairing();
  }, [pairingReady, cube.facelets, macPrompt]);

  async function connectDevice(pick?: ConnectPickOptions) {
    warmupSound();
    await connection.connectCube(pick);
  }

  function openDevice(pair = false, dismissWhenConnected = false) {
    setDeviceOpen(true);
    if (!pair || connection.connecting || cube.status.connected) return;
    if (!navigator.bluetooth?.requestDevice && !installedBleAvailable() && !mayUseMiniProgramBridge()) return;
    dismissAfterPair.current = dismissWhenConnected;
    warmupSound();
    connection.start();
  }

  function closeDevice() {
    dismissAfterPair.current = false;
    connection.stop(true);
    setDeviceOpen(false);
  }
  function assertResettable() {
    // Check the live machine again in case it advanced before React hid the button.
    if (!canResetCompetitionCube('idle', active.current?.machine.phase.kind)) {
      throw new Error('Cube reset is unavailable during a solve');
    }
  }

  function restartScrambleAfterReset() {
    const attempt = active.current;
    if (settledRef.current || attempt?.machine.phase.kind !== 'scrambling') return;
    resetRound.current = attempt.id;
    lastFacelets.current = SOLVED_SMART_CUBE_FACELETS;
    controller.restartFromFacelets(SOLVED_SMART_CUBE_FACELETS);
  }

  const resetDeviceState = cube.resetDeviceState;
  return {
    cube: {
      ...cube,
      resetState() {
        assertResettable();
        cube.resetState();
        restartScrambleAfterReset();
      },
      resetDeviceState: resetDeviceState ? async () => {
        assertResettable();
        // The Bluetooth controller publishes the software reset before awaiting the device write.
        const write = resetDeviceState();
        restartScrambleAfterReset();
        await write;
      } : undefined,
    },
    anchor, quatRef, calibration, hasGyro, guidance, phase, moves, live, connecting: connection.connecting, subscribeReplayTurns,
    lateDeadline: active.current?.id === roundId ? active.current.machine.lateDeadline : null,
    recap: recentReplay?.roundId === roundId ? recentReplay.solve : null,
    recentReplay: recentReplay?.entryId === id ? recentReplay : null,
    abandon() {
      if (!settledRef.current) active.current?.machine.abandon(performance.now());
    },
    interrupted: phaseState?.id === roundId && phaseState.interrupted === true,
    ...connection.modalProps,
    macPrompt, resolveMac, deviceOpen, connectDevice, openDevice, closeDevice, syncError,
    resetView: () => { calibrationRef.current = quatRef.current; setCalibration(value => value + 1); },
    inspectionMs: COMPETITION_INSPECTION_MS,
  };
}
