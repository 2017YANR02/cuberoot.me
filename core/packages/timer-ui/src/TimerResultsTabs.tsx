import LiquidGlassChips from './LiquidGlassChips';
import { X } from 'lucide-react';
import { TIMER_RESULTS_TABS_COPY } from '@cuberoot/shared/timer/history';
import './timer-results-tabs.css';

/** The compact results rail has two views; statistics includes its chart. */
export function TimerResultsTabs({ value, onChange, onClose, language }: {
  value: 'times' | 'stats';
  onChange(value: 'times' | 'stats'): void;
  onClose?(): void;
  language: 'en' | 'zh';
}) {
  return <div className="shell-panel-tabs">
    <LiquidGlassChips items={['times', 'stats'] as const} value={value} onChange={onChange}
      ariaLabel={language === 'zh' ? '成绩视图' : 'Results view'}
      getLabel={tab => TIMER_RESULTS_TABS_COPY[tab][language]} />
    {onClose && <button type="button" className="shell-panel-close" onClick={onClose}
      aria-label={TIMER_RESULTS_TABS_COPY.close[language]}><X size={16} /></button>}
  </div>;
}
