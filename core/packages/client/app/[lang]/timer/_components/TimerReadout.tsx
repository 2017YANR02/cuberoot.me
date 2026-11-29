'use client';

import { TimerReadout, type StackmatPadHost } from '@cuberoot/timer-ui/timer-readout';
import { tr } from '@/i18n/tr';
import { useSettings } from '../_lib/settings';

export default function WebTimerReadout({ text, padHost }: { text: string; padHost?: StackmatPadHost }) {
  return <TimerReadout language={tr({ en: 'en', zh: 'zh' } as const)} settings={useSettings()} text={text} padHost={padHost} />;
}
