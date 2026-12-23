'use client';
// 按项目:单项目详情.三块:
//   1. 成绩 (按比赛倒序的轮次表,attempts 列)
//   2. 趋势 (成绩趋势折线 + 排名历史曲线,两图叠放)
//   3. 分布 动态分布可视化 (DistributionViz)

import { memo, useState, useEffect, useMemo, useContext, useCallback, useId } from 'react';
import { useResultMetricTransition } from './useResultMetricTransition';
import Link from '@/components/AppLink';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import dynamic from 'next/dynamic';
// echarts-for-react needs to be client-only.
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
// 「动态分布」可视化 —— 重引擎(canvas + zustand),只在该子 tab 激活时按需加载。
const DistributionViz = dynamic(() => import('@/components/distribution-viz/DistributionViz'), { ssr: false });
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { formatWcaResult } from '@/lib/wca-format-result';
import { localizeCompName } from '@/lib/comp-localize';
import { formatDateRangeIso } from '@/lib/wca-date';
import { CompCell, CompetitionFlag } from '@/components/CompCell/CompCell';
import { compLinkProps } from '@/lib/comp-link';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { personResultRecord } from '@/lib/person-achievements';
import { computePrRank, countPersonalRecords } from '../../logic/progress';
import { computeAoxr, aoxrKey } from '../../logic/aoxr';
import { AoxrValue, aoxrHint } from './AoxrValue';
import { useAoxrWorldRecords } from '../../logic/use-aoxr-records';
import { ROUND_ORDER, PERSON_ROUND_HINT, resultRoundLabel, resultPlacement, roundClass } from '@/lib/wca-round-meta';
import { attemptHistoryStyle, AttemptsList } from './AttemptsList';
import { AverageValueCell } from './AverageValueCell';
import { ReviewToolsContext } from '../timing-review/context';
import { AttemptRanksToggle } from './AttemptRanksToggle';
import { computeReconTimingMean, findReconForAttempt, rowHasReconStats, computeReconRoundAvg, type ReconAttemptInfo } from '@/lib/recon-attempt-lookup';
import { AvgDec } from '@/components/wca-results/AvgDec';
import { trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { fetchPersonRankHistory, wcaResultRowKey, type PersonRankHistoryResponse, type WcaPersonProfile, type WcaResultRow, type WcaCompetition } from '@/lib/wca-person-api';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { resolveResultRow, resultRowHash, resultRowIndex } from '@/lib/wca-result-anchor';
import { isMbldEvent, effectiveMbldAverage as effectiveAverage } from '@/lib/mbf-average';
import { useMbldAvgRecords, mbldAvgRecordKey } from '@/lib/mbld-avg-records';
import { UnofficialMark } from '@/components/UnofficialMark';
import { rowChangeKey, changeChainOldValues, effectiveFieldValue, effectiveAttempts, attemptOldValues, effectiveAttemptPenalties, effectiveAttemptPenaltyNote, effectiveAttemptVideos, pendingAttemptVideos, recordAttemptEdit, recordAttemptOriginal, recordAttemptPenalty, recordAttemptVideos, splitChainByStatus } from '@/lib/result-watch-api';
import { useRowChangeMap } from '../../logic/use-row-change-map';
import { useLivePrRanks } from '../../logic/use-live-pr-ranks';
import { useProgressiveCount } from '../../logic/use-progressive-count';
import { ResultChangeChain } from './ChangedResultValue';
import { PendingProposals } from './PendingProposals';
import { ResultChangeEditor, type ResultChangeTarget } from './ResultChangeEditor';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { useAuthUser } from '@/lib/auth-store';
import { SortArrow } from '@/components/SortArrow';
import { CompactSelect } from '@/components/CompactSelect';
import MoreToggle from '@/components/MoreToggle';
import { tr } from '@/i18n/tr';
import { summarizeNumericValues } from '@cuberoot/shared/timer';
import {
  computeWcaMetricByRound,
  computeWcaMetricStatsByRound,
  WCA_AVERAGE_METRIC_KEYS,
  WCA_RESULT_METRIC_OPTIONS,
  WCA_SINGLE_METRIC_KEYS,
  type WcaResultMetricMode,
} from '@/lib/wca-result-metrics';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  profile: WcaPersonProfile;
  femaleRecordLookup: ReadonlyMap<string, string>;
  results: WcaResultRow[] | null;
  comps: WcaCompetition[] | null;
  reconLookup: Map<string, ReconAttemptInfo> | null;
  eventId: string;
  isZh: boolean;
  showAttemptRanks?: boolean;
  onToggleAttemptRanks?: () => void;
}

type SubSub = 'all' | 'trend' | 'distviz';
type ReconFilter = 'all' | 'recon' | 'timing';
const PREVIEW_COMPETITION_LIMIT = 10;

export default function ByEventView({ profile, results, comps, reconLookup, eventId, isZh, showAttemptRanks = true, onToggleAttemptRanks, femaleRecordLookup }: Props) {
  const reviewTools = useContext(ReviewToolsContext);
  const t = (zh: string, en: string) => (isZh ? zh : en);
  // 3 选一:成绩(轮次表)/ 趋势(成绩+排名两图)/ 分布。
  // 默认落「成绩」—— 打开项目即见结果表,且 #r- 深链锚点所在的表默认已挂载。
  const [view, setView] = useState<SubSub>('all');
  const [reconFilter, setReconFilter] = useState<ReconFilter>('all');
  const reconFilterItems = [
    { value: 'all' as const, label: tr({ zh: '全部', en: 'All' }) },
    { value: 'recon' as const, label: tr({ zh: '有复盘', en: 'With reconstruction' }) },
    { value: 'timing' as const, label: tr({ zh: '有起拍表', en: 'With pickup/putdown' }) },
  ];
  const [hist, setHist] = useState<PersonRankHistoryResponse | null>(null);
  const [histLoading, setHistLoading] = useState(false);

  useEffect(() => {
    if (view !== 'trend') return;
    let cancelled = false;
    setHist(null);
    setHistLoading(true);
    fetchPersonRankHistory(profile.person.wca_id, eventId)
      .then((j) => { if (!cancelled) setHist(j); })
      .catch(() => { /* server endpoint may not exist yet — chart will simply hide */ })
      .finally(() => { if (!cancelled) setHistLoading(false); });
    return () => { cancelled = true; };
  }, [profile.person.wca_id, eventId, view]);

  // 保持表格输入稳定：头像、排名历史等无关补充数据不能让数百轮成绩重新计算和渲染。
  const compById = useMemo(() => new Map((comps ?? []).map((c) => [c.id, c])), [comps]);
  const eventResults = useMemo(() => (results ?? [])
    .filter((r) => r.event_id === eventId)
    .slice()
    .sort((a, b) => {
      const da = compById.get(a.competition_id)?.start_date ?? '';
      const db = compById.get(b.competition_id)?.start_date ?? '';
      return da.localeCompare(db) || wcaResultRowKey(a).localeCompare(wcaResultRowKey(b));
    }), [results, eventId, compById]);

  if (!results || !comps) return <ContentSkeleton variant="table" />;

  return (
    <div className="wp-byevent">
      <div className="wp-subsubtab-bar">
        <button
          className={`wp-subsubtab-btn ${view === 'all' ? 'is-active' : ''}`}
          onClick={() => setView('all')}
        >{t('成绩', 'Results')}</button>
        {view === 'all' && (
          <span className="wp-section-h-tools">
            {onToggleAttemptRanks && <AttemptRanksToggle active={showAttemptRanks} onToggle={onToggleAttemptRanks} />}
            <CompactSelect<ReconFilter>
              label={reconFilterItems.find((item) => item.value === reconFilter)!.label}
              items={reconFilterItems}
              value={reconFilter}
              onChange={setReconFilter}
              ariaLabel={tr({ zh: '按复盘数据筛选轮次', en: 'Filter rounds by reconstruction data' })}
              variant="plain"
            />
          </span>
        )}
        <button
          className={`wp-subsubtab-btn ${view === 'trend' ? 'is-active' : ''}`}
          onClick={() => setView('trend')}
        >{t('趋势', 'Trend')}</button>
        <button
          className={`wp-subsubtab-btn ${view === 'distviz' ? 'is-active' : ''}`}
          onClick={() => setView('distviz')}
        >{t('分布', 'Distribution')}</button>
        {reviewTools}
      </div>

      {view === 'trend' && (
        <>
          <div className="wp-trend-block">
            <div className="wp-trend-h">{t('成绩趋势', 'Times Trend')}</div>
            <BestChart
              eventId={eventId}
              rows={eventResults}
              compById={compById}
              isZh={isZh}
            />
          </div>
          <div className="wp-trend-block">
            <div className="wp-trend-h">{t('排名趋势', 'Rank Trend')}</div>
            {histLoading && <ContentSkeleton variant="table" />}
            {!histLoading && hist && hist.rows.length > 0 && (
              <RankChart hist={hist} isZh={isZh} />
            )}
            {!histLoading && hist && hist.rows.length === 0 && (
              <div className="wp-empty">{t('暂无年度排名数据', 'No yearly rank data')}</div>
            )}
            {!histLoading && !hist && (
              <div className="wp-empty wp-text-mute">{t('排名数据暂未生成(服务端 stats-build 数据未就绪)', 'Rank history not yet built on server')}</div>
            )}
          </div>
        </>
      )}
      {view === 'distviz' && (
        <DistributionViz wcaId={profile.person.wca_id} eventId={eventId} />
      )}
      {view === 'all' && (
        <EventRoundsList
          wcaId={profile.person.wca_id}
          femaleRecordLookup={femaleRecordLookup}
          personName={profile.person.name}
          personCountry={profile.person.country_iso2}
          rows={eventResults}
          compById={compById}
          results={results}
          comps={comps}
          eventId={eventId}
          reconLookup={reconLookup}
          isZh={isZh}
          showAttemptRanks={showAttemptRanks}
          reconFilter={reconFilter}
        />
      )}
    </div>
  );
}


// ─── 全部成绩 (按比赛倒序的轮次表) ───────────────────────────────────────
// 轮次显示元数据已抽到 utils/wca_round_meta.ts 共用 (ByCompList / 复盘页同场比赛表也用)

const EventRoundsList = memo(function EventRoundsList({
  wcaId, personName, personCountry, rows, compById, results, comps, eventId, reconLookup, isZh, showAttemptRanks = true, reconFilter, femaleRecordLookup,
}: {
  wcaId: string;
  femaleRecordLookup: ReadonlyMap<string, string>;
  personName?: string | null;
  personCountry?: string;
  rows: WcaResultRow[];
  reconFilter: ReconFilter;
  compById: Map<string, WcaCompetition>;
  results: WcaResultRow[];
  comps: WcaCompetition[];
  eventId: string;
  reconLookup: Map<string, ReconAttemptInfo> | null;
  isZh: boolean;
  showAttemptRanks?: boolean;
}) {
  const t = (zh: string, en: string) => (isZh ? zh : en);
  const { map: changeMap, refresh: refreshChanges } = useRowChangeMap(wcaId);
  const myWcaId = useAuthUser()?.wcaId;
  const admin = isAdminWcaId(myWcaId);
  const isOwner = !!myWcaId && myWcaId === wcaId;
  const loggedIn = !!myWcaId;
  // 多盲非官方平均的区域纪录(WR/大洲/NR)查表;仅本项目是多盲时拉取。
  const mbldAvgRecords = useMbldAvgRecords(isMbldEvent(eventId));
  const [editTarget, setEditTarget] = useState<ResultChangeTarget | null>(null);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const expanded = expandedEventId === eventId;
  const resultsBodyId = useId();
  const { bodyRef, changeMetric } = useResultMetricTransition();
  const [singleMetricMode, setSingleMetricMode] = useState<WcaResultMetricMode>('singles');
  const [averageMetricMode, setAverageMetricMode] = useState<WcaResultMetricMode>('avg');
  // 排序:点列头(单次/平均/第 N 把)切 升序→降序→取消;无效成绩(DNF/DNS/空位)永远垫底。
  // key=null → 默认按比赛日期倒序分组;key 非空 → 拉平本项目所有轮次重排,逐行显示比赛名。
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' }>({ key: null, dir: 'asc' });
  const toggleSort = useCallback((key: string) => {
    setSort(prev => prev.key !== key ? { key, dir: 'asc' } : prev.dir === 'asc' ? { key, dir: 'desc' } : { key: null, dir: 'asc' });
  }, []);
  // 切项目时重置排序和展开状态。
  useEffect(() => {
    setSort({ key: null, dir: 'asc' });
    setExpandedEventId(null);
  }, [eventId]);
  // 排序把序号只给前 5 把(head-to-head 等可能有 1~23 把,但只关心前 5)。
  // 用 trimEmptyAttempts 砍掉尾部 0 占位后再量:3 把项目(多盲 / 三四五盲 / 最少步 / 六七阶)
  // 只出 1-3,不再出 4 5 空列。
  const maxAttempts = useMemo(() => Math.min(5, rows.reduce((m, r) => Math.max(m, trimEmptyAttempts(r.attempts ?? []).length), 0)), [rows]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams ? `?${searchParams.toString()}` : '';
  // PR / 名次时间序口径必须用「订正后」的有效值:某把被加 +2(4.43→6.43)后,它本身的名次要按
  // 6.43 算(≈300 名),且后续成绩也不该被那个其实没发生的 4.43 压名次 → 先把变更链叠加到每条结果
  // 的 attempts/best/average 上,再喂 computePrRank。无变更链的结果原样返回(绝大多数)。
  const effResultsForRank = useMemo(() => results.map((r) => {
    const chain = splitChainByStatus(changeMap.get(rowChangeKey(r.competition_id, r.event_id, r.round_type_id))).approved;
    // MBLD 无官方平均 → 用非官方 Mo3 当 average 喂 computePrRank,否则平均列拿不到 PR 名次。
    // 非 MBLD 时 effectiveAverage===r.average,无变更链则原样返回(零拷贝)。
    const baseAvg = effectiveAverage(r, r.event_id);
    if (chain.length === 0) return baseAvg === r.average ? r : { ...r, average: baseAvg };
    return {
      ...r,
      attempts: effectiveAttempts(chain, r.attempts),
      best: effectiveFieldValue(chain, 'best', r.best),
      average: effectiveFieldValue(chain, 'average', baseAvg),
    };
  }), [results, changeMap]);
  // PR / 名次染色只算官方成绩:直播(非官方)行不参与
  const prRank = useMemo(() => computePrRank(effResultsForRank.filter((r) => !r.live), comps), [effResultsForRank, comps]);
  const resultStats = useMemo(() => {
    if (isMbldEvent(eventId)) return null;
    const eventResults = effResultsForRank.filter((result) => result.event_id === eventId);
    const attemptValues = eventResults.flatMap((result) => result.attempts ?? []);
    const singleValues = attemptValues
      .filter((value) => value > 0 && Number.isFinite(value));
    const averageValues = eventResults
      .map((result) => result.average)
      .filter((value) => value > 0 && Number.isFinite(value));
    return {
      counts: {
        prs: countPersonalRecords(eventResults.map((result) => prRank.get(wcaResultRowKey(result)))),
        solves: singleValues.length,
        attempts: attemptValues.filter((value) => Number.isFinite(value) && value !== 0 && value !== -2).length,
      },
      single: { count: singleValues.length, stats: summarizeNumericValues(singleValues) },
      average: { count: averageValues.length, stats: summarizeNumericValues(averageValues) },
    };
  }, [effResultsForRank, eventId, prRank]);
  const mbld = isMbldEvent(eventId);
  const metricRounds = useMemo(() => effResultsForRank
    .filter(result => result.event_id === eventId)
    .map(result => ({
      key: wcaResultRowKey(result),
      competition: result.competition_id,
      date: compById.get(result.competition_id)?.start_date ?? '',
      roundType: result.round_type_id,
      roundOrder: roundChronologicalOrder(result.round_type_id),
      attempts: trimEmptyAttempts(result.attempts ?? []),
      average: result.average,
      live: result.live,
    })), [effResultsForRank, eventId, compById]);
  const metricData = useMemo(() => {
    if (mbld) {
      return {
        values: {
          single: new Map<string, number | null>(),
          average: new Map<string, number | null>(),
        },
        singleOfficialRanks: new Map<string, number | null>(),
        singleLiveRanks: new Map<string, number | null>(),
      };
    }
    const single = computeWcaMetricStatsByRound(metricRounds, singleMetricMode, eventId);
    const hasLiveRounds = metricRounds.some(round => round.live);
    const singleOfficialRanks = hasLiveRounds
      ? computeWcaMetricStatsByRound(metricRounds.filter(round => !round.live), singleMetricMode, eventId).ranks
      : single.ranks;
    return {
      values: {
        single: single.values,
        average: computeWcaMetricByRound(metricRounds, averageMetricMode, eventId),
      },
      singleOfficialRanks,
      singleLiveRanks: single.ranks,
    };
  }, [mbld, metricRounds, singleMetricMode, averageMetricMode, eventId]);
  const metricValues = metricData.values;
  // 直播行另算一份「官方 + 直播」的时间序名次,使直播行的单次/平均/逐把 PR 与官方行同一口径
  // 口径且彼此自洽(最好那把 == 单次列)。只取直播行用,不读官方行 → 不污染官方 PR 标记。
  const prRankLive = useMemo(() =>
    results.some((r) => r.live) ? computePrRank(results, comps) : null,
    [results, comps],
  );
  // 直播行的区域纪录标志(WR/CR/NR)单独从 cubing-live 源取(与 /wca/comp 领奖台同口径);
  // 名次数字优先用本地 prRankLive,cubing pS/pA 仅作兜底(本地无效时)。
  const livePrRanks = useLivePrRanks(rows, wcaId);

  // 按比赛日期倒序,组内按 round_type 顺序(决赛在上).
  const baseSorted = useMemo(() => {
    return rows.slice().sort((a, b) => {
      const ca = compById.get(a.competition_id);
      const cb = compById.get(b.competition_id);
      const da = ca?.start_date ?? '';
      const db = cb?.start_date ?? '';
      if (da !== db) return db.localeCompare(da);
      if (a.competition_id !== b.competition_id) return a.competition_id.localeCompare(b.competition_id);
      return (ROUND_ORDER[a.round_type_id] ?? 99) - (ROUND_ORDER[b.round_type_id] ?? 99);
    });
  }, [rows, compById]);

  // AoXR(跨轮平均)按 (比赛 × 项目) 聚合,与单次/平均同用「订正后」的有效值。
  const aoxrRecords = useAoxrWorldRecords(effResultsForRank.some(r => r.average > 0 && !r.live));
  const aoxrMap = useMemo(
    () => computeAoxr(effResultsForRank, comps, { wcaId, worldRecords: aoxrRecords }),
    [effResultsForRank, comps, wcaId, aoxrRecords],
  );

  // 排序后的展示顺序:key=null 用默认分组序;否则拉平按所选键升/降排,无效(≤0)恒垫底,
  // 平手 / 双无效保持 baseSorted 的时间序(Array.sort 在 V8 稳定).
  const displayRows = useMemo(() => {
    const filtered = reconFilter === 'all' ? baseSorted : baseSorted.filter((r) =>
      (r.attempts ?? []).some((_, i) => {
        const info = findReconForAttempt(reconLookup, r.competition_id, eventId, r.round_type_id, i + 1);
        return reconFilter === 'timing'
          ? info?.pickupTime != null && info?.putdownTime != null
          : info != null && info.recordType !== 'timing';
      })
    );
    if (!sort.key) return filtered;
    const key = sort.key, dir = sort.dir;
    const valOf = (r: WcaResultRow): number => {
      if (key === 'pos') return r.pos;            // 名次:数字越小越好,与单次/平均同向(≤0 垫底)
      if (key === 'single') return mbld ? r.best : (metricValues.single.get(wcaResultRowKey(r)) ?? 0);
      if (key === 'average') return mbld ? effectiveAverage(r, eventId) : (metricValues.average.get(wcaResultRowKey(r)) ?? 0);
      if (key === 'aoxr') return aoxrMap.get(aoxrKey(r.competition_id, eventId))?.value ?? 0;
      return r.attempts?.[Number(key.slice(3))] ?? 0;
    };
    return filtered.slice().sort((a, b) => {
      const va = valOf(a), vb = valOf(b);
      const ia = !(va > 0), ib = !(vb > 0);   // DNF/DNS/空位 = 无效
      if (ia && ib) return 0;
      if (ia) return 1;
      if (ib) return -1;
      return dir === 'asc' ? va - vb : vb - va;
    });
  }, [baseSorted, sort, eventId, mbld, metricValues, aoxrMap, reconFilter, reconLookup]);

  const { previewRows, previewCompetitionIds } = useMemo(() => {
    const previewCompetitionIds = new Set<string>();
    const previewRows = displayRows.filter(({ competition_id }) => {
      if (previewCompetitionIds.has(competition_id)) return true;
      if (previewCompetitionIds.size >= PREVIEW_COMPETITION_LIMIT) return false;
      previewCompetitionIds.add(competition_id);
      return true;
    });
    return { previewRows, previewCompetitionIds };
  }, [displayRows]);
  const visibleRows = expanded ? displayRows : previewRows;
  // 展开后再渐进补齐，避免一次性挂载数百轮成绩。
  const { count, ensureIndex } = useProgressiveCount(
    visibleRows.length,
    `${eventId}|${sort.key ?? ''}|${sort.dir}|${singleMetricMode}|${averageMetricMode}`,
    previewRows.length,
    30,
  );

  // 深链指向预览之外的轮次时先展开，再把目标轮次纳入渐进渲染范围。
  const { setHash } = useHashHighlight({
    resolve: resolveResultRow,
    highlightClass: 'wp-row-target',
    block: 'center',
    reveal: (h) => {
      if (h.split('-').at(-2) !== eventId) return;
      const idx = resultRowIndex(h, visibleRows);
      if (idx >= count) {
        ensureIndex(idx);
        return false;
      }
      if (!expanded && idx < 0 && resultRowIndex(h, displayRows) >= 0) {
        setExpandedEventId(eventId);
        return false;
      }
    },
    deps: [visibleRows, displayRows, count, eventId, expanded],
  });

  // 比赛信息与 AoXR 列跨同场比赛的全部轮次，避免名称和日期单独撑高首轮。
  // 组首行记组大小(= rowSpan),其余行记 0 不出格。
  // 两个约束:① 排序视图(sort.key 非空)行已被拉平打散,同场行不再相邻 → 每行各自出格;
  // ② 渐进渲染只挂前 count 行,合并格不能跨到尚未挂出的行 → 组大小按已挂出的部分截断。
  const aoxrSpans = useMemo(() => {
    const n = Math.min(count, visibleRows.length);
    const spans = new Array<number>(n).fill(1);
    if (sort.key) return spans;
    spans.fill(0);
    for (let i = 0; i < n;) {
      let j = i;
      while (j < n && visibleRows[j].competition_id === visibleRows[i].competition_id) j++;
      spans[i] = j - i;
      i = j;
    }
    return spans;
  }, [visibleRows, count, sort.key]);

  const buildAnchorHref = useCallback((compId: string, roundType: string) =>
    `${pathname}${search}${resultRowHash(compId, eventId, roundType)}`, [pathname, search, eventId]);
  // 整行点击 → 切 hash,只是点 td 空白处生效;内部 Link/button 走自己 (closest 'a, button' 跳过).
  // Next App Router 改 hash 不触发 hashchange,故手动 setHash 让高亮立即生效.
  const selectRow = useCallback((compId: string, roundType: string) => {
    router.replace(buildAnchorHref(compId, roundType), { scroll: false });
    setHash(resultRowHash(compId, eventId, roundType));
  }, [router, buildAnchorHref, setHash, eventId]);
  const handleRowClick = useCallback((e: React.MouseEvent, compId: string, roundType: string) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    selectRow(compId, roundType);
  }, [selectRow]);

  // 已挂载的行在 idle 追加下一批时保持不变，避免每批重新构造数千个成绩按钮。
  const renderRow = useCallback((r: WcaResultRow, showComp: boolean, aoxrSpan: number, reveal: boolean) => {
    const cmp = compById.get(r.competition_id);
    const rowKey = wcaResultRowKey(r);
    const rank = r.live ? prRankLive?.get(rowKey) : prRank.get(rowKey);
    const liveRank = r.live ? livePrRanks.get(rowKey) : null;
    // 直播区域纪录异步返回前不先画 PR,否则 ER/AsR 等会短暂显示成错误的 PR。
    // useLivePrRanks 即使查无区域纪录也会写入空结果,届时才恢复正常 PR 兜底。
    const liveInfoReady = !r.live || livePrRanks.has(rowKey);
    const singleRank = liveInfoReady ? (rank?.singleRank ?? liveRank?.pS ?? null) : null;
    const averageRank = liveInfoReady ? (rank?.averageRank ?? liveRank?.pA ?? null) : null;
    const metricRank = (r.live ? metricData.singleLiveRanks : metricData.singleOfficialRanks).get(rowKey) ?? null;
    // 直播行的区域纪录(NR/WR/CR)与 /wca/comp 结果表同口径,优先于 PR 标志。
    const baseSingleRecord = r.regional_single_record || (liveRank?.singleTag || null);
    // 多盲非官方平均:WCA 无 regional_average_record,改查站内自算的 WR/大洲/NR 标签。
    const mbldAvgRec = isMbldEvent(eventId)
      ? mbldAvgRecords?.get(mbldAvgRecordKey(wcaId, r.competition_id, eventId, r.round_type_id)) ?? null
      : null;
    const baseAverageRecord = r.regional_average_record || mbldAvgRec || (liveRank?.averageTag || null);
    // 拆 status:approved 进有效值显示;pending 仅作「待审核」标记(不改官方值)。
    const { approved: chain, pending } = splitChainByStatus(changeMap.get(rowChangeKey(r.competition_id, eventId, r.round_type_id)));
    const oldBest = changeChainOldValues(chain, 'best');
    const oldAvg = changeChainOldValues(chain, 'average');
    const oldPos = changeChainOldValues(chain, 'pos');
    const effPos = effectiveFieldValue(chain, 'pos', r.pos);
    const hasChange = chain.length > 0;
    // 当前有效值 = WCA 值叠加变更链最新(行内改某次后即时反映)
    const effBest = effectiveFieldValue(chain, 'best', r.best);
    const effAvg = effectiveFieldValue(chain, 'average', effectiveAverage(r, eventId));
    const singleRecord = personResultRecord(femaleRecordLookup, r, 's', effBest, baseSingleRecord);
    const averageRecord = personResultRecord(femaleRecordLookup, r, 'a', effAvg, baseAverageRecord);
    // Official or matched historical records supersede provisional live suppression.
    const singleKeatoned = r.regional_single_record || singleRecord !== baseSingleRecord ? null : (liveRank?.singleKeatoned ?? null);
    const averageKeatoned = r.regional_average_record || averageRecord !== baseAverageRecord ? null : (liveRank?.averageKeatoned ?? null);
    const effAttempts = effectiveAttempts(chain, r.attempts);
    // 超过表格列数的轮次逐把展示统计，避免把后续成绩的统计挤进首行或底部空行。
    const hasWrappedAttempts = trimEmptyAttempts(effAttempts).length > maxAttempts;
    // 「#」开 + 该轮有复盘(带 stm/tps)→ 详细成绩下补 STM/TPS 两行,轮次列同步出两行标签。
    const hasReconStats = showAttemptRanks && rowHasReconStats(reconLookup, r.competition_id, eventId, r.round_type_id, effAttempts.length);
    const hasTimingStats = showAttemptRanks && effAttempts.some((_, i) => {
      const info = findReconForAttempt(reconLookup, r.competition_id, eventId, r.round_type_id, i + 1);
      return info?.pickupTime != null && info?.putdownTime != null;
    });
    const attemptOlds = effAttempts.map((_, i) => attemptOldValues(chain, i));
    const speedUnit = eventId === 'sq1' ? 'SPS' : 'TPS';
    // 平均 STM / 平均 TPS(Ao5 去尾均值),5 把全有复盘才给值,展示在平均列下方两行。
    const roundAvg = hasReconStats && !hasWrappedAttempts ? computeReconRoundAvg(reconLookup, r.competition_id, eventId, r.round_type_id) : null;
    return (
      <tr
        key={rowKey}
        id={`r-${r.competition_id}-${eventId}-${r.round_type_id}`}
        data-result-reveal={reveal ? true : undefined}
        style={attemptHistoryStyle(attemptOlds)}
        className={`wp-row-anchorable ${showComp ? 'wp-row-comp-first' : ''} ${hasChange ? 'wp-row-changed' : ''} ${r.live ? 'wp-row-live' : ''} ${hasReconStats || hasTimingStats ? 'wp-row-has-recon-stats' : ''}`}
        onClick={(e) => handleRowClick(e, r.competition_id, r.round_type_id)}
      >
        {aoxrSpan > 0 && <td className="wp-cell-comp" rowSpan={aoxrSpan}>
          {showComp && cmp && (
            <>
              <Link
                {...compLinkProps(cmp.id, { event: eventId, round: r.round_type_id, view: 'result' })}
                className="wp-bycomp-name"
              ><CompCell compId={cmp.id} compName={cmp.name} isZh={isZh} date={cmp.start_date} noFlag /></Link>
              <div className="wp-cell-comp-date wp-cell-comp-date-with-flag">
                <CompetitionFlag compId={cmp.id} country={cmp.country_iso2} />
                <span>{formatDateRangeIso(cmp.start_date, cmp.end_date)}</span>
              </div>
            </>
          )}
          {showComp && !cmp && r.competition_id}
        </td>}
        <td>
          <span className="wp-round-cell">
            <span className="wp-round-head">
              <Link
                href={buildAnchorHref(r.competition_id, r.round_type_id)}
                replace
                scroll={false}
                onClick={() => setHash(resultRowHash(r.competition_id, eventId, r.round_type_id))}
                className={`wp-round-tag wp-round-tag-link ${roundClass(r.round_type_id)}`}
                title={tr({ zh: '复制到链接', en: 'Copy link to this row' })}
              >
                {resultRoundLabel(r)}
              </Link>
              <PendingProposals pending={pending} eventId={eventId} isAdmin={admin} onModerated={refreshChanges} />
            </span>
            {hasReconStats && !hasWrappedAttempts && (
              <>
                <span className="wp-round-sublabel">STM</span>
                <span className="wp-round-sublabel">{speedUnit}</span>
              </>
            )}
            {hasTimingStats && !hasWrappedAttempts && <>
              <span className="wp-round-sublabel">{tr({ zh: '起表', en: 'Pickup' })}</span>
              <span className="wp-round-sublabel">{tr({ zh: '拍表', en: 'Putdown' })}</span>
              <span className="wp-round-sublabel">{tr({ zh: '起拍', en: 'Pickup + putdown' })}</span>
            </>}
          </span>
        </td>
        <td className={`wp-cell-pos ${effPos === 1 ? 'wp-pos-first' : ''} ${oldPos.length > 0 ? 'wp-cell-changed' : ''}`}>
          <span className="record-num-cell">
            <ResultChangeChain oldValues={oldPos} eventId={eventId} kind="pos" note={chain?.[chain.length - 1]?.note} />
            {resultPlacement(effPos, r.dual_round_pos)}
          </span>
        </td>
        <td className={`wp-cell-result ${mbld ? 'wp-cell-result--mbld' : ''} ${(mbld || singleMetricMode === 'singles') && oldBest.length > 0 ? 'wp-cell-changed' : ''}`}>
          {mbld || singleMetricMode === 'singles' ? (
            <span className="record-num-cell">
              <ResultChangeChain oldValues={oldBest} eventId={eventId} kind="single" note={chain?.[chain.length - 1]?.note} />
              {formatWcaResult(effBest, eventId, 'single')}
              {singleKeatoned
                ? <RecordBadge record={singleRecord} iso2={personCountry} keatoned={singleKeatoned} keatonedEventId={eventId} variant="inline" />
                : singleRecord
                  ? <RecordBadge record={singleRecord} iso2={personCountry} variant="inline" />
                  : singleRank
                    ? <RecordBadge record={singleRank === 1 ? 'PR' : `PR${singleRank}`} variant="inline" />
                    : null}
            </span>
          ) : (
            <span className="record-num-cell">
              {formatMetricValue(metricValues.single.get(rowKey), eventId, singleMetricMode)}
              {metricRank
                ? <RecordBadge record={metricRank === 1 ? 'PR' : `PR${metricRank}`} variant="inline" />
                : null}
            </span>
          )}
        </td>
        <td className={`wp-cell-result ${(mbld || averageMetricMode === 'avg') && oldAvg.length > 0 ? 'wp-cell-changed' : ''}`}>
          {!mbld && averageMetricMode !== 'avg' ? (
            formatMetricValue(metricValues.average.get(rowKey), eventId, averageMetricMode)
          ) : roundAvg ? (
            <span className="wp-avg-cell">
              <AverageValueCell
                effAvg={effAvg}
                attempts={effAttempts}
                eventId={eventId}
                averageRecord={averageRecord}
                averageKeatoned={averageKeatoned}
                averageRank={averageRank}
                personCountry={personCountry}
                oldValues={oldAvg}
                note={chain?.[chain.length - 1]?.note}
                decimalAlign
              />
              <AvgDec text={roundAvg.stm.toFixed(2)} variant="sub" />
              <AvgDec text={roundAvg.tps.toFixed(2)} variant="sub" />
            </span>
          ) : (
            <AverageValueCell
              effAvg={effAvg}
              attempts={effAttempts}
              eventId={eventId}
              averageRecord={averageRecord}
              averageKeatoned={averageKeatoned}
              averageRank={averageRank}
              personCountry={personCountry}
              oldValues={oldAvg}
              note={chain?.[chain.length - 1]?.note}
            />
          )}
        </td>
        <td className={`wp-cell-attempts ${isMbldEvent(eventId) ? 'wp-cell-attempts--mbld' : ''} ${showAttemptRanks ? '' : 'wp-cell-attempts--center'}`}>
          <AttemptsList
            attempts={effAttempts}
            best={effBest}
            eventId={eventId}
            compId={r.competition_id}
            roundTypeId={r.round_type_id}
            reconLookup={reconLookup}
            isZh={isZh}
            admin={admin}
            isOwner={isOwner}
            canEdit={loggedIn}
            onEditRecord={admin ? () => setEditTarget({
              wcaId,
              competitionId: r.competition_id,
              eventId,
              roundTypeId: r.round_type_id,
              resultId: r.id ?? null,
              currentAttempts: effAttempts,
              currentBest: effBest,
              currentAverage: effAvg,
              currentSingleRecord: r.regional_single_record ?? null,
              currentAverageRecord: r.regional_average_record ?? null,
              personName: personName ?? null,
              compName: cmp?.name ?? null,
            }) : undefined}
            personId={wcaId}
            personName={personName ?? ''}
            personCountry={personCountry}
            compName={cmp?.name ?? ''}
            compCountry={cmp?.country_iso2}
            compDate={cmp?.start_date}
            attemptOlds={attemptOlds}
            penalties={effectiveAttemptPenalties(chain)}
            penaltyNote={effectiveAttemptPenaltyNote(chain)}
            attemptVideos={effectiveAttemptVideos(chain)}
            pendingVideos={pendingAttemptVideos(chain)}
            onAddVideo={(index, url) =>
              recordAttemptVideos({
                target: { wcaId, competitionId: r.competition_id, eventId, roundTypeId: r.round_type_id, resultId: r.id ?? null },
                currentAttempts: effAttempts,
                index, videoUrl: url, existingChain: chain, propose: !admin,
              }).then(refreshChanges)
            }
            attemptRanks={showAttemptRanks ? (rank?.attemptRanks ?? null) : null}
            singleRecord={showAttemptRanks ? singleRecord : null}
            showReconStats={hasReconStats}
            showTimingStats={hasTimingStats}
            cols={maxAttempts}
            onEdit={(index, newValue, note) =>
              recordAttemptEdit({
                target: { wcaId, competitionId: r.competition_id, eventId, roundTypeId: r.round_type_id, resultId: r.id ?? null },
                currentAttempts: effAttempts, currentBest: effBest, currentAverage: effAvg,
                index, newValue, note,
              }).then(refreshChanges)
            }
            onSetOriginal={(index, originalValue, note) =>
              recordAttemptOriginal({
                target: { wcaId, competitionId: r.competition_id, eventId, roundTypeId: r.round_type_id, resultId: r.id ?? null },
                currentAttempts: effAttempts, currentBest: effBest, currentAverage: effAvg,
                index, originalValue, note, existingChain: chain, propose: !admin,
              }).then(refreshChanges)
            }
            onSetPenalty={(index, penaltyCs, note) =>
              recordAttemptPenalty({
                target: { wcaId, competitionId: r.competition_id, eventId, roundTypeId: r.round_type_id, resultId: r.id ?? null },
                currentAttempts: effAttempts,
                index, penaltyCs, note, existingChain: chain, propose: !admin && !isOwner,
              }).then(refreshChanges)
            }
          />
        </td>
        {aoxrSpan > 0 && (
          <td className="wp-cell-aoxr" rowSpan={aoxrSpan}>
            <AoxrValue cell={aoxrMap.get(aoxrKey(r.competition_id, eventId))} eventId={eventId} />
          </td>
        )}
      </tr>
    );
  }, [compById, prRankLive, prRank, livePrRanks, metricData, eventId, mbldAvgRecords,
    wcaId, changeMap, femaleRecordLookup, showAttemptRanks, reconLookup, handleRowClick,
    isZh, buildAnchorHref, setHash, admin, refreshChanges, mbld, singleMetricMode,
    personCountry, metricValues, averageMetricMode, isOwner, loggedIn, personName, aoxrMap, maxAttempts]);

  if (displayRows.length === 0) return <div className="wp-empty">{reconFilter === 'all'
    ? tr({ zh: '暂无成绩', en: 'No results yet' })
    : reconLookup == null
      ? <LoadingIndicator>{tr({ zh: '正在加载复盘数据…', en: 'Loading reconstruction data…' })}</LoadingIndicator>
      : tr({ zh: '没有符合条件的轮次', en: 'No matching rounds' })}</div>;

  const timingStats = computeReconTimingMean(reconLookup, eventId);
  const grouped = !sort.key;
  // 分组视图:同一比赛只在首行展示比赛名 + 日期;排序视图:逐行都展示(已打散).
  // 列头排序按钮的方向箭头(全站统一 components/SortArrow)。
  const sortArrow = (key: string) =>
    <SortArrow active={sort.key === key} dir={sort.dir} size={14} showInactive />;
  const metricItemsByKey = new Map(WCA_RESULT_METRIC_OPTIONS.map(option => [option.key, {
    value: option.key,
    label: t(option.zh, option.en),
  }]));
  const singleMetricItems = WCA_SINGLE_METRIC_KEYS.map(key => metricItemsByKey.get(key) ?? { value: key, label: key });
  const averageMetricItems = WCA_AVERAGE_METRIC_KEYS.map(key => metricItemsByKey.get(key) ?? { value: key, label: key });
  const selectedSingleMetric = metricItemsByKey.get(singleMetricMode)
    ?? { value: 'singles' as const, label: t('单次', 'Single') };
  const selectedAverageMetric = metricItemsByKey.get(averageMetricMode)
    ?? { value: 'avg' as const, label: t('平均', 'Average') };

  return (
    <>
      {resultStats && (resultStats.single.count > 0 || resultStats.average.count > 0) && (
        <div
          aria-label={tr({ zh: '成绩计数与波动统计', en: 'Result counts and variation statistics' })}
          className="wp-attempt-stats"
        >
          <span><span>PR</span><strong>{resultStats.counts.prs}</strong></span>
          <span><span>{tr({ zh: '复原', en: 'Solves' })}</span><strong>{resultStats.counts.solves}</strong></span>
          <span><span>{tr({ zh: '尝试', en: 'Attempts' })}</span><strong>{resultStats.counts.attempts}</strong></span>
          {resultStats.single.count > 0 && (
            <>
              <span><span>{tr({ zh: '单次 σ', en: 'Single σ' })}</span><strong>{resultStats.single.stats ? formatResultStdDev(resultStats.single.stats.sd, eventId, 'single') : '—'}</strong></span>
              <span><span>{tr({ zh: '单次总数', en: 'Single count' })}</span><strong>{resultStats.single.count}</strong></span>
            </>
          )}
          {resultStats.average.count > 0 && (
            <>
              <span><span>{tr({ zh: '平均 σ', en: 'Average σ' })}</span><strong>{resultStats.average.stats ? formatResultStdDev(resultStats.average.stats.sd, eventId, 'average') : '—'}</strong></span>
              <span><span>{tr({ zh: '平均总数', en: 'Average count' })}</span><strong>{resultStats.average.count}</strong></span>
            </>
          )}
          <span title={tr({ zh: '起表到第一步的算术平均耗时', en: 'Arithmetic mean from timer start to first move' })}><span>{tr({ zh: '起表', en: 'Pickup' })}</span><strong>{timingStats.pickup == null ? '—' : `${timingStats.pickup.toFixed(3)}s`}</strong></span>
          <span title={tr({ zh: '最后一步到拍表的算术平均耗时', en: 'Arithmetic mean from last move to timer stop' })}><span>{tr({ zh: '拍表', en: 'Putdown' })}</span><strong>{timingStats.putdown == null ? '—' : `${timingStats.putdown.toFixed(3)}s`}</strong></span>
          <span title={tr({ zh: '起表与拍表的平均耗时之和', en: 'Sum of mean pickup and putdown durations' })}><span>{tr({ zh: '起拍表', en: 'Pickup + putdown' })}</span><strong>{timingStats.pickup == null || timingStats.putdown == null ? '—' : `${(timingStats.pickup + timingStats.putdown).toFixed(3)}s`}</strong></span>
          <span><span>{tr({ zh: '起拍表样本', en: 'Pickup/putdown samples' })}</span><strong>{reconLookup == null ? '—' : timingStats.count}</strong></span>
        </div>
      )}
      {/* sticky 列头吸顶:复用全站共用工具(sticky-scroll + sticky-thead,见 components/sticky-table.css)。 */}
      <div className="sticky-scroll">
      <table className="wp-bycomp-table sticky-thead">
        <thead>
          <tr>
            <th>{t('比赛', 'Competition')}</th>
            <th>
              <span className="wp-th-info">
                {t('轮次', 'Round')}
                <InfoTooltip content={tr(PERSON_ROUND_HINT)} />
              </span>
            </th>
            <th className="wp-th-narrow">
              <button type="button" className={`wp-sort-th ${sort.key === 'pos' ? 'is-active' : ''}`}
                onClick={() => toggleSort('pos')} title={t('按排名排序', 'Sort by placement')}>
                {t('排名', 'Pos')}{sortArrow('pos')}
              </button>
            </th>
            <th>
              {mbld ? (
                <button type="button" className={`wp-sort-th ${sort.key === 'single' ? 'is-active' : ''}`}
                  onClick={() => toggleSort('single')} title={t('按单次排序', 'Sort by single')}>
                  {t('单次', 'Single')}{sortArrow('single')}
                </button>
              ) : (
                <span className="wp-metric-th">
                  <CompactSelect<WcaResultMetricMode>
                    label={selectedSingleMetric.label}
                    items={singleMetricItems}
                    value={singleMetricMode}
                    onChange={(mode) => {
                      if (mode === singleMetricMode) return;
                      changeMetric(() => setSingleMetricMode(mode));
                    }}
                    ariaLabel={t('选择单次统计', 'Select single metric')}
                    variant="plain"
                  />
                  <button
                    type="button"
                    className={`wp-sort-th wp-metric-sort ${sort.key === 'single' ? 'is-active' : ''}`}
                    onClick={() => toggleSort('single')}
                    title={t(`按${selectedSingleMetric.label}排序`, `Sort by ${selectedSingleMetric.label}`)}
                    aria-label={t(`按${selectedSingleMetric.label}排序`, `Sort by ${selectedSingleMetric.label}`)}
                  >
                    {sortArrow('single')}
                  </button>
                </span>
              )}
            </th>
            <th>
              {mbld ? (
                <button type="button" className={`wp-sort-th ${sort.key === 'average' ? 'is-active' : ''}`}
                  onClick={() => toggleSort('average')} title={t('按平均排序', 'Sort by average')}>
                  {t('平均', 'Avg')}<UnofficialMark />{sortArrow('average')}
                </button>
              ) : (
                <span className="wp-metric-th">
                  <CompactSelect<WcaResultMetricMode>
                    label={selectedAverageMetric.label}
                    items={averageMetricItems}
                    value={averageMetricMode}
                    onChange={(mode) => {
                      if (mode === averageMetricMode) return;
                      changeMetric(() => setAverageMetricMode(mode));
                    }}
                    ariaLabel={t('选择平均统计', 'Select average metric')}
                    variant="plain"
                  />
                  <button
                    type="button"
                    className={`wp-sort-th wp-metric-sort ${sort.key === 'average' ? 'is-active' : ''}`}
                    onClick={() => toggleSort('average')}
                    title={t(`按${selectedAverageMetric.label}排序`, `Sort by ${selectedAverageMetric.label}`)}
                    aria-label={t(`按${selectedAverageMetric.label}排序`, `Sort by ${selectedAverageMetric.label}`)}
                  >
                    {sortArrow('average')}
                  </button>
                </span>
              )}
            </th>
            <th className="wp-th-attempts">
              <span className="wp-att-head" style={{ '--att-cols': maxAttempts } as React.CSSProperties}>
                {maxAttempts > 0 && (
                  <span className="wp-att-sort">
                    {Array.from({ length: maxAttempts }, (_, i) => (
                      <button key={i} type="button"
                        className={`wp-att-sort-i ${sort.key === `att${i}` ? 'is-active' : ''}`}
                        onClick={() => toggleSort(`att${i}`)}
                        title={t(`按第 ${i + 1} 把排序`, `Sort by attempt ${i + 1}`)}>
                        {i + 1}{sortArrow(`att${i}`)}
                      </button>
                    ))}
                  </span>
                )}
              </span>
            </th>
            <th className="wp-th-aoxr">
              <span className="wp-th-info">
                <button type="button" className={`wp-sort-th ${sort.key === 'aoxr' ? 'is-active' : ''}`}
                  onClick={() => toggleSort('aoxr')} title={t('按 AOXR 排序', 'Sort by AOXR')}>
                  AoXR{sortArrow('aoxr')}
                </button>
                <InfoTooltip content={aoxrHint()} />
              </span>
            </th>
          </tr>
        </thead>
        <tbody ref={bodyRef} id={resultsBodyId}>
          {visibleRows.slice(0, count).map((row, index) => (
            <EventResultRow
              key={wcaResultRowKey(row)}
              row={row}
              showComp={!grouped || index === 0 || row.competition_id !== visibleRows[index - 1].competition_id}
              aoxrSpan={aoxrSpans[index]}
              reveal={expanded && !previewCompetitionIds.has(row.competition_id)}
              render={renderRow}
            />
          ))}
        </tbody>
      </table>
      {editTarget && (
        <ResultChangeEditor
          target={editTarget}
          existingChanges={changeMap.get(rowChangeKey(editTarget.competitionId, editTarget.eventId, editTarget.roundTypeId)) ?? []}
          onClose={() => setEditTarget(null)}
          onSaved={() => refreshChanges()}
        />
      )}
      </div>
      {!expanded && previewRows.length < displayRows.length && (
        <div className="wp-results-expand">
          <MoreToggle expanded={false} aria-controls={resultsBodyId} onToggle={() => setExpandedEventId(eventId)}>
            {tr({ zh: '展开', en: 'Show all' })}
          </MoreToggle>
        </div>
      )}
    </>
  );
});

const EventResultRow = memo(function EventResultRow({ row, showComp, aoxrSpan, reveal, render }: {
  row: WcaResultRow;
  showComp: boolean;
  aoxrSpan: number;
  reveal: boolean;
  render: (row: WcaResultRow, showComp: boolean, aoxrSpan: number, reveal: boolean) => React.ReactNode;
}) {
  return render(row, showComp, aoxrSpan, reveal);
});

function formatMetricValue(value: number | null | undefined, eventId: string, mode: WcaResultMetricMode): string {
  if (value === null || value === undefined || value <= 0) return '—';
  return formatWcaResult(value, eventId, WCA_AVERAGE_METRIC_KEYS.includes(mode) ? 'average' : 'single');
}

function formatResultStdDev(sd: number, eventId: string, kind: 'single' | 'average'): string {
  // FMC single values are whole moves, while FMC averages use moves × 100.
  if (eventId === '333fm' && kind === 'single') return sd.toFixed(2);
  return formatWcaResult(Math.round(sd), eventId, kind);
}

// ─── 最佳成绩 折线图 ─────────────────────────────────────────────────
function BestChart({
  eventId, rows, compById, isZh,
}: {
  eventId: string;
  rows: WcaResultRow[];
  compById: Map<string, WcaCompetition>;
  isZh: boolean;
}) {
  const t = (zh: string, en: string) => (isZh ? zh : en);
  const isMbld = eventId === '333mbf';
  const isFmc  = eventId === '333fm';

  // PR 检测 + axis 值映射(toAxisValue 把 FMC moves / MBLD score 转成统一刻度)
  let bestSingle = Infinity;
  let bestAvg = Infinity;
  const points = rows.map((r) => {
    const sAxis = r.best > 0 ? toAxisValue(r.best, eventId, 'single') : null;
    const avgVal = effectiveAverage(r, eventId); // MBLD 用非官方 Mo3
    const aAxis = avgVal > 0 ? toAxisValue(avgVal, eventId, 'average') : null;
    let prS = false, prA = false;
    if (sAxis !== null && sAxis < bestSingle) { prS = true; bestSingle = sAxis; }
    if (aAxis !== null && aAxis < bestAvg)    { prA = true; bestAvg = aAxis; }
    return { r, sAxis, aAxis, prS, prA };
  }).filter((p) => p.sAxis !== null || p.aAxis !== null);

  if (points.length === 0) return <div className="wp-empty">{t('暂无成绩', 'No data')}</div>;

  const xData = points.map((_, i) => String(i + 1));
  const interval = points.length > 12 ? Math.ceil(points.length / 10) : 0;
  const singleLabel = t('单次', 'Single');
  // MBLD 平均为非官方 Mo3,图例直接标明,省去图内额外标记
  const avgLabel    = isMbld ? t('平均(非官方 Mo3)', 'Avg (unofficial Mo3)') : t('平均', 'Avg');

  const PR_RED = '#ef4444';
  const SINGLE_COLOR = '#3b82f6';
  const AVG_COLOR    = '#22c55e';
  // 用 markPoint 单独叠加 PR 红 dot — echarts 在 data 多时自动隐藏 line symbol
  const mkPRMarks = (key: 'sAxis' | 'aAxis', prKey: 'prS' | 'prA') =>
    points.flatMap((p, i) => {
      const v = p[key];
      return p[prKey] && v !== null ? [{ coord: [i, v] }] : [];
    });

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params: Array<{ dataIndex: number }>) => {
        if (!params || params.length === 0) return '';
        const p = points[params[0]!.dataIndex];
        if (!p) return '';
        const cmp = compById.get(p.r.competition_id);
        let tip = cmp ? `<strong>${localizeCompName(cmp.id, cmp.name, isZh)}</strong><br/>` : '';
        if (p.sAxis !== null) {
          const pr = p.prS ? ` <span style="color:${PR_RED}">PR</span>` : '';
          tip += `<span style="display:inline-block;width:10px;height:10px;background:${SINGLE_COLOR};border-radius:50%;margin-right:6px;vertical-align:middle"></span>${singleLabel}: ${formatWcaResult(p.r.best, eventId, 'single')}${pr}<br/>`;
        }
        if (p.aAxis !== null) {
          const pr = p.prA ? ` <span style="color:${PR_RED}">PR</span>` : '';
          tip += `<span style="display:inline-block;width:10px;height:10px;background:${AVG_COLOR};border-radius:50%;margin-right:6px;vertical-align:middle"></span>${avgLabel}: ${formatWcaResult(effectiveAverage(p.r, eventId), eventId, 'average')}${pr}<br/>`;
        }
        return tip;
      },
    },
    legend: { data: [singleLabel, avgLabel], top: 0 },
    grid: { left: '3%', right: '4%', bottom: 70, top: 40, containLabel: true },
    xAxis: {
      type: 'category',
      data: xData,
      axisLabel: { interval, show: false }, // 比赛序号意义不大
    },
    yAxis: {
      type: 'value',
      splitLine: { show: false }, // 去掉横向网格白线
      axisLabel: {
        formatter: (val: number) => {
          if (isFmc || isMbld) return String(val.toFixed(0));
          return formatTime(val);
        },
      },
    },
    dataZoom: [
      { type: 'inside', xAxisIndex: 0, start: 0, end: 100 },
      { type: 'slider', xAxisIndex: 0, height: 20, bottom: 20, start: 0, end: 100 },
    ],
    series: [
      {
        name: singleLabel,
        type: 'line', smooth: true,
        showSymbol: false,
        itemStyle: { color: SINGLE_COLOR },
        lineStyle: { color: SINGLE_COLOR },
        data: points.map((p) => p.sAxis),
        connectNulls: false,
        // single PR: 实心红圆
        markPoint: {
          symbol: 'circle', symbolSize: 9,
          itemStyle: { color: PR_RED, borderColor: '#fff', borderWidth: 1.5 },
          label: { show: false },
          data: mkPRMarks('sAxis', 'prS'),
        },
      },
      {
        name: avgLabel,
        type: 'line', smooth: true,
        showSymbol: false,
        itemStyle: { color: AVG_COLOR },
        lineStyle: { color: AVG_COLOR },
        data: points.map((p) => p.aAxis),
        connectNulls: false,
        // avg PR: 红色钻石,跟 single 圆形区分,即使位置重叠也认得出
        markPoint: {
          symbol: 'diamond', symbolSize: 11,
          itemStyle: { color: PR_RED, borderColor: '#fff', borderWidth: 1.5 },
          label: { show: false },
          data: mkPRMarks('aAxis', 'prA'),
        },
      },
    ],
  };

  return (
    <div style={{ height: 400 }}>
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
    </div>
  );
}

// 把 raw 值映射到 chart Y 轴(秒为主).
// FMC single = 步数;FMC avg = moves×100 → 步数;MBLD = points (越高越好,反向).
function toAxisValue(v: number, eventId: string, kind: 'single' | 'average'): number {
  if (eventId === '333fm') {
    if (kind === 'single') return v;
    return v / 100;
  }
  if (eventId === '333mbf') {
    // 0DDTTTTTMM: diff = 99 - DD, score = solved - missed = diff
    const s = String(v).padStart(10, '0');
    const dd = parseInt(s.slice(1, 3), 10);
    const diff = 99 - dd;
    // chart Y 轴用"被减分"作为时间替代:轴反向时不爽 — 直接 100 - score 让"越往下越好"
    return 100 - diff;
  }
  return v / 100; // centiseconds → seconds
}

function formatTime(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}:${s.toFixed(2).padStart(5, '0')}`;
  }
  return sec.toFixed(2);
}

// ─── 历史成绩排名 折线图 ──────────────────────────────────────────────
// echarts 版,直接 fork 自 cubing.pro `ResultWIthEventRankingTimers.tsx` (GPL-3.0)
// 6 条 series (NR/CR/WR × single/avg) + dataZoom slider + 触摸 + tooltip
function RankChart({ hist, isZh }: { hist: PersonRankHistoryResponse; isZh: boolean }) {
  const t = (zh: string, en: string) => (isZh ? zh : en);

  const rows = hist.rows.slice().sort(
    (a, b) => (a.year * 12 + (a.month ?? 0)) - (b.year * 12 + (b.month ?? 0))
  );
  if (rows.length === 0) return null;

  const xData = rows.map((r) =>
    r.month !== undefined ? `${r.year}-${String(r.month).padStart(2, '0')}` : String(r.year)
  );

  const series = [
    { key: 'singleCountryRank',   label: t('单次-NR', 'Single-NR'), color: '#1f3f78' },
    { key: 'singleContinentRank', label: t('单次-CR', 'Single-CR'), color: '#6ab15a' },
    { key: 'singleWorldRank',     label: t('单次-WR', 'Single-WR'), color: '#c39316' },
    { key: 'avgCountryRank',      label: t('平均-NR', 'Avg-NR'),    color: '#b71234' },
    { key: 'avgContinentRank',    label: t('平均-CR', 'Avg-CR'),    color: '#5fa3c7' },
    { key: 'avgWorldRank',        label: t('平均-WR', 'Avg-WR'),    color: '#2c7a4b' },
  ] as const;
  type RankKey = typeof series[number]['key'];

  const seriesData = (key: RankKey) =>
    rows.map((r) => {
      const v = r[key];
      return v !== null && v > 0 ? v : null;
    });

  const interval = rows.length > 12 ? Math.ceil(rows.length / 10) : 0;

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params: Array<{ dataIndex: number; name: string }>) => {
        if (!params || params.length === 0) return '';
        const idx = params[0]!.dataIndex;
        const getPrev = (key: RankKey, currIdx: number): number | null => {
          for (let i = currIdx - 1; i >= 0; i--) {
            const v = rows[i]![key];
            if (v !== null && v > 0) return v;
          }
          return null;
        };
        let tip = `<strong>${params[0]!.name}</strong><br/>`;
        for (const s of series) {
          const v = rows[idx]![s.key];
          if (v === null || v <= 0) continue;
          const prev = getPrev(s.key, idx);
          let change = '';
          if (prev !== null) {
            const diff = prev - v;
            if (diff > 0)      change = ` <span style="color:#22c55e">↑${diff}</span>`;
            else if (diff < 0) change = ` <span style="color:#ef4444">↓${-diff}</span>`;
          }
          tip += `<span style="display:inline-block;width:10px;height:10px;background:${s.color};border-radius:50%;margin-right:6px;vertical-align:middle"></span>${s.label}: ${v}${change}<br/>`;
        }
        return tip;
      },
    },
    legend: {
      data: series.map((s) => s.label),
      top: 0,
      type: 'scroll',
    },
    grid: { left: '3%', right: '4%', bottom: 70, top: 40, containLabel: true },
    xAxis: {
      type: 'category',
      data: xData,
      axisLabel: { rotate: -45, interval },
    },
    yAxis: {
      type: 'value',
      name: t('排名', 'Rank'),
      inverse: false, // 0 在底,大数在顶 — 同 cubing.pro
      min: 0,
      max: (val: { max: number }) => Math.ceil(val.max * 1.1),
      splitLine: { show: false }, // 去掉横向网格白线
    },
    dataZoom: [
      { type: 'inside', xAxisIndex: 0, start: 0, end: 100 },
      { type: 'slider', xAxisIndex: 0, height: 20, bottom: 20, start: 0, end: 100 },
    ],
    series: series.map((s) => ({
      name: s.label,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 5,
      itemStyle: { color: s.color },
      lineStyle: { color: s.color },
      data: seriesData(s.key),
      connectNulls: false,
    })),
  };

  return (
    <div style={{ height: 400 }}>
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
    </div>
  );
}
