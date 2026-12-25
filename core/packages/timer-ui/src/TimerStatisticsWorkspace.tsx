import './workspace/workspace.css';
import { Button, Select } from '@app-foundation/ui-controls/glisse';
import { FileChartColumn } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { EventId, Solve } from '@cuberoot/shared/timer';
import { timerPracticeIntro, timerPracticeLabels, type TimerStatsSession } from '@cuberoot/shared/timer/practice-stats';
import LiquidGlassChips from './LiquidGlassChips';
import MoreToggle from './MoreToggle';
import { RecordBadge } from './RecordBadge';
import { TimerStatsPanel, type TimerStatsPanelProps } from './TimerStatsPanel';
import { useTimerPracticeChoices } from './training-statistics';
import { TimerWorkspaceLanguage } from './workspace/localization';
import CaseStatsPanel from './workspace/CaseStatsPanel';
import CrossSessionStats from './workspace/CrossSessionStats';
import PracticeStats from './workspace/PracticeStats';
import ScatterChart from './workspace/charts/ScatterChart';
import HistogramChart from './workspace/charts/HistogramChart';
import HourChart from './workspace/charts/HourChart';
import TrendChart from './workspace/charts/TrendChart';
import PracticeHeatmap from './workspace/charts/PracticeHeatmap';

export interface TimerStatisticsWorkspaceProps extends Omit<TimerStatsPanelProps, 'event' | 'solves'> {
  compact?: boolean;
  event: EventId;
  solves: Solve[];
  language: 'en' | 'zh';
  view: 'stats' | 'chart';
  targetMs?: number | null;
  practiceChoices?: ReturnType<typeof useTimerPracticeChoices>;
  sessionData: TimerStatsSession[] | (() => TimerStatsSession[]);
  activeSessionId: string;
  onOpenFull(): void;
}

/** Both hosts inject snapshots and persistence. Only read other sessions on demand. */
export function TimerStatisticsWorkspace({
  compact = false, language, view, targetMs, practiceChoices, sessionData, activeSessionId, onOpenFull, ...stats
}: TimerStatisticsWorkspaceProps) {
  const [scope, setScope] = useState<'current' | 'sessions'>('current');
  const [chart, setChart] = useState('histogram');
  const workspace = useRef<HTMLElement>(null);
  // Results and statistics share a scroller. A long history can otherwise
  // leave a short window scrolled past both training sections on entry.
  useLayoutEffect(() => {
    const pane = workspace.current?.closest('.timer-results-panel-body');
    if (pane) pane.scrollTop = 0;
  }, [view, activeSessionId, stats.event]);
  const defaultChoices = useTimerPracticeChoices(activeSessionId, stats.event, targetMs);
  const empty = compact && view === 'stats' && !stats.solves.length;
  const isZh = language === 'zh';
  const tr = (text: { en: string; zh: string }) => text[language];
  const chartProps = { solves: stats.solves, isZh, width: 300, height: 170 };
  const canCompare = typeof sessionData === 'function' || sessionData.length > 1;
  const comparing = view === 'stats' && scope === 'sessions' && (canCompare || !compact);
  const data = useMemo(() => !comparing ? [] : typeof sessionData === 'function' ? sessionData() : sessionData,
    [comparing, sessionData]);
  const reportLabel = tr({ en: 'Full stats', zh: '完整统计' });
  const copy = timerPracticeLabels(tr);

  return <TimerWorkspaceLanguage.Provider value={language}>
    <section ref={workspace} className={`timer-statistics-workspace${compact ? ' timer-statistics-workspace--compact' : ''}`} data-no-timer>
      <div className="timer-statistics-layout">
        {view === 'stats' && <>
          {compact && <>
            <PracticeStats key={`${activeSessionId}/${stats.event}`} event={stats.event} solves={stats.solves}
              targetMs={targetMs} columns={stats.rollingColumns} choices={practiceChoices ?? defaultChoices} />
            <div className="timer-stats-tools">
              {canCompare ? (
                <LiquidGlassChips ariaLabel={tr({ en: 'Statistics scope', zh: '统计范围' })}
                  items={[
                    { value: 'current', label: copy.session },
                    { value: 'sessions', label: copy.compare },
                  ] as const}
                  value={scope} onChange={setScope} />
              ) : <h3>{copy.session}</h3>}
              <Button type="button" size="sm" title={reportLabel} aria-label={reportLabel}
                onClick={onOpenFull} icon={<FileChartColumn className="timer-stats-report-icon" size={16} aria-hidden />}>
                <span className="timer-stats-report-label">{reportLabel}</span>
              </Button>
            </div>
          </>}
          {empty && !comparing && <div className="timer-statistics-empty practice-reveal">
            <strong>{copy.empty}</strong>
            <p>{timerPracticeIntro(stats.event, tr)}</p>
          </div>}
          {!empty && (!compact || !comparing) && <TimerStatsPanel
            renderPrBadge={compact ? undefined : () => <RecordBadge record="PR" variant="inline" />}
            {...stats} summaryOnly={compact} />}
          {!compact && <CaseStatsPanel event={stats.event} solves={stats.solves} isZh={isZh} />}
          {!compact && <div className="timer-statistics-actions">
            <button type="button" className="timer-statistics-action" onClick={onOpenFull}>{reportLabel}</button>
            <MoreToggle type="button" className="timer-statistics-action" expanded={comparing}
              onClick={() => setScope(comparing ? 'current' : 'sessions')}>{copy.compare}</MoreToggle>
          </div>}
          {comparing && <CrossSessionStats event={stats.event} isZh={isZh} data={data} activeId={activeSessionId} />}
        </>}
        {((compact && !empty && !comparing) || view === 'chart') && <div className="timer-statistics-visualization">
          <Select size="sm" aria-label={tr({ en: 'Chart', zh: '图表' })} value={chart} onValueChange={setChart}
            items={Object.entries({
              histogram: { en: 'Histogram', zh: '分布' }, trend: { en: 'Trend', zh: '趋势' },
              scatter: { en: 'Scatter', zh: '散点' }, hour: { en: 'Hour', zh: '时段' },
              heatmap: { en: 'Heatmap', zh: '日历' },
            }).map(([value, copy]) => ({ value, label: tr(copy) }))} />
          <div className="timer-statistics-chart practice-reveal" key={chart}>
            {chart === 'histogram' && <HistogramChart {...chartProps} />}
            {chart === 'trend' && <TrendChart {...chartProps} />}
            {chart === 'scatter' && <ScatterChart {...chartProps} />}
            {chart === 'hour' && <HourChart {...chartProps} />}
            {chart === 'heatmap' && <PracticeHeatmap solves={stats.solves} isZh={isZh} cellSize={11} />}
          </div>
        </div>}
      </div>
    </section>
  </TimerWorkspaceLanguage.Provider>;
}
