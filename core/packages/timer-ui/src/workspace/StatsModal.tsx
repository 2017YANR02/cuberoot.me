'use client';
import LiquidGlassChips from '../LiquidGlassChips';
import { browserClipboardTransport, useClipboardFeedback } from '../browser-clipboard';
import MoreToggle from '../MoreToggle';
import { TimerRoomDialog } from '../TimerRoomDialog';

import { useId, useMemo, useState, type CSSProperties } from 'react';
import { BarChart3, CalendarDays, Layers, LayoutDashboard } from 'lucide-react';
import type { EventId, Solve } from '@cuberoot/shared/timer';
import { effectiveMs } from '@cuberoot/shared/timer';
import { eventInfo } from '@cuberoot/shared/timer';
import {
  dayKeyOf,
  summarize,
  timerTracksTrainerCase,
  pbSingleIndex,
  subXBreakdown,
  mbldPoints,
  eventDefaultFormat,
  sdOfLastN,
  sdOfBestAoN,
  formatEventMs,
  formatSolveResult,
} from '@cuberoot/shared/timer';
import {
  timerStatsPeriodPairs,
  filterSolvesByStatsDateRange,
  longestSolveDayStreak,
  type BucketStats,
  type TimerStatsDateRange,
} from '@cuberoot/shared/timer';
import ScatterChart from './charts/ScatterChart';
import HistogramChart from './charts/HistogramChart';
import HourChart from './charts/HourChart';
import RecordsOverlay from './RecordsOverlay';
import CaseStatsPanel from './CaseStatsPanel';
import CfopCaseStatsPanel from './CfopCaseStatsPanel';
import DailyStatsPanel from './DailyStatsPanel';
import { useWorkspaceText } from './localization';
import { TimerStatsPanel } from '../TimerStatsPanel';
import { multiBlindPointsLabel, rankedMultiBlindLabel, timerStatsPanelLabels } from './stats-labels';

interface Props {
  event: EventId;
  solves: Solve[];
  isZh: boolean;
  onClose: () => void;
  onCopyText?: (text: string) => Promise<void>;
}

type StatsTab = 'overview' | 'daily' | 'charts' | 'cases';

export default function StatsModal({ event, solves: rawSolves, isZh, onClose, onCopyText }: Props) {
  const tr = useWorkspaceText();
  const [range, setRange] = useState<TimerStatsDateRange>('all');
  const [tab, setTab] = useState<StatsTab>('overview');
  const [metricsExpanded, setMetricsExpanded] = useState(false);
  const metricsId = useId();

  // The range control only belongs to Overview. Keep its choice when navigating back.
  const activeRange = tab === 'overview' ? range : 'all';
  const solves = useMemo(
    () => activeRange === 'all' ? rawSolves : filterSolvesByStatsDateRange(rawSolves, activeRange),
    [rawSolves, activeRange],
  );

  const evInfo = eventInfo(event);
  const evName = evInfo ? ((tr({zh: evInfo.nameZh, en: evInfo.nameEn}))) : event;
  const multi = event === '333mbld';

  const summary = useMemo(() => summarize(solves, event), [solves, event]);
  /** Event-aware value formatter — FMC values are move counts, not times. */
  const f = (ms: number | null) => formatEventMs(event, ms);
  const pbIdx = useMemo(() => pbSingleIndex(solves, event), [solves, event]);
  const pbDate = pbIdx >= 0 ? dayKeyOf(solves[pbIdx].ts) : null;
  // Whole-solve render so a DNS-flavoured row can't come out as a time.
  const pbStr = pbIdx >= 0 ? formatSolveResult(solves[pbIdx]) : '—';
  const subX = useMemo(() => subXBreakdown(solves, event), [solves, event]);
  const streak = useMemo(() => longestSolveDayStreak(solves), [solves]);
  const best = event === '333mbld' && pbIdx >= 0 ? tr(rankedMultiBlindLabel(solves[pbIdx])) : summary.best;

  // Time-period buckets — current and previous period, computed once per render.
  const periods = useMemo(() => timerStatsPeriodPairs(rawSolves, new Date(), event), [rawSolves, event]);

  // Selecting a tab, expanding metrics or copying should never rescan best windows.
  const language = isZh ? 'zh' : 'en';
  const lines = useMemo(() => {
    const label = (copy: {zh: string; en: string}) => copy[language];
    const rows: Array<[string, string]> = [
      [label({ zh: '项目', en: 'Event' }), evName],
      [label({ zh: '次数', en: 'Count' }), String(summary.count)],
    ];
    if (summary.count) rows.push([label({ zh: '最佳单次', en: 'Best single' }), best]);
    if (pbDate) rows.push([label({ zh: 'PB 日期', en: 'PB date' }), pbDate]);
    if (!multi) {
      rows.push([label({ zh: '平均', en: 'Mean' }), summary.mean], ['σ', summary.sd]);
      const suffix = (ms: number | null) => ms === null || !Number.isFinite(ms)
        ? '' : ` (σ ${formatEventMs(event, Math.round(ms))})`;
      const fmt = eventDefaultFormat(event);
      if (fmt.kind === 'mo3' || event === '333fm') {
        rows.push(['mo3', summary.mo3 + suffix(sdOfLastN(solves, 3))]);
        rows.push([label({ zh: '最佳 mo3', en: 'Best mo3' }), summary.bestMo3]);
      }
      if (fmt.kind === 'bo3') {
        rows.push(['bo3', summary.bo3]);
        rows.push([label({ zh: '最佳 bo3', en: 'Best bo3' }), summary.bestBo3]);
      }
      const windows = [5, 12, 50, 100, 1000] as const;
      for (const n of windows) rows.push([`ao${n}`, summary[`ao${n}`] + suffix(sdOfLastN(solves, n))]);
      for (const n of windows) rows.push([
        label({ zh: `最佳 ao${n}`, en: `Best ao${n}` }), summary[`bestAo${n}`] + suffix(sdOfBestAoN(solves, n)),
      ]);
    }
    if (streak > 0) rows.push([label({ zh: '最长连续天数', en: 'Longest streak' }),
      `${streak} ${label({ zh: '天', en: 'days' })}`]);
    return rows;
  }, [solves, event, multi, summary, best, pbDate, streak, evName, language]);

  // Format helper for a single row of period stats (used by JSX + copy text).
  const fmtBest = (b: BucketStats) => b.bestMbld ? tr(rankedMultiBlindLabel(b.bestMbld)) : f(b.best);
  const bestLabel = tr({ zh: '最佳', en: 'best' });
  const fmtBucketRow = (b: BucketStats): string => {
    const base = `n=${b.count}  ${bestLabel}=${fmtBest(b)}`;
    return multi ? base : `${base}  ao5=${f(b.ao5)}  ao12=${f(b.ao12)}  ${tr({ zh: '平均', en: 'mean' })}=${f(b.mean)}`;
  };

  // Period rows in the order shown in the UI.
  const periodLabels = {
    today: [tr({ zh: '今日', en: 'Today' }), tr({ zh: '昨日', en: 'yesterday' })],
    week: [tr({ zh: '本周', en: 'Week' }), tr({ zh: '上周', en: 'last week' })],
    month: [tr({ zh: '本月', en: 'Month' }), tr({ zh: '上月', en: 'last month' })],
    year: [tr({ zh: '今年', en: 'Year' }), tr({ zh: '去年', en: 'last year' })],
  };
  const periodRows = periods.map(({ key, current, previous }) => ({
    key, label: periodLabels[key][0], vsLabel: periodLabels[key][1], cur: current, prev: previous,
  }));

  const distributionTitle = multi ? tr({ zh: '积分达标占比', en: 'Score thresholds' })
    : tr({ zh: 'sub-X 分布', en: 'Sub-X breakdown' });
  const textVersion = useMemo(() => {
    const header = `${evName} — ${tr({ zh: '统计', en: 'Stats'
    })} (n=${summary.count})`;
    const body = lines.map(([k, v]) => `${k}: ${v}`).join('\n');
    const subxBody = subX.length
      ? '\n\n' + distributionTitle + '\n' +
          subX.map(s => `  ${s.label}: ${s.pct.toFixed(1)}%`).join('\n')
      : '';
    const periodsBody = '\n\n' + tr({ zh: '时间段：', en: 'Time periods:'
        }) + '\n' +
      periodRows.map(r => `  ${r.label}: ${fmtBucketRow(r.cur)}`).join('\n');
    return header + '\n' + body + subxBody + periodsBody;
    // periodRows uses the raw session, independent of the overview filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evName, isZh, event, summary, subX, lines, periods, distributionTitle]);

  const { copy, feedback } = useClipboardFeedback(textVersion, onCopyText ?? browserClipboardTransport);
  const copied = feedback?.copied;
  const onCopy = () => copy(textVersion);

  // Arrows show direction. Color accounts for opposite time and score scales.
  // Returns null when either side lacks the metric (no comparison possible).
  const renderDelta = (cur: number | null, prev: number | null, points = false) => {
    if (cur === null || prev === null) return null;
    if (!Number.isFinite(cur) || !Number.isFinite(prev)) return null;
    if (cur === prev) {
      return <span style={{ color: 'var(--muted-foreground)', marginLeft: 4 }}>=</span>;
    }
    const better = points ? cur > prev : cur < prev;
    const diff = Math.abs(cur - prev);
    return (
      <span style={{ color: better ? 'var(--signal-success)' : 'var(--destructive)', marginLeft: 4 }}>
        {cur < prev ? '▼' : '▲'} {points ? tr(multiBlindPointsLabel(diff)) : f(diff)}
      </span>
    );
  };

  const cellStyle: CSSProperties = { padding: '4px 8px', textAlign: 'left', whiteSpace: 'nowrap' };
  const numCellStyle: CSSProperties = { ...cellStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' };

  return (
    <TimerRoomDialog className="timer-modal stats-modal" language={isZh ? 'zh' : 'en'} onClose={onClose} title={tr({en:'Full stats',zh:'完整统计'}) + ' — ' + evName}>
        <div className={`stats-modal-body stats-tab-${tab}`}>

        <LiquidGlassChips ariaLabel={tr({ zh: '统计视图', en: 'Statistics view' })}
          items={[
            { value: 'overview', label: <><LayoutDashboard size={14} />{tr({ zh: '概览', en: 'Overview' })}</> },
            { value: 'daily', label: <><CalendarDays size={14} />{tr({ zh: '按天', en: 'By day' })}</> },
            { value: 'charts', label: <><BarChart3 size={14} />{tr({ zh: '图表', en: 'Charts' })}</> },
            { value: 'cases', label: <><Layers size={14} />{tr({ zh: '情况', en: 'Cases' })}</> },
          ] as const} value={tab} onChange={setTab} />

        {tab === 'overview' && <>
        <div className="modal-section" data-tab="overview">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {(['all', '7d', '30d', '90d', '365d'] as const).map(r => {
              const labelZh: Record<TimerStatsDateRange, string> = {
                all: '全部', '7d': '近7天', '30d': '近30天', '90d': '近90天', '365d': '近一年',
              };
              const labelEn: Record<TimerStatsDateRange, string> = {
                all: 'All', '7d': '7d', '30d': '30d', '90d': '90d', '365d': '365d',
              };
              const active = range === r;
              return (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`stats-range-button${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                >
                  {tr({zh: labelZh[r], en: labelEn[r]})}
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-section" data-tab="overview">
          <TimerStatsPanel summaryOnly event={event} solves={solves}
            labels={timerStatsPanelLabels(isZh ? 'zh' : 'en')}
            rollingColumns={[]} onRollingColumnsChange={() => {}} />
          <MoreToggle type="button" className="modal-action-btn" expanded={metricsExpanded}
            aria-controls={metricsId} onClick={() => setMetricsExpanded(value => !value)}>
            {metricsExpanded ? tr({zh:'收起指标',en:'Fewer metrics'}) : tr({zh:'更多指标',en:'More metrics'})}
          </MoreToggle>
          {metricsExpanded && <div id={metricsId} className="stats-modal-grid">
            {lines.map(([k, v]) => (
              <div className="stats-modal-row" key={k}>
                <span className="stats-modal-lbl">{k}</span>
                <span className="stats-modal-val">{v}</span>
              </div>
            ))}
          </div>}
        </div>

        {pbIdx >= 0 && (
          <div className="modal-section" data-tab="overview">
            <h3 className="settings-h3">{tr({ zh: 'PB 单次', en: 'PB single'
            })}</h3>
            <div className="stats-modal-pb">
              <div>{pbStr}</div>
              <div className="scramble-text">{solves[pbIdx].scramble}</div>
            </div>
          </div>
        )}

        <div data-tab="overview">
          <RecordsOverlay
            event={event}
            solves={solves}
            isZh={isZh}
          />
        </div>

        </>}
        {tab === 'daily' && <>
        <div className="modal-section" data-tab="daily" data-table-scroll>
          <h3 className="settings-h3">{tr({ zh: '时间段', en: 'Time periods'
        })}</h3>
          <table className="stats-period-table" style={{ borderCollapse: 'collapse', fontSize: '0.9em', width: '100%' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', opacity: 0.75 }}>
                <th style={cellStyle}>{tr({ zh: '段', en: 'Period' })}</th>
                <th style={numCellStyle}>{tr({zh:'次数',en:'Count'})}</th>
                <th style={numCellStyle}>{tr({zh:'最佳',en:'Best'})}</th>
                {!multi && <>
                <th style={numCellStyle}>ao5</th>
                <th style={numCellStyle}>ao12</th>
                <th style={numCellStyle}>{tr({zh:'平均',en:'Mean'})}</th>
                </>}
                <th style={cellStyle}>{tr({ zh: '对比', en: 'vs prev'
                })}</th>
              </tr>
            </thead>
            <tbody>
              {periodRows.map(r => (
                <tr key={r.key}>
                  <td style={cellStyle}>{r.label}</td>
                  <td style={numCellStyle}>{r.cur.count}</td>
                  <td style={numCellStyle}>{fmtBest(r.cur)}</td>
                  {!multi && <>
                  <td style={numCellStyle}>{f(r.cur.ao5)}</td>
                  <td style={numCellStyle}>{f(r.cur.ao12)}</td>
                  <td style={numCellStyle}>{f(r.cur.mean)}</td>
                  </>}
                  <td style={{ ...cellStyle, fontSize: '0.85em' }}>
                    <span style={{ opacity: 0.6, marginRight: 4 }}>{tr({ zh: `对比${r.vsLabel}：`, en: `vs ${r.vsLabel}:` })}</span>
                    <span style={{ marginRight: 8 }}>
                      <span style={{ opacity: 0.7 }}>{bestLabel}</span>
                      {r.cur.bestMbld && r.prev.bestMbld
                        ? renderDelta(mbldPoints(r.cur.bestMbld), mbldPoints(r.prev.bestMbld), true)
                        : !multi && renderDelta(r.cur.best, r.prev.best)}
                    </span>
                    {!multi && <span>
                      <span style={{ opacity: 0.7 }}>ao5</span>
                      {renderDelta(r.cur.ao5, r.prev.ao5)}
                    </span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 按天。上面「时间段」那张回答「最近怎么样」(今日/本周/本月/今年,只有时间);
            这张回答「那一天怎么样」,能往回翻,并且带上智能魔方才有的步数/TPS/流畅。 */}
        <div className="modal-section" data-tab="daily">
          <h3 className="settings-h3">{tr({ zh: '按天', en: 'By day' })}</h3>
          <DailyStatsPanel solves={rawSolves} event={event} />
        </div>

        </>}
        {tab === 'cases' && event === '333' && (
          <div className="modal-section" data-tab="cases">
            <CfopCaseStatsPanel event={event} solves={solves} isZh={isZh} />
          </div>
        )}

        {tab === 'charts' && <>
        <div className="modal-section" data-tab="charts">
          <h3 className="settings-h3">{tr({ zh: '图表', en: 'Charts'
        })}</h3>
          <div className="stats-charts">
            <div className="stats-chart-card">
              <p className="stats-chart-title">
                {(tr({zh: `单次散点（最近 ${Math.min(solves.length, 200)} 次）`, en: `Per-solve scatter (last ${Math.min(solves.length, 200)})`}))}
              </p>
              <ScatterChart
                solves={solves}
                isZh={isZh}
                windowSize={200}
                width={520}
                height={180}
              />
            </div>
            <div className="stats-chart-card">
              <p className="stats-chart-title">
                {tr({ zh: '成绩分布', en: 'Result distribution'
                })}
              </p>
              <HistogramChart
                solves={solves}
                isZh={isZh}
                width={520}
                height={160}
                bucketCount={20}
              />
            </div>
          </div>
        </div>

        {solves.filter(s => Number.isFinite(effectiveMs(s))).length >= 10 && (
          <div className="modal-section" data-tab="charts">
            <h3 className="settings-h3">
              {tr({ zh: '什么时候手感最好？', en: 'When do you perform best?'
            })}
            </h3>
            <div className="stats-charts">
              <div className="stats-chart-card">
                <HourChart
                  solves={solves}
                  isZh={isZh}
                  width={520}
                  height={160}
                />
              </div>
            </div>
          </div>
        )}

        </>}
        {tab === 'cases' && timerTracksTrainerCase(event) && (
          <div className="modal-section" data-tab="cases">
            <CaseStatsPanel event={event} solves={solves} isZh={isZh} />
          </div>
        )}
        {tab === 'cases' && event !== '333' && !timerTracksTrainerCase(event) && subX.length === 0 && (
          <div className="modal-section case-stats-empty" data-tab="cases">
            {tr({ zh: '至少需要 5 次分布在不同区间的有效成绩。', en: 'The breakdown needs at least 5 valid solves across different ranges.' })}
          </div>
        )}

        {tab === 'cases' && subX.length > 0 && (
          <div className="modal-section" data-tab="cases">
            <h3 className="settings-h3">{distributionTitle}</h3>
            <div className="subx-list">
              {subX.map(s => (
                <div className="subx-row" key={s.threshold}>
                  <span className="subx-lbl">{s.label}</span>
                  <div className="subx-bar"><div className="subx-fill" style={{ width: `${s.pct}%` }} /></div>
                  <span className="subx-pct">{s.pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        </div>

        <div className="modal-actions">
          <button onClick={onCopy} className="primary modal-action-btn">
            {copied ? tr({ zh: '已复制', en: 'Copied'
                                  }) : tr({ zh: '复制文本', en: 'Copy text'
                                      })}
          </button>
          <button className="modal-action-btn" onClick={onClose}>{tr({ zh: '关闭', en: 'Close'
        })}</button>
        </div>
    </TimerRoomDialog>
  );
}
