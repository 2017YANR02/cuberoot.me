import type { ComponentProps } from 'react';
import { TimerReadout } from '@cuberoot/timer-ui/timer-readout';
import {
  formatTimerTimingDisplay,
  type Penalty,
  type TimerMachineState,
  type TimerSettingCopy,
} from '@cuberoot/shared/timer';
import { TimerTargetTime } from '@cuberoot/timer-ui';
import { useLiveTimerNow } from './hooks/use-timer-controller';

export interface LiveTimerDigitsProps extends Pick<ComponentProps<typeof TimerReadout>, 'settings' | 'language' | 'padHost'> {
  machine: TimerMachineState;
  hideTime: boolean;
  lastPenalty: Penalty | null;
  precision: 2 | 3;
  runningPrecision: 0 | 1 | 2 | 3;
  timingEnabled: boolean;
  inspectionLimitSec?: number;
  overrideText?: string | null;
  fallbackLastMs?: number;
}

export function LiveTimerDigits({
  machine,
  hideTime,
  lastPenalty,
  precision,
  runningPrecision,
  timingEnabled,
  inspectionLimitSec,
  overrideText,
  fallbackLastMs = 0,
  ...readout
}: LiveTimerDigitsProps) {
  const activePhase = overrideText != null ? 'idle' : machine.phase;
  const nowMs = useLiveTimerNow(activePhase);
  if (overrideText != null) return <TimerReadout {...readout} text={overrideText} />;
  const displayMs = machine.phase === 'running'
    ? Math.max(0, nowMs - (machine.startedAtMs ?? nowMs))
    : machine.lastMs ?? fallbackLastMs;
  const inspectionDisplayMs = machine.phase === 'inspecting'
    ? Math.max(0, nowMs - (machine.inspectionStartedAtMs ?? nowMs))
    : 0;
  const text = formatTimerTimingDisplay({
    displayMs,
    hideTime,
    inspectionDisplayMs,
    inspectionLimitSec: inspectionLimitSec ?? machine.inspectionSec ?? 0,
    trainingObservation: Boolean(machine.trainingStartMode),
    lastPenalty,
    phase: machine.phase,
    precision,
    runningPrecision,
    timingEnabled,
  });
  return <TimerReadout {...readout} text={text} />;
}

export function LiveTimerTargetTime({
  machine,
  targetMs,
  localize,
}: {
  machine: TimerMachineState;
  targetMs: number | null;
  localize(copy: TimerSettingCopy): string;
}) {
  const active = machine.phase === 'running' && targetMs !== null;
  const nowMs = useLiveTimerNow(active ? 'running' : 'idle');
  if (!active || targetMs === null) return null;
  const displayMs = Math.max(0, nowMs - (machine.startedAtMs ?? nowMs));
  return <TimerTargetTime targetMs={targetMs} displayMs={displayMs} localize={localize} />;
}
