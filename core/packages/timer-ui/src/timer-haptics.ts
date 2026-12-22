import { createContext, useContext } from 'react';

export type TimerHapticKind = 'selection' | 'impact' | 'warning';
export type TimerHapticTrigger = (kind: TimerHapticKind) => void;

const noopHaptic: TimerHapticTrigger = () => undefined;

export const TimerHapticContext = createContext<TimerHapticTrigger>(noopHaptic);

export function useTimerHaptic(): TimerHapticTrigger {
  return useContext(TimerHapticContext);
}
