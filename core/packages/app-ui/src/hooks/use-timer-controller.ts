import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import {
  initialTimerMachineState,
  timerCanHandleAttemptPress,
  transitionTimer,
  type SolveResult,
  type TimerMachineAction,
  type TimerMachineConfig,
  type TimerMachineState,
  type TimerMachineTransition,
  type TimerPhase,
} from '@cuberoot/shared/timer';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

interface TimerControllerOptions {
  inputBlocked?: () => boolean;
  smartCubeActive?: () => boolean;
  trainingStartMode?: () => TimerMachineConfig['trainingStartMode'];
  canManualArmTraining?: () => boolean;
  canStart?: boolean;
  enabled?: boolean;
  holdMs: number;
  inspectionSec: number;
  onComplete(result: SolveResult): void;
  onStart?(startedAtMs: number, cubeStart?: TimerMachineState['cubeStart']): void;
  onTransition?(transition: TimerMachineTransition): void;
}

export interface TimerController {
  abortRun(): boolean;
  armFromCube(atMs?: number, clock?: MoveClockSample): boolean;
  cancelArm(): boolean;
  getElapsedMs(atMs?: number): number;
  machine: TimerMachineState;
  cancelPress(): boolean;
  pressDown(atMs?: number): boolean;
  pressUp(atMs?: number): boolean;
  reset(): boolean;
  restoreLastTime(timeMs: number): boolean;
  startNow(elapsedMs?: number): boolean;
  startExternal(elapsedMs?: number): boolean;
  startFromCube(atMs?: number, clock?: MoveClockSample): boolean;
  stopFromCube(atMs?: number, clock?: MoveClockSample): boolean;
  stopExternal(timeMs: number, inspectionMs?: number): boolean;
}

/** Frame-rate clock scoped to leaf timer readouts so the root app shell stays idle during runs. */
export function useLiveTimerNow(phase: TimerPhase): number {
  const [nowMs, setNowMs] = useState(() => performance.now());
  useEffect(() => {
    if (phase !== 'running' && phase !== 'inspecting') return undefined;
    let frame = 0;
    const update = () => {
      setNowMs(performance.now());
      frame = window.requestAnimationFrame(update);
    };
    setNowMs(performance.now());
    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);
  return nowMs;
}

export function useTimerController({
  inputBlocked,
  smartCubeActive,
  trainingStartMode,
  canManualArmTraining,
  canStart = true,
  enabled = true,
  holdMs,
  inspectionSec,
  onComplete,
  onStart,
  onTransition,
}: TimerControllerOptions): TimerController {
  const [machine, setMachine] = useState(initialTimerMachineState);
  const machineRef = useRef(machine);
  const holdTimeoutRef = useRef<number | undefined>(undefined);
  const onCompleteRef = useRef(onComplete);
  const onStartRef = useRef(onStart);
  const onTransitionRef = useRef(onTransition);
  const inputBlockedRef = useRef(inputBlocked);
  inputBlockedRef.current = inputBlocked;
  const smartCubeActiveRef = useRef(smartCubeActive);
  smartCubeActiveRef.current = smartCubeActive;
  const trainingStartModeRef = useRef(trainingStartMode);
  trainingStartModeRef.current = trainingStartMode;
  const canManualArmTrainingRef = useRef(canManualArmTraining);
  canManualArmTrainingRef.current = canManualArmTraining;
  const canStartRef = useRef(canStart);
  const enabledRef = useRef(enabled);
  const configRef = useRef<TimerMachineConfig>({
    inspectionSec,
  });

  onCompleteRef.current = onComplete;
  onStartRef.current = onStart;
  onTransitionRef.current = onTransition;
  canStartRef.current = canStart;
  enabledRef.current = enabled;
  configRef.current = { inspectionSec };

  const clearHoldTimeout = useCallback(() => {
    if (holdTimeoutRef.current !== undefined) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = undefined;
    }
  }, []);

  const apply = useCallback(function applyAction(action: TimerMachineAction): TimerMachineTransition {
    configRef.current.trainingStartMode = trainingStartModeRef.current?.();
    const transition = transitionTimer(machineRef.current, action, configRef.current);
    machineRef.current = transition.state;
    setMachine(transition.state);

    if (transition.effects.includes('hold-cancelled') || transition.effects.includes('run-started')) {
      clearHoldTimeout();
    }
    if (transition.effects.includes('run-started')) {
      onStartRef.current?.(transition.state.startedAtMs ?? performance.now(), transition.state.cubeStart);
    }
    onTransitionRef.current?.(transition);
    if (transition.solve) onCompleteRef.current(transition.solve);
    if (transition.effects.includes('hold-started')) {
      clearHoldTimeout();
      const ready = () => {
        holdTimeoutRef.current = undefined;
        applyAction({ type: 'hold-ready' });
      };
      if (holdMs === 0) ready();
      else holdTimeoutRef.current = window.setTimeout(ready, holdMs);
    }
    return transition;
  }, [clearHoldTimeout, holdMs]);

  useEffect(() => clearHoldTimeout, [clearHoldTimeout]);

  useEffect(() => {
    if (enabled) return;
    clearHoldTimeout();
    apply({ type: 'cancel-arm' });
  }, [apply, clearHoldTimeout, enabled]);

  useEffect(() => {
    if (canStart || machineRef.current.phase === 'running') return;
    clearHoldTimeout();
    apply({ type: 'cancel-arm' });
  }, [apply, canStart, clearHoldTimeout]);

  const getElapsedMs = useCallback((atMs = performance.now()): number => {
    const current = machineRef.current;
    return current.phase === 'running'
      ? Math.max(0, atMs - (current.startedAtMs ?? atMs))
      : current.lastMs ?? 0;
  }, []);

  const pressDown = useCallback((atMs = performance.now()): boolean => {
    if (inputBlockedRef.current?.() || !enabledRef.current) return false;
    if (trainingStartModeRef.current?.() === 'manual') {
      return canStartRef.current && !!canManualArmTrainingRef.current?.()
        && apply({ type: 'arm-from-cube', nowMs: atMs }).accepted === true;
    }
    const before = machineRef.current;
    if (!timerCanHandleAttemptPress(before.phase, canStartRef.current, smartCubeActiveRef.current?.())) return false;
    const transition = apply({ type: 'press-down', nowMs: atMs });
    // Ordinary key presses signal acceptance through a state change, without an explicit flag.
    return transition.accepted ?? transition.state !== before;
  }, [apply]);

  const pressUp = useCallback((atMs = performance.now()): boolean => {
    if (inputBlockedRef.current?.() || smartCubeActiveRef.current?.() || !enabledRef.current) return false;
    if (!canStartRef.current && machineRef.current.phase !== 'running') {
      clearHoldTimeout();
      apply({ type: 'cancel-arm' });
      return false;
    }
    clearHoldTimeout();
    return apply({ type: 'press-up', nowMs: atMs }).accepted === true;
  }, [apply, clearHoldTimeout]);

  const cancelPress = useCallback((): boolean => {
    clearHoldTimeout();
    return apply({ type: 'cancel-press' }).accepted === true;
  }, [apply, clearHoldTimeout]);

  const armFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => {
    if (!enabledRef.current || !canStartRef.current) return false;
    return apply({ type: 'arm-from-cube', nowMs: performance.now(), atMs, clock }).accepted === true;
  }, [apply]);

  const cancelArm = useCallback((): boolean => {
    clearHoldTimeout();
    return apply({ type: 'cancel-arm' }).accepted === true;
  }, [apply, clearHoldTimeout]);

  const startFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => (
    !inputBlockedRef.current?.() && enabledRef.current && canStartRef.current && apply({
      type: 'start-from-cube',
      clock,
      nowMs: performance.now(),
      atMs,
    }).accepted === true
  ), [apply]);

  const startNow = useCallback((elapsedMs = 0): boolean => (
    !inputBlockedRef.current?.() && enabledRef.current
    && canStartRef.current
    && apply({ type: 'start-now', nowMs: performance.now(), elapsedMs }).effects.includes('run-started')
  ), [apply]);

  const stopFromCube = useCallback((atMs?: number, clock?: MoveClockSample): boolean => !inputBlockedRef.current?.() && apply({
    type: 'stop-from-cube',
    clock,
    nowMs: performance.now(),
    atMs,
  }).accepted === true, [apply]);

  const reset = useCallback((): boolean => {
    clearHoldTimeout();
    apply({ type: 'reset' });
    return true;
  }, [apply, clearHoldTimeout]);

  // Undo restores the readout only. Replaying a stop transition would save a second solve.
  const restoreLastTime = useCallback((timeMs: number): boolean => {
    if (machineRef.current.phase !== 'idle') return false;
    const restored: TimerMachineState = { ...initialTimerMachineState(), phase: 'stopped', lastMs: timeMs };
    machineRef.current = restored;
    setMachine(restored);
    return true;
  }, []);

  const abortRun = useCallback((): boolean => (
    apply({ type: 'abort-run', nowMs: performance.now() }).accepted === true
  ), [apply]);

  return {
    abortRun,
    armFromCube,
    cancelPress,
    cancelArm,
    getElapsedMs,
    machine,
    pressDown,
    pressUp,
    reset,
    restoreLastTime,
    startNow,
    startExternal: (elapsedMs = 0) => enabledRef.current && canStartRef.current && apply({type: 'start-now', nowMs: performance.now(), elapsedMs}).effects.includes('run-started'),
    startFromCube,
    stopFromCube,
    stopExternal: (timeMs, inspectionMs) => apply({type: 'stop-external', timeMs, inspectionMs}).accepted === true,
  };
}
