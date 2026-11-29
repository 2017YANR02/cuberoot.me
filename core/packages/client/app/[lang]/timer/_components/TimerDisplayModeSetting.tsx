'use client';

import { TimerDisplayModeSetting } from '@cuberoot/timer-ui/timer-readout';
import { tr } from '@/i18n/tr';
import { updateSettings, useSettings } from '../_lib/settings';

export default function WebTimerDisplayModeSetting() {
  return <TimerDisplayModeSetting language={tr({ en: 'en', zh: 'zh' } as const)} settings={useSettings()} onChange={updateSettings} />;
}
