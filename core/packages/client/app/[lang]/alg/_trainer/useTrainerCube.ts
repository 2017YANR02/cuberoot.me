'use client';

/**
 * The primary connection belongs to the tab. Manual practice tracks the
 * physical scramble, virtual practice projects the case over the device.
 * Both use the case's finish criterion and record only in trainer history.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared';

import { FIRST_TRAINING_CUBE, useTrainingCubes } from '@/app/[lang]/timer/_shared/useTrainingCubes';
import { useTrainerCubeQueue, type TrainerCubeQueue } from './useTrainerCubeQueue';
import type { TrainingCubeGyro } from '@/app/[lang]/timer/_components/TrainingCubePreview';
import type { BluetoothCubeHandle } from '@/lib/bluetooth';
import { installFakeCube } from '@/lib/bluetooth/fake_cube';
import type { CubeStep } from '@cuberoot/shared/timer/reconstruct/steps';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import { persistItem } from '@/lib/safe-storage';
import { TimerState, useTrainerStore } from '@/lib/trainer-store';
import { autoStopStep, caseTargetFacelets, puzzleHasSmartCube, trainerPhysicalScramble, trainerStepComplete, TRAINER_CUBE_ORIENTATION } from './smartcube';
import { fromFaceletString, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import { createSmartCubeGuidanceController } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { getSettings } from '@/app/[lang]/timer/_lib/settings';
import { fixupScramble } from '@/app/[lang]/timer/_lib/bluetooth/scramble_fixup';
import { hintSmartCubeScramble, type SmartCubeScrambleHint } from '@cuberoot/shared/smart-cube/scramble-hint';
import { purifyScramble } from '@/lib/trainer-scramble';

export type TrainerCubeReason =
  | 'off' | 'unsupported-puzzle' | 'disconnected'
  | 'no-case' | 'unreadable-case' | 'not-aimed'
  | 'settling' | 'scrambling' | 'ready' | 'running';

export type TrainerCubePracticeMode = 'virtual' | 'manual';

export type TrainerCubeView = 'timer' | 'none' | '3d' | 'qcube' | 'qlast' | 'q2look';

export interface TrainerCubeState {
  orientation: string;
  scrambleHint: SmartCubeScrambleHint | null;
  practiceMode: TrainerCubePracticeMode;
  setPracticeMode(mode: TrainerCubePracticeMode): void;
  /** Verified move log for the physical cube; null until an anchor is ready. */
  physicalMoves: readonly string[] | null;
  /** The virtual playback anchor uses the same device frame as raw BLE moves. */
  physicalScramble: string;
  cube: BluetoothCubeHandle;
  pool: ReturnType<typeof useTrainingCubes>;
  queue: TrainerCubeQueue | null;
  gyros: { current: Map<string, TrainingCubeGyro> };
  previewAnchors: { current: Map<string, LiveSmartCubeAnchor> };
  activeId: string;
  selectCube(id: string): void;
  /** True while the cube is presenting the current case and driving the clock. */
  armed: boolean;
  /**
   * Turns made since the case was presented, for the on-screen 3D mirror.
   *
   * The mirror is alg-driven (the /sim engine has no facelet setter), so its log
   * has to start from a SOLVED cube — and here it does, for free: the case is
   * presented by making the cube report the scramble applied to solved, so
   * `scramble + these` IS the state on the table. That is the whole reason the
   * trainer needs no equivalent of /timer's `anchorAlgFor` guesswork.
   *
   * Cleared on every re-aim, including the re-aims that absorb the tail of the
   * previous rep — the cube is put back to the case each time, so a log that
   * kept those turns would draw a state the cube is not in.
   */
  moves: string[];
  /**
   * Latest orientation sample, as a mutable box. Samples land at 20-50 Hz and
   * only the 3D view's frame loop reads them; routing them through state would
   * re-render the whole trainer that often for a value nothing else looks at.
   */
  quatRef: { current: Quat | null };
  /** Live mirror projection. Stored here so controls and renderer share one source. */
  view: TrainerCubeView;
  setView(view: TrainerCubeView): void;
  /**
   * What will stop the clock, or null when nothing will and the user has to.
   * Worth surfacing in the UI: "it stops when OLL is done" is not guessable.
   */
  stopStep: CubeStep | null;
  /** Where the loop stands, for one line of status text. */
  reason: TrainerCubeReason;
  /** True while an active smart-cube attempt can be abandoned to move to the next case. */
  canAbandon: boolean;
  /** Abandon a botched/in-progress attempt (DNF if timed) and advance to the next case. */
  abandonAttempt(): void;
  gyroEnabled: boolean;
  calibrateNonce: number;
  calibrate(): void;
  macPrompt: { deviceName: string; isWrongKey?: boolean } | null;
  submitMac(mac: string): void;
  cancelMac(): void;
}

export interface UseTrainerCubeOpts {
  /** Pausing the drill leaves the tab’s primary connection intact. */
  enabled: boolean;
  externalTimerActive?: boolean;
  orientation?: string;
  gyroEnabled?: boolean;
  autoCalibrateGyro?: boolean;
  /**
   * Is the trainer timing? Separate from `enabled` because handing the user each
   * case on the cube is worth having on its own — with the clock off, finishing a
   * case simply draws the next one, and nothing is recorded.
   */
  timing: boolean;
  puzzle: AlgPuzzle | null;
  /** Session set slug — a single set, or `mix:a+b` for a combined drill. */
  sessionSet: string | null;
  /** The case on screen, for its `srcSet` in a mixed drill. */
  currentCase: AlgCase | null;
  /** The scramble on screen. This is what the cube is made to report. */
  currentScramble: string | null;
  /** Identity of the case on screen — a re-draw of the SAME case must re-aim. */
  currentKey: string | null;
  /** Stable history entry identity, including repeated draws of the same pair. */
  currentAttempt?: object;
}

/** Epoch ms for a `performance.now()` reading, so device times can reach the store. */
function toEpochMs(perfMs: number): number {
  return performance.timeOrigin + perfMs;
}

/**
 * How long the cube has to be still before a turn counts as starting the next
 * rep instead of finishing the last one.
 *
 * This window is not decoration, it is what makes sub-step drills work at all.
 * An OLL rep ends the moment the last layer is oriented — and the user is
 * mid-alg at that moment, with two or three turns still to come. Without a
 * window those turns land on the case that was just drawn, so the cube reports
 * something that is not the case on screen, and the alg the user then executes
 * can never finish it: the drill jams on rep two and stays jammed. Turns inside
 * the window re-aim instead of counting, which throws them away.
 *
 * 500 ms is csTimer's number for the same problem (`giiMode='at'` waits exactly
 * that long before arming). Ours restarts on every turn rather than counting
 * from the draw, so a slow finisher's tail is absorbed however long it takes.
 * The one case that leaves is a user who never stops turning at all — for them
 * the window never closes, so `reason` reports `settling` and the UI says to let
 * the cube come to rest. A visible wait beats a drill that silently won't start.
 */
const SETTLE_MS = 500;
const VIEW_KEY = 'trainer:smart-cube-view';
const PRACTICE_KEY = 'trainer:smart-cube-practice';

export function useTrainerCube(opts: UseTrainerCubeOpts): TrainerCubeState {
  const { gyroEnabled = true, autoCalibrateGyro = false, enabled, timing, puzzle, sessionSet, currentCase, currentScramble, currentKey, currentAttempt } = opts;

  const { orientation: selectedOrientation = TRAINER_CUBE_ORIENTATION, externalTimerActive = false } = opts;
  const startTimer = useTrainerStore((s) => s.startTimer);
  const stopTimer = useTrainerStore((s) => s.stopTimer);
  const setTimerState = useTrainerStore((s) => s.setTimerState);
  const nextScramble = useTrainerStore((s) => s.nextScramble);
  const timerState = useTrainerStore((s) => s.timerState);
  // A settings change must not move a partial-solve finish line mid-attempt.
  const idleOrientation = useRef(selectedOrientation);
  if (timerState !== TimerState.RUNNING) idleOrientation.current = selectedOrientation;
  const orientation = idleOrientation.current;
  const [practiceMode, setPracticeModeState] = useState<TrainerCubePracticeMode>('manual');
  const [practiceLoaded, setPracticeLoaded] = useState(false);
  const practiceRef = useRef(practiceMode);
  practiceRef.current = practiceMode;
  const manualRunningRef = useRef(false);
  const [manualRunning, setManualRunning] = useState(false);
  const [physical, setPhysical] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const physicalAnchor = useMemo(() => new LiveSmartCubeAnchor({
    solve: async state => (await import('@/lib/kociemba/random_state')).solve333(state),
    onChange: setPhysical,
  }), []);
  useEffect(() => {
    try { if (localStorage.getItem(PRACTICE_KEY) === 'virtual') setPracticeModeState('virtual'); } catch { /* Storage unavailable. */ }
    setPracticeLoaded(true);
  }, []);

  const [manualHint, setManualHint] = useState<SmartCubeScrambleHint | null>(null);
  const [guidance] = useState(() => createSmartCubeGuidanceController({
    onChange: state => setManualHint(state.hint),
    correctionLimit: () => getSettings().smartCubeCorrectionLimit,
    solve: async (from, target) => {
      const start = fromFaceletString(from);
      const end = fromFaceletString(target);
      return start && end ? fixupScramble(start, end) : null;
    },
  }));
  const physicalScramble = currentScramble ? trainerPhysicalScramble(currentScramble, orientation) ?? '' : '';
  const target = puzzleHasSmartCube(puzzle) ? caseTargetFacelets(physicalScramble) : null;
  const stopStep = autoStopStep(puzzle, sessionSet, currentCase, caseTargetFacelets(currentScramble));
  /**
   * What completion is judged by. `stopStep` is null either because the set has
   * no statable finish or because this case starts where it would end; in both
   * cases a full solve is still an unambiguous finish, so judge by that — it can
   * never fire early, and it does fire for anyone who solves the cube out.
   */
  const judgeStep: CubeStep = stopStep ?? 'solved';

  // The move and solved callbacks fire from a BLE notification, outside React's
  // world, so everything they read comes from a ref.
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled && practiceLoaded;
  const timingRef = useRef(timing);
  timingRef.current = timing;
  const [armed, setArmed] = useState(false);
  const armedRef = useRef(false);
  /** Dates the finish by the cube's clock rather than by when React noticed. */
  const lastMoveEpochRef = useRef<number | null>(null);
  /** See `SETTLE_MS`. True while turns still belong to the previous rep. */
  const settlingRef = useRef(false);
  const [settling, setSettling] = useState(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** What to re-aim at from inside the move handler, where render values are stale. */
  const aimRef = useRef<{ target: string; step: CubeStep } | null>(null);
  /** Turns since the case was presented — the 3D mirror's log. See the field doc. */
  const [moves, setMoves] = useState<string[]>([]);
  const movesRef = useRef<string[]>([]);
  movesRef.current = moves;
  /** Orientation samples. A box, not state: 20-50 Hz, read only by a frame loop. */
  const quatRef = useRef<Quat | null>(null);
  const [calibrateNonce, setCalibrateNonce] = useState(0);
  const calibrate = useCallback(() => setCalibrateNonce(n => n + 1), []);
  const [view, setViewState] = useState<TrainerCubeView>('timer');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      if (saved === 'none' || saved === '3d' || saved === 'qcube'
        || saved === 'qlast' || saved === 'q2look') setViewState(saved);
    } catch { /* Storage can be unavailable in private/restricted contexts. */ }
  }, []);
  const setView = useCallback((next: TrainerCubeView) => {
    setViewState(next);
    persistItem(VIEW_KEY, next);
  }, []);

  const beginSettle = useCallback(() => {
    settlingRef.current = true;
    setSettling(true);
    if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      settlingRef.current = false;
      setSettling(false);
    }, SETTLE_MS);
  }, []);

  /**
   * MAC prompt. A GAN / MoYu / QiYi cube is decrypted with a key derived from
   * its MAC, and Chrome only hands the address over via advertisement data that
   * some platforms strip — when every automatic source comes up empty the driver
   * waits on this promise, and a connect that never resolves it decodes nothing.
   */
  const macResolveRef = useRef<((mac: string | null) => void) | null>(null);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const onNeedMac = useCallback(
    (deviceName: string, isWrongKey?: boolean) => new Promise<string | null>((resolve) => {
      macResolveRef.current?.(null);
      macResolveRef.current = resolve;
      setMacPrompt({ deviceName, isWrongKey });
    }),
    [],
  );
  const answerMac = useCallback((mac: string | null) => {
    macResolveRef.current?.(mac);
    macResolveRef.current = null;
    setMacPrompt(null);
  }, []);
  const submitMac = useCallback((mac: string) => answerMac(mac), [answerMac]);
  const cancelMac = useCallback(() => answerMac(null), [answerMac]);

  const deviceRef = useRef<string | null>(null);
  const finishAttempt = () => {
    if (!enabledRef.current || !armedRef.current) return;
    if (practiceRef.current === 'manual') {
      if (!manualRunningRef.current) return;
      manualRunningRef.current = false;
      setManualRunning(false);
    }
    // No following BLE turn may start another repetition before the next target is armed.
    aimRef.current = null;
    setAimed(false);
    if (!timingRef.current) {
      nextScramble();
      return;
    }
    if (useTrainerStore.getState().timerState !== TimerState.RUNNING) return;
    stopTimer(lastMoveEpochRef.current ?? undefined, deviceRef.current ? `${practiceRef.current}:${deviceRef.current}` : 'unknown');
    // The shared trainer store queues the next case after stopping.
    setTimerState(TimerState.NOT_RUNNING);
  };

  const [selectedId, selectCube] = useState(FIRST_TRAINING_CUBE);
  const activeIdRef = useRef(FIRST_TRAINING_CUBE);
  const gyros = useRef(new Map<string, TrainingCubeGyro>());
  const previewAnchors = useRef(new Map<string, LiveSmartCubeAnchor>());
  const pool = useTrainingCubes(id => ({
    solvedStep: judgeStep,
    onNeedMac,
    // Orientation is a firehose and nothing here reacts to it — straight into
    // the box the 3D mirror's frame loop reads.
    onGyro: gyroEnabled ? (q) => {
      gyros.current.set(id, { quat: q, calibration: null });
      if (id === activeIdRef.current) quatRef.current = q;
    } : undefined,
    onMove: (move, ts, facelets, metadata) => {
      if (multi.snapshot) {
        previewAnchors.current.get(id)?.move(move);
        multi.move(id, { move, timestamp: ts, facelets, metadata });
        return;
      }
      if (id !== activeIdRef.current) return;
      // A recovered move ahead of its state snapshot cannot arm or start a new attempt.
      if (metadata?.futureHistory && useTrainerStore.getState().timerState !== TimerState.RUNNING
        && !manualRunningRef.current) return;
      lastMoveEpochRef.current = toEpochMs(ts);
      if (practiceRef.current === 'manual') {
        physicalAnchor.move(move);
        physicalAnchor.observeFacelets(facelets);
        if (!enabledRef.current || !aimRef.current) return;
        if (externalTimerActive) {
          if (useTrainerStore.getState().timerState !== TimerState.RUNNING) {
            guidance.observe(facelets, move);
            setAimed(facelets === aimRef.current.target);
          }
          return;
        }
        if (!armedRef.current) {
          guidance.observe(facelets, move);
          if (facelets === aimRef.current.target) setAimed(true);
          return; // The final scramble turn must never start the clock.
        }
        if (!manualRunningRef.current) guidance.setRunning(true);
        manualRunningRef.current = true;
        setManualRunning(true);
      }
      if (!enabledRef.current || !armedRef.current) return;
      if (externalTimerActive) {
        setMoves(prev => [...prev, move]);
        return;
      }
      // Still settling: this turn is the tail of the last rep, not the start of
      // this one. Re-aim so the case stays presented despite it, and give the
      // cube another window to come to rest.
      const aim = aimRef.current;
      if (settlingRef.current && aim) {
        cubeRef.current.hijackTo(aim.target, aim.step);
        beginSettle();
        // Re-aimed = back at the case, so the mirror's log starts over too.
        setMoves([]);
        return;
      }
      setMoves((prev) => {
        const next = [...prev, move];
        movesRef.current = next;
        return next;
      });
      const st = useTrainerStore.getState();
      // Any turn while the case is up starts the rep. STOPPING is where the
      // store parks after stopping; the newly armed cube can start the next rep.
      if (timingRef.current && (st.timerState === TimerState.NOT_RUNNING || st.timerState === TimerState.STOPPING)) {
        startTimer(lastMoveEpochRef.current);
      }
      // Judge only the selected grip, never another cross face accepted by generic BLE detection.
      if (trainerStepComplete(judgeStep, facelets, orientation)) finishAttempt();
    },
  }));
  const multi = useTrainerCubeQueue(pool, {
    enabled: enabled && practiceLoaded && puzzleHasSmartCube(puzzle),
    external: externalTimerActive, orientation, step: judgeStep, virtual: practiceMode === 'virtual', calibrate,
  });
  const queue = multi.snapshot;
  const preparing = queue?.cubes.find(c => c.id === queue.scrambleId);
  // Panel selection is independent of which verified cube owns the timer.
  const active = pool.connectedHandles.find(entry => entry.id === selectedId) ?? pool.connectedHandles[0];
  const activeId = active?.id ?? FIRST_TRAINING_CUBE;
  const cube = active?.cube ?? pool.first;
  activeIdRef.current = queue?.activeId ?? activeId;
  useEffect(() => {
    if (selectedId !== activeId) selectCube(activeId);
  }, [selectedId, activeId]);
  useEffect(() => {
    const clear = cube.clearHijack;
    return () => { if (!queue) clear(); };
  }, [activeId, !!queue]);

  const cubeRef = useRef(cube);
  cubeRef.current = cube;
  const setAimed = useCallback((on: boolean) => {
    if (on && !armedRef.current && gyroEnabled && autoCalibrateGyro) calibrate();
    armedRef.current = on;
    setArmed(on);
  }, [gyroEnabled, autoCalibrateGyro, calibrate]);
  const setPracticeMode = useCallback((next: TrainerCubePracticeMode) => {
    if (next === practiceRef.current || useTrainerStore.getState().timerState === TimerState.RUNNING
      || manualRunningRef.current || (armedRef.current && movesRef.current.length)) return;
    setAimed(false);
    setPracticeModeState(next);
    persistItem(PRACTICE_KEY, next);
  }, [setAimed]);

  /**
   * Aim the cube at the case on screen.
   *
   * Keyed on the case identity AND the scramble string: re-drawing the same case
   * with a fresh scramble has to re-aim, and so does moving to a different case
   * that happens to share a scramble. Never while the clock is running — that
   * would move the finish line out from under a rep in progress.
   */
  const connected = puzzleHasSmartCube(puzzle) && cube.status.connected;
  const single = connected && !queue;
  const externalRunning = externalTimerActive && timerState === TimerState.RUNNING;
  const hasState = !!cube.facelets;
  useEffect(() => {
    quatRef.current = null;
  }, [connected, gyroEnabled, activeId]);
  deviceRef.current = connected ? cube.status.deviceId || null : null;
  const connectionId = connected ? activeId : null;
  const previousConnection = useRef(connectionId);
  // Cancel the previous input owner's clock before preparing this cube's target.
  useEffect(() => {
    if (previousConnection.current === connectionId) return;
    previousConnection.current = connectionId;
    if (!externalTimerActive) setTimerState(TimerState.NOT_RUNNING);
  }, [connectionId, externalTimerActive, setTimerState]);
  useEffect(() => {
    physicalAnchor.setConnection(single && enabled && practiceMode === 'manual'
      ? cube.status.deviceId || cube.status.deviceName || 'cube' : null);
    return () => physicalAnchor.setConnection(null);
  }, [physicalAnchor, single, enabled, practiceMode, cube.status.deviceId, cube.status.deviceName]);
  useEffect(() => {
    if (!enabled || !single || practiceMode !== 'manual' || !target || !currentScramble) return;
    guidance.setConnected(true);
    guidance.setRunning(externalRunning);
    guidance.setContext({
      id: currentKey ?? target, targetFacelets: target,
      scramble: purifyScramble('3x3', currentScramble), orientation,
    });
    return () => guidance.setConnected(false);
  }, [guidance, activeId, externalRunning, orientation, enabled, single, practiceMode, target, currentScramble, currentKey, currentAttempt]);
  useEffect(() => {
    if (!enabled || !single || practiceMode !== 'manual' || cube.hijacked || cube.lastMoveMetadata?.futureHistory) return;
    physicalAnchor.observeFacelets(cube.facelets);
    if (!externalRunning && !manualRunningRef.current && cube.facelets) {
      guidance.syncFacelets(cube.facelets);
      if (aimRef.current) setAimed(cube.facelets === aimRef.current.target);
    }
  }, [physicalAnchor, guidance, activeId, externalRunning, practiceMode, cube.facelets, cube.hijacked, cube.lastMoveMetadata,
    enabled, single, setAimed, target, currentAttempt, currentKey, currentScramble]);
  useEffect(() => {
    if (queue) { manualRunningRef.current = false; setManualRunning(false); return; }
    if (enabled && single && useTrainerStore.getState().timerState === TimerState.RUNNING) return;
    manualRunningRef.current = false;
    setManualRunning(false);
    if (!practiceLoaded || !enabled || !single || !hasState || !target) {
      aimRef.current = null;
      if (armedRef.current) setAimed(false);
      cubeRef.current.clearHijack();
      setMoves([]);
      if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
      settlingRef.current = false;
      setSettling(false);
      return;
    }
    aimRef.current = { target, step: judgeStep };
    if (practiceMode === 'manual') {
      setAimed(false);
      cubeRef.current.clearHijack();
      if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
      settlingRef.current = false;
      setSettling(false);
      const faces = cubeRef.current.getFaces();
      setAimed(!cubeRef.current.lastMoveMetadata?.futureHistory && !!faces && toFaceletString(faces) === target);
      setMoves([]);
      return;
    }
    setAimed(cubeRef.current.hijackTo(target, judgeStep));
    setMoves([]);
    beginSettle();
  }, [enabled, single, activeId, externalRunning, hasState, target, judgeStep, currentKey, currentAttempt, practiceMode, practiceLoaded, setAimed, beginSettle]);

  /**
   * Dev-only: publish the fake-cube console API with the trainer's own scramble,
   * so the whole loop — connect, case presented, first turn, finish, next case —
   * can be walked without hardware. No-op in production builds.
   */
  const scrambleForFakeRef = useRef(physicalScramble);
  scrambleForFakeRef.current = physicalScramble;
  useEffect(() => { installFakeCube(() => scrambleForFakeRef.current ?? ''); }, []);

  // Give the cube back when the drill is left, so the next page — or a WCA solve
  // in /timer — sees the cube in the user's hands and not a training frame.
  useEffect(() => () => {
    if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
    macResolveRef.current?.(null);
    macResolveRef.current = null;
  }, []);

  const abandonAttempt = useCallback(() => {
    if (!enabledRef.current || externalTimerActive) return;
    const st = useTrainerStore.getState();
    const runningTimed = st.timerState === TimerState.RUNNING;
    if (queue && runningTimed) {
      const device = pool.handlesRef.current.get(queue.activeId ?? '');
      stopTimer(Date.now(), device?.status.deviceId ? `${practiceRef.current}:${device.status.deviceId}` : 'unknown', 'DNF');
      setTimerState(TimerState.NOT_RUNNING);
      return;
    }
    const runningManual = manualRunningRef.current;
    const runningVirtual = practiceRef.current === 'virtual' && armedRef.current && movesRef.current.length > 0;
    if (!runningTimed && !runningManual && !runningVirtual) return;
    manualRunningRef.current = false;
    setManualRunning(false);
    aimRef.current = null;
    setAimed(false);
    movesRef.current = [];
    setMoves([]);
    if (runningTimed) {
      stopTimer(
        Date.now(),
        deviceRef.current ? `${practiceRef.current}:${deviceRef.current}` : 'unknown',
        'DNF',
      );
      setTimerState(TimerState.NOT_RUNNING);
      return;
    }
    nextScramble();
  }, [queue, pool.handlesRef, externalTimerActive, nextScramble, setAimed, setTimerState, stopTimer]);

  const canAbandon = !externalTimerActive && enabled && connected && (
    timerState === TimerState.RUNNING
    || manualRunning
    || (practiceMode === 'virtual' && armed && moves.length > 0)
  );

  const reason: TrainerCubeReason =
    !enabled ? 'off'
    : !puzzleHasSmartCube(puzzle) ? 'unsupported-puzzle'
    : !connected ? 'disconnected'
    : !currentScramble || !hasState ? 'no-case'
    : !target ? 'unreadable-case'
    : queue ? timerState === TimerState.RUNNING ? 'running' : queue.activeId ? 'ready' : 'scrambling'
    : timerState === TimerState.RUNNING || manualRunning || (practiceMode === 'virtual' && armed && moves.length > 0) ? 'running'
    : practiceMode === 'manual' && !armed ? 'scrambling'
    : !armed ? 'not-aimed'
    : settling ? 'settling'
    : 'ready';

  const scrambleHint = useMemo(() => {
    if (!enabled || !connected || practiceMode !== 'manual' || cube.hijacked
      || !currentScramble || !cube.facelets || reason === 'running') return null;
    if (!armed) return manualHint;
    return hintSmartCubeScramble(purifyScramble('3x3', currentScramble), cube.facelets, undefined, orientation);
  }, [enabled, connected, practiceMode, cube.hijacked, currentScramble, cube.facelets, reason, armed, manualHint, orientation]);

  return {
    orientation, scrambleHint: queue ? preparing?.guidance.hint ?? null : scrambleHint,
    queue, gyros, previewAnchors,
    practiceMode, setPracticeMode, physicalMoves: physical.algAnchored ? physical.moves : null,
    pool, activeId, selectCube, cube, armed: queue ? true : armed, moves, quatRef, view, setView, physicalScramble,
    stopStep, reason, canAbandon, abandonAttempt, gyroEnabled, calibrateNonce, calibrate, macPrompt, submitMac, cancelMac,
  };
}
