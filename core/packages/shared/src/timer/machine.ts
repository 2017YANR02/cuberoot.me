import { inspectionPenalty, type AutoPenalty } from './inspection';
import type { TrainingStartMode } from './training-settings';
import { moveClockElapsed, type MoveClockSample } from '../smart_cube/move_clock';

export interface CubeTimerStart {
  sample: MoveClockSample;
  /** Training observation is host-timed unless it began on a known cube turn. */
  observationStartedAtMs?: number;
  observationClock?: MoveClockSample;
}

/** One final clock model for the score, move timeline and host-time alignment. */
export function cubeTimerElapsed(start: CubeTimerStart | undefined, end: MoveClockSample | undefined): number | null {
  const execution = moveClockElapsed(start?.sample, end);
  if (execution === null) return null;
  const observation = moveClockElapsed(start?.observationClock, end);
  if (observation !== null) return Math.max(execution, observation);
  if (start?.observationStartedAtMs !== undefined && Number.isFinite(end!.hostTime)) {
    return Math.max(execution, end!.hostTime - start.observationStartedAtMs);
  }
  return execution;
}

export type TimerPhase = 'idle' | 'inspecting' | 'holding' | 'ready' | 'running' | 'stopped';

export interface SolveResult {
  trainingStartMode?: TrainingStartMode;
  timeMs: number;
  inspectionMs: number;
  autoPenalty: AutoPenalty;
}

export interface TimerMachineState {
  cubeStart?: CubeTimerStart;
  cubeObservation?: MoveClockSample;
  trainingStartMode?: TrainingStartMode;
  phase: TimerPhase;
  lastMs: number | null;
  startedAtMs: number | null;
  inspectionStartedAtMs: number | null;
  /** Frozen when inspection starts so settings changes cannot alter an active attempt. */
  inspectionSec: number | null;
  /** Frozen when the run starts so a mid-run settings change cannot alter the result. */
  autoPenalty: AutoPenalty | null;
}

export interface TimerMachineConfig {
  /** Only supplied for a connected smart cube in a specialized training event. */
  trainingStartMode?: TrainingStartMode;
  inspectionSec: number;
  maxCubeBackdateMs?: number;
}

export type TimerMachineAction =
  | { type: 'press-down'; nowMs: number }
  | { type: 'press-up'; nowMs: number }
  | { type: 'cancel-press' }
  | { type: 'hold-ready' }
  | { type: 'start-now'; nowMs: number; elapsedMs?: number }
  | { type: 'stop-external'; timeMs: number; inspectionMs?: number }
  | { type: 'start-from-cube'; nowMs: number; atMs?: number; clock?: MoveClockSample }
  | { type: 'arm-from-cube'; nowMs: number; atMs?: number; clock?: MoveClockSample }
  | { type: 'stop-from-cube'; nowMs: number; atMs?: number; clock?: MoveClockSample }
  | { type: 'abort-run'; nowMs: number }
  | { type: 'cancel-arm' }
  | { type: 'reset' };

export type TimerMachineEffect =
  | 'inspection-started'
  | 'hold-started'
  | 'hold-cancelled'
  | 'run-started'
  | 'run-stopped'
  | 'arm-cancelled'
  | 'reset';

export interface TimerMachineTransition {
  state: TimerMachineState;
  effects: TimerMachineEffect[];
  solve?: SolveResult;
  accepted?: boolean;
}

export const DEFAULT_MAX_CUBE_BACKDATE_MS = 2000;

export function initialTimerMachineState(): TimerMachineState {
  return {
    phase: 'idle',
    lastMs: null,
    startedAtMs: null,
    inspectionStartedAtMs: null,
    inspectionSec: null,
    autoPenalty: null,
  };
}

function finiteNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function normalizedNow(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function startInspection(
  state: TimerMachineState,
  nowMs: number,
  inspectionSec: number,
): TimerMachineTransition {
  return {
    state: {
      ...state,
      phase: 'inspecting',
      inspectionStartedAtMs: normalizedNow(nowMs),
      inspectionSec: finiteNonNegative(inspectionSec),
      autoPenalty: null,
    },
    effects: ['inspection-started'],
  };
}

function startRunning(
  state: TimerMachineState,
  startedAtMs: number,
  config: TimerMachineConfig,
  effects: TimerMachineEffect[] = ['run-started'],
): TimerMachineTransition {
  const trainingStartMode = state.trainingStartMode ?? config.trainingStartMode;
  const normalizedStartedAtMs = normalizedNow(trainingStartMode && state.inspectionStartedAtMs !== null
    ? Math.min(startedAtMs, state.inspectionStartedAtMs) : startedAtMs);
  const inspectionMs = state.inspectionStartedAtMs === null
    ? 0
    : finiteNonNegative(normalizedStartedAtMs - state.inspectionStartedAtMs);
  return {
    state: {
      ...state,
      phase: 'running',
      cubeStart: undefined,
      cubeObservation: undefined,
      trainingStartMode,
      lastMs: null,
      startedAtMs: normalizedStartedAtMs,
      autoPenalty: trainingStartMode ? 'ok' : inspectionPenalty(inspectionMs, state.inspectionSec ?? config.inspectionSec),
    },
    effects,
  };
}

function stopRunning(
  state: TimerMachineState,
  stoppedAtMs: number,
): TimerMachineTransition {
  const startedAtMs = state.startedAtMs ?? stoppedAtMs;
  const timeMs = finiteNonNegative(stoppedAtMs - startedAtMs);
  const inspectionMs = state.inspectionStartedAtMs === null
    ? 0
    : finiteNonNegative(startedAtMs - state.inspectionStartedAtMs);
  const solve: SolveResult = {
    timeMs,
    inspectionMs: state.trainingStartMode ? 0 : inspectionMs,
    ...(state.trainingStartMode ? { trainingStartMode: state.trainingStartMode } : {}),
    autoPenalty: state.autoPenalty ?? 'ok',
  };
  return {
    state: {
      ...state,
      phase: 'stopped',
      cubeStart: undefined,
      trainingStartMode: undefined,
      lastMs: timeMs,
      startedAtMs: null,
      inspectionStartedAtMs: null,
      inspectionSec: null,
      autoPenalty: null,
    },
    effects: ['run-stopped'],
    solve,
  };
}

/**
 * Pure timing transition shared by website and native shells.
 *
 * Boundary contract:
 * - Non-finite clocks are normalized instead of leaking NaN into persisted solves.
 * - Negative elapsed values clamp to zero.
 * - Cube turns start only an armed attempt and can backdate by at most the configured limit.
 * - Early release returns to inspection when inspection is active, otherwise idle/stopped.
 * - Inspection penalty is decided at the start instant, never at stop time.
 */
export function transitionTimer(
  state: TimerMachineState,
  action: TimerMachineAction,
  config: TimerMachineConfig,
): TimerMachineTransition {
  if (action.type === 'reset') {
    return { state: initialTimerMachineState(), effects: ['reset'] };
  }

  if (action.type === 'abort-run') {
    if (state.phase !== 'running') return { state, effects: [], accepted: false };
    return {
      ...stopRunning({ ...state, autoPenalty: 'DNF' }, normalizedNow(action.nowMs)),
      accepted: true,
    };
  }

  if (action.type === 'cancel-arm') {
    if (state.phase === 'running') return { state, effects: [], accepted: false };
    return {
      state: {
        ...state,
        phase: state.lastMs === null ? 'idle' : 'stopped',
        trainingStartMode: undefined,
        inspectionStartedAtMs: null,
        inspectionSec: null,
        autoPenalty: null,
      },
      effects: ['arm-cancelled'],
      accepted: true,
    };
  }

  if (action.type === 'hold-ready') {
    if (state.phase !== 'holding') return { state, effects: [], accepted: false };
    return { state: { ...state, phase: 'ready' }, effects: [], accepted: true };
  }

  if (action.type === 'arm-from-cube') {
    if (state.phase !== 'idle' && state.phase !== 'stopped') return { state, effects: [], accepted: false };
    if (config.trainingStartMode) {
      const armed = { ...state, trainingStartMode: config.trainingStartMode };
      if (config.trainingStartMode !== 'first-turn') {
        const atMs = Math.min(action.nowMs, Math.max(action.nowMs - (config.maxCubeBackdateMs ?? DEFAULT_MAX_CUBE_BACKDATE_MS), action.atMs ?? action.nowMs));
        const inspecting = startInspection(armed, atMs, 0);
        inspecting.state.cubeObservation = action.clock?.timestamp === action.atMs ? action.clock : undefined;
        return { ...inspecting, accepted: true };
      }
      return { state: { ...armed, phase: 'ready', inspectionStartedAtMs: null, inspectionSec: null, autoPenalty: null }, effects: [], accepted: true };
    }
    // Hosts advance the synchronous phase ref before the next move in this packet.
    if (config.inspectionSec > 0) {
      return { ...startInspection(state, action.nowMs, config.inspectionSec), accepted: true };
    }
    return {
      state: { ...state, phase: 'ready', inspectionStartedAtMs: null, inspectionSec: null, autoPenalty: null },
      effects: [],
      accepted: true,
    };
  }

  if (action.type === 'cancel-press') {
    if (state.phase === 'holding' || state.phase === 'ready') {
      return {
        state: {
          ...state,
          phase: state.inspectionStartedAtMs === null
            ? (state.lastMs === null ? 'idle' : 'stopped')
            : 'inspecting',
          autoPenalty: null,
        },
        effects: ['hold-cancelled'],
        accepted: true,
      };
    }
    return { state, effects: [], accepted: false };
  }

  if (action.type === 'start-now') {
    const nowMs = normalizedNow(action.nowMs);
    const elapsedMs = finiteNonNegative(action.elapsedMs ?? 0);
    return startRunning(
      { ...state, inspectionStartedAtMs: null, inspectionSec: null },
      nowMs - elapsedMs,
      config,
    );
  }

  if (action.type === 'stop-external') {
    const timeMs = finiteNonNegative(action.timeMs);
    const inspectionMs = finiteNonNegative(action.inspectionMs ?? 0);
    const autoPenalty = state.trainingStartMode
      ? 'ok'
      : inspectionPenalty(inspectionMs, state.inspectionSec ?? config.inspectionSec);
    const solve: SolveResult = { timeMs, inspectionMs, autoPenalty };
    return {
      state: {
        ...state,
        phase: 'stopped',
        cubeStart: undefined,
        trainingStartMode: undefined,
        lastMs: timeMs,
        startedAtMs: null,
        inspectionStartedAtMs: null,
        inspectionSec: null,
        autoPenalty: null,
      },
      effects: ['run-stopped'],
      solve,
      accepted: true,
    };
  }

  if (action.type === 'start-from-cube') {
    const armed = state.phase === 'inspecting' || state.phase === 'holding' || state.phase === 'ready';
    if (!armed) return { state, effects: [], accepted: false };

    const nowMs = normalizedNow(action.nowMs);
    const requestedAt = action.atMs === undefined || !Number.isFinite(action.atMs)
      ? nowMs
      : action.atMs;
    const maxBackdateMs = finiteNonNegative(
      config.maxCubeBackdateMs ?? DEFAULT_MAX_CUBE_BACKDATE_MS,
    );
    const startedAtMs = Math.min(nowMs, Math.max(nowMs - maxBackdateMs, requestedAt));
    const started = startRunning(state, startedAtMs, config);
    if (action.clock && action.clock.timestamp === action.atMs && moveClockElapsed(action.clock, action.clock) !== null) {
      started.state.cubeStart = { sample: action.clock,
        ...(started.state.trainingStartMode && state.inspectionStartedAtMs !== null
          ? { observationStartedAtMs: state.inspectionStartedAtMs, observationClock: state.cubeObservation } : {}) };
    }
    return { ...started, accepted: true };
  }

  if (action.type === 'stop-from-cube') {
    if (state.phase !== 'running') return { state, effects: [], accepted: false };

    const nowMs = normalizedNow(action.nowMs);
    const requestedAt = action.atMs === undefined || !Number.isFinite(action.atMs)
      ? nowMs
      : action.atMs;
    const elapsed = action.clock?.timestamp === action.atMs
      ? cubeTimerElapsed(state.cubeStart, action.clock) : null;
    // Duration can exceed the interval between packet arrivals (batched first
    // turns). Never clamp a calibrated duration against an absolute host time.
    const stoppedAtMs = elapsed !== null && state.startedAtMs !== null
      ? state.startedAtMs + elapsed
      : Math.min(nowMs, requestedAt);
    if (state.startedAtMs !== null && stoppedAtMs < state.startedAtMs) {
      return { state, effects: [], accepted: false };
    }
    return { ...stopRunning(state, stoppedAtMs), accepted: true };
  }

  if (action.type === 'press-up') {
    if (state.trainingStartMode) return { state, effects: [] };
    if (state.phase === 'ready') return startRunning(state, action.nowMs, config);
    if (state.phase === 'holding') {
      return {
        state: {
          ...state,
          phase: state.inspectionStartedAtMs === null
            ? (state.lastMs === null ? 'idle' : 'stopped')
            : 'inspecting',
          autoPenalty: null,
        },
        effects: ['hold-cancelled'],
      };
    }
    return { state, effects: [] };
  }

  const nowMs = normalizedNow(action.nowMs);
  // Once armed, a training attempt is driven only by cube turns. Repeated
  // keyboard/pointer events cannot restart observation or stop execution.
  if (state.trainingStartMode) return { state, effects: [], accepted: false };
  if (state.phase === 'running') {
    return stopRunning(state, nowMs);
  }

  if (state.phase === 'idle' || state.phase === 'stopped') {
    if (config.inspectionSec > 0) {
      return startInspection(state, nowMs, config.inspectionSec);
    }
    return {
      state: { ...state, phase: 'holding' },
      effects: ['hold-started'],
    };
  }

  if (state.phase === 'inspecting') {
    return {
      state: { ...state, phase: 'holding' },
      effects: ['hold-started'],
    };
  }

  return { state, effects: [] };
}
