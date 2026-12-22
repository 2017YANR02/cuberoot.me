import {
  TIMER_SCRAMBLE_CLICK_ACTIONS,
  normalizeTimerScrambleClickAction,
  timerSettingFieldContract,
  type TimerScrambleClickAction,
  type TimerSettingCopy,
} from '@cuberoot/shared/timer';
import { useId } from 'react';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';

export interface TimerScrambleClickActionSettingProps {
  allowCopy?: boolean;
  localize: (copy: TimerSettingCopy) => string;
  onChange: (value: TimerScrambleClickAction) => void;
  value: TimerScrambleClickAction;
}

const FIELD = timerSettingFieldContract('settings.appearance.scramble-click-action');

const ACTION_COPY: Record<TimerScrambleClickAction, TimerSettingCopy> = {
  start: { en: 'Start timing', zh: '开始计时' },
  none: { en: 'Nothing', zh: '无操作' },
  next: { en: 'Next scramble', zh: '换下一个' },
  copy: { en: 'Copy to clipboard', zh: '复制到剪贴板' },
};

export function TimerScrambleClickActionSetting({
  allowCopy = true,
  localize,
  onChange,
  value,
}: TimerScrambleClickActionSettingProps) {
  const labelId = useId();
  const current = normalizeTimerScrambleClickAction(value);
  const items = TIMER_SCRAMBLE_CLICK_ACTIONS
    .filter((action) => allowCopy || action !== 'copy')
    .map((action) => ({ value: action, label: localize(ACTION_COPY[action]) }));

  return (
    <div className="settings-row" data-setting-id={FIELD.id}>
      <span className="settings-row-label" id={labelId}>{localize(FIELD.copy)}</span>
      <span aria-labelledby={labelId} className="settings-row-control" role="group">
        <CompactSelect
          ariaLabel={localize(FIELD.copy)}
          className="settings-row-compact-select"
          items={items}
          label={localize(ACTION_COPY[current])}
          mobileSheet
          showArrow
          dataNoTimer
          onChange={(action) => onChange(normalizeTimerScrambleClickAction(action))}
          value={current}
        />
      </span>
    </div>
  );
}
