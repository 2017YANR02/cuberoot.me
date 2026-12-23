import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import './timer-practice-controls.css';
import './touch-target.css';

export type TimerPracticeMethod = 'train' | 'recognize' | 'memo';
export function TimerPracticeMethodPicker({ nativeMenu, value, recall, recognize, disabled, language, onChange, open, onOpenChange }: {
  nativeMenu?: import('./native-timer-menu').NativeTimerMenu;
  value: TimerPracticeMethod;
  recall: boolean;
  recognize: boolean;
  disabled?: boolean;
  language: 'en' | 'zh';
  onChange(value: TimerPracticeMethod): void;
  open?: boolean;
  onOpenChange?(open: boolean): void;
}) {
  const labels = language === 'zh' ? { train: '训练', recognize: '识别', memo: '记忆' }
    : { train: 'Training', recognize: 'Recognition', memo: 'Recall' };
  const methods = (['train', 'recognize', 'memo'] as const)
    .filter(id => id === 'train' || (id === 'recognize' ? recognize : recall))
    .map(value => ({ value, label: labels[value] }));
  if (nativeMenu) return <span className="timer-practice-control"><button type="button"
    className="pp-trigger touch-target timer-native-menu-trigger" data-no-timer aria-haspopup="menu" disabled={disabled}
    onClick={async event => {
      const next = await nativeMenu(event.currentTarget, { selected: value,
        groups: [{ label: '', items: methods.map(item => ({ id: item.value, label: item.label })) }] });
      const method = methods.find(item => item.value === next);
      if (method) onChange(method.value);
    }}>{labels[value]}</button></span>;
  return <span className="timer-practice-control">
    <CompactSelect<TimerPracticeMethod> align="center" variant="plain" showArrow={false} dataNoTimer
      disabled={disabled} ariaLabel={language === 'zh' ? '练习方式' : 'Practice method'}
      label={labels[value]} value={value} open={open} onOpenChange={onOpenChange}
      items={methods}
      onChange={onChange} />
  </span>;
}
