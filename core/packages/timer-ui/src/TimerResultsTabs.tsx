import { X } from 'lucide-react';
import { TIMER_RESULTS_TABS_COPY } from '@cuberoot/shared/timer/history';
import { useNativeSegments } from './useNativeSegments';
import './timer-results-tabs.css';

/** The compact results rail has two views; statistics includes its chart. */
export function TimerResultsTabs({ value, onChange, onClose, language }: {
  value: 'times' | 'stats';
  onChange(value: 'times' | 'stats'): void;
  onClose?(): void;
  language: 'en' | 'zh';
}) {
  const name = language === 'zh' ? '成绩视图' : 'Results view';
  const options = (['times', 'stats'] as const).map(tab => ({ value: tab, label: TIMER_RESULTS_TABS_COPY[tab][language] }));
  const viewport = useNativeSegments(options, value, name);
  return <div className="shell-panel-tabs">
    <div ref={viewport}>
      <div className="shell-panel-modes" role="radiogroup" aria-label={name}>
        {options.map(({ value: tab, label }) => (
          <button key={tab} type="button" role="radio" aria-checked={value === tab}
            tabIndex={value === tab ? 0 : -1} className={value === tab ? 'shell-panel-tab active' : 'shell-panel-tab'}
            onClick={() => onChange(tab)}
            onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              event.stopPropagation();
              const next = event.key === 'Home' ? 'times' : event.key === 'End' ? 'stats' : tab === 'times' ? 'stats' : 'times';
              if (next === tab) return;
              const sibling = event.currentTarget.previousElementSibling ?? event.currentTarget.nextElementSibling;
              if (sibling instanceof HTMLButtonElement) sibling.focus();
              onChange(next);
            }}>{label}</button>
        ))}
      </div>
    </div>
    {onClose && <button type="button" className="shell-panel-close" onClick={onClose}
      aria-label={TIMER_RESULTS_TABS_COPY.close[language]}><X size={16} /></button>}
  </div>;
}
