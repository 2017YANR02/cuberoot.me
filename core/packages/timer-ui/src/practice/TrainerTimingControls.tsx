'use client';

import BoolToggle from './BoolToggle';
import { tr } from './messages';
import { practiceStorage } from './services';
import { TimerState, trainerScreenSize, useTrainerStore } from './trainer-store';

const manualTimingKey = 'trainer:manual-timing';

export function readManualTiming() {
  try { return practiceStorage.getItem(manualTimingKey) !== 'off'; }
  catch { return true; }
}

/** 计时和三条共用一个入口。设备接管或分屏时保留开关，按实际可用性禁用。 */
export function TrainerTimingControls({ hardwareConnected, splitActive, onManualTimingChange }: {
  hardwareConnected: boolean;
  splitActive: boolean;
  onManualTimingChange(value: boolean): void;
}) {
  const timing = useTrainerStore(s => s.timing);
  const screenSize = useTrainerStore(trainerScreenSize);
  const setMultiScramble = useTrainerStore(s => s.setMultiScramble);
  const running = useTrainerStore(s => s.timerState !== TimerState.NOT_RUNNING);
  const locked = running || (hardwareConnected && !splitActive);
  function saveTiming(value: boolean) {
    practiceStorage.setItem(manualTimingKey, value ? 'on' : 'off');
    onManualTimingChange(value);
  }
  return <>
    <BoolToggle value={timing} onChange={saveTiming} disabled={locked || splitActive}
      label={tr({ zh: '计时', en: 'Timing' })} />
    <BoolToggle value={screenSize === 3} disabled={locked}
      onChange={value => {
        if (value) saveTiming(false);
        setMultiScramble(value);
      }}
      label={tr({ zh: '三条', en: 'Three at once' })} />
  </>;
}
