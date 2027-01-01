'use client';

// Self-contained sub-view components for the WCA stat renderer.
// Extracted verbatim from WcaStatView.tsx — each takes explicit props, no shared
// closure state with the orchestrator. Composition among them (PanelsView →
// Aox/SectionsView, MetricPanelsView → SourcePanelsView → PanelsView) is internal.
// Guard-forced adaptation vs the original inline code: the four
// `isZh ? '<literal>' : '<literal>'` text ternaries use tr({zh,en}).
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadMoreSentinel } from '@/components/LoadMoreSentinel';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BarChart3, Play, Pause } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { ListSelect } from '@/components/ListSelect';
import WcaEventSelector from '@/components/WcaEventSelector';
import { CONTINENT_NAMES, CONTINENT_RECORD_ABBR } from '@/lib/continent';
import { RECORD_BADGE_CONTINENT } from '@/components/ContinentIcon';
import { RegionPicker } from '@/components/RegionPicker/RegionPicker';
import { CompactSelect } from '@/components/CompactSelect';
import { DailyActivityChart } from '@/components/DailyActivityChart';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { parseHumanResult } from '@/lib/result-watch-api';
import { countryToIso2, extractWcaId, extractCompId } from '@/lib/country-flags';
import { Flag } from '@/components/Flag';
import { EVENT_NAME_TO_ID } from '@/lib/event-constants';
import dynamic from 'next/dynamic';
import type { DistDataset } from '@/components/wca-stats/DistributionChart';
import { mixedMetricHistory } from '@/lib/wca-metric-history';
import { tr } from '@/i18n/tr';
import type { StatHeader, StatSection, StatPanel, SourcePanel, MetricPanel, MetricGroup, RecordScope } from './WcaStatView.types';
import {
  renderCell, rowPersonCountry, shouldHideCountryCol, parseTimeValue, extractSolvesCell,
  extractTextFromMdLink, dedupRows, eventIdFromSectionTitle,
  selectRecordSection,
} from './WcaStatView.cells';

const DistributionChart = dynamic(() => import('./DistributionChart'));
const WrHistoryChart = dynamic(() => import('./WrHistoryChart'));

export function AnnualParticipationView({ header, sections, event, metric, onChange, isZh }: {
  header: StatHeader[]; sections: StatSection[]; event: string; metric: string;
  onChange: (event: string, metric: string) => void; isZh: boolean;
}) {
  const availableEvents = new Set(sections.flatMap(section => EVENT_NAME_TO_ID[section.title] ? [EVENT_NAME_TO_ID[section.title]] : []));
  const selectedEvent = availableEvents.has(event) ? event : '';
  const section = sections.find(section => selectedEvent
    ? EVENT_NAME_TO_ID[section.title] === selectedEvent : section.title === 'All events');
  const options = header.slice(1).map(column => ({ value: column.key, label: tr({ en: column.label, zh: column.labelZh }) }));
  const selectedMetric = options.some(option => option.value === metric) ? metric : header[1].key;
  const column = header.findIndex(column => column.key === selectedMetric);
  const label = options.find(option => option.value === selectedMetric)!.label;
  const points = useMemo(() => (section?.rows ?? []).map(row => ({
    date: String(row[0]), values: { count: Number(row[column]) },
  })), [section, column]);
  return <>
    <div className="wca-stats-tab-bar">
      <WcaEventSelector availableEvents={availableEvents} selectedEvent={selectedEvent}
        onSelect={value => onChange(value, selectedMetric)} isZh={isZh} allowAll />
      <ListSelect items={options} value={selectedMetric} onChange={value => onChange(selectedEvent, value)}
        allLabel={label} clearable={false} />
    </div>
    <DailyActivityChart data={points} series={[{ key: 'count', label, tone: 'info' }]}
      ariaLabel={label} emptyLabel={tr({ zh: '暂无数据', en: 'No data yet' })}
      dateLabel="year" showTotals={false} />
    <p className="wca-stats-note">{tr({
      zh: `历年合计：成功还原 ${(section?.rows ?? []).reduce((sum, row) => sum + Number(row[2]), 0).toLocaleString()} 盘；尝试 ${(section?.rows ?? []).reduce((sum, row) => sum + Number(row[3]), 0).toLocaleString()} 盘。`,
      en: `All years: ${(section?.rows ?? []).reduce((sum, row) => sum + Number(row[2]), 0).toLocaleString()} successful solves; ${(section?.rows ?? []).reduce((sum, row) => sum + Number(row[3]), 0).toLocaleString()} attempts.`,
    })}</p>
    <StatsTable header={header} rows={section?.rows ?? []} searchTerm="" isZh={isZh} />
  </>;
}

export function RecordSectionsView({ header, sections, query, onChange, isZh }: {
  header: StatHeader[];
  sections: StatSection[];
  query: Partial<Record<keyof RecordScope, string | null>>;
  onChange: (scope: RecordScope) => void;
  isZh: boolean;
}) {
  const { section, options } = selectRecordSection(sections, query);
  const scope = section?.recordScope;
  if (!scope) return <p className="wca-stats-empty-title">{tr({ zh: '暂无数据', en: 'No data yet' })}</p>;
  // Existing world/continent URLs remain stable; national scopes use lowercase ISO2.
  const regionValues = new Map([
    ['World', 'world'],
    ...Object.entries(CONTINENT_NAMES).map(([code, name]) => [
      name.en, RECORD_BADGE_CONTINENT[CONTINENT_RECORD_ABBR[code as keyof typeof CONTINENT_NAMES]],
    ] as [string, string]),
  ]);
  const countries = options.region.filter(region => /^[a-z]{2}$/.test(region));
  const change = (key: keyof RecordScope, value: string) => {
    const next = selectRecordSection(sections, { ...scope, [key]: value }).section?.recordScope;
    if (next) onChange(next);
  };
  const label = (key: keyof RecordScope, value: string) => {
    if (key === 'region') {
      const continent = Object.values(CONTINENT_NAMES).find(name => name.en === value);
      return continent ? tr(continent) : tr({ zh: '全球', en: 'Worldwide' });
    }
    const labels: Record<string, { zh: string; en: string }> = {
      WR: { zh: '世界纪录', en: 'World records' },
      CR: { zh: '洲际纪录', en: 'Continental records' },
      NR: { zh: '国家纪录', en: 'National records' },
      all: { zh: '单次与平均', en: 'Single and average' },
      single: { zh: '单次', en: 'Single' },
      average: { zh: '平均', en: 'Average' },
    };
    return labels[value] ? tr(labels[value]) : value;
  };
  return <>
    <div className="wca-stats-tab-bar">
      {options.event.some(Boolean) && <WcaEventSelector
        availableEvents={new Set(options.event.filter(Boolean))}
        selectedEvent={scope.event}
        onSelect={value => change('event', value)}
        isZh={isZh}
        allowAll
      />}
      {countries.length > 0 && <RegionPicker
        className="wca-record-region"
        isZh={isZh}
        value={regionValues.get(scope.region) ?? scope.region}
        onChange={value => change('region', [...regionValues].find(([, slug]) => slug === value)?.[0] ?? value)}
        restrictTo={countries}
        allLabel={tr({ zh: '全球', en: 'Worldwide' })}
        searchPlaceholder={tr({ zh: '搜索国家...', en: 'Search country...' })}
      />}
      {(['region', 'level', 'type'] as const).filter(key => options[key].length > 1 && (key !== 'region' || countries.length === 0)).map(key => <ListSelect
        key={key}
        items={options[key].map(value => ({ value, label: label(key, value) }))}
        value={scope[key]}
        onChange={value => change(key, value)}
        allLabel={label(key, scope[key])}
        clearable={false}
      />)}
    </div>
    <StatsTable sectionTitle={section.title} header={header} rows={section.rows} searchTerm="" isZh={isZh} />
  </>;
}

// 超过 PAGE_SIZE 行只先渲染前 N 行 + “显示更多/全部”按钮，避免大表（最多 5202 行）
// 一次性渲染全部 cell（markdown + flag + 本地化）卡死主线程。小分区不受影响。
const INITIAL_ROWS = 24;
const PAGE_SIZE = 300;

// Only ordinary single/average columns identify a solve. Derived metrics (AoN, ratios,
// improvements, etc.) can also look like times and must never inherit these links.
function scoreCell(header: StatHeader[], row: unknown[], column: string, cell: unknown, content: React.ReactNode, section?: string) {
  if (!['single', 'average', 'result'].includes(column)) return content;
  const field = (key: string) => String(row[header.findIndex(h => h.key === key)] ?? '');
  const kind = column === 'result' ? (field('type') || section?.split(' - ').at(-1))?.toLowerCase() : column;
  if (kind !== 'single' && kind !== 'average') return content;
  const eventId = EVENT_NAME_TO_ID[field('event')] || eventIdFromSectionTitle(section ?? '');
  const wcaId = extractWcaId(field('person') || field('name'));
  if (!eventId || !wcaId) return content;
  const compId = extractCompId(field('competition') || field('podium'));
  const value = parseHumanResult(String(cell).replaceAll('**', ''), eventId, kind);
  return value && value > 0 ? <ResultMedia wcaId={wcaId} compId={compId} eventId={eventId} kind={kind} value={value}>{content}</ResultMedia> : content;
}

export function StatsTable({ header, rows, searchTerm, isZh, searchColumnKey, hiddenColumnKeys = [], sectionTitle }: {
  sectionTitle?: string;
  header: StatHeader[];
  rows: unknown[][];
  searchTerm: string;
  isZh: boolean;
  searchColumnKey?: string;
  hiddenColumnKeys?: readonly string[];
}) {
  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return rows;
    const columnIndex = searchColumnKey ? header.findIndex(h => h.key === searchColumnKey) : -1;
    return rows.filter(row =>
      (searchColumnKey ? [row[columnIndex]] : row).some(cell => String(cell ?? '').toLowerCase().includes(term))
    );
  }, [rows, searchTerm, searchColumnKey, header]);

  const [visible, setVisible] = useState(INITIAL_ROWS);
  useEffect(() => { setVisible(INITIAL_ROWS); }, [rows, searchTerm]);
  const shown = filtered.length > visible ? filtered.slice(0, visible) : filtered;
  const remaining = filtered.length - shown.length;
  const visibleHeaders = header.filter(h => !hiddenColumnKeys.includes(h.key) && !shouldHideCountryCol(h.key, header));
  const eventCounts = visibleHeaders[0]?.key === 'competition' && visibleHeaders[1]?.key === 'average_event_count';

  return (
    <div className="wca-stats-table-wrapper sticky-scroll">
      <table className={`wca-stats-table sticky-thead${eventCounts ? ' wca-event-counts' : ''}`}>
        <thead>
          <tr>
            {visibleHeaders.map(h => (
              <th key={h.key} className={h.key === 'person' || h.key === 'name' ? 'wca-person-column' : undefined} style={{ textAlign: h.align }}>
                {eventCounts && h.key === 'average_event_count'
                  ? tr({ zh: '平均项目数', en: 'Avg. events' })
                  : isZh ? h.labelZh : h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.length === 0 && searchTerm.trim() && <tr><td colSpan={visibleHeaders.length}>
            {tr({ zh: '未找到匹配结果', en: 'No matching results' })}
          </td></tr>}
          {shown.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => {
                const colKey = header[j]?.key ?? '';
                if (hiddenColumnKeys.includes(colKey) || shouldHideCountryCol(colKey, header)) return null;
                const isCountryCol = colKey === 'country';
                const flagIso2 = isCountryCol ? countryToIso2(String(cell)) : '';
                return (
                  <td key={j} style={{ textAlign: header[j]?.align }}>
                    {flagIso2 && <Flag iso2={flagIso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}
                    {scoreCell(header, row, colKey, cell, renderCell(cell, colKey, isZh, rowPersonCountry(row, header, colKey)), sectionTitle)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {remaining > 0 && visible < PAGE_SIZE && (
        <LoadMoreSentinel onLoadMore={() => setVisible(count => count < PAGE_SIZE ? Math.min(PAGE_SIZE, count + INITIAL_ROWS) : count)} />
      )}
      {remaining > 0 && (
        <div className="wca-stats-more">
          <button type="button" className="wca-stats-more-btn" onClick={() => setVisible(v => v + PAGE_SIZE * 3)}>
            {tr({ zh: `显示更多（还有 ${remaining} 行）`, en: `Show more (${remaining} left)` })}
          </button>
          <button type="button" className="wca-stats-more-btn" onClick={() => setVisible(filtered.length)}>
            {tr({ zh: '全部显示', en: 'Show all'
            })}
          </button>
        </div>
      )}
    </div>
  );
}

export function WrByCountryYearView({ header, years, cumulative, searchTerm, isZh }: {
  header: StatHeader[];
  years: number[];
  cumulative: Record<string, number[]>;
  searchTerm: string;
  isZh: boolean;
}) {
  const maxYear = years[years.length - 1] ?? new Date().getFullYear();
  const minYear = 2002;
  const [year, setYear] = useState<number>(maxYear);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const tid = window.setInterval(() => {
      setYear(y => {
        if (y >= maxYear) { setPlaying(false); return maxYear; }
        return y + 1;
      });
    }, 500);
    return () => window.clearInterval(tid);
  }, [playing, maxYear]);

  const rowsAtYear = useMemo(() => {
    const idx = years.indexOf(year);
    if (idx < 0) return [] as unknown[][];
    return Object.entries(cumulative)
      .map(([name, arr]) => [String(arr[idx] ?? 0), name] as unknown[])
      .filter(r => Number(r[0]) > 0)
      .sort((a, b) => {
        const d = Number(b[0]) - Number(a[0]);
        return d !== 0 ? d : String(a[1]).localeCompare(String(b[1]));
      });
  }, [year, years, cumulative]);

  return (
    <div className="wr-year-view">
      <div className="wr-year-controls">
        <button
          type="button"
          onClick={() => {
            if (playing) { setPlaying(false); return; }
            if (year >= maxYear) setYear(minYear);
            setPlaying(true);
          }}
          className="wr-year-play-btn"
          title={playing ? tr({ zh: '暂停', en: 'Pause'
                  }) : tr({ zh: '播放', en: 'Play' })}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? <Pause size={16} strokeWidth={2} /> : <Play size={16} strokeWidth={2} />}
        </button>
        <input
          type="range"
          className="wr-year-slider"
          min={minYear}
          max={maxYear}
          step={1}
          value={year}
          onChange={e => { setPlaying(false); setYear(Number(e.target.value)); }}
        />
        <span className="wr-year-label">
          {tr({ zh: `截至 ${year} 年`, en: `As of ${year}` })}
        </span>
      </div>
      <StatsTable header={header} rows={rowsAtYear} searchTerm={searchTerm} isZh={isZh} />
    </div>
  );
}

export function SectionsView({ leadingControls, header, sections, searchTerm, isZh, selectedEvent }: {
  leadingControls?: React.ReactNode;
  header: StatHeader[];
  sections: StatSection[];
  searchTerm: string;
  isZh: boolean;
  selectedEvent?: string;
}) {
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);

  const toggleSection = useCallback((title: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }, []);

  const availableMetrics = useMemo(() => {
    const metrics = new Set<string>();
    sections.forEach(s => {
      if (s.title.includes(' - ')) {
        const suffix = s.title.substring(s.title.lastIndexOf(' - ') + 3);
        metrics.add(suffix);
      }
    });
    return metrics;
  }, [sections]);

  const showMetricFilter = availableMetrics.size >= 2;

  const eventMetrics = useMemo(() => {
    if (!selectedEvent) return availableMetrics;
    const metrics = new Set<string>();
    sections.forEach(s => {
      const separatorIndex = s.title.lastIndexOf(' - ');
      if (separatorIndex < 0) return;
      const eventName = s.title.substring(0, separatorIndex);
      if (EVENT_NAME_TO_ID[eventName] === selectedEvent) {
        metrics.add(s.title.substring(separatorIndex + 3));
      }
    });
    return metrics;
  }, [availableMetrics, sections, selectedEvent]);

  useEffect(() => {
    if (showMetricFilter && (!selectedMetric || !eventMetrics.has(selectedMetric))) {
      setSelectedMetric(Array.from(eventMetrics)[0] ?? Array.from(availableMetrics)[0]);
    }
  }, [showMetricFilter, availableMetrics, eventMetrics, selectedMetric]);

  const visibleSections = useMemo(() => {
    let result = sections;
    if (selectedEvent) {
      result = result.filter(s => {
        let eventId = EVENT_NAME_TO_ID[s.title];
        if (!eventId && s.title.includes(' - ')) {
          const eventName = s.title.substring(0, s.title.lastIndexOf(' - '));
          eventId = EVENT_NAME_TO_ID[eventName];
        }
        return eventId === selectedEvent;
      });
    }
    if (selectedMetric) {
      result = result.filter(s => s.title.endsWith(` - ${selectedMetric}`));
    }
    return result;
  }, [sections, selectedEvent, selectedMetric]);

  const hideTitle = visibleSections.length === 1;

  return (
    <div className="wca-stats-sections">
      {(leadingControls || showMetricFilter) && (
        <div className="wca-stats-tab-bar">
          {leadingControls}
          {showMetricFilter && Array.from(availableMetrics).map(metric => (
            <button
              key={metric}
              className={`wca-stats-tab ${selectedMetric === metric ? 'active' : ''}`}
              onClick={() => setSelectedMetric(selectedMetric === metric ? null : metric)}
            >
              {metric === 'Single' ? tr({ zh: '单次', en: 'Single' }) : metric === 'Average' ? tr({ zh: '平均', en: 'Average' }) : metric}
            </button>
          ))}
        </div>
      )}
      {visibleSections.map(section => {
        const sectionTitle = isZh ? (section.titleZh || section.title) : section.title;
        const isCollapsed = collapsedSections.has(section.title);
        return (
          <div key={section.title} className="wca-stats-section">
            {!hideTitle && (
              <h3><MoreToggle expanded={!isCollapsed}
                className="wca-stats-section-title"
                onClick={() => toggleSection(section.title)}
              >
                {sectionTitle}
                <span className="wca-stats-section-count">{section.rows.length}</span>
              </MoreToggle></h3>
            )}
            {(!isCollapsed || hideTitle) && (
              <StatsTable sectionTitle={section.title} header={header} rows={section.rows} searchTerm={searchTerm} isZh={isZh} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AoxRankingSection({ header, rows, isZh, eventId }: {
  eventId: string | undefined;
  header: StatHeader[];
  rows: unknown[][];
  isZh: boolean;
}) {
  const [checkedRows, setCheckedRows] = useState<Set<number>>(() => new Set([0]));

  const rowData = useMemo(() => {
    const personIdx = header.findIndex(h => h.key === 'person');
    return rows.map(row => {
      const solvesCell = extractSolvesCell(row);
      const times = solvesCell
        ? solvesCell.csv.split(',').map(parseTimeValue).filter(v => Number.isFinite(v) && v > 0)
        : [];
      const name = personIdx >= 0 ? extractTextFromMdLink(String(row[personIdx])) : `Row`;
      return { name, times };
    });
  }, [rows, header]);

  const datasets: DistDataset[] = useMemo(() => {
    return Array.from(checkedRows)
      .filter(i => i < rowData.length && rowData[i].times.length >= 5)
      .map(i => ({ name: rowData[i].name, times: rowData[i].times }));
  }, [checkedRows, rowData]);

  const toggleRow = useCallback((idx: number) => {
    setCheckedRows(prev => {
      const next = new Set(prev);
      if (next.has(idx)) {
        if (next.size <= 1) return prev;
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setCheckedRows(prev => {
      if (prev.size === rows.length) {
        return new Set([0]);
      }
      return new Set(rows.map((_, i) => i));
    });
  }, [rows]);

  const hasSolves = rowData.some(rd => rd.times.length > 0);

  return (
    <>
      <div className="wca-stats-table-wrapper sticky-scroll">
        <table className="wca-stats-table sticky-thead">
          <thead>
            <tr>
              {hasSolves && (
                <th style={{ textAlign: 'center', cursor: 'pointer', width: 34 }}
                  title={tr({ zh: '全选/取消', en: 'Select all'
                })}
                  onClick={toggleAll}>
                  <BarChart3 size={14} strokeWidth={1.75} style={{ verticalAlign: 'middle' }} />
                </th>
              )}
              {header.map(h => shouldHideCountryCol(h.key, header) ? null : (
                <th key={h.key} className={h.key === 'person' || h.key === 'name' ? 'wca-person-column' : undefined} style={{ textAlign: h.align }}>
                  {isZh ? h.labelZh : h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {hasSolves && (
                  <td style={{ textAlign: 'center' }}>
                    {/* allow-checkbox: 逐行多选(挑成绩对比),非布尔开关,保留原生 checkbox */}
                    <input type="checkbox"
                      checked={checkedRows.has(i)}
                      onChange={() => toggleRow(i)}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </td>
                )}
                {row.map((cell, j) => {
                  const colKey = header[j]?.key ?? '';
                  if (shouldHideCountryCol(colKey, header)) return null;
                  const isCountryCol = colKey === 'country';
                  const flagIso2 = isCountryCol ? countryToIso2(String(cell)) : '';
                  return (
                    <td key={j} style={{ textAlign: header[j]?.align }}>
                      {flagIso2 && <Flag iso2={flagIso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}
                      {renderCell(cell, colKey, isZh, rowPersonCountry(row, header, colKey))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {datasets.length > 0 && (
        <DistributionChart datasets={datasets} eventId={eventId} />
      )}
    </>
  );
}

export function PanelsView({ leadingControls, panels, searchTerm, isZh, selectedEvent, activePanel, onSetActivePanel, belowTabs, panelNavigation, historyLayout }: {
  leadingControls?: React.ReactNode;
  panels: StatPanel[];
  searchTerm: string;
  isZh: boolean;
  selectedEvent?: string;
  activePanel: number;
  onSetActivePanel: (idx: number) => void;
  belowTabs?: React.ReactNode;
  panelNavigation?: React.ReactNode;
  historyLayout?: 'grouped' | 'mixed';
}) {
  const [dedup, setDedup] = useState(true);
  const [metric, setMetric] = useState<string | null>(null);
  const panel = panels[activePanel] ?? panels[0];

  const isAoxData = useMemo(() => {
    const rankingPanel = panels.find(p => p.id === 'ranking');
    if (!rankingPanel) return false;
    return rankingPanel.sections.some(s =>
      s.rows.some(row => row.some(cell =>
        cell && typeof cell === 'object' && (cell as Record<string, unknown>)._type === 'solves'
      ))
    );
  }, [panels]);

  const showDedup = isAoxData && panel?.id === 'history';

  const metrics = useMemo(() => {
    const set = new Set<string>();
    panel?.sections.forEach(s => {
      const i = s.title.lastIndexOf(' - ');
      if (i >= 0) set.add(s.title.substring(i + 3));
    });
    return Array.from(set);
  }, [panel]);
  const activeMetric = metric && metrics.includes(metric) ? metric : metrics[0] ?? null;

  const dedupedSections = useMemo(() => {
    if (!panel) return [];
    if (!showDedup || !dedup) return panel.sections;
    return panel.sections.map(s => ({ ...s, rows: dedupRows(s.rows, panel.header) }));
  }, [panel, showDedup, dedup]);

  const baseSections = showDedup && dedup ? dedupedSections : panel?.sections ?? [];
  const activeSections = metrics.length >= 2 && activeMetric
    ? baseSections.filter(s => s.title.endsWith(` - ${activeMetric}`))
    : baseSections;

  const historyChartData = useMemo(() => {
    if (!panel || panel.id !== 'history') return null;
    if (historyLayout && !selectedEvent) return null;
    const visible = selectedEvent
      ? activeSections.filter(s => {
          let eventId = EVENT_NAME_TO_ID[s.title];
          if (!eventId && s.title.includes(' - ')) {
            const eventName = s.title.substring(0, s.title.lastIndexOf(' - '));
            eventId = EVENT_NAME_TO_ID[eventName];
          }
          return eventId === selectedEvent;
        })
      : activeSections;
    const allRows = visible.flatMap(s => s.rows);
    return allRows.length > 0 ? allRows : null;
  }, [panel, selectedEvent, activeSections, historyLayout]);

  const mixedHistory = useMemo(() => panel && historyLayout === 'mixed'
    ? mixedMetricHistory(panel.header, activeSections, selectedEvent, isZh) : null,
  [panel, historyLayout, activeSections, selectedEvent, isZh]);

  if (!panel) return null;

  return (
    <>
      <div className="wca-stats-tab-bar">
        {leadingControls}
        {metrics.length >= 2 && <LiquidGlassChips ariaLabel={tr({ zh: '成绩类型', en: 'Result type' })}
          items={metrics} value={activeMetric} onChange={setMetric}
          getLabel={m => m === 'Single' ? tr({ zh: '单次', en: 'Single' }) : m === 'Average' ? tr({ zh: '平均', en: 'Average' }) : m} />}
        {panelNavigation ?? <LiquidGlassChips ariaLabel={tr({ zh: '统计视图', en: 'Statistics view' })}
          items={panels.map((p, value) => ({ value, label: isZh ? p.labelZh : p.labelEn }))}
          value={activePanel} onChange={onSetActivePanel} />}
        {showDedup && (
          <BoolToggle
            className="wca-stats-dedup-toggle"
            value={dedup}
            onChange={setDedup}
            label={tr({ zh: '日期去重', en: 'Dedup' })}
          />
        )}
      </div>
      {belowTabs}
      {historyChartData && (
        <WrHistoryChart rows={historyChartData} header={panel.header} isZh={isZh} />
      )}
      {mixedHistory && panel.id === 'history' ? (
        <StatsTable
          header={mixedHistory.header}
          rows={mixedHistory.rows}
          searchTerm={searchTerm} isZh={isZh}
        />
      ) : isAoxData && panel.id === 'ranking' ? (
        <AoxSectionsView
          header={panel.header}
          sections={activeSections}
          isZh={isZh}
          selectedEvent={selectedEvent}
        />
      ) : (
        <SectionsView
          header={panel.header}
          sections={activeSections}
          searchTerm={searchTerm}
          isZh={isZh}
          selectedEvent={selectedEvent}
        />
      )}
    </>
  );
}

export function AoxSectionsView({ header, sections, isZh, selectedEvent }: {
  header: StatHeader[];
  sections: StatSection[];
  isZh: boolean;
  selectedEvent?: string;
}) {
  const visibleSections = useMemo(() => {
    if (!selectedEvent) return sections;
    return sections.filter(s => eventIdFromSectionTitle(s.title) === selectedEvent);
  }, [sections, selectedEvent]);

  const hideTitle = !!selectedEvent && visibleSections.length === 1;

  return (
    <div className="wca-stats-sections">
      {visibleSections.map(section => {
        const sectionTitle = isZh ? (section.titleZh || section.title) : section.title;
        return (
          <div key={section.title} className="wca-stats-section">
            {!hideTitle && (
              <h3 className="wca-stats-section-title">
                {sectionTitle}
                <span className="wca-stats-section-count">{section.rows.length}</span>
              </h3>
            )}
            <AoxRankingSection eventId={eventIdFromSectionTitle(section.title)} header={header} rows={section.rows} isZh={isZh} />
          </div>
        );
      })}
    </div>
  );
}

export function SourcePanelsView({ sourcePanels, searchTerm, isZh, selectedEvent, activePanel, onSetActivePanel, sourceBool, activeSource, onSetSource }: {
  sourcePanels: SourcePanel[];
  searchTerm: string;
  isZh: boolean;
  selectedEvent?: string;
  activePanel: number;
  onSetActivePanel: (idx: number, panels: StatPanel[]) => void;
  sourceBool?: { labelEn: string; labelZh: string };
  activeSource: number;
  onSetSource: (idx: number) => void;
}) {
  const source = sourcePanels[activeSource];
  // NOTE: sourceBool 且恰为 2 个源时——渲染布尔开关（off=源[0], on=源[1]）替代 tab bar。
  const asBool = !!sourceBool && sourcePanels.length === 2;

  return (
    <>
      <div className="wca-stats-tab-bar">
        {asBool ? (
          <BoolToggle
            value={activeSource === 1}
            onChange={on => onSetSource(on ? 1 : 0)}
            label={(isZh ? sourceBool!.labelZh : sourceBool!.labelEn)}
          />
        ) : <LiquidGlassChips ariaLabel={tr({ zh: '数据来源', en: 'Data source' })}
          items={sourcePanels.map((source, value) => ({ value, label: isZh ? source.labelZh : source.labelEn }))}
          value={activeSource} onChange={onSetSource} />}
      </div>
      {source && (
        <PanelsView panels={source.panels} searchTerm={searchTerm} isZh={isZh} selectedEvent={selectedEvent}
          activePanel={activePanel} onSetActivePanel={(idx) => onSetActivePanel(idx, source.panels)} />
      )}
    </>
  );
}

export function MetricPanelsView({ loadingSelection, leadingControls, metricPanels, metricGroups, searchTerm, isZh, selectedEvent, availableMetricIds, hideSelector, activeMetric, onSetActiveMetric, onSetActivePanel, activePanel, belowTabs, sourceId, onSetSource, panelNavigation, historyLayout }: {
  loadingSelection?: boolean;
  leadingControls?: React.ReactNode;
  metricPanels: MetricPanel[];
  metricGroups?: MetricGroup[];
  searchTerm: string;
  isZh: boolean;
  selectedEvent?: string;
  availableMetricIds: ReadonlySet<string>;
  hideSelector?: boolean;  // 宿主页把指标选择器提到外层(/wca/results 顶层下拉)时,隐藏内置那份避免重复
  activeMetric: number;
  onSetActiveMetric: (idx: number) => void;
  onSetActivePanel: (idx: number, panels: StatPanel[]) => void;
  activePanel: number;
  belowTabs?: React.ReactNode;
  sourceId?: string | null;
  onSetSource: (id: string) => void;
  panelNavigation?: React.ReactNode;
  historyLayout?: 'grouped' | 'mixed';
}) {
  useEffect(() => {
    const activeId = metricPanels[activeMetric]?.id;
    if (!hideSelector && activeId && !availableMetricIds.has(activeId)) {
      const singleIdx = metricPanels.findIndex(mp => mp.id === 'single' && availableMetricIds.has(mp.id));
      if (singleIdx !== -1) { onSetActiveMetric(singleIdx); return; }
      const avgIdx = metricPanels.findIndex(mp => mp.id === 'average' && availableMetricIds.has(mp.id));
      if (avgIdx !== -1) { onSetActiveMetric(avgIdx); return; }
      const firstValid = metricPanels.findIndex(mp => availableMetricIds.has(mp.id));
      if (firstValid !== -1) onSetActiveMetric(firstValid);
    }
  }, [availableMetricIds, activeMetric, metricPanels, onSetActiveMetric, hideSelector]);

  const metric = metricPanels[activeMetric];
  const allMetricItems: Array<{ idx: number; label: string }> = useMemo(() => {
    const LABEL_OVERRIDE: Record<string, string> = {
      'Mo3': 'Mo3', 'Ao3': 'Ao3', 'Ao5': 'Ao5', 'Ao12': 'Ao12',
      'Ao25': 'Ao25', 'Ao50': 'Ao50', 'Ao100': 'Ao100', 'Ao1000': 'Ao1000',
    };
    const resolveLabel = (mp: MetricPanel) =>
      LABEL_OVERRIDE[mp.labelEn] ?? ((isZh ? mp.labelZh : mp.labelEn));

    if (metricGroups) {
      return metricGroups.flatMap(g => g.items).map(itemId => {
        const idx = metricPanels.findIndex(mp => mp.id === itemId);
        if (idx === -1) return null;
        const mp = metricPanels[idx];
        if (!availableMetricIds.has(mp.id)) return null;
        return { idx, label: resolveLabel(mp) };
      }).filter(Boolean) as Array<{ idx: number; label: string }>;
    }
    return metricPanels
      .map((mp, i) => availableMetricIds.has(mp.id) ? { idx: i, label: resolveLabel(mp) } : null)
      .filter(Boolean) as Array<{ idx: number; label: string }>;
  }, [metricGroups, metricPanels, availableMetricIds, isZh]);
  const currentLabel = allMetricItems.find(item => item.idx === activeMetric)?.label ?? '';

  return (
    <div className="wca-stats-metric-panels">
      <div className="wca-stats-tab-bar">
        {leadingControls}
        {!hideSelector && (allMetricItems.length < 4 ? (
          <LiquidGlassChips ariaLabel={tr({ zh: '统计指标', en: 'Statistic metric' })}
            items={allMetricItems.map(({ idx, label }) => ({ value: idx, label }))}
            value={activeMetric} onChange={onSetActiveMetric} />
        ) : (
          <CompactSelect
            className="wca-stats-metric-select"
            label={currentLabel}
            items={allMetricItems.map(({ idx, label }) => ({
              value: idx,
              label,
            }))}
            value={activeMetric}
            onChange={onSetActiveMetric}
            ariaLabel={tr({ zh: '统计指标', en: 'Statistic metric' })}
          />
        ))}
      </div>

      {hideSelector && metric && !availableMetricIds.has(metric.id) ? (
        <>
          {panelNavigation}
          <p role="status" className="wca-stats-empty-state">{tr({
            zh: '该项目暂无此类型的数据', en: 'No data for this type in the selected event',
          })}</p>
        </>
      ) : loadingSelection ? (
        <ContentSkeleton variant="table" />
      ) : metric && metric.sourcePanels ? (
        <SourcePanelsView sourcePanels={metric.sourcePanels} searchTerm={searchTerm} isZh={isZh} selectedEvent={selectedEvent}
          activeSource={Math.max(0, metric.sourcePanels.findIndex(s => s.id === `${metric.id}-${sourceId}` || s.id === sourceId))}
          onSetSource={idx => {
            const id = metric.sourcePanels![idx].id;
            onSetSource(id.startsWith(`${metric.id}-`) ? id.slice(metric.id.length + 1) : id);
          }}
          activePanel={activePanel} onSetActivePanel={onSetActivePanel} sourceBool={metric.sourceBool} />
      ) : metric && metric.panels ? (
        <PanelsView panels={metric.panels} searchTerm={searchTerm} isZh={isZh} selectedEvent={selectedEvent}
          activePanel={activePanel} onSetActivePanel={(idx) => onSetActivePanel(idx, metric.panels!)}
          belowTabs={belowTabs} panelNavigation={panelNavigation} historyLayout={historyLayout} />
      ) : null}
    </div>
  );
}
