import { usesStackmatPads, STACKMAT_PAD_HOLD_MS } from '@/components/stackmat-catalog';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
/**
 * React adapter for the shared, platform-neutral timer machine.
 *
 * This hook owns browser scheduling and audio only. All phase transitions,
 * timestamps, inspection penalties and smart-cube arming rules live in
 * `@cuberoot/shared/timer`, which is also consumed by the native app.
 */

import {
  initialTimerMachineState,
  transitionTimer,
  type SolveResult,
  type TimerMachineAction,
  type TimerMachineConfig,
  type TimerMachineEffect,
  type TimerMachineState,
  type TimerPhase,
} from '@cuberoot/shared/timer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSettings } from '../_lib/settings';
import { timerSound } from '../_lib/sound';
import { useTimerSoundFeedback } from '@cuberoot/timer-ui';

export type { SolveResult, TimerPhase } from '@cuberoot/shared/timer';

export interface TimerHandle {
  /** Capture the canonical clock without depending on rendering cadence. */
  snapshot: () => TimerMachineState;
  phase: TimerPhase;
  /** Final ms after stop. Running ticks may instead be routed to the readout. */
  displayMs: number;
  /** Live inspection ms while inspecting or arming (0 otherwise). */
  inspectionDisplayMs: number;
  /** Most recent stopped time, or null if none. */
  lastMs: number | null;
  onPressDown: () => void;
  onPressUp: () => void;
  /** Cancel a pointer press while preserving an active inspection. */
  cancelPress: () => void;
  reset: () => void;
  /** Clear a completed readout and return an undo valid only until the next clock transition. */
  discardStopped: () => (() => boolean) | undefined;
  /** End the running attempt once, preserving elapsed time and recording DNF. */
  abortRun: () => boolean;
  /** Start immediately for a synchronized countdown, optionally backdated. */
  startNow: (elapsedMs?: number) => void;
  /** Stop at an exact time measured by an external hardware timer. */
  stopExternal: (timeMs: number, inspectionMs?: number) => void;
  /** Start an armed attempt from a smart-cube move timestamp. */
  startFromCube: (atMs?: number, clock?: MoveClockSample) => boolean;
  /** A matched smart-cube scramble skips the manual holding phase. */
  armFromCube: (atMs?: number, clock?: MoveClockSample) => boolean;
  /** Stop a running attempt at the smart cube's calibrated move timestamp. */
  stopFromCube: (atMs?: number, clock?: MoveClockSample) => boolean;
  /** Cancel an in-progress arm while preserving the last displayed solve. */
  cancelArm: () => void;
}

const TICK_MS = 30;

function machineConfig(): TimerMachineConfig {
  const settings = getSettings();
  return {
    inspectionSec: settings.inspectionSec,
  };
}

/** A release may be delivered to another window. Preserve ongoing solves and inspection. */
export function useCancelSoloPressOnBlur(cancelPress: () => void) {
  useEffect(() => {
    const hidden = () => { if (document.hidden) cancelPress(); };
    window.addEventListener('blur', cancelPress);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('blur', cancelPress);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [cancelPress]);
}

export function useTimer(
  onSolve?: (result: SolveResult) => void,
  onStart?: (startedAtMs: number, cubeStart?: TimerMachineState['cubeStart']) => void,
  configOverride?: () => Partial<TimerMachineConfig> & { holdMs?: number },
  sound: Parameters<typeof useTimerSoundFeedback>[0] = timerSound,
  onRunningTick?: (elapsedMs: number) => void,
  onAttemptCancelled?: () => void,
): TimerHandle {
  const onSoundTransition = useTimerSoundFeedback(sound);
  const initial = useRef<TimerMachineState>(initialTimerMachineState());
  const machineRef = useRef<TimerMachineState>(initial.current);
  const [phase, setPhase] = useState<TimerPhase>(initial.current.phase);
  const [displayMs, setDisplayMs] = useState(0);
  const [inspectionDisplayMs, setInspectionDisplayMs] = useState(0);
  const [lastMs, setLastMs] = useState<number | null>(initial.current.lastMs);

  const tickRef = useRef<number | null>(null);
  const inspTickRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const onSolveRef = useRef(onSolve);
  const onStartRef = useRef(onStart);
  onSolveRef.current = onSolve;
  onStartRef.current = onStart;
  const onAttemptCancelledRef = useRef(onAttemptCancelled);
  onAttemptCancelledRef.current = onAttemptCancelled;
  const configOverrideRef = useRef(configOverride);
  configOverrideRef.current = configOverride;
  const currentConfig = useCallback(() => ({ ...machineConfig(), ...configOverrideRef.current?.() }), []);

  const commitState = useCallback((state: TimerMachineState) => {
    machineRef.current = state;
    setPhase(state.phase);
    setLastMs(state.lastMs);
  }, []);

  const stopTick = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const stopInspectionTick = useCallback(() => {
    if (inspTickRef.current !== null) {
      window.clearInterval(inspTickRef.current);
      inspTickRef.current = null;
    }
  }, []);

  const stopHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const beginInspectionEffects = useCallback((startedAtMs: number) => {
    setInspectionDisplayMs(0);
    stopInspectionTick();
    inspTickRef.current = window.setInterval(() => {
      const elapsed = Math.max(0, performance.now() - startedAtMs);
      setInspectionDisplayMs((previous) => (
        !machineRef.current.trainingStartMode && Math.floor(previous / 1000) === Math.floor(elapsed / 1000) ? previous : elapsed
      ));
    }, 100);
  }, [stopInspectionTick]);

  const beginRunEffects = useCallback((startedAtMs: number) => {
    stopHoldTimer();
    stopInspectionTick();
    stopTick();
    setInspectionDisplayMs(0);
    const tick = onRunningTick ?? setDisplayMs;
    tick(Math.max(0, performance.now() - startedAtMs));
    tickRef.current = window.setInterval(() => {
      const startedAt = machineRef.current.startedAtMs;
      if (startedAt !== null) tick(Math.max(0, performance.now() - startedAt));
    }, TICK_MS);
  }, [onRunningTick, stopHoldTimer, stopInspectionTick, stopTick]);

  const runEffects = useCallback((
    effects: TimerMachineEffect[],
    state: TimerMachineState,
    solve?: SolveResult,
  ) => {
    for (const effect of effects) {
      if (effect === 'inspection-started') {
        beginInspectionEffects(state.inspectionStartedAtMs ?? performance.now());
      } else if (effect === 'hold-started') {
        stopHoldTimer();
        const delay = currentConfig().holdMs ?? (usesStackmatPads(getSettings()) ? STACKMAT_PAD_HOLD_MS : getSettings().holdMs);
        const ready = () => {
          holdTimerRef.current = null;
          const transition = transitionTimer(
            machineRef.current,
            { type: 'hold-ready' },
            currentConfig(),
          );
          commitState(transition.state);
          onSoundTransition(transition);
        };
        // A tap can release before the next task, even with a zero timeout.
        if (delay === 0) ready();
        else holdTimerRef.current = window.setTimeout(ready, delay);
      } else if (effect === 'hold-cancelled') {
        stopHoldTimer();
      } else if (effect === 'run-started') {
        const startedAtMs = state.startedAtMs ?? performance.now();
        onStartRef.current?.(startedAtMs, state.cubeStart);
        beginRunEffects(startedAtMs);
      } else if (effect === 'run-stopped') {
        stopTick();
        setInspectionDisplayMs(0);
        if (solve) {
          setDisplayMs(solve.timeMs);
          onSolveRef.current?.(solve);
        }
      } else if (effect === 'arm-cancelled') {
        stopHoldTimer();
        stopInspectionTick();
        setInspectionDisplayMs(0);
      } else if (effect === 'reset') {
        stopTick();
        stopInspectionTick();
        stopHoldTimer();
        setDisplayMs(0);
        setInspectionDisplayMs(0);
      }
    }
  }, [beginInspectionEffects, beginRunEffects, commitState, currentConfig, onSoundTransition, stopHoldTimer, stopInspectionTick, stopTick]);

  const dispatch = useCallback((action: TimerMachineAction) => {
    const transition = transitionTimer(machineRef.current, action, currentConfig());
    commitState(transition.state);
    onSoundTransition(transition);
    runEffects(transition.effects, transition.state, transition.solve);
    // Aborting saves a DNF first, including any moves already recorded.
    if (action.type === 'reset' || (action.type === 'abort-run' && transition.accepted)) {
      onAttemptCancelledRef.current?.();
    }
    return transition;
  }, [commitState, currentConfig, runEffects, onSoundTransition]);

  const onPressDown = useCallback(() => {
    dispatch({ type: 'press-down', nowMs: performance.now() });
  }, [dispatch]);

  const onPressUp = useCallback(() => {
    dispatch({ type: 'press-up', nowMs: performance.now() });
  }, [dispatch]);

  const cancelPress = useCallback(() => {
    dispatch({ type: 'cancel-press' });
  }, [dispatch]);

  const startNow = useCallback((elapsedMs = 0) => {
    dispatch({ type: 'start-now', nowMs: performance.now(), elapsedMs });
  }, [dispatch]);

  const stopExternal = useCallback((timeMs: number, inspectionMs = 0) => {
    dispatch({ type: 'stop-external', timeMs, inspectionMs });
  }, [dispatch]);

  const startFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => {
    const transition = dispatch({
      type: 'start-from-cube',
      clock,
      nowMs: performance.now(),
      atMs,
    });
    return transition.accepted === true;
  }, [dispatch]);

  const armFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => {
    return dispatch({ type: 'arm-from-cube', nowMs: performance.now(), atMs, clock }).accepted === true;
  }, [dispatch]);

  const stopFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => {
    const transition = dispatch({
      type: 'stop-from-cube',
      clock,
      nowMs: performance.now(),
      atMs,
    });
    return transition.accepted === true;
  }, [dispatch]);

  const reset = useCallback(() => {
    dispatch({ type: 'reset' });
  }, [dispatch]);

  const discardStopped = useCallback(() => {
    const stopped = machineRef.current;
    if (stopped.phase !== 'stopped' || stopped.lastMs === null) return;
    const timeMs = stopped.lastMs;
    reset();
    const cleared = machineRef.current;
    return () => {
      // Replaying a stop would record a duplicate solve. Identity also guards
      // against another attempt starting and resetting back to idle.
      if (machineRef.current !== cleared) return false;
      commitState(stopped);
      setDisplayMs(timeMs);
      return true;
    };
  }, [commitState, reset]);

  const abortRun = useCallback(() => {
    return dispatch({ type: 'abort-run', nowMs: performance.now() }).accepted === true;
  }, [dispatch]);

  const cancelArm = useCallback(() => {
    dispatch({ type: 'cancel-arm' });
  }, [dispatch]);

  useEffect(() => () => {
    stopTick();
    stopInspectionTick();
    stopHoldTimer();
  }, [stopHoldTimer, stopInspectionTick, stopTick]);

  const snapshot = useCallback(() => machineRef.current, []);
  return {
    phase,
    snapshot,
    displayMs,
    inspectionDisplayMs,
    lastMs,
    onPressDown,
    onPressUp,
    cancelPress,
    reset,
    discardStopped,
    abortRun,
    startNow,
    stopExternal,
    startFromCube,
    armFromCube,
    stopFromCube,
    cancelArm,
  };
}
