'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import { userErrorMessage } from '@/lib/user-error';
import { selectCurrentRecords } from '@cuberoot/shared/wca-records';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { WcaStatView } from '@/components/wca-stats/WcaStatView';
import { WR_METRICS, RANK_TYPE_IDS } from '@/lib/wr-metrics';
import PageHeading from '@/components/PageHeading';
import BoolToggle from '@/components/BoolToggle';
import { useQueryStates, parseAsString } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { WcaGenderSelect } from '@/components/wca-stats/WcaGenderSelect';
import WcaEventSelector from '@/components/WcaEventSelector';
import { EventIcon } from '@/components/EventIcon';
import { useFlagData } from '@/hooks/useFlagData';
import { statsUrl } from '@/lib/stats-base';
import { countryName } from '@/lib/country-name';
import { eventDisplayName } from '@/lib/wca-events';
import { RegionPicker } from '@/components/RegionPicker';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import {
  WcaRecordRowsTable,
  type WcaRecordRowsTableRow,
} from '@/components/wca-records/WcaRecordRowsTable';
import '@/app/[lang]/wca/_wca_stats_extra.css';
import '@/app/[lang]/wca/_records.css';
import '@/components/wca-stats/wca-stats-controls.css';
import { tr } from '@/i18n/tr';
import { useWcaTeachers } from '@/components/WcaTeacherCell';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { WcaTeamFilterSelect } from '@/components/wca-stats/WcaTeamFilterSelect';
import { useWcaTeams } from '@/hooks/useWcaTeams';
import { wcaTeamFilterNames } from '@cuberoot/shared/wca-team-filters';
const SorCensus = dynamic(() => import('@/components/wca-stats/SorCensus'), {
  ssr: false,
  loading: () => <ContentSkeleton variant="table" />,
});

interface Row extends WcaRecordRowsTableRow { cc: string }

interface Bundle { updated: string; rows: Row[] }

const CONTINENT_SLUGS = new Set(['africa', 'asia', 'europe', 'northAmerica', 'oceania', 'southAmerica']);

function regionUrl(region: string, gender: 'all' | 'm' | 'f'): string {
  if (gender !== 'all') {
    const base = `/stats/records/history/gender/${gender}`;
    if (CONTINENT_SLUGS.has(region)) return `${base}/continent/${region}.json`;
    if (region === 'world' || region === '') return `${base}/world.json`;
    return `${base}/country/${region.toUpperCase()}.json`;
  }
  if (region === 'world' || region === '') return '/stats/records/history/world.json';
  if (CONTINENT_SLUGS.has(region)) return `/stats/records/history/continent/${region}.json`;
  return `/stats/records/history/country/${region.toUpperCase()}.json`;
}

const HISTORY_BATCH = 100;

// Share the first batch across event tables. Smaller groups give their unused slots
// to larger ones, while each event remains visible with its own expansion control.
function historyLimits(tables: Row[][]) {
  const limits = new Map<Row[], number>();
  let remaining = HISTORY_BATCH;
  [...tables].sort((a, b) => a.length - b.length).forEach((rows, index) => {
    const count = Math.min(rows.length, Math.ceil(remaining / (tables.length - index)));
    limits.set(rows, count);
    remaining -= count;
  });
  return limits;
}

type Show = 'current' | 'history' | 'mixed';

/** Both routes use the same records, tables and filters throughout migration. */
export default function RecordsView({ embedded = false, leadingControls }: { embedded?: boolean; leadingControls?: ReactNode }) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const sorLabel = tr({ zh: '名次和', en: 'Sum of ranks' });
  const [q, setQ] = useQueryStates(
    {
      show: parseAsString,
      region: parseAsString,
      event: parseAsString,
      gender: parseAsString,
      metric: parseAsString,
      events: parseAsString,
      team: parseAsString,
    },
    {
      history: 'replace', scroll: false,
      // Ranking's show/events/gender must survive a round trip through Records.
      urlKeys: embedded ? { show: 'rshow', region: 'rregion', event: 'revent', gender: 'rgender', metric: 'rtype' } : undefined,
    },
  );

  const metric = WR_METRICS.some(m => m.id === q.metric) ? q.metric! : 'both';
  const derived = metric !== 'both' && !RANK_TYPE_IDS.has(metric);
  const requestedShow: Show = q.show === 'mixed' ? 'mixed' : q.show === 'history' ? 'history' : 'current';
  const show: Show = derived && requestedShow === 'current' ? 'history' : requestedShow;
  const region = q.region || 'world';
  // Legacy SOR links used events=all without a separate record scope.
  // Explicit revent=all now means ordinary records for all events.
  const sorScope = !derived && (q.event === 'sor' || (
    embedded && !q.event && q.events === 'all' && show !== 'current'
  ));
  const event = q.event === 'all' || q.event === 'sor' || sorScope ? '' : q.event || '';
  const gender: 'all' | 'm' | 'f' = q.gender === 'm' || q.gender === 'f' ? q.gender : 'all';
  const canFilterTeam = !sorScope && !derived;
  const teamFilter = canFilterTeam ? q.team ?? '' : '';
  const canShowHistoryDetails = canFilterTeam && !teamFilter && show !== 'current' && region === 'world' && gender === 'all' && metric !== 'both';

  const update = (k: string, v: string) => {
    setQ({ [k]: v || null } as Parameters<typeof setQ>[0]);
  };

  const [fullColumns, setFullColumns] = useState(false);
  // The aggregate panel owns its data. Never reuse a previous region's rows for lookups.
  const source = sorScope || derived || canShowHistoryDetails ? null : regionUrl(region, gender);
  const [loaded, setLoaded] = useState<{ source: string; bundle: Bundle } | null>(null);
  const bundle = loaded?.source === source ? loaded.bundle : null;
  const [loading, setLoading] = useState(false);
  const [retryRevision, retry] = useWcaRetry();
  const [error, setError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<{ countries: string[] } | null>(null);
  const [genderManifest, setGenderManifest] = useState<{ countries: Record<'m' | 'f', string[]> } | null>(null);

  // Current rows carry their own country. Older bundles may still need the person map.
  const needsPersonFlags = useMemo(() => bundle?.rows.some(row => !row.pc) ?? false, [bundle]);
  useFlagData(needsPersonFlags ? 'all' : 'competitions');

  useEffect(() => {
    fetch(statsUrl('/stats/records/history/manifest.json'))
      .then(r => r.ok ? r.json() : null)
      .then((j) => { if (j) setManifest({ countries: j.countries }); })
      .catch(() => { /* keep null */ });
    fetch(statsUrl('/stats/records/history/gender/manifest.json'))
      .then(r => r.ok ? r.json() : null)
      .then((j) => { if (j) setGenderManifest({ countries: j.countries }); })
      .catch(() => { /* keep null */ });
  }, []);

  const manifestCountriesSorted = useMemo(() => {
    const countries = gender === 'all' ? manifest?.countries : genderManifest?.countries[gender];
    if (!countries) return [];
    const collator = new Intl.Collator((i18n.language.startsWith('zh') ? 'zh-Hans-CN' : 'en'), { sensitivity: 'base' });
    return [...countries].sort((a, b) => collator.compare(countryName(a, isZh), countryName(b, isZh)));
  }, [manifest, genderManifest, gender, isZh, i18n.language]);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLoaded(null);
    fetch(statsUrl(source), { signal: controller.signal })
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j: Bundle) => { if (!controller.signal.aborted) setLoaded({ source, bundle: j }); })
      .catch(err => { if (!controller.signal.aborted) setError(userErrorMessage(err, { zh: '纪录加载失败，请重试。', en: 'Could not load records. Please try again.' })); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [source, retryRevision]);

  // 选中地区在新性别下没有纪录时,回到世界;等待 manifest 加载后再判断深链.
  useEffect(() => {
    if (!sorScope && !derived && gender !== 'all' && genderManifest && region !== 'world'
      && !CONTINENT_SLUGS.has(region)
      && !genderManifest.countries[gender].includes(region.toUpperCase())) {
      setQ({ region: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender, genderManifest, region, derived, sorScope]);

  const visibleRows = useMemo(() => {
    if (sorScope || !bundle) return [];
    const rows = bundle.rows.filter(r => (!event || r.e === event) && (metric === 'both' || derived || r.t === (metric === 'single' ? 's' : 'a')));
    return gender === 'f' ? rows.map(r => ({ ...r, l: `F${r.l}` })) : rows;
  }, [bundle, event, gender, metric, derived, sorScope]);

  const availableEvents = useMemo(() => {
    if (!source) return new Set(ALL_EVENT_IDS);
    if (!bundle) return new Set<string>();
    return new Set(bundle.rows.map(r => r.e));
  }, [bundle, source]);

  // A single event/type has nothing to interleave. Single + average still has
  // two groups, even when only one event is selected.
  const canArrangeHistory = !sorScope && show !== 'current' && (derived || canShowHistoryDetails
    ? !event && region === 'world' && gender === 'all'
    : !loading && new Set(visibleRows.map(r => `${r.e}:${r.t}`)).size > 1);

  // 「当前」视图:每个 (项目, 类型) 在该区域的现行纪录 = 历史进程里成绩最好(v 最小)的那行;
  // 并列(同值多人)全列,按日期升序 —— 与 wr_current 当前世界纪录页的并列处理一致。
  // 区域选择器决定口径:world → 当前世界纪录,某洲 → 当前大洲纪录,某国 → 当前国家纪录。
  const recordRows = useMemo(() => {
    if (show === 'current') return selectCurrentRecords(visibleRows);
    // Bundles are newest first. Number each event/type before team or teacher filtering.
    const counts = new Map<string, number>();
    const rows = visibleRows.slice();
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i];
      const key = `${row.e}-${row.t}`;
      const historyRank = (counts.get(key) ?? 0) + 1;
      counts.set(key, historyRank);
      rows[i] = { ...row, historyRank };
    }
    return rows;
  }, [visibleRows, show]);

  const teamDirectory = useWcaTeams(teamFilter ? recordRows.map(row => row.p) : []);
  const filteredRows = useMemo(() => {
    if (!teamFilter) return recordRows;
    if (!teamDirectory.ready) return [];
    const teamNames = wcaTeamFilterNames(teamFilter);
    const selectedIds = new Set(teamNames
      ? teamDirectory.teams.filter(team => teamNames.includes(team.name)).map(team => team.id)
      : [Number(teamFilter)]);
    const matchingPeople = new Set(teamDirectory.assignments
      .filter(item => teamFilter === 'none' || selectedIds.has(item.teamId))
      .map(item => item.wcaId));
    return recordRows.filter(row => teamFilter === 'none' ? !matchingPeople.has(row.p) : matchingPeople.has(row.p));
  }, [recordRows, teamFilter, teamDirectory.ready, teamDirectory.teams, teamDirectory.assignments]);

  const grouped = useMemo(() => {
    if (show !== 'history') return null;
    const map = new Map<string, Row[]>();
    for (const r of filteredRows) {
      const arr = map.get(r.e) ?? [];
      arr.push(r);
      map.set(r.e, arr);
    }
    return ALL_EVENT_IDS
      .filter(id => map.has(id))
      .map(id => {
        const rows = map.get(id)!;
        const singles = rows.filter(r => r.t === 's');
        const averages = rows.filter(r => r.t === 'a');
        return { event: id, rows: [...singles, ...averages] };
      });
  }, [filteredRows, show]);

  const initialLimits = useMemo(
    () => historyLimits(grouped ? grouped.map(group => group.rows) : [filteredRows]),
    [filteredRows, grouped],
  );
  const [expanded, setExpanded] = useState<{ source: typeof initialLimits; limits: typeof initialLimits } | null>(null);
  if (expanded && expanded.source !== initialLimits) setExpanded(null);
  const limits = expanded?.source === initialLimits ? expanded.limits : initialLimits;
  const lookupProps = (rows: Row[]) => ({
    initialLimit: initialLimits.get(rows),
    batchSize: HISTORY_BATCH,
    onLookupLimitChange: (count: number) => setExpanded(previous => {
      const current = previous?.source === initialLimits ? previous.limits : initialLimits;
      if ((current.get(rows) ?? 0) >= count) return previous;
      return { source: initialLimits, limits: new Map(current).set(rows, count) };
    }),
  });
  const lookup = useMemo(() => {
    if (!source) return { students: [], events: [] };
    const rows = show === 'current' ? filteredRows
      : [...limits].flatMap(([group, count]) => group.slice(0, count));
    return { students: rows.map(row => row.p), events: rows.map(row => row.e) };
  }, [source, filteredRows, limits, show]);
  const teacherDirectory = useWcaTeachers(lookup.students, lookup.events);
  const filterKey = JSON.stringify([show, source, event, metric, teamFilter]);

  return (
    <div data-full-columns={fullColumns || undefined} className={embedded ? "records-page" : "wse-page records-page"}>
      {!embedded && <header className="wse-header">
        <PageHeading backHref="/wca">{tr({ zh: '纪录', en: 'Records'
        })}</PageHeading>
      </header>}

      <div className="records-toolbar">
        <WcaEventSelector presentation="menu" availableEvents={availableEvents}
          selectedEvent={sorScope ? 'sor' : event}
          appendEvents={[{ id: 'sor', iconClass: '', textLabel: sorLabel, label: sorLabel }]}
          onSelect={v => setQ({ event: v || 'all', ...(v === 'sor'
            ? { show: 'history', ...(derived ? { metric: 'single' } : {}) } : {}) })}
          isZh={isZh} allowAll allLabel={tr({ zh: '全部项目', en: 'All events' })} />
        <div className="records-toolbar-row wca-stats-controls">
          <div className="wse-filter">
            <select aria-label={tr({ zh: '类型', en: 'Type' })} className="wse-filter-select" value={metric} onChange={e => update('metric', e.target.value)}>
              <option value="both">{tr({ zh: '单次及平均', en: 'Single and average' })}</option>
              {WR_METRICS.filter(m => !sorScope || RANK_TYPE_IDS.has(m.id)).map(m => <option key={m.id} value={m.id}>{tr({ zh: m.zh, en: m.en })}</option>)}
            </select>
          </div>
          <RegionPicker value={region} isZh={isZh} restrictTo={manifestCountriesSorted}
            onChange={v => update('region', v)} />
          <WcaGenderSelect className="records-toolbar-select" value={gender}
            onChange={v => update('gender', v === 'all' ? '' : v)} />
          {canFilterTeam && <WcaTeamFilterSelect teams={teamDirectory.teams} value={teamFilter} onChange={value => update('team', value)} />}
          {leadingControls}
          {!sorScope && !derived && !canShowHistoryDetails && filteredRows.length > 0 && (
            <div className="records-column-toggle">
              <BoolToggle value={fullColumns} onChange={setFullColumns} label={tr({ zh: '显示全部列', en: 'Show all columns' })} />
              {fullColumns && <span>{tr({ zh: '（可横向滑动）', en: '(scroll horizontally)' })}</span>}
            </div>
          )}
          {!sorScope && !derived && <LiquidGlassChips
                                      ariaLabel={tr({ zh: '纪录范围', en: 'Record scope' })}
                                      items={[
                                        { value: 'current', label: tr({ zh: '当前', en: 'Current' }) },
                                        { value: 'history', label: tr({ zh: '历史', en: 'History' }) },
                                      ] as const}
                                      value={show === 'current' ? 'current' : 'history'}
                                      onChange={next => update('show', next === 'history' && requestedShow === 'mixed' ? 'mixed' : next)}
                                    />}
          {canArrangeHistory && <label className="wse-filter">
            <span>{tr({ zh: '排列', en: 'Layout' })}</span>
            <select className="wse-filter-select" value={show === 'mixed' ? 'mixed' : 'history'}
              onChange={e => update('show', e.target.value)}>
              <option value="history">{tr({ zh: '分组', en: 'Grouped' })}</option>
              <option value="mixed">{tr({ zh: '混合', en: 'Mixed' })}</option>
            </select>
          </label>}
        </div>
      </div>

      {sorScope && region === 'world' && gender === 'all' && (
        <>
          {(metric === 'single' || metric === 'both') && <SorCensus type="single" />}
          {(metric === 'average' || metric === 'both') && <SorCensus type="average" />}
        </>
      )}

      {sorScope && (region !== 'world' || gender !== 'all') && <p role="status" className="wse-state">{tr({
        zh: '项目组合名次和年度统计仅提供全球、不限性别的数据。',
        en: 'Annual event-combination sum-of-ranks statistics are only available worldwide with all genders.',
      })}</p>}

      {derived && (region !== 'world' || gender !== 'all') && <p role="status" className="wse-state">{tr({
        zh: '该指标暂无此地区或性别的纪录数据。可选择全部区域、不限性别查看已有全球纪录历史。',
        en: 'Records for this metric are unavailable for this region or gender. Select all regions and genders to view the existing world record history.',
      })}</p>}
      {derived && region === 'world' && gender === 'all' && <>
        <p className="wca-stats-note">{tr({
          zh: '该指标目前提供全球纪录历史；当前纪录及其全部并列成绩尚无完整原始数据。',
          en: 'World record history is available for this metric; complete raw data for current records and all ties is not yet available.',
        })}</p>
        <WcaStatView statId="wr_metric" headerMode="note" urlScope="m"
          metricId={metric} eventId={event} hideEventSelector panelId="history" panelNavigation={false}
          historyLayout={show === 'mixed' ? 'mixed' : 'grouped'} />
      </>}
      {canShowHistoryDetails && <WcaStatView statId="wr_metric" headerMode="none" urlScope="m"
        metricId={metric} eventId={event} hideEventSelector panelId="history" panelNavigation={false}
        historyLayout={show === 'mixed' ? 'mixed' : 'grouped'} />}

      {!sorScope && !derived && !canShowHistoryDetails && <div className="wse-table-wrapper sticky-scroll">
        {loading && <ContentSkeleton variant="table" />}
        {error && <WcaLoadError message={error} onRetry={retry} />}
        {bundle && !loading && teamFilter && !teamDirectory.ready && (teamDirectory.failed
          ? <button type="button" className="btn-secondary" onClick={teamDirectory.retry}>{tr({ zh: '战队加载失败，重试', en: 'Team lookup failed. Retry' })}</button>
          : <ContentSkeleton variant="table" />)}
        {bundle && !loading && (!teamFilter || teamDirectory.ready) && (
          <>
            {filteredRows.length === 0 && (
              <div className="wse-state">{tr({ zh: '没有符合筛选条件的纪录', en: 'No records match these filters'
            })}</div>
            )}

            {show === 'current' && filteredRows.length > 0 && (
              <WcaRecordRowsTable compactDate rows={filteredRows} isZh={isZh} showEvent={!event} teacherDirectory={teacherDirectory} />
            )}

            {show === 'history' && grouped && grouped.map(g => (
              <section key={g.event} className="records-event-group">
                {!event && (
                  <h2 className="records-event-h2">
                    <EventIcon event={g.event} />
                    <span>{eventDisplayName(g.event, isZh)}</span>
                  </h2>
                )}
                <WcaRecordRowsTable compactDate key={filterKey} rows={g.rows} {...lookupProps(g.rows)} isZh={isZh} showEvent={false} teacherDirectory={teacherDirectory} />
              </section>
            ))}

            {show === 'mixed' && filteredRows.length > 0 && (
              <WcaRecordRowsTable compactDate key={filterKey} rows={filteredRows} {...lookupProps(filteredRows)} isZh={isZh} showEvent={!event} teacherDirectory={teacherDirectory} />
            )}
          </>
        )}
      </div>}
    </div>
  );
}
