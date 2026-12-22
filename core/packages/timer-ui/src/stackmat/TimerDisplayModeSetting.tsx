'use client';

import {
  effectiveStackmatInput, STACKMAT_GENERATIONS, STACKMAT_G5_SKINS, STACKMAT_G5_SKIN_LABELS,
  type StackmatDisplaySettings, type TimerDisplayMode,
} from '@cuberoot/shared/timer/stackmat-display';
import { CompactSelect } from '../CompactSelect';
import '../compact-select.css';

const COPY = {
  en: {
    digits: 'Digits', display: 'Tournament display', generations: ['StackMat G1', 'StackMat G2', 'StackMat G3', 'StackMat G4', 'StackMat G5'],
    mode: 'Timer display', design: 'Design', input: 'Timing input', normal: 'Normal',
    pad2: 'Use A / F on your keyboard to simulate the pads.', pad4: 'Use A S / D F on your keyboard to simulate the pads.',
  },
  zh: {
    digits: '数字', display: '大显', generations: ['史塔克一代', '史塔克二代', '史塔克三代', '史塔克四代', '史塔克五代'],
    mode: '计时显示', design: '涂装', input: '计时方式', normal: '普通',
    pad2: '可用键盘的 A/F 模拟拍表', pad4: '可用键盘的 A S/ D F 模拟拍表',
  },
} as const;

export function TimerDisplayModeSetting({ language, settings, onChange }: {
  language: keyof typeof COPY;
  settings: StackmatDisplaySettings;
  onChange(patch: Partial<StackmatDisplaySettings>): void;
}) {
  const copy = COPY[language];
  const { timerDisplayMode, stackmatSkin } = settings;
  const stackmatInputMode = effectiveStackmatInput(settings);
  const items: { value: TimerDisplayMode; label: string }[] = [
    { value: 'digits', label: copy.digits },
    { value: 'stackmat', label: copy.display },
    ...STACKMAT_GENERATIONS.map(generation => ({
      value: `stackmat-g${generation}` as const, label: copy.generations[generation - 1],
    })),
  ];
  const skinItems = STACKMAT_G5_SKINS.map(value => ({
    value,
    label: STACKMAT_G5_SKIN_LABELS[value][language],
  }));
  const inputItems: { value: typeof stackmatInputMode; label: string }[] = [
    { value: 'normal', label: copy.normal },
    { value: '2-pad', label: '2-Pad' },
    ...(timerDisplayMode === 'stackmat-g5' ? [{ value: '4-pad' as const, label: '4-Pad' }] : []),
  ];
  return <><div className="settings-row">
    <span className="settings-row-label">{copy.mode}</span>
    <span className="settings-row-control">
      <CompactSelect<TimerDisplayMode>
        className="settings-row-compact-select"
        ariaLabel={copy.mode}
        value={timerDisplayMode}
        label={items.find(item => item.value === timerDisplayMode)?.label ?? items[0].label}
        items={items}
        mobileSheet
        showArrow
        dataNoTimer
        onChange={next => onChange({ timerDisplayMode: next })}
      />
    </span>
  </div>
    {timerDisplayMode === 'stackmat-g5' && (
      <div className="settings-row"><span className="settings-row-label">{copy.design}</span>
        <span className="settings-row-control"><CompactSelect
          className="settings-row-compact-select"
          ariaLabel={copy.design}
          value={stackmatSkin}
          label={skinItems.find(item => item.value === stackmatSkin)?.label ?? skinItems[0].label}
          items={skinItems}
          mobileSheet
          showArrow
          dataNoTimer
          onChange={next => onChange({ stackmatSkin: next })}
        /></span></div>
    )}
    {timerDisplayMode.startsWith('stackmat-g') && <>
      <div className="settings-row"><span className="settings-row-label">{copy.input}</span>
        <span className="settings-row-control"><CompactSelect
          className="settings-row-compact-select"
          ariaLabel={copy.input}
          value={stackmatInputMode}
          label={inputItems.find(item => item.value === stackmatInputMode)?.label ?? inputItems[0].label}
          items={inputItems}
          mobileSheet
          showArrow
          dataNoTimer
          onChange={next => onChange({ stackmatInputMode: next })}
        /></span></div>
      {stackmatInputMode !== 'normal' && <p className="hint">{stackmatInputMode === '4-pad' ? copy.pad4 : copy.pad2}</p>}
    </>}
  </>;
}
