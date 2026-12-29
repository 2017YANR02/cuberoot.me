'use client';

// Shared WCA stat renderer. Ported from packages/client-vite/src/pages/wca_stats/WcaStatsPage.tsx.
// Supports 4 render modes: rows / sections / panels / metricPanels.
// Used by the /wca/[statId] route (WcaStatClient, headerMode='full') AND embedded in
// /wca/results 的「记录·指标」视图(wr_metric, headerMode='note', urlScope='m')。
// NOTE: deferred — hasAbout 链接 (wca_about/registry) 暂未迁移,about 链接不显示。
//   Top10HistoryPage 嵌入(wr_metric ranking 面板 bar chart race)已迁移。
//
// This file is the orchestrator only. The data-shape types, the pure cell/markdown
// render helpers, and the 8 sub-view components live in the sibling
// WcaStatView.{types,cells,views} modules (split out 2026-07 — no behavior change).
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import BoolToggle from '@/components/BoolToggle';
import { userErrorMessage } from '@/lib/user-error';
import PageHeading from '@/components/PageHeading';
import { SearchInput } from '@/components/SearchInput';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { HelpCircle } from '@app-foundation/icons/lucide';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQueryStates, parseAsString } from 'nuqs';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import WcaEventSelector from '@/components/WcaEventSelector';
import { EVENT_NAME_TO_ID, ALL_EVENT_IDS } from '@/lib/event-constants';
import { loadFlagData, flagDataVersion } from '@/lib/country-flags';
import { rollingAveragePath, createStatDataLoader } from './stat-data-loader';
import { WR_METRICS } from '@/lib/wr-metrics';
import { badgesForStatId } from '@/lib/achievement-rankings';
import { StatAchievementBadges } from './StatAchievementBadges';
import dynamic from 'next/dynamic';
import type { Metric as Top10Metric } from '@/lib/top10-axis';
import type { StatData, StatSection, StatPanel, MetricPanel } from './WcaStatView.types';
import { getAllPanelsFromMetric, metricIdsWithDataForEvent } from './WcaStatView.cells';
import {
  WrByCountryYearView, StatsTable, SectionsView, PanelsView, MetricPanelsView, RecordSectionsView, AnnualParticipationView,
} from './WcaStatView.views';
import '../../app/[lang]/wca/_wca_stats.css';
import { tr } from '@/i18n/tr';
import '@/i18n/i18n-client';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const Top10HistoryPage = dynamic(() => import('./Top10HistoryPage'), {
  loading: () => <ContentSkeleton variant="table" />,
});

interface WcaStatViewProps {
  statId: string;
  /** Host owns navigation when embedded in the unified results page. */
  panelId?: string;
  panelNavigation?: React.ReactNode;
  eventId?: string;
  onEventChange?: (event: string) => void;
  hideEventSelector?: boolean;
  historyLayout?: 'grouped' | 'mixed';
  /** 'full' = 路由页(.wca-stats-page 暗锁外壳 + h1 + note + 标题由路由 metadata 管理);
   *  'note' = 嵌入(渲染 note 段 + 选择器 + 面板,无 h1,不改变路由 metadata);
   *  'none' = 嵌入且连 note 也不渲染。 */
  headerMode?: 'full' | 'note' | 'none';
  /** nuqs 键前缀:嵌入宿主页时避免与其 URL 状态撞键(/wca/results 传 'm' → mevent/mtype/mmetric)。 */
  urlScope?: string;
  /** 受控指标 id(metricPanels 的 id,如 'bao5')。传了即由宿主页驱动:同步到对应面板 +
   *  隐藏组件内置的指标选择器(/wca/results 把它提升进顶层「类型」下拉,避免重复)。 */
  metricId?: string | null;
  /** Override the shared event selector presentation for an embedding surface. */
  eventSelectorPresentation?: 'menu' | 'inline';
  /** 插在「项目选择器」与 note 之间的内容。/wca/results 指标视图把顶层「类型」下拉放这,
   *  实现 项目选择器 在 类型下拉 上方。 */
  afterEventSelector?: React.ReactNode | ((availableMetricIds: ReadonlySet<string>) => React.ReactNode);
}

export function WcaStatView({ statId, headerMode = 'full', urlScope = '', metricId = null, eventSelectorPresentation = 'menu', afterEventSelector = null, panelId, panelNavigation, eventId, onEventChange, hideEventSelector = false, historyLayout }: WcaStatViewProps) {
  const { i18n } = useTranslation();
  const [result, setResult] = useState<{ path: string; data: StatData } | null>(null);
  const data = result?.data;
  const loadData = useMemo(() => createStatDataLoader(statId), [statId]);
  const [retryRevision, retry] = useWcaRetry();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const isCompetitionStreak = statId === 'competition_streaks';
  const [selectedEvent, setSelectedEvent] = useState('');
  const [activePanel, setActivePanel] = useState(0);
  const [activeMetric, setActiveMetric] = useState(0);

  // nuqs 键前缀:默认无前缀(event/type/metric);嵌入页传 urlScope 改成 <scope>event 等,避免撞键。
  const k = useCallback((s: string) => (urlScope ? `${urlScope}${s}` : s), [urlScope]);

  // ?event= ?type= ?metric=(按 urlScope 前缀)走 nuqs(replace,无历史 — 等价于原 hash replaceState)。
  // 单页内的 事件 / 面板 / 指标 选择,深链可恢复,后退不堆历史。(从 #hash 迁来:旧 # 链接失效可接受)
  // 只用 setter 写 URL;读取在数据加载时直接读 window.location.search(一次性深链,不入 effect deps)。
  const [urlState, setUrlState] = useQueryStates(
    { [k('event')]: parseAsString, [k('type')]: parseAsString, [k('metric')]: parseAsString,
      [k('region')]: parseAsString, [k('level')]: parseAsString, [k('source')]: parseAsString, [k('crossCity')]: parseAsString,
      [k('q')]: parseAsString },
    { history: 'replace', scroll: false },
  );

  // Only the committed selection starts a file request. nuqs also exposes optimistic transitions.
  const searchParams = useSearchParams();
  const rolling = statId === 'average_of';
  const rollingMetric = metricId ?? searchParams?.get(k('metric')) ?? 'ao3';
  const rollingEvent = eventId ?? searchParams?.get(k('event'));
  const dataPath = rolling ? rollingAveragePath(rollingMetric, rollingEvent) : `/stats/${statId}.json`;
  const crossCityOnly = urlState[k('crossCity')] === 'true';
  const searchTerm = urlState[k('q')] ?? '';
  const streakRows = data?.sections?.find(section => section.title === (crossCityOnly ? 'Cross-city only' : 'All cities'))?.rows ?? [];

  const isZh = i18n.language.startsWith('zh');

  const [flagVer, setFlagVer] = useState(() => flagDataVersion());
  useEffect(() => {
    loadFlagData().then(v => { if (v !== flagVer) setFlagVer(v); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!statId) return;
    setLoading(true);
    setError(null);
    setSelectedEvent('');
    setActivePanel(0);
    setActiveMetric(0);

    let active = true;
    loadData(dataPath)
      .then(json => {
        if (!active) return;
        setResult({ path: dataPath, data: json });
        setLoading(false);
        // 初始深链:从 ?type= / ?metric=(带前缀)还原面板/指标(挂载读一次,直接读 URL 不入 effect deps)
        const sp = new URLSearchParams(window.location.search);
        const typeId = sp.get(k('type'));
        const metricId = sp.get(k('metric'));
        if (typeId) {
          const metric = json.metricPanels?.find(mp => mp.id === metricId) ?? json.metricPanels?.[0];
          const sourceId = sp.get(k('source'));
          const source = metric?.sourcePanels?.find(s => s.id === `${metric.id}-${sourceId}` || s.id === sourceId)
            ?? metric?.sourcePanels?.[0];
          const panels = json.panels ?? metric?.panels ?? source?.panels ?? [];
          const idx = panels.findIndex((p: StatPanel) => p.id === typeId);
          if (idx !== -1) setActivePanel(idx);
        }
        if (metricId && json.metricPanels) {
          const idx = json.metricPanels.findIndex((mp: MetricPanel) => mp.id === metricId);
          if (idx !== -1) setActiveMetric(idx);
        }
      })
      .catch(err => {
        if (!active) return;
        setError(userErrorMessage(err, { zh: '统计数据加载失败，请重试。', en: 'Could not load statistics. Please try again.' }));
        setLoading(false);
      });
    return () => { active = false; };
  }, [statId, k, loadData, dataPath, retryRevision]);

  // 受控指标:宿主页(/wca/results 顶层「类型」下拉)传 metricId 时,跟随它切换面板,免重挂载/闪烁。
  useEffect(() => {
    if (metricId == null || !data?.metricPanels) return;
    const idx = data.metricPanels.findIndex(mp => mp.id === metricId);
    if (idx !== -1) setActiveMetric(idx);
  }, [metricId, data]);

  const selectedMetricId = rolling ? rollingMetric : metricId;
  const controlledMetric = data?.metricPanels?.find(mp => mp.id === selectedMetricId);
  const effectiveMetric = controlledMetric ? data!.metricPanels!.indexOf(controlledMetric) : activeMetric;
  const wrMetric = statId === 'wr_metric'
    ? WR_METRICS.find(metric => metric.id === data?.metricPanels?.[effectiveMetric]?.id)
    : undefined;
  const note = statId === 'wr_metric'
    ? wrMetric?.definition
    : data?.note ? { zh: data.noteZh ?? data.note, en: data.note } : undefined;
  const selectedPanelId = panelId ?? (rolling ? searchParams?.get(k('type')) ?? 'ranking' : null);
  const effectivePanel = selectedPanelId
    ? Math.max(0, (controlledMetric ?? data?.metricPanels?.[effectiveMetric])?.panels?.findIndex(p => p.id === selectedPanelId) ?? 0)
    : activePanel;

  const handleSelectEvent = useCallback((ev: string) => {
    if (onEventChange) { onEventChange(ev); return; }
    setSelectedEvent(ev);
    setUrlState({ [k('event')]: ev || null });
  }, [setUrlState, k, onEventChange]);

  useEffect(() => {
    const metric = data?.metricPanels?.[activeMetric];
    const sources = metric?.sourcePanels;
    if (!metric || !sources?.length) return;
    const sourceId = urlState[k('source')];
    if (sources.some(s => s.id === `${metric.id}-${sourceId}` || s.id === sourceId)) return;
    const id = sources[0].id;
    void setUrlState({ [k('source')]: id.startsWith(`${metric.id}-`) ? id.slice(metric.id.length + 1) : id });
  }, [data, activeMetric, urlState, setUrlState, k]);

  const handleSetActivePanel = useCallback((idx: number, panels: StatPanel[]) => {
    setActivePanel(idx);
    const id = panels[idx]?.id;
    if (id) setUrlState({ [k('type')]: id });
  }, [setUrlState, k]);

  const handleSetActiveMetric = useCallback((idx: number, metricPanels: MetricPanel[]) => {
    setActiveMetric(idx);
    const id = metricPanels[idx]?.id;
    if (id) setUrlState({ [k('metric')]: id });
  }, [setUrlState, k]);

  const renderMode = useMemo(() => {
    if (!data) return 'empty';
    if (isCompetitionStreak) return 'streaks';
    if (data.id === 'annual_participation') return 'annual';
    if (data.sections?.some(section => section.recordScope)) return 'records';
    if (data.metricPanels && data.metricPanels.length > 0) return 'metricPanels';
    if (data.panels && data.panels.length > 0) return 'panels';
    if (data.sections && data.sections.length > 0) return 'sections';
    if (data.rows && data.rows.length > 0) return 'rows';
    return 'empty';
  }, [data, isCompetitionStreak]);

  const availableEvents = useMemo((): Set<string> => {
    if (!data) return new Set();
    const ids = new Set<string>();
    const extractFromSections = (sections: StatSection[]) => {
      sections.forEach(s => {
        let eventId = EVENT_NAME_TO_ID[s.title];
        if (!eventId && s.title.includes(' - ')) {
          const eventName = s.title.substring(0, s.title.lastIndexOf(' - '));
          eventId = EVENT_NAME_TO_ID[eventName];
        }
        if (eventId) ids.add(eventId);
      });
    };
    if (data.sections) extractFromSections(data.sections);
    if (data.panels) data.panels.forEach(p => extractFromSections(p.sections));
    if (data.metricPanels) {
      data.metricPanels.forEach(mp => {
        if (mp.eventIds) {
          mp.eventIds.forEach(id => ids.add(id));
          return;
        }
        const allPanels = getAllPanelsFromMetric(mp);
        allPanels.forEach(p => extractFromSections(p.sections));
      });
    }
    return ids;
  }, [data]);

  // Select the requested event before mounting its tables. Rendering every event
  // once is particularly expensive for rankings with per-person solve charts.
  const requestedEvent = rolling ? rollingEvent : urlState[k('event')];
  const initialEvent = requestedEvent && availableEvents.has(requestedEvent)
    ? requestedEvent
    : ALL_EVENT_IDS.find(id => availableEvents.has(id)) ?? '';
  const effectiveEvent = eventId ?? (rolling ? initialEvent : selectedEvent || initialEvent);

  const availableMetricIds = useMemo(
    () => metricIdsWithDataForEvent(data?.metricPanels ?? [], effectiveEvent || undefined),
    [data?.metricPanels, effectiveEvent],
  );

  useEffect(() => {
    if (eventId === undefined && renderMode !== 'annual' && !selectedEvent && initialEvent) {
      setSelectedEvent(initialEvent);
      if (requestedEvent !== initialEvent) void setUrlState({ [k('event')]: initialEvent });
    }
  }, [selectedEvent, requestedEvent, initialEvent, setUrlState, k, renderMode, eventId]);

  const showEventSelector = !hideEventSelector && !['annual', 'records', 'rows', 'empty'].includes(renderMode) && availableEvents.size >= 2;

  // headerMode='full' = 路由页:.wca-stats-page 自带暗锁 + 页面内边距 + h1。
  // 嵌入页(note/none)宿主已是暗锁的 .wse-page,用轻量壳,免重复暗锁/双层内边距。
  const wrapperClass = headerMode === 'full' ? 'wca-stats-page' : 'wca-stats-embedded';
  if (loading && (!rolling || data?.id !== statId)) {
    return (
      <div className={wrapperClass}>
        <ContentSkeleton variant="table" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={wrapperClass}>
        <WcaLoadError className="wca-stats-error" message={error} onRetry={retry} />
      </div>
    );
  }

  const filterControls = showEventSelector || afterEventSelector ? (
    <>
      {showEventSelector && (
        <WcaEventSelector
          presentation={eventSelectorPresentation}
          availableEvents={availableEvents}
          selectedEvent={effectiveEvent}
          onSelect={handleSelectEvent}
          isZh={isZh}
        />
      )}
      {typeof afterEventSelector === 'function'
        ? afterEventSelector(availableMetricIds)
        : afterEventSelector}
    </>
  ) : null;

  return (
    <div className={wrapperClass}>
      {headerMode === 'full' && (
        <div className="wca-stats-header">
          <PageHeading backHref="/wca" titleClassName="wca-stats-title-row">
            {tr({ zh: data.titleZh, en: data.title })}
            <StatAchievementBadges kinds={badgesForStatId(statId)} />
            {isCompetitionStreak && data.note && <>{' '}<InfoTooltip
              icon={HelpCircle} iconSize={20}
              ariaLabel={tr({ zh: '统计口径', en: 'Counting rules' })}
              content={note ? tr(note) : ''}
            /></>}
          </PageHeading>
          {note && !isCompetitionStreak && (
            <p className="wca-stats-note">{tr(note)}</p>
          )}
        </div>
      )}
      {isCompetitionStreak && <div className="wca-stats-streak-filters">
        <SearchInput className="wca-stats-person-search" value={searchTerm}
          onChange={value => { void setUrlState({ [k('q')]: value || null }); }}
          placeholder={tr({ zh: '搜索选手姓名或 WCA ID', en: 'Search name or WCA ID' })} />
        <BoolToggle value={crossCityOnly}
          onChange={value => { void setUrlState({ [k('crossCity')]: value ? 'true' : null }); }}
          label={tr({ zh: '仅跨城', en: 'Cross-city only' })} />
      </div>}
      {!['sections', 'panels', 'metricPanels'].includes(renderMode) && (showEventSelector || afterEventSelector) && (
        <div className="wca-stats-tab-bar">{filterControls}</div>
      )}
      {headerMode === 'note' && note && (
        <p className="wca-stats-note wca-stats-embedded-note">{tr(note)}</p>
      )}

      {renderMode === 'streaks' && <StatsTable header={data.header} rows={streakRows}
        searchTerm={searchTerm} isZh={isZh} searchColumnKey="person"
        hiddenColumnKeys={['start_date', 'end_date', 'schedule_overlap']} />}

      {renderMode === 'rows' && data.rows && data.years && data.cumulative && (
        <WrByCountryYearView
          header={data.header}
          years={data.years}
          cumulative={data.cumulative}
          searchTerm={searchTerm}
          isZh={isZh}
        />
      )}
      {renderMode === 'rows' && data.rows && !(data.years && data.cumulative) && (
        <StatsTable header={data.header} rows={data.rows} searchTerm={searchTerm} isZh={isZh} />
      )}

      {renderMode === 'annual' && data.sections && <AnnualParticipationView
        header={data.header} sections={data.sections} isZh={isZh}
        event={urlState[k('event')] ?? ''} metric={urlState[k('type')] ?? 'people'}
        onChange={(event, metric) => { void setUrlState({ [k('event')]: event || null, [k('type')]: metric }); }}
      />}

      {renderMode === 'records' && data.sections && <RecordSectionsView
        header={data.header}
        sections={data.sections}
        query={{ region: urlState[k('region')], level: urlState[k('level')], event: urlState[k('event')], type: urlState[k('type')] }}
        onChange={scope => setUrlState({ [k('region')]: scope.region, [k('level')]: scope.level, [k('event')]: scope.event || null, [k('type')]: scope.type })}
        isZh={isZh}
      />}

      {renderMode === 'sections' && data.sections && (
        <SectionsView
          leadingControls={filterControls}
          header={data.header}
          sections={data.sections}
          searchTerm={searchTerm}
          isZh={isZh}
          selectedEvent={eventId !== undefined || showEventSelector ? effectiveEvent || undefined : undefined}
        />
      )}

      {renderMode === 'panels' && data.panels && (
        <PanelsView
          leadingControls={filterControls}
          panels={data.panels}
          searchTerm={searchTerm}
          isZh={isZh}
          selectedEvent={eventId !== undefined || showEventSelector ? effectiveEvent || undefined : undefined}
          activePanel={activePanel}
          onSetActivePanel={(idx) => handleSetActivePanel(idx, data.panels!)}
        />
      )}

      {renderMode === 'metricPanels' && data.metricPanels && (
        <MetricPanelsView
          loadingSelection={rolling && result?.path !== dataPath}
          leadingControls={filterControls}
          metricPanels={data.metricPanels}
          metricGroups={data.metricGroups}
          searchTerm={searchTerm}
          isZh={isZh}
          selectedEvent={eventId !== undefined || showEventSelector ? effectiveEvent || undefined : undefined}
          availableMetricIds={availableMetricIds}
          hideSelector={metricId != null}
          activeMetric={effectiveMetric}
          panelNavigation={panelNavigation}
          historyLayout={historyLayout}
          sourceId={urlState[k('source')]}
          onSetSource={source => { void setUrlState({ [k('source')]: source }); }}
          onSetActiveMetric={(idx) => handleSetActiveMetric(idx, data.metricPanels!)}
          onSetActivePanel={(idx, panels) => handleSetActivePanel(idx, panels)}
          activePanel={effectivePanel}
          belowTabs={(() => {
            // NOTE: wr_metric ranking 面板专属——bar chart race 渲染在 排名/历史 tabs 下方、表格上方
            if (statId !== 'wr_metric' || effectivePanel !== 0) return null;
            const METRIC_KEY: Record<string, Top10Metric> = {
              single: 'single', average: 'average',
              bao5: 'bao5', wao5: 'wao5', mo5: 'mo5',
              bpa: 'bpa', wpa: 'wpa',
              median: 'median', bestc: 'best_counting', worstc: 'worst_counting',
              worst: 'worst',
            };
            const mp = data.metricPanels?.[effectiveMetric];
            const m = mp ? METRIC_KEY[mp.id] : undefined;
            if (!m) return null;
            return (
              <Top10HistoryPage
                controlledEventId={effectiveEvent || '333'}
                controlledMetric={m}
                controlledMetricLabelZh={wrMetric?.zh ?? mp?.labelZh}
                controlledMetricLabelEn={wrMetric?.en ?? mp?.labelEn}
              />
            );
          })()}
        />
      )}

      {renderMode === 'empty' && (
        <div className="wca-stats-empty-state">
          <div className="wca-stats-empty-title">
            {tr({ zh: '暂无数据', en: 'No data yet'
            })}
          </div>
          <div className="wca-stats-empty-hint">
            {tr({ zh: '此统计项当前为空 —— 可能是下一次 stats-build 会补全,或该口径下无人达成。', en: 'This stat is currently empty — either no one meets the criteria, or it has yet to be computed.'
            })}
          </div>
        </div>
      )}
    </div>
  );
}
