'use client';
import { FunStatsLayout } from '@/components/FunStatsLayout';
import PageHeading from '@/components/PageHeading';
import PersonLink from '@/components/PersonLink';
import '@cuberoot/timer-ui/compact-select.css';

// /wca/fun-stats 趣味统计 — port of cubingchina /results/statistics.
// 单一聚合页:左侧按家族选榜(?stat= 深链),顶部统一 region/事件/类型/年份控件,下方表格。
// 全部 23 榜支持 world / continent / country。数据走 /v1/wca/fun/*(wca_fs_* 预计算)。
import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryState, useQueryStates, parseAsString, parseAsInteger, parseAsStringLiteral } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { RegionPicker } from '@/components/RegionPicker';
import WcaEventSelector from '@/components/WcaEventSelector';
import Paginator from '@/components/wca-stats/Paginator';
import { useCountries } from '@/components/wca-stats/useCountries';
import AppLink from '@/components/AppLink';
import { CompCell } from '@/components/CompCell/CompCell';
import { EventIcon } from '@/components/EventIcon';
import { Flag } from '@/components/Flag';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { compLinkProps } from '@/lib/comp-link';
import { countryName } from '@/lib/country-name';
import { useFlagData } from '@/hooks/useFlagData';
import { formatWcaResult } from '@/lib/wca-format-result';
import {
  FUN_STATS_ACTIVE_EVENTS as ACTIVE_EVENTS,
  FUN_STATS_BEST_TYPE_EVENTS as BEST_TYPE_EVENTS,
  FUN_STATS_NO_AVERAGE_EVENTS as NO_AVERAGE,
  availableEventsForFunStat,
  coerceFunStatEvent,
  formatBestPodiumFinisher,
  computeMbldPodiumPoints,
} from './_helpers';
import { apiUrl } from '@/lib/api-base';
import { loadAnnualParticipationOptions, type AnnualOptions } from '@/lib/wca-annual-options';
import './fun_stats.css';
import { tr } from '@/i18n/tr';
import { useT } from "@/hooks/useT";
import { ContentSkeleton } from '@/components/ContentSkeleton';

const PAGE_SIZE_OPTIONS = [50, 100, 200];

type FamKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
type Shape =
  | 'countrySor' | 'medals' | 'countPerson' | 'countComp' | 'bestPodiums'
  | 'misser' | 'recordsPerson' | 'recordsComp' | 'oldestRecords'
  | 'solvesPerson' | 'solvesPersonComp' | 'solvesComp' | 'top100';

interface FunStat {
  id: string;
  family: FamKey;
  zh: string; en: string;
  endpoint: string;            // /v1/wca/fun/<...>
  shape: Shape;
  fixed?: Record<string, string>;  // 固定 query 参数(type/pos/...)
  eventMode?: 'select' | 'multi';
  typeToggle?: boolean;        // 显示单次/平均切换(C 家族)
  needsYear?: boolean;         // E6
  countLabelZh?: string; countLabelEn?: string;
}

const FUN_STATS: FunStat[] = [
  // A 各地综合排行
  { id: 'country-sor-single', family: 'A', zh: '各地全项目单次综合排行榜', en: 'Sum of Country Ranks (Single)', endpoint: '/v1/wca/fun/country-sor', shape: 'countrySor', fixed: { type: 'single' }, eventMode: 'multi'
},
  { id: 'country-sor-average', family: 'A', zh: '各地全项目平均综合排行榜', en: 'Sum of Country Ranks (Average)', endpoint: '/v1/wca/fun/country-sor', shape: 'countrySor', fixed: { type: 'average' }, eventMode: 'multi'
},
  // B 奖牌 & 名次
  { id: 'medals-all', family: 'B', zh: '全项目累计奖牌榜', en: 'Medal Collection (All Events)', endpoint: '/v1/wca/fun/medals', shape: 'medals', fixed: { type: 'all' }
},
  { id: 'medals-event', family: 'B', zh: '分项目累计奖牌榜', en: 'Medal Collection (by Event)', endpoint: '/v1/wca/fun/medals', shape: 'medals', fixed: { type: 'event' }, eventMode: 'select'
},
  { id: 'most-second-all', family: 'B', zh: '全项目第二名次数', en: 'Most 2nd Places (All Events)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '2', type: 'all' }, countLabelZh: '第二名次数', countLabelEn: '2nd Places'
},
  { id: 'most-second-event', family: 'B', zh: '分项目第二名次数', en: 'Most 2nd Places (by Event)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '2', type: 'event' }, eventMode: 'select', countLabelZh: '第二名次数', countLabelEn: '2nd Places'
},
  { id: 'most-fourth-all', family: 'B', zh: '全项目第四名次数', en: 'Most 4th Places (All Events)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '4', type: 'all' }, countLabelZh: '第四名次数', countLabelEn: '4th Places'
},
  { id: 'most-fourth-event', family: 'B', zh: '分项目第四名次数', en: 'Most 4th Places (by Event)', endpoint: '/v1/wca/fun/placements', shape: 'countPerson', fixed: { pos: '4', type: 'event' }, eventMode: 'select', countLabelZh: '第四名次数', countLabelEn: '4th Places'
},
  { id: 'best-podiums', family: 'B', zh: '赛事领奖台成绩榜', en: 'Best Podiums', endpoint: '/v1/wca/fun/best-podiums', shape: 'bestPodiums', eventMode: 'select'
},
  // C 遗憾榜
  { id: 'uncrowned-kings', family: 'C', zh: '无冕之王', en: 'Uncrowned Kings', endpoint: '/v1/wca/fun/uncrowned-kings', shape: 'misser', eventMode: 'select', typeToggle: true
},
  { id: 'podium-missers', family: 'C', zh: '奖牌遗珠', en: 'Podium Missers', endpoint: '/v1/wca/fun/podium-missers', shape: 'misser', eventMode: 'select', typeToggle: true
},
  { id: 'record-missers', family: 'C', zh: '纪录之憾', en: 'Record Missers', endpoint: '/v1/wca/fun/record-missers', shape: 'misser', eventMode: 'select', typeToggle: true
},
  // D 纪录
  { id: 'records-person', family: 'D', zh: '选手创纪录数量排行榜', en: 'Records Set (by Person)', endpoint: '/v1/wca/fun/records-person', shape: 'recordsPerson'
},
  { id: 'records-comp', family: 'D', zh: '赛事创纪录数量排行榜', en: 'Records Set (by Competition)', endpoint: '/v1/wca/fun/records-comp', shape: 'recordsComp'
},
  { id: 'oldest-records', family: 'D', zh: '纪录现保持时间排行榜', en: 'Oldest Standing Records', endpoint: '/v1/wca/fun/oldest-records', shape: 'oldestRecords'
},
  // E 参赛 & 复原次数
  { id: 'most-comps-person', family: 'E', zh: '选手比赛次数', en: 'Most Competitions (Person)', endpoint: '/v1/wca/fun/most-comps-person', shape: 'countPerson', countLabelZh: '比赛次数', countLabelEn: 'Competitions'
},
  { id: 'most-persons-comp', family: 'E', zh: '赛事选手人数', en: 'Most Competitors (Competition)', endpoint: '/v1/wca/fun/most-persons-comp', shape: 'countComp', countLabelZh: '选手人数', countLabelEn: 'Competitors'
},
  { id: 'most-solves-person-comp', family: 'E', zh: '个人单场总复原次数', en: 'Most Solves in One Competition', endpoint: '/v1/wca/fun/most-solves-person-comp', shape: 'solvesPersonComp'
},
  { id: 'most-solves-comp', family: 'E', zh: '赛事总复原次数', en: 'Most Total Solves (Competition)', endpoint: '/v1/wca/fun/most-solves-comp', shape: 'solvesComp'
},
  { id: 'most-solves-person', family: 'E', zh: '个人累积总复原次数', en: 'Most Career Solves (Person)', endpoint: '/v1/wca/fun/most-solves-person', shape: 'solvesPerson'
},
  { id: 'most-solves-person-year', family: 'E', zh: '个人年度复原与轮次', en: 'Annual Solves & Rounds', endpoint: '/v1/wca/fun/most-solves-person-year', shape: 'solvesPerson', needsYear: true, eventMode: 'select'
},
  // F Top100 占席
  { id: 'top100-appearances-single', family: 'F', zh: '各项单次成绩前100占席', en: 'Top-100 Single Appearances', endpoint: '/v1/wca/fun/top100-appearances', shape: 'top100', fixed: { type: 'single' }, eventMode: 'select'
},
  { id: 'top100-appearances-average', family: 'F', zh: '各项平均成绩前100占席', en: 'Top-100 Average Appearances', endpoint: '/v1/wca/fun/top100-appearances', shape: 'top100', fixed: { type: 'average' }, eventMode: 'select'
},
];

const FAMILIES: { key: FamKey; zh: string; en: string
 }[] = [
  { key: 'A', zh: '各地综合排行', en: 'Country Rankings'
},
  { key: 'B', zh: '奖牌与名次', en: 'Medals & Placements'
},
  { key: 'C', zh: '遗憾榜', en: 'Best Without'
},
  { key: 'D', zh: '纪录', en: 'Records'
},
  { key: 'E', zh: '参赛与复原', en: 'Participation & Solves'
},
  { key: 'F', zh: 'Top100 占席', en: 'Top-100 Appearances'
},
];

const STAT_BY_ID = new Map(FUN_STATS.map(s => [s.id, s]));

function defaultRankType(event: string): 'single' | 'average' {
  return BEST_TYPE_EVENTS.has(event) ? 'single' : 'average';
}

interface ApiResp { total?: number; rows?: Record<string, unknown>[]; year?: number; updatedAt?: string; years?: number[]; events?: string[]; penalties?: number[]; self?: Record<string, unknown> | null }

function FunStatsInner() {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  // 榜单选择(左侧导航)持久化到 ?stat=,沿用原 replace 语义(不堆历史)
  const [statParam, setStatParam] = useQueryState(
    'stat',
    parseAsString.withOptions({ history: 'replace', scroll: false }),
  );

  const statId = statParam || 'medals-all';
  const stat = STAT_BY_ID.get(statId) ?? FUN_STATS[0];

  const [filters, setFilters] = useQueryStates({
    region: parseAsString.withDefault('world'),
    event: parseAsString,
    year: parseAsInteger.withDefault(0),
    sort: parseAsStringLiteral(['solve', 'attempt', 'rounds'] as const).withDefault('solve'),
    page: parseAsInteger.withDefault(1),
  }, { history: 'replace', scroll: false });
  const { region, year, sort } = filters;
  const page = Math.max(1, filters.page);
  const [annualOptions, setAnnualOptions] = useState<AnnualOptions | null>(null);
  // F 平均变体排除无平均的项目(444bf/555bf/333mbf)
  const availableEvents = useMemo(
    () => availableEventsForFunStat(stat, annualOptions?.events),
    [stat, annualOptions],
  );
  const event = coerceFunStatEvent(stat, filters.event, availableEvents);
  const years = useMemo(() => [...new Set(annualOptions?.options
    ? annualOptions.options.filter(option => !event || option.event === event).map(option => option.year)
    : annualOptions?.years ?? [])].sort((a, b) => b - a), [annualOptions, event]);
  const [typeAvg, setTypeAvg] = useState(false);   // C 家族单次/平均
  const [selEvents, setSelEvents] = useState<Set<string>>(new Set());  // A 子集多选
  const [size, setSize] = useState(100);

  const [resp, setResp] = useState<ApiResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // 加载比赛中文名与举办国兜底映射,完成后重渲染应用 zh 名与国旗
  useFlagData('competitions');

  const countries = useCountries();
  const restrictTo = useMemo(() => countries.map(c => c.iso2).filter((x): x is string => !!x), [countries]);

  // URL 里的 event 不适用于当前榜时同步回退,避免地址栏残留无效 event
  useEffect(() => {
    if (stat.eventMode !== 'select') return;
    if (filters.event && filters.event !== event) {
      void setFilters({ event: event || null, page: 1 });
    }
  }, [stat.eventMode, filters.event, event, setFilters]);

  // 切榜重置分页 + 默认类型 + 清多选(避免上一个榜的子集泄漏到新榜)
  useEffect(() => { setSelEvents(new Set()); }, [statId]);
  useEffect(() => {
    if (stat.typeToggle) setTypeAvg(defaultRankType(event) === 'average');
  }, [statId, event, stat.typeToggle]);

  // E6 年份列表
  useEffect(() => {
    if (!stat.needsYear) return;
    const controller = new AbortController();
    setAnnualOptions(null);
    loadAnnualParticipationOptions(region, controller.signal)
      .then(d => { if (!controller.signal.aborted) setAnnualOptions(d); })
      .catch(() => { /* The main request displays errors. */ });
    return () => controller.abort();
  }, [stat.needsYear, region]);

  const effectiveTypeAvg = stat.typeToggle && !NO_AVERAGE.has(event) && typeAvg;

  // 主查询
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const qs = new URLSearchParams({ v: stat.needsYear ? '3' : '2' });
    if (stat.fixed) for (const [k, v] of Object.entries(stat.fixed)) qs.set(k, v);
    qs.set('scope', region);
    if (stat.eventMode === 'select') qs.set('event', event);
    if (stat.eventMode === 'multi') {
      const sel = [...selEvents].filter(e => availableEvents.has(e));
      if (sel.length > 0 && sel.length < availableEvents.size) qs.set('events', sel.join(','));
    }
    if (stat.typeToggle) qs.set('type', effectiveTypeAvg ? 'average' : 'single');
    if (stat.needsYear && year) qs.set('year', String(year));
    if (stat.needsYear) qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('size', String(size));
    setLoading(true); setErr(null);
    setResp(null);
    fetch(apiUrl(`${stat.endpoint}?${qs.toString()}`), { signal: controller.signal })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.code ?? `HTTP ${r.status}`); return d; })
      .then((d: ApiResp & { error?: string }) => { if (!alive) return; if (d.error) { setErr(d.error); setResp(null); } else setResp(d); })
      .catch(e => { if (alive) { setErr(String(e.message ?? e)); setResp(null); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; controller.abort(); };
  }, [stat, region, event, effectiveTypeAvg, year, sort, page, size, selEvents, availableEvents]);

  const selectStat = (id: string) => {
    const nextStat = STAT_BY_ID.get(id) ?? FUN_STATS[0];
    const nextAvailable = availableEventsForFunStat(nextStat, null);
    const nextEvent = nextStat.eventMode === 'select'
      ? coerceFunStatEvent(nextStat, filters.event, nextAvailable)
      : null;
    void setFilters({
      page: 1,
      event: nextStat.eventMode === 'select' ? (nextEvent || null) : null,
    });
    void setStatParam(id);
  };

  const rows = resp?.rows ?? [];
  const total = resp?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const kind = effectiveTypeAvg ? 'average' : 'single';

  return (
    <div className="fun-stats">
      <PageHeading backHref="/wca" titleClassName="fun-stats-title">{tr({ zh: '趣味统计', en: 'Fun Statistics'
    })}</PageHeading>
      <p className="fun-stats-intro">
        {tr({ zh: '基于 WCA 官方成绩的趣味排行,可选世界 / 洲际 / 国家。', en: 'Fun leaderboards from official WCA results — pick World, a continent, or a country.'
        })}
      </p>

      <FunStatsLayout active={stat.id} onSelect={selectStat} groups={FAMILIES.map(fam => ({
        id: fam.key, label: tr(fam), items: FUN_STATS.filter(s => s.family === fam.key).map(s => ({ id: s.id, label: tr(s) })),
      }))}>
          <h2 className="fun-stats-stat-title">{tr(stat)}</h2>

          {/* 控件 */}
          <div className="fun-stats-controls">
            {stat.eventMode === 'select' && (
              <WcaEventSelector
                availableEvents={availableEvents}
                isZh={isZh}
                selectedEvent={event}
                allowAll={stat.needsYear}
                allLabel={tr({ zh: '全部项目', en: 'All events' })}
                onlyAvailable={stat.needsYear}
                onSelect={event => { void setFilters({ event: event || null, page: 1 }); }}
              />
            )}
            {stat.eventMode === 'multi' && (
              <WcaEventSelector
                availableEvents={availableEvents}
                isZh={isZh}
                selectedEvents={selEvents.size ? selEvents : availableEvents}
                onToggle={(id) => { void setFilters({ page: 1 }); setSelEvents(prev => {
                  const base = prev.size ? new Set(prev) : new Set(availableEvents);
                  if (base.has(id)) base.delete(id); else base.add(id);
                  return base;
                }); }}
              />
            )}
            <RegionPicker isZh={isZh} value={region} onChange={region => { void setFilters({ region, page: 1 }); }} restrictTo={restrictTo} />
            {stat.typeToggle && !NO_AVERAGE.has(event) && (
              <select
                value={String(typeAvg)}
                onChange={event => { setTypeAvg(event.currentTarget.value === 'true'); void setFilters({ page: 1 }); }}
                aria-label={tr({ zh: '平均', en: 'Average' }) + ' / ' + tr({ zh: '单次', en: 'Single'
                })}
                className="native-select"
              >
                <option value="true">{tr({ zh: '平均', en: 'Average' })}</option>
                <option value="false">{tr({ zh: '单次', en: 'Single'
                })}</option>
              </select>
            )}
            {stat.needsYear && (
              <select className="fun-stats-year" aria-label={tr({ zh: '年份', en: 'Year' })}
                value={year} onChange={e => { void setFilters({ year: Number(e.target.value), page: 1 }); }}>
                <option value={0}>{tr({ zh: '最新年份', en: 'Latest year' })}{resp?.year ? ` (${resp.year})` : ''}</option>
                {year > 0 && !years.includes(year) && <option value={year}>{year}</option>}
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            )}
            {stat.needsYear && (
              <select className="native-select" aria-label={tr({ zh: '排序依据', en: 'Sort by' })}
                value={sort} onChange={e => { void setFilters({ sort: e.target.value as typeof sort, page: 1 }); }}>
                <option value="solve">{tr({ zh: '按成功复原', en: 'Most successful solves' })}</option>
                <option value="attempt">{tr({ zh: '按尝试次数', en: 'Most attempts' })}</option>
                <option value="rounds">{tr({ zh: '按参赛轮次', en: 'Most rounds' })}</option>
              </select>
            )}
          </div>

          {stat.needsYear && <p className="fun-stats-intro">{tr({
            zh: '尝试含 DNF，不含 DNS；一轮有至少一次尝试才计入轮次。地区按参赛时代表地区，年份按比赛开始日期。',
            en: 'Attempts include DNF, exclude DNS. A round counts with at least one attempt. Region is representation at the competition; year follows its start date.',
          })}</p>}
          {err && <div className="fun-stats-error" role="alert">{err === 'STATS_NOT_READY'
            ? tr({ zh: '年度分项目数据尚未更新。', en: 'Annual event data is not available yet.' })
            : tr({ zh: '加载失败，请稍后重试。', en: 'Could not load data. Please try again later.' })}</div>}
          {loading && !resp && <ContentSkeleton variant="table" />}

          {resp && (
            <FunStatTable
              stat={stat} rows={rows} resp={resp} isZh={isZh} kind={kind} event={event} sort={sort}
            />
          )}

          {total > 0 && (
            <Paginator
              page={page} totalPages={totalPages} size={size} pageSizeOptions={PAGE_SIZE_OPTIONS}
              isZh={isZh} onPageChange={page => { void setFilters({ page }); }} onSizeChange={size => { setSize(size); void setFilters({ page: 1 }); }}
            />
          )}
      </FunStatsLayout>
    </div>
  );
}

// ── 表格渲染(按 shape 分流)──
function FunStatTable({ stat, rows, resp, isZh, kind, event, sort }: {
  stat: FunStat; rows: Record<string, unknown>[]; resp: ApiResp; isZh: boolean;
  kind: 'single' | 'average'; event: string; sort: 'solve' | 'attempt' | 'rounds';
}) {
  const t = useT();
  const personCell = (r: any) => (
    <span className="fun-cell-person">
      <PersonLink wcaId={r.wcaId} name={r.name ?? ''} isZh={isZh}
        flag={<><Flag iso2={r.iso2 ?? ''} spanClassName="country-flag" imgClassName="country-flag-ct" />{' '}</>} />
    </span>
  );
  const compCell = (r: any, opts?: { date?: string | null; country?: string | null }) => {
    if (!r.compId) return '—';
    return (
      <AppLink {...compLinkProps(r.compId)} className="fun-cell-comp">
        <CompCell
          compId={r.compId}
          compName={r.compName ?? r.compId}
          isZh={isZh}
          country={opts?.country}
          date={opts?.date ?? null}
        />
      </AppLink>
    );
  };
  const regionCell = (r: any) => (
    <span className="fun-cell-region">
      <Flag iso2={r.iso2 ?? ''} spanClassName="country-flag" imgClassName="country-flag-ct" />
      <span>{r.iso2 ? countryName(r.iso2, isZh) : (r.name ?? r.countryId)}</span>
    </span>
  );
  const solveCell = (r: any) => <span>{r.solve}<span className="fun-cell-sub"> / {r.attempt}</span></span>;

  if (rows.length === 0) {
    return <div className="fun-stats-empty">{t('暂无数据', 'No data')}</div>;
  }

  // A 各地综合排行(矩阵)
  if (stat.shape === 'countrySor') {
    const penalties = resp.penalties ?? [];
    const hideEv = (ev: string) => stat.fixed?.type === 'average' && NO_AVERAGE.has(ev);  // 平均榜下无平均项目不成列
    return (
      <div className="fun-stats-table-scroll sticky-scroll">
        <table className="fun-stats-table fun-stats-matrix sticky-thead">
          <thead>
            <tr>
              <th>{t('名次', 'Rank')}</th>
              <th>{t('地区', 'Region')}</th>
              <th>{t('名次和', 'Sum')}</th>
              {ACTIVE_EVENTS.map(ev => hideEv(ev) ? null : <th key={ev}><EventIcon event={ev} className="fun-evt-icon" /></th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={`${r.countryId ?? ''}-${i}`}>
                <td>{r.rank}</td>
                <td>{regionCell(r)}</td>
                <td className="fun-cell-strong">{r.sum}</td>
                {ACTIVE_EVENTS.map((ev, i) => {
                  if (hideEv(ev)) return null;
                  const v = r.perEventRank?.[i] ?? 0;
                  const isPenalty = v > 0 && penalties[i] !== undefined && v === penalties[i];
                  return <td key={ev} className={isPenalty ? 'fun-cell-penalty' : (v > 0 && v <= 10 ? 'fun-cell-top' : '')}>{v > 0 ? v : '—'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // 通用表头 + 行
  type Col = { h: string; cell: (r: any) => ReactNode; cls?: string; thCls?: string };
  let cols: Col[] = [];
  switch (stat.shape) {
    case 'medals':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('金', 'Gold'), cell: r => r.gold },
        { h: t('银', 'Silver'), cell: r => r.silver },
        { h: t('铜', 'Bronze'), cell: r => r.bronze },
        { h: t('合计', 'Sum'), cell: r => r.sum, cls: 'fun-cell-strong' },
      ];
      break;
    case 'countPerson':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t(stat.countLabelZh ?? '次数', stat.countLabelEn ?? 'Count'), cell: r => r.count, cls: 'fun-cell-strong' },
      ];
      break;
    case 'countComp':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: r => compCell(r, { country: r.iso2 }) },
        { h: t(stat.countLabelZh ?? '人数', stat.countLabelEn ?? 'Count'), cell: r => r.count, cls: 'fun-cell-strong' },
      ];
      break;
    case 'misser':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('地区', 'Region'), cell: regionCell },
        { h: t('个人纪录', 'Personal Record'), cell: r => formatWcaResult(r.value, event, kind), cls: 'fun-cell-strong' },
      ];
      break;
    case 'recordsPerson':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('分数', 'Score'), cell: r => r.score, cls: 'fun-cell-strong' },
        { h: 'WR', cell: r => r.wr }, { h: 'CR', cell: r => r.cr }, { h: 'NR', cell: r => r.nr },
      ];
      break;
    case 'recordsComp':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: r => compCell(r, { date: r.startDate ?? null, country: r.iso2 }) },
        { h: t('日期', 'Date'), cell: r => r.startDate },
        { h: t('分数', 'Score'), cell: r => r.score, cls: 'fun-cell-strong' },
        { h: 'WR', cell: r => r.wr }, { h: 'CR', cell: r => r.cr }, { h: 'NR', cell: r => r.nr },
      ];
      break;
    case 'oldestRecords':
      cols = [
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('天数', 'Days'), cell: r => r.standingDays, cls: 'fun-cell-strong' },
        { h: t('项目', 'Event'), cell: r => <span className="fun-cell-evt"><EventIcon event={r.eventId} className="fun-evt-icon" /></span> },
        { h: t('类型', 'Type'), cell: r => r.type === 'average' ? t('平均', 'Average') : t('单次', 'Single') },
        { h: t('成绩', 'Result'), cell: r => formatWcaResult(r.value, r.eventId, r.type) },
        { h: t('纪录', 'Record'), cell: r => <RecordBadge record={r.record} iso2={r.iso2 ?? ''} variant="inline" /> },
        { h: t('比赛', 'Competition'), cell: r => compCell(r, { country: r.compIso2 }) },
      ];
      break;
    case 'solvesPerson':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        ...(stat.needsYear ? [
          { h: t('复原', 'Solves'), cell: (r: any) => r.solve.toLocaleString(), cls: sort === 'solve' ? 'fun-cell-strong' : undefined },
          { h: t('尝试', 'Attempts'), cell: (r: any) => r.attempt.toLocaleString(), cls: sort === 'attempt' ? 'fun-cell-strong' : undefined },
          { h: t('轮次', 'Rounds'), cell: (r: any) => r.rounds.toLocaleString(), cls: sort === 'rounds' ? 'fun-cell-strong' : undefined },
        ] : [{ h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' }]),
      ];
      break;
    case 'solvesPersonComp':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' },
        { h: t('比赛', 'Competition'), cell: r => compCell(r, { country: r.compIso2 }) },
      ];
      break;
    case 'solvesComp':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: r => compCell(r, { country: r.iso2 }) },
        { h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' },
      ];
      break;
    case 'top100': {
      // 格式化类型取 stat 固定 type(F 无 typeToggle,全局 kind 会停在 'single' → 误格式化 333fm 平均)
      const top100Kind: 'single' | 'average' = stat.fixed?.type === 'average' ? 'average' : 'single';
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell, thCls: 'wca-person-column' },
        { h: t('占席数', 'Appearances'), cell: r => r.appearances, cls: 'fun-cell-strong' },
        { h: t('最佳成绩', 'Best Result'), cell: r => formatWcaResult(r.bestValue, event, top100Kind) },
      ];
      break;
    }
  }

  // B7 领奖台:特殊(含三人 + 合计)
  if (stat.shape === 'bestPodiums') {
    const bestType = BEST_TYPE_EVENTS.has(event);
    const fmtSum = (r: any) => {
      if (event === '333mbf') {
        const pts = computeMbldPodiumPoints(r.podium);
        return pts ? tr({ zh: `${pts.sum} 分`, en: `${pts.sum} pts` }) : '—';
      }
      return formatBestPodiumFinisher(r.sumValue, event);
    };
    // 平均列 = 领奖台三人成绩均值(SPEC B7.6)。333fm 合计为厘步×3 → /300;mbf 按有效领奖台得分均值展示。
    const fmtAvg = (r: any) => {
      if (event === '333mbf') {
        const pts = computeMbldPodiumPoints(r.podium);
        return pts ? tr({ zh: `${(pts.sum / pts.count).toFixed(2)} 分`, en: `${(pts.sum / pts.count).toFixed(2)} pts` }) : '—';
      }
      const v = r.sumValue;
      if (!v || v <= 0) return '—';
      if (event === '333fm') return (v / 300).toFixed(2);
      return formatWcaResult(Math.round(v / 3), event, bestType ? 'single' : 'average');
    };
    return (
      <div className="fun-stats-table-scroll sticky-scroll">
        <table className="fun-stats-table sticky-thead">
          <thead>
            <tr>
              <th>#</th><th>{t('比赛', 'Competition')}</th><th>{t('日期', 'Date')}</th>
              <th>{t('合计', 'Sum')}</th><th>{t('平均', 'Average')}</th><th>{t('第一', 'First')}</th><th>{t('第二', 'Second')}</th><th>{t('第三', 'Third')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={`${r.compId ?? ''}-${i}`}>
                <td>{r.rank}</td>
                <td>{compCell(r, { date: r.compDate ?? null, country: r.compIso2 })}</td>
                <td>{r.compDate}</td>
                <td className="fun-cell-strong">{fmtSum(r)}</td>
                <td>{fmtAvg(r)}</td>
                {r.podium?.map((p: any) => (
                  <td key={p.pos}>
                    {p.wcaId ? <PersonLink wcaId={p.wcaId} name={p.name ?? ''} isZh={isZh} /> : '—'}
                    {p.wcaId && <span className="fun-cell-sub"> {formatBestPodiumFinisher(p.value, event)}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const rowKey = (r: any) => r.wcaId ?? r.compId ?? r.countryId ?? String(r.rank);
  return (
    <div className="fun-stats-table-scroll sticky-scroll">
      <table className="fun-stats-table sticky-thead">
        <thead><tr>{cols.map((c, i) => <th key={i} className={c.thCls}>{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r: any, ri: number) => (
            <tr key={`${rowKey(r)}-${ri}`}>{cols.map((c, i) => <td key={i} className={c.cls}>{c.cell(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function FunStatsPage() {
  return (
    <Suspense fallback={<div className="fun-stats"><ContentSkeleton variant="table" /></div>}>
      <FunStatsInner />
    </Suspense>
  );
}
