import { X } from 'lucide-react';
import { Component, createContext, createRef, useMemo, type ReactNode } from 'react';
import { TIMER_RESULTS_TABS_COPY } from '@cuberoot/shared/timer/history';
import { useTimerHaptic } from './timer-haptics';
import { useNativeSegments } from './useNativeSegments';
import './timer-results-tabs.css';

type ResultsView = 'times' | 'stats';

/** One bookmark per list. Statistics owns its own scroll reset on mount. */
type Bookmark = { top: number; row?: { id: string; offset: number } };
const positionFor = (...key: string[]) => ({ key: JSON.stringify(key), bookmark: createRef<Bookmark>() });
type HistoryPosition = ReturnType<typeof positionFor>;
export const HistoryPositionContext = createContext<HistoryPosition | null | undefined>(undefined);

// React calls getSnapshotBeforeUpdate before *any* DOM changes. In a layout
// effect cleanup the incoming chart may already have moved the outgoing rows.
class ResultsViewport extends Component<{ position: HistoryPosition | null; children: ReactNode }> {
  private body = createRef<HTMLDivElement>();

  private rows() {
    return Array.from(this.body.current!.querySelectorAll<HTMLElement>('[data-solve-id]'));
  }

  getSnapshotBeforeUpdate(previous: Readonly<typeof this.props>) {
    if (previous.position === this.props.position) return false;
    const panel = this.body.current!;
    if (previous.position && panel.clientHeight) {
      const top = panel.getBoundingClientRect().top;
      const edge = panel.querySelector('.timer-history-columns-head')?.getBoundingClientRect().bottom ?? top;
      const row = panel.scrollTop > 0 && this.rows().find(item => item.getBoundingClientRect().bottom > edge);
      previous.position.bookmark.current = {
        top: panel.scrollTop,
        row: row && row.dataset.solveId ? { id: row.dataset.solveId, offset: row.getBoundingClientRect().top - top } : undefined,
      };
    }
    return true;
  }

  componentDidUpdate(_props: unknown, _state: unknown, changed: boolean) {
    if (!changed) return;
    const panel = this.body.current!;
    const saved = this.props.position?.bookmark.current;
    const anchor = saved?.row;
    const target = anchor && this.rows().find(item => item.dataset.solveId === anchor.id);
    panel.scrollTop = target && anchor
      ? panel.scrollTop + target.getBoundingClientRect().top - panel.getBoundingClientRect().top - anchor.offset
      : saved?.top ?? 0;
  }

  render() {
    return <div ref={this.body} className="shell-panel-body timer-workspace-panel-body timer-results-panel-body">
      <HistoryPositionContext.Provider value={this.props.position}>{this.props.children}</HistoryPositionContext.Provider>
    </div>;
  }
}

/** Keep search in reach and restore the unfiltered position when it closes.
 * Switching sessions/events starts at the newest result again. */
export function TimerResultsBody({ value, context, query, toolbar, children }: {
  value: ResultsView; context: string; query: string; toolbar: ReactNode; children: ReactNode;
}) {
  const history = useMemo(() => positionFor(context), [context]);
  const matches = useMemo(() => positionFor(context, query), [context, query]);
  const position = value === 'times' ? (query.trim() ? matches : history) : null;
  return <>
    {value === 'times' && <div className="timer-results-toolbar">{toolbar}</div>}
    <ResultsViewport position={position}>{children}</ResultsViewport>
  </>;
}

/** The compact results rail has two views; statistics includes its chart. */
export function TimerResultsTabs({ value, onChange, onClose, language }: {
  value: ResultsView;
  onChange(value: ResultsView): void;
  onClose?(): void;
  language: 'en' | 'zh';
}) {
  const name = language === 'zh' ? '成绩视图' : 'Results view';
  const haptic = useTimerHaptic();
  const options = (['times', 'stats'] as const).map(tab => ({ value: tab, label: TIMER_RESULTS_TABS_COPY[tab][language] }));
  const viewport = useNativeSegments(options, value, name);
  return <div className="shell-panel-tabs">
    <div ref={viewport}>
      <div className="shell-panel-modes" role="radiogroup" aria-label={name}>
        {options.map(({ value: tab, label }) => (
          <button key={tab} type="button" role="radio" aria-checked={value === tab}
            tabIndex={value === tab ? 0 : -1} className={value === tab ? 'shell-panel-tab active' : 'shell-panel-tab'}
            onClick={() => {
              if (tab !== value) haptic('selection');
              onChange(tab);
            }}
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
