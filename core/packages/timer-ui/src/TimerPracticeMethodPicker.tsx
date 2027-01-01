import { useContext, useState } from 'react';
import type { TimerPracticeContent } from '@cuberoot/shared/timer';
import { TIMER_SCRAMBLE_SOURCE_COPY as copy } from '@cuberoot/shared/timer/wca-source-config';
import { NativeTimerMenuContext, type NativeTimerMenu } from './native-timer-menu';
import { TimerPuzzlePicker } from './TimerPuzzlePicker';
import './timer-practice-controls.css';
import './touch-target.css';

const methodLabels = {
  zh: { name: '练习方式', train: '训练', recognize: '识别', memo: '记忆' },
  en: { name: 'Practice method', train: 'Training', recognize: 'Recognition', memo: 'Recall' },
};

export type TimerPracticeMethod = 'train' | 'recognize' | 'memo';
export type TimerPracticeSource = 'random' | 'cases' | 'rounds' | 'manual' | 'wca';

interface Props {
  nativeMenu?: NativeTimerMenu;
  value: TimerPracticeMethod;
  content?: TimerPracticeContent;
  source?: TimerPracticeSource;
  recall: boolean;
  recognize: boolean;
  allowPool?: boolean;
  realAvailable?: boolean;
  casesLabel?: string;
  disabled?: boolean;
  language: 'en' | 'zh';
  onChange(value: TimerPracticeMethod, source?: TimerPracticeSource): void;
  open?: boolean;
  onOpenChange?(open: boolean): void;
}

// One catalog for the solo timer, formula workspace and UIKit. A leaf identifies
// both choices so selecting it never navigates through an intermediate method.
function practiceMenu({ content, language, recognize, recall, allowPool = true, realAvailable, casesLabel }: Props) {
  const labels = methodLabels[language];
  const lsll = content?.set === 'lsll';
  const sourceLabels = {
    random: lsll ? { zh: '随机训练', en: 'Random practice' }[language] : copy.randomOption[language],
    cases: casesLabel ?? { zh: '选定情况', en: 'Selected cases' }[language],
    rounds: { zh: '分轮训练', en: 'Rounds' }[language],
    manual: copy.manualOption[language],
    wca: copy.wcaOption[language],
  };
  return (['train', 'recognize', 'memo'] as const)
    .filter(method => method === 'train' || (method === 'recognize' ? recognize : recall))
    .map(method => {
      const sources: TimerPracticeSource[] = [];
      if (method === 'train') {
        if (realAvailable) sources.push('wca');
        if (lsll || content?.timer || content?.randomPairPath || (allowPool && content?.fullPoolPath)) sources.push('random');
      }
      if (method !== 'recognize' && content?.selectPath) {
        sources.push('cases');
        if (lsll) sources.push('rounds');
      }
      if (method === 'train' && content?.timer && !lsll) sources.push('manual');
      const children = sources.map(key => ({ id: method + ':' + key, label: sourceLabels[key], source: key }));
      return { id: method, label: labels[method], children };
    });
}

export function TimerPracticeMethodPicker(props: Props) {
  const { value, language, disabled, onChange, open, onOpenChange, source } = props;
  const hostMenu = useContext(NativeTimerMenuContext);
  const nativeMenu = props.nativeMenu ?? hostMenu;
  const labels = methodLabels[language];
  const [presenting, setPresenting] = useState(false);
  const methods = practiceMenu(props);
  const current = methods.find(item => item.id === value)?.children.find(item => item.source === source);
  const selected = current?.id ?? value;
  const groups = [{ id: 'method', label: '', items: methods }];
  const choose = (id: string) => {
    for (const method of methods) {
      const leaf = method.children.find(item => item.id === id);
      if (leaf) return onChange(method.id, leaf.source);
      if (!method.children.length && method.id === id) return onChange(method.id);
    }
  };
  if (nativeMenu) return <span className="timer-practice-control timer-practice-control--method"><button type="button"
    className="pp-trigger touch-target timer-native-menu-trigger" data-no-timer aria-haspopup="menu" disabled={disabled}
    aria-label={labels.name} aria-description={labels[value]} aria-expanded={presenting}
    onClick={async event => {
      if (presenting) return;
      const anchor = event.currentTarget;
      setPresenting(true);
      onOpenChange?.(true);
      let next: string | undefined;
      try {
        next = await nativeMenu(anchor, { groups, selected });
      } catch {
        return;
      } finally {
        setPresenting(false);
        onOpenChange?.(false);
      }
      if (anchor.isConnected && !anchor.disabled && next) choose(next);
    }}>{labels[value]}</button></span>;
  return <span className="timer-practice-control timer-practice-control--method">
    <TimerPuzzlePicker groups={groups} selectedEvent={selected} puzzleLabel={labels.name}
      triggerLabel={labels[value]} triggerAriaLabel={labels.name}
      showItemIcons={false} showMenuHeadings={false} openSubmenuOnHover dataNoTimer
      disabled={disabled} open={open} onOpenChange={next => onOpenChange?.(next)} onSelect={choose} />
  </span>;
}
