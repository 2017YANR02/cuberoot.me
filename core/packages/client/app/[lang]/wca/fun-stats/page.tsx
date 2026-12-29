'use client';
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import { FunStatsLayout } from '@/components/FunStatsLayout';
import PageHeading from '@/components/PageHeading';
import '@cuberoot/timer-ui/compact-select.css';

// /wca/fun-stats 趣味统计 — port of cubingchina /results/statistics.
// 单一聚合页:左侧按家族选榜(?stat= 深链),顶部统一 region/事件/类型/年份控件,下方表格。
// 全部 23 榜支持 world / continent / country。数据走 /v1/wca/fun/*(wca_fs_* 预计算)。
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useQueryState, useQueryStates, parseAsString, parseAsInteger, parseAsStringLiteral } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { RegionPicker } from '@/components/RegionPicker';
import WcaEventSelector from '@/components/WcaEventSelector';
import Paginator from '@/components/wca-stats/Paginator';
import { useCountries } from '@/components/wca-stats/useCountries';
import { useFlagData } from '@/hooks/useFlagData';
import { availableEventsForFunStat, coerceFunStatEvent } from './_helpers';
import { apiUrl } from '@/lib/api-base';
import { loadAnnualParticipationOptions, type AnnualOptions } from '@/lib/wca-annual-options';
import './fun_stats.css';
import { BEST_TYPE_EVENTS, NO_AVERAGE, FUN_STATS, funStatsPath, type FamKey } from '@cuberoot/shared/site-assistant';
import { FunStatTable, type ApiResp } from '@/components/wca-stats/FunStatTable';
const PAGE_SIZE_OPTIONS = [50,100,200];
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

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

function FunStatsInner() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  // 榜单选择(左侧导航)持久化到 ?stat=,沿用原 replace 语义(不堆历史)
  const [statParam, setStatParam] = useQueryState(
    'stat',
    parseAsString.withOptions({ history: 'replace', scroll: false }),
  );

  const statId = statParam || 'medals-all';
  const stat = STAT_BY_ID.get(statId) ?? FUN_STATS[0];

  const [filters, setFilters] = useQueryStates({
    metric: parseAsStringLiteral(['single','average'] as const),
    region: parseAsString.withDefault('world'),
    event: parseAsString,
    year: parseAsInteger.withDefault(0),
    sort: parseAsStringLiteral(['solve', 'attempt', 'rounds'] as const).withDefault('solve'),
    page: parseAsInteger.withDefault(1),
  }, { history: 'replace', scroll: false });
  const { region, year, sort } = filters;
  const page = Math.max(1, filters.page);
  const [annualOptions, setAnnualOptions] = useState<AnnualOptions | null>(null);
  const availableEvents = useMemo(
    () => availableEventsForFunStat(stat, annualOptions?.events),
    [stat, annualOptions],
  );
  const event = coerceFunStatEvent(stat, filters.event, availableEvents);
  const years = useMemo(() => [...new Set(annualOptions?.options
    ? annualOptions.options.filter(option => !event || option.event === event).map(option => option.year)
    : annualOptions?.years ?? [])].sort((a, b) => b - a), [annualOptions, event]);
  const typeAvg = stat.typeToggle === true && (filters.metric ?? defaultRankType(event)) === 'average';
  const [selEvents, setSelEvents] = useState<Set<string>>(new Set());  // A 子集多选
  const [size, setSize] = useState(100);

  const [retryRevision, retry] = useWcaRetry();
  const [result, setResult] = useState<{ path: string; data: ApiResp; error?: never } |
    { path: string; error: string; data?: never } | null>(null);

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
  // E6 年份列表
  useEffect(() => {
    if (!stat.needsYear) return;
    const controller = new AbortController();
    setAnnualOptions(null);
    loadAnnualParticipationOptions(region, controller.signal)
      .then(d => { if (!controller.signal.aborted) setAnnualOptions(d); })
      .catch(() => { /* The main request displays errors. */ });
    return () => controller.abort();
  }, [stat.needsYear, region, retryRevision]);

  const effectiveTypeAvg = stat.typeToggle && !NO_AVERAGE.has(event) && typeAvg;

  // A new board can have an incompatible row shape before the old effect cleans up.
  const path = funStatsPath(stat, { region, event, year, sort, page, size, typeAvg: !!effectiveTypeAvg, selEvents, availableEvents });
  const current = result?.path === path ? result : null;
  const resp = current?.data;
  const err = current?.error;
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    fetch(apiUrl(path), { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || data.error) throw new Error(data.code || data.error || `HTTP ${response.status}`);
        if (!controller.signal.aborted) setResult({ path, data });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, error: String(error?.message || error) });
      });
    return () => controller.abort();
  }, [path, retryRevision]);

  const selectStat = (id: string) => {
    const nextStat = STAT_BY_ID.get(id) ?? FUN_STATS[0];
    const nextAvailable = availableEventsForFunStat(nextStat, null);
    const nextEvent = nextStat.eventMode === 'select'
      ? coerceFunStatEvent(nextStat, filters.event, nextAvailable)
      : null;
    void setFilters({
      page: 1, metric: null,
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
                onSelect={event => { void setFilters({ event: event || null, page: 1, metric:null }); }}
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
                value={String(!!effectiveTypeAvg)}
                onChange={event => { void setFilters({page:1,metric:event.currentTarget.value==='true'?'average':'single'}); }}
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
          {err && <WcaLoadError className="fun-stats-error" onRetry={retry} message={err === 'STATS_NOT_READY'
            ? tr({ zh: '年度分项目数据尚未更新。', en: 'Annual event data is not available yet.' })
            : tr({ zh: '加载失败，请稍后重试。', en: 'Could not load data. Please try again later.' })} />}
          {!current && <ContentSkeleton variant="table" />}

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

export default function FunStatsPage() {
  return (
    <Suspense fallback={<div className="fun-stats"><ContentSkeleton variant="table" /></div>}>
      <FunStatsInner />
    </Suspense>
  );
}
