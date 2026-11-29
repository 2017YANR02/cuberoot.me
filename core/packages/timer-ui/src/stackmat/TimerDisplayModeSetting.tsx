'use client';

import {
  effectiveStackmatInput, STACKMAT_GENERATIONS, STACKMAT_G5_SKINS, STACKMAT_G5_SKIN_LABELS,
  type StackmatDisplaySettings, type TimerDisplayMode,
} from '@cuberoot/shared/timer/stackmat-display';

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
  return <><div className="settings-row">
    <span className="settings-row-label">{copy.mode}</span>
    <span className="settings-row-control">
      <select className="settings-row-control-select" aria-label={copy.mode} value={timerDisplayMode}
        onChange={event => onChange({ timerDisplayMode: event.currentTarget.value as TimerDisplayMode })}>
        {items.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </span>
  </div>
    {timerDisplayMode === 'stackmat-g5' && (
      <div className="settings-row"><span className="settings-row-label">{copy.design}</span>
        <span className="settings-row-control"><select className="settings-row-control-select" aria-label={copy.design}
          value={stackmatSkin} onChange={event => onChange({ stackmatSkin: event.currentTarget.value as typeof stackmatSkin })}>
          {STACKMAT_G5_SKINS.map(value => <option key={value} value={value}>{STACKMAT_G5_SKIN_LABELS[value][language]}</option>)}
        </select></span></div>
    )}
    {timerDisplayMode.startsWith('stackmat-g') && <>
      <div className="settings-row"><span className="settings-row-label">{copy.input}</span>
        <span className="settings-row-control"><select className="settings-row-control-select" aria-label={copy.input}
          value={stackmatInputMode} onChange={event => onChange({ stackmatInputMode: event.currentTarget.value as typeof stackmatInputMode })}>
          <option value="normal">{copy.normal}</option>
          <option value="2-pad">2-Pad</option>
          {timerDisplayMode === 'stackmat-g5' && <option value="4-pad">4-Pad</option>}
        </select></span></div>
      {stackmatInputMode !== 'normal' && <p className="hint">{stackmatInputMode === '4-pad' ? copy.pad4 : copy.pad2}</p>}
    </>}
  </>;
}
