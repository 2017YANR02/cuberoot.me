import { isCnEligible, timerSettingFieldContract, type CnMode, type EventId, type TimerSettingCopy } from '@cuberoot/shared/timer';
import { TIMER_COLOR_NEUTRAL_MODE_COPY } from '@cuberoot/shared/timer/settings-contract';
import { CompactSelect } from './CompactSelect';
import { TimerSettingRow } from './TimerTimingSettingsSections';
import './compact-select.css';

export const TIMER_COLOR_NEUTRAL_SETTING_FIELD_IDS = ['settings.scramble.color-neutral'] as const;
const OPTIONS = Object.entries(TIMER_COLOR_NEUTRAL_MODE_COPY) as [CnMode, TimerSettingCopy][];

export function TimerColorNeutralSetting({ event, value, onChange, localize }: {
  event: EventId; value: CnMode; onChange(value: CnMode): void; localize(copy: TimerSettingCopy): string;
}) {
  if (!isCnEligible(event)) return null;
  const field = timerSettingFieldContract(TIMER_COLOR_NEUTRAL_SETTING_FIELD_IDS[0]);
  const items = OPTIONS.map(([mode, copy]) => ({ value: mode, label: localize(copy) }));
  const current = items.find(item => item.value === value) ?? items[0];
  return <TimerSettingRow field={field} label={localize(field.copy)}>
    <CompactSelect
      className="settings-row-compact-select"
      ariaLabel={localize(field.copy)}
      value={value}
      label={current.label}
      items={items}
      mobileSheet
      showArrow
      dataNoTimer
      onChange={onChange}
    />
  </TimerSettingRow>;
}
