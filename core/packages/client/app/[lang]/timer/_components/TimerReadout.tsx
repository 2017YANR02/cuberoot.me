'use client';

import { useSyncExternalStore } from 'react';
import type { RunningClock } from '../_shared/runningClock';
import { TimerTargetTime } from '@cuberoot/timer-ui';
import { TimerReadout, type StackmatPadHost } from '@cuberoot/timer-ui/timer-readout';
import { tr } from '@/i18n/tr';
import { useSettings } from '../_lib/settings';

export default function WebTimerReadout({ text, padHost }: { text: string; padHost?: StackmatPadHost }) {
  return <TimerReadout language={tr({ en: 'en', zh: 'zh' } as const)} settings={useSettings()} text={text} padHost={padHost} />;
}

export function SoloDigits({ clock, format, padHost }: {
  clock: RunningClock;
  format: () => string;
  padHost?: StackmatPadHost;
}) {
  // Comparing the formatted snapshot also skips ticks at lower precision or with hidden digits.
  const text = useSyncExternalStore(clock.subscribe, format, format);
  return <WebTimerReadout text={text} padHost={padHost} />;
}

export function SoloTarget({ clock, targetMs }: { clock: RunningClock; targetMs: number }) {
  const displayMs = useSyncExternalStore(clock.subscribe, clock.read, clock.read);
  return <TimerTargetTime targetMs={targetMs} displayMs={displayMs} localize={tr} />;
}
