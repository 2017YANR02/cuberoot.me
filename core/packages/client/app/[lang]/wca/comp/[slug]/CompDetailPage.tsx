'use client';
import { ClientLoadStatus } from '@/components/StartupStatus';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useWcaTeams } from '@/hooks/useWcaTeams';
import { ListSelect } from '@/components/ListSelect';
import { wcaTeamSelectItems } from '@/components/wca-team-select-items';
import { currentEntryHref } from '@/lib/entry-navigation';
import PageHeading from '@/components/PageHeading';
import MoreToggle from '@/components/MoreToggle';
import { WcaPersonIdentity } from '@/components/WcaPersonIdentity';
import PersonLink from '@/components/PersonLink';
import { competitionFetch, CompetitionVerificationRequired, ensureCompetitionAccess } from '@/lib/competition-access';

/**
 * /wca/comp/[slug] — full port of packages/client-vite/src/pages/comp/CompDetailPage.tsx.
 * Live WS (cubing.com + WCA Live) + Psych Sheet + record badges + round/cuber modals.
 */
import { useEffect, useMemo, useState, useCallback, useRef, memo, startTransition, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { flushSync } from 'react-dom';
import { runViewTransition } from '@/lib/view-transition';
import Link from '@/components/AppLink';
import { usePathname } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useQueryState, parseAsString, parseAsStringEnum } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { X as XIcon, RefreshCw, Info, Copy, Radio, ArrowUp, ArrowDown, Ban, Download, Calculator, TrainFront, Ellipsis } from '@app-foundation/icons/lucide';
import { Flag } from '@/components/Flag';
import { RecordBadge } from '@/components/RecordBadge';
import { RecentRecordsList } from '@/components/RecentRecords';
import { summarizeCompRecords } from '@/lib/comp-records';
import { SearchInput } from '@/components/SearchInput';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { useModalBackdrop } from '@/hooks/useModalDismiss';
import { useCopy } from '@/hooks/useCopy';
import { Tooltip } from '@/components/Tooltip';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import '@cuberoot/timer-ui/compact-select.css';
import { stripRecordNewsPrefix } from '@/lib/record-news';
import { countryFlag } from '@cuberoot/shared/record-news';
import { eventDisplayName } from '@/lib/wca-events';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { displayCuberName } from '@/lib/cuber-name-display';
import { countryToIso2, loadCompCountries, loadFlagData, compFlagIso2 } from '@/lib/country-flags';
import { countryName } from '@/lib/country-name';
import { compMapAddress, localizeCompName, resolveCompName, resolveCompLocation, stripCompYear } from '@/lib/comp-localize';
import { nameToCubingSlug, wcaIdToCubingSlug } from '@cuberoot/shared/cubing-slug';
import { fetchRankForWca, getCachedRankForWca, prefetchRanksForWca, type RankResult } from '@/lib/rank-client';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { apiUrl } from '@/lib/api-base';
import { statsUrl } from '@/lib/stats-base';
import { isAo5Bracketed, trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { hasAdminAccess, useAuthUser, authActions } from '@/lib/auth-store';
import { fetchAccountBasicProfile } from '@/lib/account-api';
import { ACCOUNT_LOCATION_CHANGED, type AccountLocation } from '@/lib/account-locations';
import type { TripPreview } from '@/components/CompetitionTripCard';
import { tripOrigin } from '@/lib/trip-origin';
import { warmTrip } from '@/lib/competition-trip';
import { fetchPb, prefetchPbs, type PbByEvent } from '@/lib/wca-pb';
import { cachedCompInfo, cachedCubingZh, watchCompInfo, fetchCubingZh, type CompInfo, type CubingZhMeta } from '@/lib/comp-wcif';
import { eventOfActivity, fetchCompSchedule, prefetchCompSchedule } from '@/lib/comp-schedule';
import { loadNoScrambleIds } from '@/lib/comp-no-scrambles';
import { fetchWcaScrambles } from '@/lib/wca-results-api';
import { formatDateRangeIso, formatCompDateTime, formatCubingDeadline, toIsoDate, weekdayRangeLabel } from '@/lib/wca-date';
import { localizeCity } from '@/lib/city-localize';
import { getSimilarComps, type SeriesComp } from '@/lib/comp-series';
import { getSameCityComps } from '@/lib/comp-city';
import { compLinkProps, compHref, compResultHref, parseCompResultPath, resolveCompResultPath, resolveCompRecord } from '@/lib/comp-link';
import { calcCompetitionHref } from '@/lib/calc-link';
import WcaEventSelector from '@/components/WcaEventSelector';
import BoolToggle from '@/components/BoolToggle';
import type { CompPersonalRecordSlot } from '@cuberoot/shared';
import { EventIcon, eventIconClass } from '@/components/EventIcon/EventIcon';
import { formatWcaResult } from '@/lib/wca-format-result';
import { summarizeAoxr } from '@/lib/wca-aoxr';
import { isMbldEvent, computeMbfMo3 } from '@/lib/mbf-average';
import { UnofficialMark } from '@/components/UnofficialMark';
import { useLiveStream, applyResultPatch, mergeLiveRoundRows, type LivePatch, type WsStatus } from '@/hooks/useLiveStream';
import { useWcaLiveStream, normalizeLiveRound, type WcaLiveRoundUpdate } from '@/hooks/useWcaLiveStream';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import LangToggle from '@/components/LangToggle';
import { useCompFollows, FollowStar } from '@/components/CompFollow';
import { acceptCompetitionSnapshot, competitionRetryMs, readCompetitionJson, retryDelayMs, type CompetitionTiming } from '@/lib/competition-refresh';
import { useCompetitionRecheck, useCompetitionWindow } from './useCompetitionRecheck';
import { useDisplayTimeZone } from '@/lib/display-time-zone';
import { DisplayTimeZoneSelect } from '@/components/DisplayTimeZoneSelect';
import { CompetitionCalendarButton } from '@/components/CompetitionCalendarButton';
import { personRoundChangeKey, changeChainOldValues, effectiveFieldValue, effectiveAttempts, attemptOldValues, effectiveAttemptPenalties, effectiveAttemptPenaltyNote, effectiveAttemptVideos, pendingAttemptVideos, recordAttemptEdit, recordAttemptOriginal, recordAttemptPenalty, recordAttemptVideos, splitChainByStatus } from '@/lib/result-watch-api';
import { AttemptPopover } from '@/components/persons/sections/results/AttemptPopover';
import { SolveValue } from '@/components/persons/sections/results/SolveValue';
import { listReconsByComp } from '@/lib/recon-api';
import { buildReconPersonAttemptMap, findReconForPersonAttempt, buildReconSubmitHref } from '@/lib/recon-attempt-lookup';
import { roundLabel, ROUND_HINT_ZH, ROUND_HINT_EN } from '@/lib/wca-round-meta';
import { roundHasAnyEnteredResult } from '@/lib/wca-round-results';
import { useCompRowChangeMap } from '@/components/persons/logic/use-row-change-map';
import { ResultChangeChain } from '@/components/persons/sections/results/ChangedResultValue';
import type { ResultChangeTarget } from '@/components/persons/sections/results/ResultChangeEditor';
import type { ResultChange } from '@/lib/result-watch-api';
import { judgeRecordTag, refutesTag, type KeatonedInfo, type RecordsSnapshot } from '@/lib/record-tag';
import { expandContinentRecord } from '@/lib/recon-utils';
import '../comp.css';
import { tr } from '@/i18n/tr';
import i18n from '@/i18n/i18n-client';
import { competitionRecordNews, withNewcomerRecords, type NewcomerRecord } from './record-news';
import { LoadingIndicator } from '@/components/LoadingIndicator';

// 「打乱」tab:把 /scramble/gen 的比赛模式整套内嵌进来。重(WASM 求解器 + 打乱引擎),
// 懒加载 —— 只有用户点开「打乱」才拉这部分 JS,不拖累比赛页首屏。
import CompetitionGroupAwards from '@/components/CompetitionGroupAwards';
import { useGroupAwards } from '@/lib/competition-group-awards';

const CompetitionTripDialog = dynamic(() => import('@/components/CompetitionTripDialog'), { ssr: false });
const CompScramblesTab = dynamic(() => import('./CompScramblesTab'), { ssr: false });
// 同理:赛程 tab (ScheduleView + 它的工具条)、海报布局、以及管理员改成绩的编辑器,
// 都只在特定 tab / 权限下才渲染,不该进首屏 chunk。
const ScheduleView = dynamic(() => import('./ScheduleView'), { ssr: false });
const ScheduleControls = dynamic(() => import('./ScheduleView').then(m => m.ScheduleControls), { ssr: false });
const CompPoster = dynamic(() => import('./CompPoster'), { ssr: false });
const ResultChangeEditor = dynamic(
  () => import('@/components/persons/sections/results/ResultChangeEditor').then(m => m.ResultChangeEditor),
  { ssr: false },
);

// html-to-image 只在导出分享图 / 海报时用到,按需 import(首屏不带)。
async function exportNodeToPng(node: HTMLElement): Promise<string> {
  const { toPng } = await import('html-to-image');
  return toPng(node, { pixelRatio: 2 });
}

interface User {
  livePersonId?: string;
  gender?: string;
  number: number;
  name: string;
  wcaid: string;
  region: string;
  countryId?: string;
  continentId?: string;
  eventIds?: string[];
}

type CompRecordsSnapshot = RecordsSnapshot;

interface RoundMeta {
  i: string;
  e: string;
  f: string;
  co: number;
  tl: number;
  n: number;
  s: number;
  rn: number;
  tt: number;
  name: string;
  liveId?: string;
}

interface EventMeta {
  i: string;
  name: string;
  rs: RoundMeta[];
  dual?: boolean; // 双轮赛制 (WCA Reg 9v):前两轮合并排名。cubing.com 源直接给;其它源客户端兜底推断
}

interface LiveResult {
  i: number; c: number; n: number; e: string; r: string; f: string;
  b: number; a: number; v: number[]; sr: string; ar: string | number;
  pS?: number; pA?: number;
  // 「日掩」:够到了该级地区纪录,但同一日历日已有更快的(Reg 9i2).服务端 enrich 时填.
  sk?: KeatonedInfo | null; ak?: KeatonedInfo | null;
}

interface MembersByFilter {
  females: number[];
  children: number[];
  newcomers: number[];
}

type SourceId = 'cubing' | 'wca' | 'wca_live' | 'wca_db';
interface CompData extends CompetitionTiming {
  latestRoundAt?: number;
  slug: string;
  cubingSlug?: string;
  wcaLiveId?: string;
  source?: SourceId;
  availableSources?: SourceId[];
  compId: number;
  name: string;
  type: string;
  events: EventMeta[];
  users: Record<string, User>;
  resultsByRound: Record<string, LiveResult[]>;
  membersByFilter?: MembersByFilter;
  fetchedAt: number;
  personalRecords?: Record<string, Record<string, CompPersonalRecordSlot>>;
  currentRecords?: CompRecordsSnapshot;
  newcomerRecords?: NewcomerRecord[];
  /** 服务端 ?only= 裁过的分片响应:只有当前项目的轮次/选手。见首屏分片加载。 */
  partial?: boolean;
}

function regionToIso2(region: string): string {
  if (!region) return '';
  if (region.length === 2) return region.toLowerCase();
  return countryToIso2(region) || '';
}

// WS 实时推送的新成绩还没经过服务端 enrich,这里跑同一套 Reg 9i2 判定(含「日掩」).
function inferLiveRecordTag(
  value: number,
  eventId: string,
  isAvg: boolean,
  user: User | undefined,
  snapshot: CompRecordsSnapshot | undefined,
): string {
  return judgeRecordTag(value, eventId, isAvg, user, snapshot).tag;
}

// 空 tag 补判、上游 tag 被现存纪录证伪就清掉(过期基线标出来的假 WR).原地改 r.
function applyLiveRecordTags(r: LiveResult, u: User | undefined, snapshot: CompRecordsSnapshot | undefined): void {
  if (r.b > 0) {
    const inferred = inferLiveRecordTag(r.b, r.e, false, u, snapshot);
    if (!r.sr || (inferred === 'FWR' && r.sr !== 'WR')) r.sr = inferred || r.sr;
    else if (refutesTag(r.sr, r.b, r.e, false, u, snapshot)) r.sr = '';
  }
  if (r.a > 0) {
    const ar = String(r.ar || '');
    const inferred = inferLiveRecordTag(r.a, r.e, true, u, snapshot);
    if (!ar || (inferred === 'FWR' && ar !== 'WR')) r.ar = inferred || r.ar;
    else if (refutesTag(ar, r.a, r.e, true, u, snapshot)) r.ar = '';
  }
}

function classifyPr(result: LiveResult, pb: PbByEvent | null): { singleRank: number | null; averageRank: number | null } {
  if (result.pS !== undefined || result.pA !== undefined) {
    return {
      singleRank: result.pS ?? null,
      averageRank: result.pA ?? null,
    };
  }
  if (!pb) return { singleRank: null, averageRank: null };
  const entry = pb[result.e];
  if (!entry) {
    return {
      singleRank: result.b > 0 ? 1 : null,
      averageRank: result.a > 0 ? 1 : null,
    };
  }
  const sBest = entry.single?.best ?? Infinity;
  const aBest = entry.average?.best ?? Infinity;
  return {
    singleRank: (result.b > 0 && result.b <= sBest) ? 1 : null,
    averageRank: (result.a > 0 && result.a <= aBest) ? 1 : null,
  };
}

function prBadgeFor(rank: number | null | undefined): string | null {
  if (!rank) return null;
  return rank === 1 ? 'PR' : `PR${rank}`;
}

function formatLive(value: number, eventId: string, isAverage: boolean): string {
  return formatWcaResult(value, eventId, isAverage ? 'average' : 'single', { zero: 'empty' });
}

/** 一条成绩的纪录标志:地区纪录 tag > 「日掩」合并 badge > PR 名次角标。
 *  被日掩时即使 tag 为空也要渲染 —— 那正是「本可以是 WR」这条信息的唯一载体。 */
function ResultRecordBadge({ tag, keatoned, iso2, fallback, eventId, isAvg }: {
  tag: string;
  keatoned?: KeatonedInfo | null;
  iso2: string;
  fallback?: string | null;
  eventId: string;
  isAvg: boolean;
}) {
  if (keatoned) {
    return (
      <RecordBadge
        record={tag || null}
        keatoned={keatoned}
        keatonedEventId={eventId}
        keatonedIsAvg={isAvg}
        variant="inline"
        iso2={iso2}
      />
    );
  }
  if (tag) return <RecordBadge record={tag} variant="inline" iso2={iso2} />;
  if (fallback) return <RecordBadge record={fallback} variant="inline" />;
  return null;
}

// 盲拧项目:上游不计算平均,需从 attempts 现算并展示 (3BLD 今年起 bo5 → 展示 ao5;4/5BLD 仍 bo3 → 展示 mo3).
// 三者都按单次排名,平均只作附加列.
const BLIND_AVG_EVENTS = new Set(['333bf', '444bf', '555bf']);
function isBlindAvgEvent(eventId: string): boolean { return BLIND_AVG_EVENTS.has(eventId); }

// 按平均排名的赛制:ao5 ('a')、mo3 ('m')、未知 ('').盲拧 bo5/bo3 ('5'/'3') 仍按单次排名.
function isAvgRankedFormat(f: string): boolean {
  return f === 'a' || f === 'm' || f === '';
}

// WCA 平均/均值取整:≥10 分钟取到整秒,否则取到百分秒.
function roundWcaAvg(cs: number): number {
  if (cs >= 60000) return Math.round(cs / 100) * 100;
  return Math.round(cs);
}

// 从一轮 attempts 算 WCA 平均:5 次有效 → ao5 (去掉最好+最差);3 次 → mo3 (直接均值).
// 失败次数过多 → DNF (-1);非 3/5 次 → 0.
function computeWcaAverage(attempts: number[]): number {
  const counted = attempts.filter(v => v !== 0);
  const n = counted.length;
  if (n !== 3 && n !== 5) return 0;
  const fails = counted.filter(v => v < 0).length;
  if (n === 5) {
    if (fails >= 2) return -1;
    const sorted = [...counted].sort((a, b) => (a < 0 ? Infinity : a) - (b < 0 ? Infinity : b));
    const mid = sorted.slice(1, 4);
    return roundWcaAvg(mid.reduce((s, v) => s + v, 0) / mid.length);
  }
  if (fails >= 1) return -1;
  return roundWcaAvg(counted.reduce((s, v) => s + v, 0) / n);
}

// 展示/排名用的平均值:上游有值用上游,否则现算.
// 盲拧项目上游本就不给平均,全程现算(百分秒同尺度).
// 其他平均赛制(如 FMC mo3)若某次 DNF,上游平均给 0 而非 -1 → 漏判,
// 此时现算只用来补 DNF(-1);正值不回填(避免 FMC 等异尺度误差),仍以上游为准.
function effectiveAvg(r: LiveResult): number {
  if (r.a && r.a !== 0) return r.a;
  if (isMbldEvent(r.e)) return computeMbfMo3(r.v); // 多盲非官方 Mo3
  if (isBlindAvgEvent(r.e)) return computeWcaAverage(r.v);
  const computed = computeWcaAverage(r.v);
  return computed < 0 ? computed : r.a;
}

function roundKey(e: string, r: string): string { return `${e}:${r}`; }

interface PodiumGroup { ev: EventMeta; rd: RoundMeta; rows: LiveResult[]; }

// 排名/名次用的「有效值」:把已批准的成绩变更覆盖层 (best/average) 叠加到 live 值上,
// 使名次按订正后的成绩排序。否则订正后变慢的成绩仍挂旧名次 (显示 4.87 却排在 4.78 前)。
// 按「订正后的值」重排,而非套用变更里的 pos 字段 —— pos 仅对被关注选手存在,按值排才全局自洽。
type EffRank = (r: LiveResult) => { b: number; a: number };
function makeEffRank(
  users: Record<string, User>,
  changeMap?: Map<string, ResultChange[]>,
): EffRank {
  return (r) => {
    const wcaid = users[String(r.n)]?.wcaid;
    const { approved } = splitChainByStatus(
      wcaid ? changeMap?.get(personRoundChangeKey(wcaid, r.e, r.r)) : undefined,
    );
    return {
      b: effectiveFieldValue(approved, 'best', r.b),
      a: effectiveFieldValue(approved, 'average', effectiveAvg(r)),
    };
  };
}

// WCA 名次比较 (Reg 9f13/9f14):先比排名成绩 (平均赛制按平均、否则按单次),平均并列再比
// 更好的单次;两者全等才返回 0 (= 并列同名次,Reg 9f15)。live 表 / 领奖台 / 名次计算共用同一口径。
// eff 给定时按「成绩变更覆盖层」订正后的值排名 (best/average),否则用 live 原值。
function rankComparator(byAvg: boolean, eff?: EffRank): (x: LiveResult, y: LiveResult) => number {
  const rankKey = (v: number) => (v > 0 ? v : Infinity);
  const cmp = (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0);
  const bOf = (r: LiveResult) => (eff ? eff(r).b : r.b);
  const aOf = (r: LiveResult) => (eff ? eff(r).a : effectiveAvg(r));
  const att = (r: LiveResult) => (trimEmptyAttempts(r.v).length > 0 ? 1 : 0);
  return (x, y) => {
    const primary = byAvg
      ? cmp(rankKey(aOf(x)), rankKey(aOf(y)))
      : cmp(rankKey(bOf(x)), rankKey(bOf(y)));
    if (primary !== 0) return primary;
    const secondary = cmp(rankKey(bOf(x)), rankKey(bOf(y)));
    if (secondary !== 0) return secondary;
    // 都无有效成绩时:全 DNF 的行仍排在一把没打的空行之前(否则靠源顺序,空行会插到 DNF 中间)。
    return att(y) - att(x);
  };
}

// 已排序结果 → 每行竞赛名次 (并列同名次、跳号,Reg 9f15);无成绩 (b===0) → null (显示 '-')。
function computePlaces(results: LiveResult[], byAvg: boolean, eff?: EffRank): (number | null)[] {
  const cmpRank = rankComparator(byAvg, eff);
  const places: (number | null)[] = [];
  let prevPlace = 0;
  results.forEach((r, idx) => {
    if (r.b === 0) { places.push(null); return; }
    if (idx > 0 && results[idx - 1].b !== 0 && cmpRank(results[idx - 1], r) === 0) {
      places.push(prevPlace);
    } else {
      prevPlace = idx + 1;
      places.push(prevPlace);
    }
  });
  return places;
}

// 各项目决赛前三名 — 仅当该项目「决赛已结束」时才出领奖台。
// 决赛 = 结构上的最后一轮 (ev.rs 末项);只有它 s===1(已结束)才算数,避免:
//   ① 比赛进行中只有初赛有成绩时拿初赛当"决赛"误出领奖台;
//   ② 决赛只跑了一半(s===2 进行中)就拿部分成绩当最终领奖台。
// s 口径 0=未开始/1=已结束/2=进行中:wca_live 由 round.finished 灌(见 server cubing_live.ts),
//   cubing.com(data-events 原生)/wca_db/wca(有成绩轮恒 1)各源已正确。按项目独立判,
//   所以一场比赛里已结束的项目可先出领奖台,未结束的项目不出。
// 排名口径镜像 live 视图的 filteredResults;并列第三名一并带上 (Reg 9f15,并列铜牌)。
// 双轮末轮 (dual pair 的第二轮即末轮,如 FMC 初赛+决赛):领奖台按「合并双轮」排名 (取两轮
// 更好的成绩,Reg 9v4),而非仅决赛。否则顶尖选手决赛 DNF (其初赛才是最终成绩) 会被漏掉,
// 只剩决赛没崩的人爬上台 —— 与主视图「合并双轮」及 cubing.com 前三不一致。
function computePodiumGroups(
  data: CompData,
  compYear: number,
  authoritativeDual: Set<string> | undefined,
  changeMap?: Map<string, ResultChange[]>,
): PodiumGroup[] {
  const out: PodiumGroup[] = [];
  const eff = makeEffRank(data.users, changeMap);
  for (const ev of data.events) {
    const finalRd = ev.rs[ev.rs.length - 1];
    if (!finalRd || finalRd.s !== 1) continue;
    const dp = dualPairFor(ev, data.resultsByRound, compYear, authoritativeDual);
    if (dp && finalRd.i === dp.r2.i) {
      // 双轮即末轮 → 合并两轮取更好排名,前三 (含并列铜牌);每位取其更好那轮的成绩行展示
      // (与 cubing.com「前三」一致:该轮的单次/平均/详情)。
      const byAvg = isAvgRankedFormat(dp.r1.f);
      const r1res = data.resultsByRound[roundKey(ev.i, dp.r1.i)] || [];
      const r2res = data.resultsByRound[roundKey(ev.i, dp.r2.i)] || [];
      const dualRows = buildDualRows(r1res, r2res, byAvg).filter(r => r.hasResult);
      if (dualRows.length === 0) continue;
      let cut = Math.min(3, dualRows.length);
      while (cut < dualRows.length && dualRows[cut].place === dualRows[cut - 1].place) cut++;
      out.push({ ev, rd: finalRd, rows: dualRows.slice(0, cut).map(r => r.better) });
      continue;
    }
    const cmpRank = rankComparator(isAvgRankedFormat(finalRd.f), eff);
    const ranked = (data.resultsByRound[roundKey(ev.i, finalRd.i)] || []).slice()
      .filter(r => r.b !== 0)
      .sort(cmpRank);
    let cut = Math.min(3, ranked.length);
    while (cut < ranked.length && cmpRank(ranked[cut], ranked[cut - 1]) === 0) cut++;
    const top = ranked.slice(0, cut);
    if (top.length === 0) continue;
    out.push({ ev, rd: finalRd, rows: top });
  }
  return out;
}

// ── 比赛纪录 (WR / 大洲 / NR) ──────────────────────────────────────────────
// 记录标志已由上游 (sr / ar) 给定且为最终码 (WR、AsR/NAR/ER/…、NR),无需再推断。
interface CompRecordEntry {
  ev: EventMeta;
  res: LiveResult;
  roundId: string; // 纪录所在轮次 (点击行打开该轮成绩详情)
  type: 'single' | 'average';
  tag: string;   // WR / AsR / NR / ...
  value: number; // single→best, average→effectiveAvg
}
interface CompRecordGroup { ev: EventMeta; rows: CompRecordEntry[]; }

// 纪录等级排序:世界 → 大洲 → 国家。
function recordTagRank(tag: string): number {
  if (tag === 'WR') return 0;
  if (tag === 'FWR') return 0.5;
  if (tag === 'NR') return 2;
  return 1; // 大洲纪录 (AsR / NAR / ER / OcR / SAR / AfR)
}

// 扫所有轮次,收集本场产生的所有官方纪录 (单次 sr / 平均 ar)。同一 (项目, 选手, 单次|平均)
// 只留最好一条 (跨轮多次破纪录时);项目按本场最高纪录等级 WR→大洲→NR 分组,
// 同等级保持 comp.events 顺序;组内同样 WR→大洲→NR、单次先于平均。
function computeCompRecords(data: CompData): CompRecordGroup[] {
  const best = new Map<string, CompRecordEntry>();
  for (const ev of data.events) {
    for (const rd of ev.rs) {
      for (const res of data.resultsByRound[roundKey(ev.i, rd.i)] || []) {
        const push = (type: 'single' | 'average', tag: string, value: number) => {
          if (!tag || value <= 0) return;
          const key = `${ev.i}|${res.n}|${type}`;
          const prev = best.get(key);
          if (!prev || value < prev.value) best.set(key, { ev, res, roundId: rd.i, type, tag, value });
        };
        push('single', res.sr, res.b);
        push('average', String(res.ar || ''), effectiveAvg(res));
      }
    }
  }
  const byEvent = new Map<string, CompRecordEntry[]>();
  for (const e of best.values()) {
    const arr = byEvent.get(e.ev.i) || [];
    arr.push(e);
    byEvent.set(e.ev.i, arr);
  }
  const out: CompRecordGroup[] = [];
  for (const ev of data.events) {
    const rows = byEvent.get(ev.i);
    if (!rows || rows.length === 0) continue;
    rows.sort((a, b) =>
      (recordTagRank(a.tag) - recordTagRank(b.tag))
      || (a.type === b.type ? 0 : a.type === 'single' ? -1 : 1)
      || (a.value - b.value),
    );
    out.push({ ev, rows });
  }
  return out.sort((a, b) => recordTagRank(a.rows[0].tag) - recordTagRank(b.rows[0].tag));
}

// URL 的轮次统一用数字 1,2,3,4(第几轮),不再用 WCA round_type_id 字母('d'/'f'/...)。
// 数字 = 该事件 rounds 列表(ev.rs,首轮→决赛有序)中的 1-based 位置;内部仍用 round_type_id 当 key。
function roundNumToTypeId(data: CompData | null, eventId: string, num: number): string {
  const ev = data?.events.find(e => e.i === eventId);
  return ev?.rs[num - 1]?.i ?? '';
}
function roundTypeIdToNum(data: CompData | null, eventId: string, rtid: string): number {
  const ev = data?.events.find(e => e.i === eventId);
  const idx = ev ? ev.rs.findIndex(r => r.i === rtid) : -1;
  return idx >= 0 ? idx + 1 : 1;
}

// 键一律小写 —— 不同数据源(cubing.com / WCA Live)round 名大小写不一(如
// "First round" vs "Second Round"),查表前统一 toLowerCase 规避漏译。
const ROUND_NAME_ZH: Record<string, string> = {
  'qualification round': '资格赛',
  'first round': '初赛',
  'second round': '复赛',
  'third round': '第三轮',
  'quarter final': '1/4 决赛',
  'semi final': '半决赛',
  'final': '决赛',
  'b final': 'B组决赛',
  'combined qualification round': '组合制资格赛',
  'combined first round': '组合制初赛',
  'combined second round': '组合制复赛',
  'combined third round': '组合制第三轮',
  'combined final': '组合制决赛',
  // WCA Live 偶用 "Round N" 形态
  'round 1': '初赛',
  'round 2': '复赛',
  'round 3': '第三轮',
};
function roundDisplayName(rdName: string, isZh: boolean): string {
  if (!isZh || !rdName) return rdName;
  return ROUND_NAME_ZH[rdName.trim().toLowerCase()] || rdName;
}

// ── 双轮赛制 (WCA Reg 9v, 2026) ──────────────────────────────────────────────
// 一个项目的前两轮作为「双轮」:选手两轮都打,取两轮更好的成绩排名 (9v4);两轮成绩
// 都计入世界排名/纪录 (9v4a);轮间不淘汰 (9v5)。avg 赛制比更好的平均 (并列看单次),
// best 赛制比更好的单次 (9f6/9f8)。
// 双轮赛制 (WCA Reg 9v) 是 2026 年新规,此前的比赛绝无双轮。WCA ID 末尾恒为 4 位年份。
const DUAL_ROUND_FIRST_YEAR = 2026;
function compYearFromSlug(slug: string): number {
  const m = slug.match(/(\d{4})$/);
  return m ? parseInt(m[1], 10) : 0;
}

// 权威双轮标记:WCA 开发者 dump 的 rounds.linked_round_id 经 gen_all_comps 落到 stats/comp_dual.json
// ({compId: [完整 WCA event id]})。cubing.com 源(ev.dual)只覆盖部分比赛,且计数兜底对进行中/即将
// 开始的双轮赛失效(第二轮还没成绩,n2=0)。这里按 compId 查权威标记补上。文件极小(几十场),整取 + memoize。
let compDualPromise: Promise<Record<string, string[]>> | null = null;
function loadCompDual(): Promise<Record<string, string[]>> {
  if (!compDualPromise) {
    compDualPromise = fetch(statsUrl('/stats/comp_dual.json'))
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return compDualPromise;
}

function dualPairFor(
  ev: EventMeta | undefined,
  resultsByRound: Record<string, LiveResult[]>,
  compYear: number,
  authoritativeDual?: Set<string>,
): { r1: RoundMeta; r2: RoundMeta } | null {
  if (!ev || ev.rs.length < 2) return null;
  const r1 = ev.rs[0];
  const r2 = ev.rs[1];
  // 权威:cubing.com data-events 显式标记,或 dump linked_round_id (comp_dual.json)。两者都直接信任,
  // 不再走同赛制/计数兜底(对刚开赛、第二轮无成绩的双轮赛尤其关键)。
  if (ev.dual === true || authoritativeDual?.has(ev.i)) return { r1, r2 };
  // 兜底推断仅对 2026 起的比赛生效:双轮是 2026 新规,老比赛即便高晋级率也绝非双轮
  // (如某 2023 多盲第二轮 10/12=83% 只是宽松晋级,不是合并双轮)。
  if (compYear < DUAL_ROUND_FIRST_YEAR) return null;
  if (r1.f !== r2.f) return null; // 兜底推断要求两轮同赛制 (9v3)
  // 兜底 (WCA / WCA Live / WCA DB 源无标记):常规轮按 9p1 最多晋级 75%,
  // 第二轮人数 ≥ 第一轮 80% ⇒ 实为 100% 晋级 ⇒ 双轮 (排除并列略超 75% 的常规轮)。
  const n1 = (resultsByRound[roundKey(ev.i, r1.i)] || []).length;
  const n2 = (resultsByRound[roundKey(ev.i, r2.i)] || []).length;
  if (n1 >= 4 && n2 >= n1 * 0.8) return { r1, r2 };
  return null;
}

// 两个成绩按赛制比较:返回 <0 表示 a 更好。avg 赛制比平均 (并列比单次),否则比单次。
function compareDualResults(a: LiveResult, b: LiveResult, byAvg: boolean): number {
  const k = (v: number) => (v > 0 ? v : Infinity);
  const pa = byAvg ? k(effectiveAvg(a)) : k(a.b);
  const pb = byAvg ? k(effectiveAvg(b)) : k(b.b);
  if (pa !== pb) return pa - pb;
  const sa = k(a.b); const sb = k(b.b);
  if (sa === sb) return 0; // 单次相同 / 两边都无效 (避免 Infinity-Infinity=NaN 破坏排序)
  return sa - sb; // 平均并列 → 看更好那轮的单次
}

interface DualRow {
  n: number;
  r1: LiveResult | null;
  r2: LiveResult | null;
  better: LiveResult;
  betterRound: 1 | 2;
  place: number;      // 竞赛名次 (并列同名次)
  hasResult: boolean; // 至少一轮有有效成绩
  attempted: boolean; // 至少动过一把 (含 DNF);全空 = 报了名没出场,排在 DNF 行之后
}

// 两轮成绩按选手合并 → 取更好的排名,算竞赛名次 (并列同名次,跳号)。
function buildDualRows(r1res: LiveResult[], r2res: LiveResult[], byAvg: boolean): DualRow[] {
  const byNum = new Map<number, { r1: LiveResult | null; r2: LiveResult | null }>();
  for (const r of r1res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r1 = r; byNum.set(r.n, e);
  }
  for (const r of r2res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r2 = r; byNum.set(r.n, e);
  }
  const ranked: Omit<DualRow, 'place'>[] = [];
  for (const [n, pair] of byNum) {
    const { r1, r2 } = pair;
    let better: LiveResult; let betterRound: 1 | 2;
    if (r1 && r2) {
      if (compareDualResults(r1, r2, byAvg) <= 0) { better = r1; betterRound = 1; }
      else { better = r2; betterRound = 2; }
    } else if (r1) { better = r1; betterRound = 1; }
    else { better = r2 as LiveResult; betterRound = 2; }
    const hasResult = better.b > 0 || effectiveAvg(better) > 0;
    const attempted = trimEmptyAttempts(r1?.v ?? []).length > 0 || trimEmptyAttempts(r2?.v ?? []).length > 0;
    ranked.push({ n, r1, r2, better, betterRound, hasResult, attempted });
  }
  ranked.sort((a, b) => {
    const c = compareDualResults(a.better, b.better, byAvg);
    if (c !== 0) return c;
    // 无有效成绩的行彼此都"相等",此时全 DNF 的行仍排在一把没打的空行之前。
    if (a.attempted !== b.attempted) return a.attempted ? -1 : 1;
    return a.n - b.n;
  });
  const out: DualRow[] = [];
  let prev: LiveResult | null = null;
  let prevPlace = 0;
  ranked.forEach((row, i) => {
    let place: number;
    if (prev && compareDualResults(prev, row.better, byAvg) === 0) place = prevPlace;
    else { place = i + 1; prevPlace = place; prev = row.better; }
    out.push({ ...row, place });
  });
  return out;
}

// 双轮后晋级集合:下一轮 (rs[2]) 已出成绩 → 用其选手;否则取合并榜 top-N
// (并列带入);无下一轮 (双轮即末轮) → 颁奖前 3。
function dualAdvancers(
  ev: EventMeta,
  rows: DualRow[],
  resultsByRound: Record<string, LiveResult[]>,
  byAvg: boolean,
): Set<number> {
  const valid = rows.filter(r => r.hasResult);
  const topN = (n: number): Set<number> => {
    const out = new Set<number>();
    if (valid.length === 0 || n <= 0) return out;
    const limit = Math.min(n, valid.length);
    const cutoff = valid[limit - 1].better;
    for (let i = 0; i < valid.length; i++) {
      if (i < limit) out.add(valid[i].n);
      else if (compareDualResults(valid[i].better, cutoff, byAvg) === 0) out.add(valid[i].n);
      else break;
    }
    return out;
  };
  const next = ev.rs[2];
  if (next) {
    const nextRes = resultsByRound[roundKey(ev.i, next.i)] || [];
    if (nextRes.length > 0) return new Set(nextRes.map(r => r.n));
    return topN(next.n);
  }
  return topN(3);
}

function regionDisplay(region: string, isZh: boolean): string {
  if (!region) return '';
  const iso2 = regionToIso2(region);
  if (iso2) return countryName(iso2.toUpperCase(), isZh);
  return region;
}

function decodeEntities(s: string): string {
  if (!s) return s;
  return s
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// 「相似比赛」列表 —— 每行一场比赛(旗 + 全名带年份 + 日期 + 地点),点进对应比赛页。
// 用全名(保留年份/版本号)而非精简名:年份/版本号正是区分同系列各场的关键。
// showPlace=false 用于「同城市」分区:地点整段恒等于分区标题,逐行重复只是噪声。
function SimilarCompList({ comps, isZh, lang, showPlace = true }: {
  comps: SeriesComp[]; isZh: boolean; lang: 'zh' | 'en'; showPlace?: boolean;
}) {
  return (
    <ul className="comp-similar-list">
      {comps.map(c => {
        const name = localizeCompName(c.id, decodeEntities(c.name), isZh, { date: c.start });
        const date = formatDateRangeIso(c.start, c.end || c.start);
        return (
          <li key={c.id}>
            <Link {...compLinkProps(c.id, undefined, lang)} className="comp-similar-item">
              <span className="comp-similar-name">
                <Flag iso2={c.country} className="comp-similar-flag" />
                <span>{name}</span>
              </span>
              <span className="comp-similar-date">{date}</span>
              {showPlace && <span className="comp-similar-place">{compPlace(c, isZh)}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function compPlace(c: SeriesComp, isZh: boolean): string {
  const city = c.city ? localizeCity(c.city, isZh, c.country) : '';
  return city ? `${city}${tr({ zh: '，', en: ', ' })}${countryName(c.country, isZh)}` : countryName(c.country, isZh);
}

// 同城市比赛先只铺前 CITY_PREVIEW 场:热门城市(波哥大 178 场)整列铺开是长得没边的一屏。
const CITY_PREVIEW = 20;

// 「相似比赛」tab 正文 —— 两类分区:同系列(名字/官方锦标赛类型)与同城市(只比城市)。
// 同城市里剔掉已在同系列列过的场次,同一场比赛不重复出现。
function SimilarCompsView({ series, sameCity, isZh, lang }: {
  series: SeriesComp[]; sameCity: SeriesComp[]; isZh: boolean; lang: 'zh' | 'en';
}) {
  const [cityExpanded, setCityExpanded] = useState(false);
  const cityShown = cityExpanded ? sameCity : sameCity.slice(0, CITY_PREVIEW);
  const cityHidden = sameCity.length - cityShown.length;
  return (
    <div className="comp-similar">
      {series.length > 0 && (
        <section>
          <h3 className="comp-similar-title">{tr({ zh: '同系列', en: 'Same series' })}</h3>
          <SimilarCompList comps={series} isZh={isZh} lang={lang} />
        </section>
      )}
      {sameCity.length > 0 && (
        <section>
          <h3 className="comp-similar-title">
            {tr({ zh: '同城市', en: 'Same city' })}
            <span className="comp-similar-title-note">{compPlace(sameCity[0], isZh)}</span>
          </h3>
          <SimilarCompList comps={cityShown} isZh={isZh} lang={lang} showPlace={false} />
          {cityHidden > 0 && (
            <MoreToggle expanded={cityExpanded} type="button" className="comp-similar-more" onClick={() => setCityExpanded(true)}>
              {tr({ zh: `显示全部 ${sameCity.length} 场`, en: `Show all ${sameCity.length}` })}
            </MoreToggle>
          )}
        </section>
      )}
    </div>
  );
}

export default function CompDetailPage() {
  // Route ships as ONE prerendered sentinel shell ("_") reused for every comp (see
  // page.tsx + next.config rewrite): the real slug can't come from useParams (that
  // yields "_"), so derive it from the browser path. usePathname is the dep so this
  // re-runs on soft nav between comps — the sentinel route never remounts, so an empty
  // dep array would keep showing the previous comp. useState('') (not a lazy window
  // read) keeps the client's first render matching the server-rendered empty shell,
  // avoiding a hydration mismatch; the effect fills the real slug post-hydration.
  const pathname = usePathname();
  const [rawSlug, setRawSlug] = useState('');
  const [resultPath, setResultPath] = useState<ReturnType<typeof parseCompResultPath>>(null);
  const syncResultPath = useCallback(() => {
    setResultPath(parseCompResultPath(window.location.pathname));
  }, []);
  useEffect(() => {
    const m = window.location.pathname.match(/\/comp\/([^/?#]+)/);
    setRawSlug(m ? decodeURIComponent(m[1]) : '');
    syncResultPath();
  }, [pathname, syncResultPath]);
  useEffect(() => {
    // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Sync shallow modal route on browser Back/forward.
    window.addEventListener('popstate', syncResultPath);
    return () => window.removeEventListener('popstate', syncResultPath);
  }, [syncResultPath]);
  if (!rawSlug) return <ClientLoadStatus />;
  // Reset all results, pending requests and filters tied to the previous competition.
  return <Competition key={rawSlug} rawSlug={rawSlug} pathname={pathname} resultPath={resultPath} onResultPathChange={setResultPath} />;
}

function Competition({ rawSlug, pathname, resultPath, onResultPathChange }: {
  rawSlug: string;
  pathname: string;
  resultPath: ReturnType<typeof parseCompResultPath>;
  onResultPathChange: (next: ReturnType<typeof parseCompResultPath>) => void;
}) {
  const { zone } = useDisplayTimeZone();
  const slug = rawSlug.replace(/-/g, '');
  const router = useRouter();
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const user = useAuthUser();
  const isAdmin = hasAdminAccess(user);
  const loggedIn = user !== null;          // 任何登录用户都能在成绩弹窗里展开「提议修改」。
  const meWcaId = user?.wcaId ?? null;      // 本人页面:罚时即时生效(其余仍待审核)。
  const login = authActions.login;
  const [editTarget, setEditTarget] = useState<ResultChangeTarget | null>(null);
  // 本场逐把成绩 → 复盘 id 映射((compWcaId|event|round|solveNum) → reconId),成绩/领奖台单元据此变可点链接。
  const [reconMap, setReconMap] = useState<Map<string, number> | null>(null);
  // 比赛关注「盯一下」— 与首页 / 比赛列表共用同一份 server 关注集合
  const { loggedIn: followLoggedIn, follows, toggle: toggleFollow } = useCompFollows();

  // URL 状态走 nuqs。导航型(视图)默认 push,后退可逐步返回;
  // 项目 / 轮次 / 多选 / 筛选 / 赛程布局 / 数据源覆盖走 replace 不堆历史。多键联动(项目+轮次)
  // 用各自 setter 同 tick 调用,nuqs 自动合并;需要 replace 写入时传 per-call { history: 'replace' }。
  const [eventQuery, setEventParam] = useQueryState(
    'event',
    parseAsString.withDefault('').withOptions({ history: 'replace', scroll: false }),
  );
  const [roundQuery, setRoundUrlParam] = useQueryState(
    'round',
    parseAsString.withDefault('').withOptions({ history: 'replace', scroll: false }),
  );
  const [viewQuery, setExplicitView] = useQueryState(
    'view',
    parseAsStringEnum<'result' | 'psych' | 'schedule' | 'podium' | 'scramble' | 'similar'>(['result', 'psych', 'schedule', 'podium', 'scramble', 'similar']).withOptions({ history: 'push', scroll: false }),
  );
  const [psychEventParam, setPsychEventParam] = useQueryState(
    'psychEvent',
    parseAsString.withDefault('').withOptions({ history: 'replace', scroll: false }),
  );
  const [schedEventParam, setSchedEventParam] = useQueryState(
    'schedEvent',
    parseAsString.withDefault('').withOptions({ history: 'replace', scroll: false }),
  );
  const [filterParam, setFilterParam] = useQueryState(
    'filter',
    parseAsString.withDefault('all').withOptions({ history: 'replace', scroll: false }),
  );
  const [resultSearch, setResultSearch] = useQueryState('q', parseAsString.withDefault(''));
  const [layoutParam, setLayoutParam] = useQueryState(
    'layout',
    parseAsStringEnum<'calendar' | 'table' | 'poster'>(['calendar', 'table', 'poster']).withOptions({ history: 'replace', scroll: false }),
  );
  const [sourceParam, setSourceParam] = useQueryState(
    'source',
    parseAsString.withOptions({ history: 'replace', scroll: false }),
  );
  const [recordParam] = useQueryState('record', parseAsString);
  const eventParam = resultPath?.eventId ?? eventQuery;
  const roundUrlParam = resultPath?.roundId ?? roundQuery;
  const explicitView = resultPath ? 'result' : viewQuery;

  useEffect(() => {
    if (rawSlug && rawSlug !== slug) {
      const qs = typeof window !== 'undefined' ? window.location.search : '';
      router.replace(`/wca/comp/${slug}${qs}`);
    }
  }, [rawSlug, slug, router]);

  const [rawData, setData] = useState<CompData | null>(null);
  const data = useMemo(() => rawData ? { ...rawData,
    resultsByRound: withNewcomerRecords(rawData.resultsByRound, rawData.newcomerRecords),
  } : null, [rawData]);
  // 首屏分片:URL 已经指明「看成绩」时,先只拉当前项目(?only=<event>,几 KB)把表格渲出来,
  // 完整数据(领奖台 / 预排名 / 纪录 / 选手弹窗要用)随后台请求补齐 —— 大比赛全量 gzip 后
  // 仍有 380KB,跨洋要好几秒。没有 ?view= 的裸链默认视图还取决于全量(结束的比赛默认领奖台),
  // 拿不准就照旧一次拉全;?source= / 手动刷新走 SSE,也只有全量。
  // 只在 URL 已经带上 event 时分片(?only=<event>):老后端不认这个参数会直接回全量,
  // 客户端认响应里的 partial 标记,所以前后端谁先上线都不会错。
  const fullLoaded = !!data && !data.partial;
  const [partialFailed, setPartialFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const acceptSnapshot = useCallback((next: CompData) => {
    if (next.slug !== slug) return;
    setData(previous => acceptCompetitionSnapshot(previous, next));
  }, [slug]);
  const bootOnlyRef = useRef<string | null | undefined>(undefined);
  if (bootOnlyRef.current === undefined) {
    bootOnlyRef.current = !sourceParam && explicitView === 'result' && eventParam ? eventParam : null;
  }
  // The keyed competition mounts after hydration. Reuse public header data on its first paint.
  const [cubingZh, setCubingZh] = useState<CubingZhMeta | null>(() => isZh ? cachedCubingZh(slug) : null);
  const compNameTitle = data ? localizeCompName(slug, decodeEntities(data.name), isZh, { explicitNameZh: cubingZh?.nameZh }) : slug;
  useDocumentTitle(compNameTitle, compNameTitle);
  const { copied: nameCopied, copy: copyName } = useCopy({ scope: slug });
  const copyCompName = useCallback(() => {
    if (!data) return;
    // 复制原始全名(中文不剥 WCA 前缀):2026WCA黄冈魔方公开赛
    const full = resolveCompName(slug, decodeEntities(data.name), isZh, { explicitNameZh: cubingZh?.nameZh });
    void copyName(full).then(ok => { if (!ok) console.error('[comp copy name] failed'); });
  }, [copyName, data, slug, isZh, cubingZh]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ step: string; filter?: string; done: number; total: number } | null>(null);
  const [, setFlagDataVer] = useState(0);
  // persons: false —— 本页国旗全部走 countryToIso2(user.region)(payload 自带 region)
  // 与 compFlagIso2,用不到 person_countries.json 那 1.3MB。
  useEffect(() => { loadFlagData({ persons: false }).then(setFlagDataVer); }, []);

  type ModalState =
    | { kind: 'round'; number: number; eventId: string; roundId: string }
    | { kind: 'all'; number: number }
    | { kind: 'mine' };
  const [localModal, setLocalModal] = useState<ModalState | null>(null);
  const openedResult = useRef(false);
  const resolvedResult = resultPath && data?.slug === slug ? resolveCompResultPath(data, resultPath) : null;
  const modal = localModal ?? (resolvedResult ? { kind: 'round' as const, ...resolvedResult } : null);
  useEffect(() => { setLocalModal(null); }, [pathname]);
  // System Back/forward can close the pushed result entry without going through setModal.
  // Never let a stale flag make a later direct result entry close with history.back().
  useEffect(() => { if (!resultPath) openedResult.current = false; }, [resultPath]);
  const localHref = (href: string) => `${isZh ? '/zh' : ''}${href}`;
  const setModal = (next: ModalState | null) => {
    if (next?.kind === 'round') {
      setLocalModal(null);
      const person = data?.users[String(next.number)];
      if (!person) return;
      const href = localHref(compResultHref(slug, next, person));
      // Shallow history updates keep the sentinel route mounted without triggering
      // a Next.js RSC transition / loading.tsx flash.
      if (resultPath) {
        // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Avoid RSC transition / loading.tsx flash on result modal.
        window.history.replaceState(window.history.state, '', href);
      } else {
        openedResult.current = true;
        // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Avoid RSC transition / loading.tsx flash on result modal.
        window.history.pushState(window.history.state, '', href);
      }
      onResultPathChange(parseCompResultPath(href));
    } else if (next) {
      setLocalModal(next);
    } else {
      setLocalModal(null);
      if (resultPath) {
        if (openedResult.current && window.history.length > 1) {
          openedResult.current = false;
          onResultPathChange(null);
          window.history.back();
        } else {
          const roundNum = String(roundTypeIdToNum(data, resultPath.eventId, resultPath.roundId));
          const href = localHref(compHref(slug, { view: 'result', event: resultPath.eventId, round: roundNum }));
          // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Exit result modal path without RSC navigation flash.
          window.history.replaceState(window.history.state, '', href);
          void setExplicitView('result', { history: 'replace' });
          void setEventParam(resultPath.eventId, { history: 'replace' });
          void setRoundUrlParam(roundNum, { history: 'replace' });
          onResultPathChange(null);
        }
      }
    }
  };
  useEffect(() => {
    if (!recordParam || !data || data.slug !== slug || !fullLoaded) return;
    const target = resolveCompRecord(data, eventParam, recordParam);
    if (target) {
      const href = `${isZh ? '/zh' : ''}${compResultHref(slug, target, data.users[String(target.number)])}`;
      // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Canonicalize record deep link without RSC navigation flash.
      window.history.replaceState(window.history.state, '', href);
      onResultPathChange(parseCompResultPath(href));
    }
  }, [recordParam, data, slug, fullLoaded, eventParam, isZh, onResultPathChange]);
  const [infoResult, setInfoResult] = useState<CompInfo | null | undefined>(() => cachedCompInfo(slug) ?? undefined);
  const compInfoSettled = infoResult !== undefined && !infoResult?.provisional;
  const compInfo = infoResult ?? null;
  const [countryHint, setCountryHint] = useState(() => compFlagIso2(slug));
  const compIso2 = compInfo?.country_iso2 || countryHint || compFlagIso2(slug);
  useEffect(() => {
    if (!slug) return;
    let cancel = false;
    const stop = watchCompInfo(slug, info => setInfoResult(previous => info ?? previous ?? null));
    void loadCompCountries().then(() => { if (!cancel) setCountryHint(compFlagIso2(slug)); });
    return () => { cancel = true; stop(); };
  }, [slug]);
  useEffect(() => {
    if (!isZh || !slug || compIso2.toLowerCase() !== 'cn') {
      if (!isZh || compIso2) setCubingZh(null);
      return;
    }
    let cancel = false;
    void fetchCubingZh(slug).then(meta => { if (!cancel) setCubingZh(meta); });
    return () => { cancel = true; };
  }, [slug, isZh, compIso2]);

  // URL 用数字轮号(1,2,3,4),内部仍以 round_type_id 当 key。读时数字→round_type_id,
  // 并兼容老的字母 round_type_id 直链(?round=d 等)。
  const roundParam = useMemo(() => {
    if (!roundUrlParam || !data || !eventParam) return '';
    const n = Number(roundUrlParam);
    if (Number.isInteger(n) && n >= 1) {
      const rtid = roundNumToTypeId(data, eventParam, n);
      if (rtid) return rtid;
    }
    // 老字母 round_type_id 直链(?round=d)兼容
    const ev = data.events.find(e => e.i === eventParam);
    if (ev?.rs.some(r => r.i === roundUrlParam)) return roundUrlParam;
    return '';
  }, [roundUrlParam, data, eventParam]);
  // 未来/未开始比赛无任何成绩 → 默认显示预排名;报名开始前(连预排名都还没人报名)默认显示赛程;
  // 有成绩或用户显式选择则按选择.
  const hasResults = useMemo(
    () => !!data && Object.values(data.resultsByRound).some(arr => arr.length > 0),
    [data],
  );
  const timing = useCompetitionWindow(data, compInfo);
  // Skip result-only requests until the first round. The window wakes at the scheduled
  // start and an early score always wins over the scheduled time.
  const awaitingStart = timing.upcoming && !hasResults;
  // 成绩变更(取消 / 修正,可多次):整场比赛一次拉取,按 (wcaId|event|轮) 索引;
  // 行内在当前值前划掉历次旧值,编辑/提议全在点成绩弹窗内做。compId 即 WCA 比赛 id(规整后 slug)。
  const { map: changeMap, refresh: refreshChanges } = useCompRowChangeMap(awaitingStart ? null : slug);
  useEffect(() => {
    let alive = true;
    setReconMap(null);
    // 没有成绩的未来赛用不到逐把复盘映射;切比赛时先等本场数据。
    if (!slug || data?.slug !== slug || !hasResults) return;
    listReconsByComp(slug)
      .then(rs => { if (alive) setReconMap(buildReconPersonAttemptMap(rs)); })
      .catch(() => { if (alive) setReconMap(null); });
    return () => { alive = false; };
  }, [slug, data?.slug, hasResults]);
  // 「打乱」入口跳到打乱生成器,只有 WCA 已公布打乱时才有内容。两层判断:
  //  1) 便宜短路:无成绩(未来赛)→ 必无打乱;命中「办过但 dump 无 scrambles」黑名单
  //     (2003-2014 那 1675 场)→ 跳过实测。
  //  2) 其余比赛实测 fetchWcaScrambles(slug)(镜像表 + WCA API 兜底,与 /scramble/gen 同源,
  //     结果走 HTTP 缓存)真有打乱才显示入口。光靠「有成绩」会误判:刚结束的新赛成绩已出但
  //     打乱常滞后公示(如本场 FMC World 2026),点进去只会看到「暂无已公布的打乱」。
  const [scramblesPublished, setScramblesPublished] = useState(false);
  useEffect(() => {
    setScramblesPublished(false);
    if (!hasResults) return;
    let cancel = false;
    (async () => {
      const noScramble = await loadNoScrambleIds().catch(() => new Set<string>());
      if (cancel || noScramble.has(slug)) return;
      const rows = await fetchWcaScrambles(slug).catch(() => null);
      if (!cancel) setScramblesPublished(!!rows && rows.length > 0);
    })();
    return () => { cancel = true; };
  }, [hasResults, slug]);
  const showScramblesTab = scramblesPublished;
  // 「相似比赛」:名字只差版本号(I/II/III…)或年份的同系列比赛。读预算好的 stats/comp_series.json
  // (整取一次 memoize),延迟到首屏后不阻塞;有 ≥1 场才亮 tab(同 showScramblesTab 的懒亮法)。
  const [similarComps, setSimilarComps] = useState<SeriesComp[]>([]);
  // 同城市(第 3 条判据:只比城市)。整取的 comp_series.json 装不下它 —— 分片成一国一文件,
  // 只拉本场所在国那份(见 lib/comp-city.ts)。已在「同系列」里出现过的场次剔掉,不重复列。
  const [cityComps, setCityComps] = useState<SeriesComp[]>([]);
  const sameCityComps = useMemo(() => {
    const ids = new Set(similarComps.map(c => c.id));
    return cityComps.filter(c => !ids.has(c.id));
  }, [similarComps, cityComps]);
  const showSimilarTab = similarComps.length > 0 || sameCityComps.length > 0;
  // 领奖台:各项目决赛前三。比赛结束(所有项目末轮都有成绩)且有领奖台时默认展示。
  // 领奖台 / 纪录要看全部项目的末轮,分片数据只有一个项目 — 必须等全量到位才算,
  // 否则会短暂算出「只有一个项目的领奖台」。tab 迟一步出现,同 scramble / similar 两个 tab 的做法。
  // 双轮赛制:年份 (2026 起) + 权威标记 (dump linked_round_id → comp_dual.json)。领奖台/主视图共用。
  const compYear = useMemo(() => compYearFromSlug(slug), [slug]);
  const [authoritativeDual, setAuthoritativeDual] = useState<Set<string> | null>(null);
  useEffect(() => {
    let alive = true;
    loadCompDual().then((m) => { if (alive) setAuthoritativeDual(new Set(m[slug] ?? [])); });
    return () => { alive = false; };
  }, [slug]);
  const podiumGroups = useMemo(
    () => (data && fullLoaded ? computePodiumGroups(data, compYear, authoritativeDual ?? undefined, changeMap) : []),
    [data, fullLoaded, compYear, authoritativeDual, changeMap],
  );
  const compRecords = useMemo(() => (data && fullLoaded ? computeCompRecords(data) : []), [data, fullLoaded]);
  const recordNews = useMemo(() => competitionRecordNews(slug,
    data && fullLoaded ? data.newcomerRecords ?? [] : [], data?.users ?? {}, data?.events ?? [],
    compRecords.flatMap(group => group.rows)), [slug, data, fullLoaded, compRecords]);
  const newsCopy = useCopy();
  // 全场结束 = 每个项目的决赛(末轮)都 s===1。比「末轮有成绩」严格:决赛进行中(s===2)不算结束。
  const compFinished = useMemo(() => {
    if (!data || data.events.length === 0) return false;
    return data.events.every(ev => {
      const last = ev.rs[ev.rs.length - 1];
      return !!last && last.s === 1;
    });
  }, [data]);
  const inProgress = !!data && !compInfo?.cancelled_at && !compFinished && !timing.past
    && (!timing.upcoming || hasResults) && (!!data.endDate || compInfoSettled);
  const groupAwards = useGroupAwards('competitions', data && !awaitingStart ? slug : '', data?.cubingSlug, inProgress);
  const hasPodiumTab = !!groupAwards.data?.rows.length || podiumGroups.length > 0 || compRecords.length > 0 || recordNews.length > 0;
  const beforeRegOpen = useMemo(() => {
    const t = compInfo?.registration_open ? Date.parse(compInfo.registration_open) : NaN;
    return Number.isFinite(t) && Date.now() < t;
  }, [compInfo]);
  const viewParam: 'result' | 'psych' | 'schedule' | 'podium' | 'scramble' | 'similar' =
    explicitView === 'psych' ? 'psych'
      : explicitView === 'schedule' ? 'schedule'
        : explicitView === 'scramble' ? 'scramble'
          : (explicitView === 'similar' && showSimilarTab) ? 'similar'
            : (explicitView === 'podium' && hasPodiumTab) ? 'podium'
              : explicitView === 'result' ? 'result'
                : (!data && beforeRegOpen) ? 'schedule'
                  : (data && !hasResults) ? (beforeRegOpen ? 'schedule' : 'psych')
                  : (compFinished && podiumGroups.length > 0) ? 'podium'
                    : 'result';
  const isPsych = viewParam === 'psych';
  const isSchedule = viewParam === 'schedule';
  const isPodium = viewParam === 'podium';
  const isScramble = viewParam === 'scramble';
  const isSimilar = viewParam === 'similar';
  // 把当前生效的视图固化进 URL(强制带上 ?view=…),分享/收藏直接命中 active tab。
  // 仅在用户未显式选 tab 且默认视图依赖的数据已就位时写一次:有成绩=纯 data 驱动,无成绩需
  // 等 compInfo settle 才能定 schedule/psych。history:replace 不污染后退栈,避免回退到裸 URL。
  useEffect(() => {
    if (explicitView != null || !data) return;
    // Keep the automatic tab free to switch from a waiting roster to the first results.
    if (!hasResults && (!compInfoSettled || inProgress || timing.upcoming || data.stale)) return;
    setExplicitView(viewParam, { history: 'replace' });
  }, [explicitView, data, hasResults, compInfoSettled, inProgress, timing.upcoming, viewParam, setExplicitView]);
  const schedView: 'calendar' | 'table' | 'poster' = layoutParam === 'table' || layoutParam === 'poster' ? layoutParam : 'calendar';
  const [zoneMenuSlug, setZoneMenuSlug] = useState('');
  const [venue, setVenue] = useState<{ slug: string; zone?: string }>();
  useEffect(() => {
    if (!slug || zoneMenuSlug !== slug) return;
    const request = new AbortController();
    void fetchCompSchedule(slug, request.signal).then(schedule => {
      if (!request.signal.aborted) setVenue({ slug, zone: schedule?.venues[0]?.timezone });
    });
    return () => request.abort();
  }, [slug, zoneMenuSlug]);
  const [loadedSchedule, setLoadedSchedule] = useState<{ slug: string; eventIds: string[] }>();
  useEffect(() => {
    if (!slug) return;
    if (!isSchedule) {
      // Warm only the small schedule proxy. The full WCIF fallback is for explicit views.
      if (!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) void prefetchCompSchedule(slug);
      return;
    }
    const request = new AbortController();
    void fetchCompSchedule(slug, request.signal).then(schedule => {
      if (request.signal.aborted) return;
      setLoadedSchedule({ slug, eventIds: [...new Set(schedule?.activities.map(eventOfActivity).filter(Boolean))] });
    });
    void import('./ScheduleView').catch(() => {});
    if (schedView === 'calendar') void import('./ScheduleCalendar').catch(() => {});
    return () => request.abort();
  }, [slug, isSchedule, schedView]);

  // Neither series nor city indexes need the roster or the schedule bundle.
  useEffect(() => {
    let alive = true;
    void getSimilarComps(slug).then(list => { if (alive && list.length) setSimilarComps(list); }).catch(() => {});
    return () => { alive = false; };
  }, [slug]);
  useEffect(() => {
    if (!compIso2) return;
    let alive = true;
    void getSameCityComps(slug, compIso2, compInfo?.city)
      .then(list => { if (alive) setCityComps(list); }).catch(() => {});
    return () => { alive = false; };
  }, [slug, compIso2, compInfo?.city]);
  // "Show round details" lives up in the view-tab row (next to the calendar/table
  // toggle); default on so Format / Time limit / Cutoff / Proceed show like WCA.
  const [schedDetailsExpanded, setSchedDetailsExpanded] = useState(true);

  const activeLoad = useRef<(() => void) | null>(null);
  const load = useCallback((opts?: { fresh?: boolean; only?: string; resume?: boolean }): Promise<void> => {
    activeLoad.current?.();
    setBlocked(false);
    const fresh = opts?.fresh ?? false;
    const only = opts?.only;
    setError(null);
    setProgress(null);
    let done = false;
    let es: EventSource | null = null;
    const apiAbort = new AbortController();
    let resolveOuter: () => void = () => {};
    const promise = new Promise<void>((resolve) => { resolveOuter = resolve; });
    const cancel = () => {
      if (done) return;
      done = true;
      clearTimeout(deadline);
      if (es) { try { es.close(); } catch { /* ignore */ } }
      try { apiAbort.abort(); } catch { /* ignore */ }
      resolveOuter();
    };
    activeLoad.current = cancel;
    const finishWith = (j: CompData) => {
      if (done) return;
      if (j.slug !== slug) { failWith(tr({ zh: '数据不匹配，请重试。', en: 'Unexpected data. Please retry.' })); return; }
      setError(null);
      acceptSnapshot(j);
      setProgress(null);
      cancel();
    };
    const failWith = (msg: string) => {
      if (done) return;
      setError(msg);
      setProgress(null);
      cancel();
    };
    const deadline = setTimeout(() => failWith(tr({
      zh: '比赛数据加载超时，请重试。',
      en: 'Loading competition data timed out. Please try again.',
    })), 75_000);

    let retried = !!opts?.resume;
    const retryBusy = (retryAfter: number, retry: () => void) => {
      if (done) return;
      if (retried || retryAfter > 30) {
        failWith(tr({ zh: '成绩服务繁忙，请稍后重试。', en: 'Competition results are busy. Please try again shortly.' }));
        return;
      }
      retried = true;
      const timer = setTimeout(retry, Math.max(1, retryAfter || 5) * 1000);
      apiAbort.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    };

    const handleLimit = async (response: Response, retry: () => void) => {
      const reason = await response.json().catch(() => null);
      if (done) return;
      const seconds = Math.ceil(retryDelayMs(response.headers.get('retry-after')) / 1000);
      if (reason?.code === 'competition_session_limited') {
        setBlocked(true);
        const minutes = Math.ceil(seconds / 60);
        failWith(minutes > 0 ? tr({
          zh: `短时间内查看了较多场比赛。请在 ${minutes} 分钟后再试。`,
          en: `You've opened several competitions in a short time. Try again in ${minutes} min.`,
        }) : tr({
          zh: '短时间内查看了较多场比赛，请稍后再试。',
          en: "You've opened several competitions in a short time. Please try again later.",
        }));
        return;
      }
      if (reason?.code === 'verification_unavailable') {
        failWith(tr({ zh: '验证暂时不可用，请稍后重试。', en: 'Verification is temporarily unavailable. Please try again later.' }));
        return;
      }
      retryBusy(seconds, retry);
    };

    const startSse = async (resume = false) => {
      try { await ensureCompetitionAccess(); } catch (error) {
        if (!(error instanceof CompetitionVerificationRequired)) failWith((error as Error).message);
        return;
      }
      if (done || apiAbort.signal.aborted) return;
      const q = sourceParam ? `?v=5&source=${encodeURIComponent(sourceParam)}` : '?v=5';
      const url = apiUrl(`/v1/cubing-live-stream/${encodeURIComponent(slug)}${q}`);
      es = new EventSource(url, { withCredentials: true });
      const fallback = () => {
        if (done) return;
        es?.close();
        competitionFetch(apiUrl(`/v1/cubing-live/${encodeURIComponent(slug)}${q}`), { signal: apiAbort.signal })
          .then(async r => {
            if (done) return;
            if (!r.ok) {
              if (r.status === 403 || r.status === 401) {
                setBlocked(true);
                failWith(tr({ zh: '当前请求受限，无法查看比赛成绩。', en: 'Access to these competition results is restricted.' }));
                return;
              }
              if (r.status === 429 || r.status === 503) {
                await handleLimit(r, fallback);
                return;
              }
              const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
              throw new Error(j.error || `HTTP ${r.status}`);
            }
            return r.json();
          })
          .then(j => { if (j) finishWith(j); })
          .catch(e => { if ((e as Error).name !== 'AbortError') failWith((e as Error).message); });
      };
      es.addEventListener('progress', (ev) => {
        if (done) return;
        try { setProgress(JSON.parse((ev as MessageEvent).data)); } catch { /* ignore */ }
      });
      es.addEventListener('done', (ev) => {
        try {
          const j = JSON.parse((ev as MessageEvent).data) as CompData;
          finishWith(j);
        } catch (e) {
          failWith((e as Error).message);
        }
      });
      es.addEventListener('error', (ev) => {
        if (done) return;
        try {
          const dataStr = (ev as MessageEvent).data;
          if (dataStr) {
            const j = JSON.parse(dataStr);
            if (typeof j.retryAfter === 'number') {
              es?.close();
              retryBusy(j.retryAfter, startSse);
              return;
            }
            if (j.error) { failWith(j.error); return; }
          }
        } catch { /* ignore */ }
        if (resume) {
          failWith(tr({ zh: '暂时无法更新，请稍后重试。', en: 'Unable to update right now. Please try again later.' }));
          return;
        }
        fallback();
      });
    };

    // Preserve progress on explicit refreshes. A failed automatic request must not
    // start another rebuild through SSE and then yet another via the direct API.
    if (sourceParam || fresh) {
      void startSse(opts?.resume);
    } else {
      const onlyQs = only ? `?v=5&only=${encodeURIComponent(only)}` : '?v=5';
      const competition = encodeURIComponent(slug);
      const fetchResults = async () => {
        try {
          const response = await competitionFetch(
            `/api/comp/${competition}${onlyQs}`, { signal: apiAbort.signal }, true,
          );
          if (done) return;
          if (response.status === 429 || response.status === 503) {
            await handleLimit(response, fetchResults);
            return;
          }
          if (response.status === 403 || response.status === 401) {
            setBlocked(true);
            failWith(tr({ zh: '当前请求受限，无法查看比赛成绩。', en: 'Access to these competition results is restricted.' }));
            return;
          }
          // A genuinely cold rebuild may outlive the Next proxy. Join the server's
          // existing job once. Do not fan out on other errors or a rate limit.
          if (!retried && response.status === 504 && !response.headers.has('retry-after')
            && (await response.json().catch(() => null))?.code === 'competition_proxy_timeout') {
            retried = true;
            if (!done) void startSse(true);
            return;
          }
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          finishWith(await response.json());
        } catch (e) {
          if (e instanceof CompetitionVerificationRequired || (e as Error).name === 'AbortError' || done) return;
          failWith(tr({ zh: '暂时无法更新，请稍后重试。', en: 'Unable to update right now. Please try again later.' }));
        }
      };
      // Strict Mode may discard this mount before any browser request is needed.
      queueMicrotask(() => { if (!done) void fetchResults(); });
    }
    return promise;
  }, [slug, sourceParam, acceptSnapshot]);

  useEffect(() => {
    if (!slug) return; // sentinel shell: wait until the real slug resolves from the URL
    let cancel = false;
    setLoading(true);
    setData(null);
    setPartialFailed(false);
    const handle = load({ only: bootOnlyRef.current ?? undefined });
    handle.finally(() => { if (!cancel) setLoading(false); });
    return () => {
      cancel = true;
      activeLoad.current?.();
    };
  }, [load, slug]);

  // Start live patches after the full snapshot settles, so an older background
  // response cannot replace newer rows. On failure keep using the visible slice.
  const partialAt = data?.partial ? data.fetchedAt : undefined;
  useEffect(() => {
    if (!slug || !partialAt || sourceParam || refreshing || blocked) return;
    const controller = new AbortController();
    void readCompetitionJson<CompData>('/api/comp/' + encodeURIComponent(slug) + '?v=5', controller.signal)
      .then(next => {
        if (controller.signal.aborted) return;
        if (next.partial || next.slug !== slug) throw new Error('Incomplete snapshot');
        if (next.fetchedAt < partialAt) {
          // Edge entries for an event and the full competition can expire at
          // different times. Rejoin the current source once, without clearing the table.
          void load({ fresh: true, resume: true }).finally(() => {
            if (!controller.signal.aborted) setPartialFailed(true);
          });
          return;
        }
        acceptSnapshot(next);
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setPartialFailed(true);
        if (competitionRetryMs(error, 0) === null) setBlocked(true);
      });
    return () => controller.abort();
  }, [slug, partialAt, sourceParam, refreshing, blocked, acceptSnapshot, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load({ fresh: true });
    setRefreshing(false);
  };

  const applyPatch = useCallback((patch: LivePatch) => {
    setData(prev => {
      if (prev?.source !== 'cubing') return prev;
      if (patch.kind === 'result.all') {
        const key = `${patch.eventId}:${patch.roundTypeId}`;
        const rows = mergeLiveRoundRows(
          prev.resultsByRound[key] ?? [],
          patch.results as LiveResult[],
        );
        for (const r of rows) {
          applyLiveRecordTags(r, prev.users[String(r.n)], prev.currentRecords);
        }
        return {
          ...prev,
          resultsByRound: { ...prev.resultsByRound, [key]: rows },
          latestRoundAt: Date.now(),
        };
      }
      if (patch.kind === 'result.new' || patch.kind === 'result.update') {
        const r = patch.result as LiveResult;
        if (r.c !== prev.compId) return prev;
        const u = prev.users[String(r.n)];
        applyLiveRecordTags(r, u, prev.currentRecords);
        const key = `${r.e}:${r.r}`;
        const arr = prev.resultsByRound[key] || [];
        const nextArr = applyResultPatch(arr, patch) as LiveResult[];
        return {
          ...prev,
          resultsByRound: { ...prev.resultsByRound, [key]: nextArr },
          latestRoundAt: Date.now(),
        };
      }
      if (patch.kind === 'round.update') {
        const ru = patch.round;
        const events = prev.events.map(ev => {
          if (ev.i !== ru.e) return ev;
          return {
            ...ev,
            rs: ev.rs.map(rd => rd.i === ru.i ? { ...rd, ...ru } : rd),
          };
        });
        return { ...prev, events, latestRoundAt: Date.now() };
      }
      if (patch.kind === 'users') {
        const mergedUsers: typeof prev.users = { ...prev.users };
        let changed = false;
        for (const [k, wsUser] of Object.entries(patch.users)) {
          const previous = prev.users[k];
          // Round snapshots repeat unchanged competitors. Keep their identities
          // so refreshing another round does not invalidate every visible row.
          if (previous && Object.entries(wsUser).every(([field, value]) => previous[field as keyof User] === value)) continue;
          mergedUsers[k] = { ...prev.users[k], ...wsUser };
          changed = true;
        }
        return changed ? { ...prev, users: mergedUsers, latestRoundAt: Date.now() } : prev;
      }
      return prev;
    });
  }, []);

  const isWca = data?.source === 'wca' || data?.source === 'wca_db';
  const isWcaLive = data?.source === 'wca_live';
  const isCubing = data?.source === 'cubing';

  useEffect(() => {
    if (isCubing && filterParam === 'children') void setFilterParam(null);
  }, [isCubing, filterParam, setFilterParam]);

  const cubingFocusRound = useMemo(() => {
    if (!isCubing || viewParam !== 'result' || !data || !eventParam || !roundParam) return null;
    const round = data.events.find(event => event.i === eventParam)?.rs.find(round => round.i === roundParam);
    return round?.liveId && round.s !== 1 ? { eventId: eventParam, roundTypeId: roundParam, roundNumber: Number(round.liveId) } : null;
  }, [isCubing, viewParam, data?.events, eventParam, roundParam]);
  const liveEnabled = inProgress && (fullLoaded || partialFailed) && !blocked && !refreshing;
  const cubingWsStatus = useLiveStream({
    cubingSlug: liveEnabled && isCubing ? (data?.cubingSlug ?? null) : null,
    focusRound: cubingFocusRound,
    rounds: liveEnabled && isCubing ? data?.events.flatMap(event => event.rs.filter(round => round.liveId).map(round => ({
      eventId: event.i, roundTypeId: round.i, roundNumber: Number(round.liveId),
    }))) : undefined,
    applyPatch,
  });

  const wcaRound = liveEnabled && isWcaLive && viewParam === 'result'
    ? data?.events.find(event => event.i === eventParam)?.rs.find(round => round.i === roundParam)
    : undefined;
  const onWcaLiveUpdate = useCallback((update: WcaLiveRoundUpdate) => {
    setData(prev => {
      if (prev?.source !== 'wca_live' || !prev.events.find(ev => ev.i === update.eventId)
        ?.rs.some(rd => rd.i === update.roundTypeId && rd.liveId === update.liveId)) return prev;
      const key = `${update.eventId}:${update.roundTypeId}`;
      const { snapshot } = update;
      const previous = prev.resultsByRound[key] ?? [];
      const incoming = normalizeLiveRound(update, prev.users, previous);
      const rows = mergeLiveRoundRows(previous, incoming.rows as LiveResult[]);
      for (const r of rows) applyLiveRecordTags(r, incoming.users[String(r.n)], prev.currentRecords);
      const events = prev.events.map(ev => ev.i !== update.eventId ? ev : {
        ...ev,
        rs: ev.rs.map(rd => rd.i !== update.roundTypeId ? rd : {
          ...rd, s: snapshot.finished ? 1 : snapshot.active ? 2 : 0, rn: rows.length, tt: rows.length,
        }),
      });
      return { ...prev, events, users: incoming.users, resultsByRound: { ...prev.resultsByRound, [key]: rows },
        latestRoundAt: Math.max(prev.latestRoundAt ?? 0, snapshot.fetchedAt) };
    });
  }, []);
  const wcaLiveStatus = useWcaLiveStream({
    slug,
    round: wcaRound?.liveId && wcaRound.s !== 1
      ? { liveId: wcaRound.liveId, eventId: eventParam, roundTypeId: roundParam } : null,
    onRoundUpdate: onWcaLiveUpdate,
  });
  const wsStatus = isWcaLive ? wcaLiveStatus : cubingWsStatus;
  const waitingForResults = inProgress && (!hasResults || (isWcaLive && (wsStatus === 'closed' || !wcaRound || wcaRound.s === 1)));
  useCompetitionRecheck(data, hasResults,
    fullLoaded && !blocked && wsStatus !== 'blocked' && !refreshing && (!!data?.stale || waitingForResults),
    acceptSnapshot, () => setBlocked(true), {
      live: inProgress,
      requestedSource: sourceParam && sourceParam !== 'auto' ? sourceParam : undefined,
    });

  const defaultRoundKey = useMemo(() => {
    if (!data) return null;
    const has = (k: string) => (data.resultsByRound[k] || []).length > 0;
    for (const ev of data.events) {
      if (ev.i !== '333') continue;
      for (let i = ev.rs.length - 1; i >= 0; i--) {
        const k = roundKey(ev.i, ev.rs[i].i);
        if (has(k)) return k;
      }
    }
    for (const ev of data.events) {
      for (let i = ev.rs.length - 1; i >= 0; i--) {
        const k = roundKey(ev.i, ev.rs[i].i);
        if (has(k)) return k;
      }
    }
    return null;
  }, [data]);

  useEffect(() => {
    if (!data || !defaultRoundKey || resultPath) return;
    // 深链带了项目但没带轮次(如 Bark 推送 ?event=444):只补该项目的默认轮次
    // (最后一个有成绩的轮次,否则末轮),保留指定项目,不要回退到 333 默认轮。
    if (eventParam && !roundParam) {
      const ev = data.events.find(e => e.i === eventParam);
      if (ev && ev.rs.length) {
        const has = (k: string) => (data.resultsByRound[k] || []).length > 0;
        let target = ev.rs[ev.rs.length - 1];
        for (let i = ev.rs.length - 1; i >= 0; i--) {
          if (has(roundKey(ev.i, ev.rs[i].i))) { target = ev.rs[i]; break; }
        }
        setRoundUrlParam(String(roundTypeIdToNum(data, ev.i, target.i)), { history: 'replace' });
        return;
      }
    }
    if (!eventParam || !roundParam) {
      const [e, r] = defaultRoundKey.split(':');
      // 默认填充走 replace,不在历史里留一条空→默认的中间态。
      setEventParam(e, { history: 'replace' });
      setRoundUrlParam(String(roundTypeIdToNum(data, e, r)), { history: 'replace' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, defaultRoundKey]);

  // 规范化:老的字母 round_type_id 直链(?round=d)→ 数字轮号,保证 URL 统一显示 1,2,3,4。
  useEffect(() => {
    if (!data || !eventParam || !roundUrlParam || !roundParam || resultPath) return;
    const canonical = String(roundTypeIdToNum(data, eventParam, roundParam));
    if (roundUrlParam !== canonical) {
      setRoundUrlParam(canonical, { history: 'replace' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, eventParam, roundParam, roundUrlParam]);

  // Schedule defaults to the calendar layout; force it into the URL so the choice is
  // always explicit (only an explicit layout=table opts out).
  useEffect(() => {
    if (!isSchedule || layoutParam) return;
    setLayoutParam('calendar', { history: 'replace' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSchedule, explicitView]);

  const currentRound = useMemo(() => {
    if (!data || !eventParam || !roundParam) return null;
    const ev = data.events.find(e => e.i === eventParam);
    if (!ev) return null;
    const rd = ev.rs.find(r => r.i === roundParam);
    return rd ? { ev, rd } : null;
  }, [data, eventParam, roundParam]);

  const filteredResults = useMemo(() => {
    if (!data || !currentRound) return [];
    const key = roundKey(currentRound.ev.i, currentRound.rd.i);
    const all = data.resultsByRound[key] || [];
    let arr = all;
    if (filterParam !== 'all') {
      const members = data.membersByFilter?.[filterParam as keyof MembersByFilter];
      if (members) {
        const set = new Set(members);
        arr = all.filter(r => set.has(r.n));
      }
    }
    return arr.slice().sort(rankComparator(isAvgRankedFormat(currentRound.rd.f), makeEffRank(data.users, changeMap)));
  }, [data, currentRound, filterParam, changeMap]);

  const advancers = useMemo(() => {
    if (!data || !currentRound) return new Set<number>();
    const rs = currentRound.ev.rs;
    const idx = rs.findIndex(r => r.i === currentRound.rd.i);
    if (idx < 0) return new Set<number>();
    const f = currentRound.rd.f;
    const byAvg = isAvgRankedFormat(f);
    const keyOf = (r: LiveResult) => byAvg ? `${effectiveAvg(r)}|${r.b}` : `${r.b}`;
    const topN = (n: number): Set<number> => {
      const out = new Set<number>();
      const valid = filteredResults.filter(r => r.b > 0);
      if (valid.length === 0) return out;
      const limit = Math.min(n, valid.length);
      const cutoffKey = keyOf(valid[limit - 1]);
      for (let i = 0; i < valid.length; i++) {
        if (i < limit) out.add(valid[i].n);
        else if (keyOf(valid[i]) === cutoffKey) out.add(valid[i].n);
        else break;
      }
      return out;
    };
    if (idx >= rs.length - 1) return topN(3);
    const set = new Set<number>();
    for (let i = idx + 1; i < rs.length; i++) {
      const key = roundKey(currentRound.ev.i, rs[i].i);
      for (const r of data.resultsByRound[key] || []) set.add(r.n);
    }
    if (set.size > 0) return set;
    // n is this round's advancement quota, not the next round's entrant count.
    const advanceCount = currentRound.rd.n ?? 0;
    if (advanceCount > 0) return topN(advanceCount);
    return set;
  }, [data, currentRound, filteredResults]);

  // 双轮赛制:当前项目的双轮对 (前两轮) + 当前轮是否属于双轮 + 合并开关。
  // 上游会为尚未开始的第二轮预建全 0 选手行,这些行不算已有成绩。
  // compYear / authoritativeDual 已在上方 (领奖台也用) 声明。
  const dualPair = useMemo(
    () => (data && currentRound
      ? dualPairFor(currentRound.ev, data.resultsByRound, compYear, authoritativeDual ?? undefined)
      : null),
    [data, currentRound, compYear, authoritativeDual],
  );
  const currentIsDual = !!(dualPair && currentRound
    && (currentRound.rd.i === dualPair.r1.i || currentRound.rd.i === dualPair.r2.i));
  const [combinedPref, setCombinedPref] = useState<boolean | null>(null);
  const secondRoundHasResults = !!(dualPair && data
    && roundHasAnyEnteredResult(data.resultsByRound[roundKey(dualPair.r2.e, dualPair.r2.i)] || []));
  const showCombined = currentIsDual && (combinedPref ?? secondRoundHasResults);
  // 切换项目时重置为该项目默认值:第二轮有成绩才合并。
  // 避免在某项目手动切换后,切到另一双轮项目仍沿用旧选择。
  // 同一项目内换轮次保留用户选择。
  useEffect(() => { setCombinedPref(null); }, [eventParam]);
  const filterMemberSet = useMemo(() => {
    if (filterParam === 'all' || !data) return null;
    const members = data.membersByFilter?.[filterParam as keyof MembersByFilter];
    return members ? new Set(members) : null;
  }, [data, filterParam]);

  const personalRecords = data?.personalRecords;
  const [fallbackPbs, setFallbackPbs] = useState<Record<string, PbByEvent | null>>({});
  const pbMap = useMemo(() => {
    if (!personalRecords) return fallbackPbs;
    const obj: Record<string, PbByEvent | null> = {};
    for (const [wcaId, byEvent] of Object.entries(personalRecords)) {
      const pb: PbByEvent = {};
      for (const [ev, slot] of Object.entries(byEvent)) {
        pb[ev] = {
          single: slot.single ? { best: slot.single, world_rank: 0, continental_rank: 0, national_rank: 0, recordTag: slot.singleTag } : undefined,
          average: slot.average ? { best: slot.average, world_rank: 0, continental_rank: 0, national_rank: 0, recordTag: slot.averageTag } : undefined,
        };
      }
      obj[wcaId] = pb;
    }
    return obj;
  }, [personalRecords, fallbackPbs]);
  const recordCounts = useMemo(() => {
    if (!data || !fullLoaded) return null;
    const counts = summarizeCompRecords(Object.values(data.resultsByRound).flat().map(result => {
      const wcaId = data.users[String(result.n)]?.wcaid;
      const pr = classifyPr(result, wcaId ? pbMap[wcaId] ?? null : null);
      return { ...result, pS: pr.singleRank, pA: pr.averageRank };
    }));
    return { WR: counts.WR, NWR: recordNews.reduce((sum, news) => sum + news.results.filter(result => result.tag === 'NWR').length, 0), FWR: counts.FWR, CR: counts.CR, NR: counts.NR, PR: counts.PR };
  }, [data, fullLoaded, pbMap, recordNews]);

  // 预热当前轮所有破 PR 成绩的 NR/WR 名次进缓存,使成绩弹窗打开时「秒出」(命中缓存即同步渲染)。
  // 一次 batch 请求;pbMap 到位后重跑以补全需 pb 才能判定的 PR。已缓存项自动跳过。
  useEffect(() => {
    if (!data || !currentRound) return;
    const results = data.resultsByRound[roundKey(currentRound.ev.i, currentRound.rd.i)] || [];
    if (results.length === 0) return;
    const isAvgFmt = isAvgRankedFormat(currentRound.rd.f) || isBlindAvgEvent(currentRound.ev.i);
    const items: { event: string; type: 'single' | 'average'; value: number; country?: string }[] = [];
    for (const r of results) {
      const u = data.users[String(r.n)];
      if (!u) continue;
      const pb = u.wcaid ? pbMap[u.wcaid] : null;
      const { singleRank, averageRank } = classifyPr(r, pb ?? null);
      const country = regionToIso2(u.region).toUpperCase();
      // PR(rank 1)或带地区纪录标签(sr/ar)的成绩弹窗都要显示 /WRn,预热两者。
      if ((singleRank === 1 || r.sr) && r.b > 0) items.push({ event: r.e, type: 'single', value: r.b, country });
      const avgVal = effectiveAvg(r);
      if ((averageRank === 1 || r.ar) && isAvgFmt && avgVal > 0) items.push({ event: r.e, type: 'average', value: avgVal, country });
    }
    // 服务端统一合并官方快照与近期比赛,按选手去重;赛前 PB 仅用于 PR 判断。
    if (items.length > 0) void prefetchRanksForWca(items);
  }, [data, currentRound, pbMap]);

  const pbUsers = personalRecords ? undefined : data?.users;
  useEffect(() => {
    // 服务端没给 personalRecords 时才逐人问 WCA API(一人一请求)。必须走 prefetchPbs 的
    // 限并发队列:大比赛 1000+ 选手直接 Promise.all 会一次性打满浏览器连接池,把同页
    // 其它请求(成绩数据 / 国旗表)全挤到队尾。
    if (!pbUsers) return;
    const ids = Object.values(pbUsers).map(u => u.wcaid).filter(Boolean);
    if (ids.length === 0) return;
    let cancelled = false;
    prefetchPbs(ids)
      .then(async () => {
        if (cancelled) return;
        const obj: Record<string, PbByEvent | null> = {};
        // prefetchPbs 跑完后 fetchPb 全是缓存命中,这里只是把 map 取出来
        for (const id of ids) obj[id] = await fetchPb(id);
        if (!cancelled) setFallbackPbs(obj);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [pbUsers]);

  const onChangeRound = (value: string) => {
    const [e, r] = value.split(':');
    if (!e || !r) return;
    runViewTransition(() => {
      flushSync(() => {
        setEventParam(e);
        setRoundUrlParam(String(roundTypeIdToNum(data, e, r)));
      });
    }, true);
  };

  const onChangeFilter = (value: string) => {
    setFilterParam(value || null);
  };

  const onChangeView = (value: 'result' | 'psych' | 'schedule' | 'podium' | 'scramble' | 'similar') => {
    setExplicitView(value); // 显式记录:空成绩比赛点「成绩」不会被默认弹回预排名
  };

  const onChangeSchedView = (value: 'calendar' | 'table' | 'poster') => {
    setLayoutParam(value);
  };

  // 预排名项目多选:切换某项目;按 comp.events 顺序序列化进 psychEvent (逗号分隔).
  const onTogglePsychEvent = (eventId: string) => {
    const cur = new Set(psychEventIds);
    if (cur.has(eventId)) cur.delete(eventId); else cur.add(eventId);
    const ordered = data ? data.events.filter(e => cur.has(e.i)).map(e => e.i) : [...cur];
    setPsychEventParam(ordered.length ? ordered.join(',') : null);
  };

  // 赛程项目多选:同上, 序列化进 schedEvent. 空 = 不筛选(展示完整赛程).
  const onToggleSchedEvent = (eventId: string) => {
    const cur = new Set(schedEventIds);
    if (cur.has(eventId)) cur.delete(eventId); else cur.add(eventId);
    const ordered = scheduleEventIds.filter(id => cur.has(id));
    setSchedEventParam(ordered.length ? ordered.join(',') : null);
  };

  // 预排名选中的项目集合 (支持多选). 解析逗号分隔的 psychEvent 参数, 过滤到本场存在的项目,
  // 并按 comp.events 顺序去重排列. 空 = 显示报名名单 (原"全部"); 1 项 = 单项预排名; 2+ 项 = 名次和.
  const psychEventIds = useMemo(() => {
    if (!data) return [] as string[];
    const valid = new Set(data.events.map(e => e.i));
    const want = new Set(psychEventParam.split(',').map(s => s.trim()).filter(s => valid.has(s)));
    return data.events.filter(e => want.has(e.i)).map(e => e.i);
  }, [data, psychEventParam]);
  const psychSelectedSet = useMemo(() => new Set(psychEventIds), [psychEventIds]);

  // 筛选按钮、URL 和日历都以本场赛程活动的项目为准。
  const scheduleEventIds = useMemo(() => loadedSchedule?.slug === slug ? loadedSchedule.eventIds : [], [loadedSchedule, slug]);
  const schedEventIds = useMemo(() => {
    const want = new Set(schedEventParam.split(',').map(s => s.trim()));
    return scheduleEventIds.filter(id => want.has(id));
  }, [scheduleEventIds, schedEventParam]);
  const schedSelectedSet = useMemo(() => new Set(schedEventIds), [schedEventIds]);

  const wcaLink = slug && (
    <a href={`https://www.worldcubeassociation.org/competitions/${encodeURIComponent(slug)}`} target="_blank" rel="noopener noreferrer" className="comp-title-icon" title="WCA">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/upstream/wca.svg" alt="" /> WCA
    </a>
  );
  const scheduleContent = (name: string) => schedView === 'poster' ? (
    <CompPoster
      tz={zone}
      slug={slug}
      compName={name}
      compIso2={compInfo?.country_iso2?.toLowerCase() || compFlagIso2(slug)}
      info={compInfo}
      isZh={isZh}
    />
  ) : (
    <ScheduleView
      tz={zone}
      slug={slug}
      isZh={isZh}
      compName={name}
      view={schedView}
      detailsExpanded={schedDetailsExpanded}
      eventFilter={schedSelectedSet}
    />
  );
  const cancellation = compInfo?.cancelled_at && (
    <div className="comp-cancelled-banner" role="alert">
      <Ban size={18} strokeWidth={2} className="comp-cancelled-icon" />
      <span className="comp-cancelled-text">
        <span className="comp-cancelled-title">
          {tr({ zh: 'WCA 已确认取消此比赛。', en: 'WCA has confirmed this competition was cancelled.' })}
        </span>
        <span className="comp-cancelled-date">
          {tr({
            zh: `取消于 ${compInfo.cancelled_at.slice(0, 10)}`,
            en: `Cancelled on ${compInfo.cancelled_at.slice(0, 10)}`,
          })}
        </span>
      </span>
      <CompetitionCalendarButton key={slug} cancelled competition={{
        id: slug, title: compInfo.name, location: compInfo.city,
        startDate: compInfo.start_date, endDate: compInfo.end_date,
      }} />
    </div>
  );
  if (loading || !data) {
    const showPublicSchedule = isSchedule && !!slug;
    const publicInfo = compInfo && (
      <header className="comp-detail-header">
        <PageHeading backHref="/wca/comp" titleClassName="comp-detail-title">
          <span className="comp-title-main">
            <Flag iso2={compInfo.country_iso2} className="comp-flag comp-title-flag" />
            {localizeCompName(slug, decodeEntities(compInfo.name), isZh, { date: compInfo.start_date, explicitNameZh: cubingZh?.nameZh })}
          </span>
          {wcaLink && <CompetitionActions key={slug}>{wcaLink}</CompetitionActions>}
        </PageHeading>
      </header>
    );
    const pct = progress && progress.total > 0 ? Math.round(100 * progress.done / progress.total) : 0;
    const stepLabel = (() => {
      if (!progress) return tr({ zh: '加载中…', en: 'Loading…'
    });
      const f = progress.filter ? ` ${progress.filter}` : '';
      const map: Record<string, string> = (isZh
              ? { 'meta': '读取比赛元数据', 'cubing.results': '加载成绩', 'cubing.filter': '加载分组成员', 'wca.fetch': '从 WCA 拉取', 'wca.transform': '解析 WCA 数据', 'wca_live.results': '从 WCA Live 拉取', 'wca_db.query': '从 WCA 数据库读取', 'wca_db.transform': '解析 WCA 数据' }
              : { 'meta': 'Reading metadata', 'cubing.results': 'Loading results', 'cubing.filter': 'Loading filters', 'wca.fetch': 'Fetching WCA data', 'wca.transform': 'Parsing WCA data', 'wca_live.results': 'Loading from WCA Live', 'wca_db.query': 'Querying WCA database', 'wca_db.transform': 'Parsing WCA data' });
      return (map[progress.step] || progress.step) + f;
    })();
    return (
      <div className="comp-detail-page">
        <div className="comp-table-section">
          {publicInfo}
          {cancellation}
          {compInfo && <CompInfoPanel compId={slug} zone={zone} info={compInfo} isZh={isZh} cubingZh={cubingZh} />}
          {(compInfo || showPublicSchedule || showSimilarTab) && (
            <div className="comp-view-tabs">
              <LiquidGlassChips ariaLabel={tr({ zh: '比赛视图', en: 'Competition view' })}
                items={[
                  { value: 'result', label: tr({ zh: '成绩', en: 'Results' }) },
                  { value: 'psych', label: tr({ zh: '预排名', en: 'Psych Sheet' }) },
                  { value: 'schedule', label: tr({ zh: '赛程', en: 'Schedule' }) },
                  ...(showSimilarTab ? [{ value: 'similar' as const, label: tr({ zh: '相似比赛', en: 'Similar' }) }] : []),
                ] as const} value={showPublicSchedule ? 'schedule' : isSimilar ? 'similar' : explicitView === 'result' ? 'result' : 'psych'}
                onChange={onChangeView} />
              {showPublicSchedule && (
                <ScheduleControls view={schedView} onViewChange={onChangeSchedView}
                  detailsExpanded={schedDetailsExpanded} onToggleDetails={() => setSchedDetailsExpanded(v => !v)} isZh={isZh} />
              )}
            </div>
          )}
          {isSimilar ? (
            <SimilarCompsView series={similarComps} sameCity={sameCityComps} isZh={isZh} lang={isZh ? 'zh' : 'en'} />
          ) : showPublicSchedule ? scheduleContent(compInfo?.name ?? compNameTitle) : loading || refreshing ? (
            <div className="comp-loading" role="status">
              <div className="comp-loading-label">{stepLabel} {progress ? `(${progress.done}/${progress.total})` : ''}</div>
              <div className="comp-loading-bar"><div className="comp-loading-bar-fill" style={{ width: `${pct}%` }} /></div>
            </div>
          ) : (
            <div className="comp-err comp-err-block">
              <div className="comp-err-title">{tr({ zh: '加载失败', en: 'Failed to load' })}</div>
              <div className="comp-err-detail">{error || tr({ zh: '暂无比赛数据', en: 'Competition data is unavailable' })}</div>
              <button type="button" className="comp-go-btn" onClick={refresh}>{tr({ zh: '重试', en: 'Retry' })}</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const meCompetitor = meWcaId
    ? Object.values(data.users).find(person => person.wcaid === meWcaId)
    : undefined;
  // WCA announcements can also use a cubing.com roster before live results exist;
  // the API sets cubingSlug only after replacing their empty roster with that data.
  const hasCubingRoster = isCubing || (data.source === 'wca' && !!data.cubingSlug);
  const myRegistrationNumber = data.slug === slug && hasCubingRoster && meCompetitor
    && Number.isSafeInteger(meCompetitor.number) && meCompetitor.number > 0
    ? meCompetitor.number
    : null;
  const hasMyResults = !!meCompetitor && data.events.some(event =>
    event.rs.some(round =>
      (data.resultsByRound[roundKey(event.i, round.i)] ?? []).some(result => result.n === meCompetitor.number)
    )
  );
  const availableEventIds = new Set(isSchedule ? scheduleEventIds : data.events.map(e => e.i));
  const additionalEvents = [...availableEventIds]
    .filter(id => !ALL_EVENT_IDS.includes(id))
    .map(id => ({ id, iconClass: eventIconClass(id) ?? '', textLabel: eventDisplayName(id, isZh) }));
  const validRoundsFor = (eventId: string) => {
    const ev = data.events.find(e => e.i === eventId);
    if (!ev) return [];
    return ev.rs.filter(rd =>
      (data.resultsByRound[roundKey(ev.i, rd.i)] || []).length > 0 || rd.s === 2
    );
  };
  const eventBadges: Record<string, string> = {};
  const eventTopBadges: Record<string, string> = {};
  const h2hBadges: Record<string, string> = {};
  for (const ev of data.events) {
    // 右上角徽标 = 该项目总轮次,用 WCIF 定义的全部轮数(ev.rs),含尚未举办的轮次(如还没打的决赛);
    // 别用 validRoundsFor —— 它只数「有成绩 / 进行中」的轮,会把 status=open 的决赛漏掉(少算一轮)。
    const total = ev.rs.length;
    if (total > 0) eventTopBadges[ev.i] = `${total}`;
    if (ev.rs.some(rd => rd.f === 'h')) h2hBadges[ev.i] = 'H2H';
  }
  // A scheduled round can open before its first result. Use the same ordinal as the URL.
  if (currentRound) {
    const { ev, rd } = currentRound;
    eventBadges[ev.i] = String(roundTypeIdToNum(data, ev.i, rd.i));
  }
  const onSelectEvent = (newEventId: string) => {
    const ev = data.events.find(e => e.i === newEventId);
    if (!ev) return;
    // 双轮 + 合并视图:第一轮和第二轮渲染同一张合并表 → 合为一个循环档(用第一轮代表),
    // 且整个事件的轮次都进循环(含尚无成绩的决赛),让点图标能从合并视图直达决赛,
    // 而不是在两张相同的合并表之间空转。非双轮 / 未合并时维持原行为(只循环有成绩的轮)。
    const dp = showCombined ? dualPairFor(ev, data.resultsByRound, compYear) : null;
    let cycleRounds: RoundMeta[];
    if (dp) {
      cycleRounds = ev.rs.filter(rd => rd.i !== dp.r2.i);
    } else {
      const valid = validRoundsFor(newEventId);
      cycleRounds = valid.length > 0 ? valid : ev.rs;
    }
    if (cycleRounds.length === 0) return;
    if (newEventId === eventParam) {
      const curId = dp && roundParam === dp.r2.i ? dp.r1.i : roundParam;
      const curIdx = cycleRounds.findIndex(rd => rd.i === curId);
      const nextIdx = (curIdx + 1) % cycleRounds.length;
      onChangeRound(roundKey(newEventId, cycleRounds[nextIdx].i));
    } else {
      onChangeRound(roundKey(newEventId, cycleRounds[0].i));
    }
  };

  const filterOptions = [
    { value: 'all', labelZh: '全部', labelEn: 'All' },
    { value: 'females', labelZh: '女选手', labelEn: 'Females'
    },
    ...(!isCubing ? [{ value: 'children', labelZh: '儿童组', labelEn: 'Children' }] : []),
    { value: 'newcomers', labelZh: '新人组', labelEn: 'New Comers'
    },
  ];

  const showSourceToggle = isAdmin && data.availableSources && data.availableSources.length > 1;
  const showAlertMeta = Boolean(error || blocked || wsStatus === 'blocked' || data.stale || (data.partial && partialFailed));
  const showAdminLiveMeta = isAdmin && !isWca;
  const showRefreshBtn = !isWca || data.stale || Boolean(error) || blocked || waitingForResults || (data.partial && partialFailed);
  const hasDetailMetaRow = Boolean(showSourceToggle || showAlertMeta || showAdminLiveMeta);
  const refreshLabel = tr({ zh: '刷新', en: 'Refresh' });
  const refreshButton = showRefreshBtn ? (
    <button type="button" className="comp-refresh-btn" onClick={refresh} disabled={refreshing}
      title={refreshLabel} aria-label={refreshLabel}>
      <RefreshCw size={14} className={refreshing ? 'is-spinning' : ''} />
      {!hasDetailMetaRow && refreshLabel}
    </button>
  ) : null;

  return (
    <div className="comp-detail-page">
      <div className="comp-table-section">
        <header className="comp-detail-header">

          <PageHeading backHref="/wca/comp" titleClassName="comp-detail-title">
            {(() => {
              // 国家旗:compInfo(权威,来自比赛详情)优先,回退 slug 推断 —— 当天刚公示的比赛
              // compFlagIso2 还没数据,会丢旗 + 丢 cubing.com 图标,故用 compInfo 兜底。
              const iso2 = compInfo?.country_iso2?.toLowerCase() || compFlagIso2(slug);
              const cubingSlug = data.cubingSlug || nameToCubingSlug(data.name) || wcaIdToCubingSlug(data.slug);
              // WCA Live 链接用内部数字 id(不含比赛名):有比赛 id 时深链到当前选中的轮次
              // (/competitions/<compLiveId>/rounds/<roundLiveId>),否则回退首页。
              const wcaLiveUrl = data.wcaLiveId
                ? `https://live.worldcubeassociation.org/competitions/${data.wcaLiveId}${currentRound?.rd.liveId ? `/rounds/${currentRound.rd.liveId}` : ''}`
                : 'https://live.worldcubeassociation.org/';
              // 未开始的比赛 WCA Live 上没有页面(404),已知 start_date 且晚于今天才隐藏。
              const notStartedYet = !!compInfo?.start_date && compInfo.start_date.slice(0, 10) > toIsoDate(new Date());
              const cubingUrl = `https://cubing.com/competition/${cubingSlug}${notStartedYet ? '' : '/live'}`;
              return (
                <>
                  <span className="comp-title-main">
                    {iso2 && <Flag iso2={iso2} className="comp-flag comp-title-flag" />}
                    <button
                      type="button"
                      onClick={copyCompName}
                      className="comp-detail-title-name"
                      title={tr({ zh: '点击复制比赛名', en: 'Click to copy name'
                      })}
                    >
                      {/* 标题下面紧跟着「日期」字段 —— 名字里的年号是重复信息,剥掉(issue #65)。
                          复制走 resolveCompName 的原始全名、tab 标题走 compNameTitle,两处都仍带年号。 */}
                      {localizeCompName(slug, decodeEntities(data.name), isZh, { explicitNameZh: cubingZh?.nameZh, date: compInfo?.start_date })}
                    </button>
                    {nameCopied && <CopySuccessIcon size={18} className="comp-title-name-check" />}
                  </span>
                  <CompetitionActions key={slug}>
                    {wcaLink}
                    {/* WCA Live 没有独立 logo(与 WCA 主站几乎一致),用 lucide Radio 表「实时成绩」。
                        中国比赛走 cubing.com 直播,没有 WCA Live 页面,故 CN 不显示此图标;
                        比赛还没开始时 WCA Live 页面也不存在,同样不显示。 */}
                    {iso2 !== 'cn' && !notStartedYet && (
                      <a href={wcaLiveUrl} target="_blank" rel="noopener noreferrer" className="comp-title-icon comp-title-icon-lucide" title="WCA Live" aria-label="WCA Live">
                        <Radio size={18} aria-hidden /> WCA Live
                      </a>
                    )}
                    {iso2 === 'cn' && (
                      <a href={cubingUrl} target="_blank" rel="noopener noreferrer" className="comp-title-icon" title="cubing.com">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/icons/upstream/cubingcom.ico" alt="" /> cubing.com
                      </a>
                    )}
                    <FollowStar
                      variant="menu"
                      compId={slug}
                      followed={follows.has(slug)}
                      onToggle={toggleFollow}
                      loggedIn={followLoggedIn}
                      onRequireLogin={login}
                    />
                    {!compInfo?.cancelled_at && <CompetitionCalendarButton showLabel competition={{
                      id: slug,
                      title: resolveCompName(slug, decodeEntities(data.name), isZh, { explicitNameZh: cubingZh?.nameZh }),
                      startDate: compInfo?.provisional ? '' : compInfo?.start_date ?? '',
                      endDate: compInfo?.end_date ?? '',
                      location: resolveCompLocation(compInfo, cubingZh, isZh).text,
                    }} />}
                    <DisplayTimeZoneSelect compact venueZone={venue?.slug === slug ? venue?.zone : undefined}
                      onOpen={() => setZoneMenuSlug(slug)} />
                    {myRegistrationNumber !== null && (
                      <RegistrationNumber key={`registration-${slug}`} number={myRegistrationNumber} cubingSlug={cubingSlug} />
                    )}
                    {!hasDetailMetaRow && refreshButton}
                  </CompetitionActions>
                </>
              );
            })()}
          </PageHeading>
          {hasDetailMetaRow && (
            <div className="comp-detail-meta">
              {showSourceToggle && (
                <div className="comp-source-toggle" role="group" aria-label={tr({ zh: '数据源', en: 'Data source'
              })}>
                  {data.availableSources!.map(s => {
                    const label = s === 'wca' || s === 'wca_db' ? 'WCA' : s === 'wca_live' ? 'WCA Live' : 'cubing.com';
                    return (
                      <button
                        key={s}
                        type="button"
                        className={`comp-source-btn${data.source === s ? ' is-active' : ''}`}
                        onClick={() => { setSourceParam(s); }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
              {showAlertMeta && (
                <span role="status" className="comp-detail-fetched">
                  {error || (blocked || wsStatus === 'blocked'
                    ? tr({ zh: '自动更新已暂停', en: 'Automatic updates paused' })
                    : data.partial && partialFailed ? tr({ zh: '仅显示部分成绩', en: 'Showing partial results' })
                      : tr({ zh: '上次更新', en: 'Last update' }))}
                  {' '}{formatCompDateTime(data.stale ? data.fetchedAt : data.latestRoundAt ?? data.fetchedAt, zone)}
                </span>
              )}
              {showAdminLiveMeta && !showAlertMeta && (
                <span className="comp-detail-fetched">
                  {tr({ zh: '更新于', en: 'Updated'
                  })} {new Date(data.latestRoundAt ?? data.fetchedAt).toLocaleTimeString(isZh ? 'zh-CN' : 'en-US', { timeZone: zone })}
                </span>
              )}
              {showAdminLiveMeta && <LiveIndicator status={wsStatus} isZh={isZh} source={isWcaLive ? 'wca_live' : 'cubing'} />}
              {refreshButton}
            </div>
          )}
        </header>

        {cancellation}

        {compInfo && <CompInfoPanel compId={slug} zone={zone} info={compInfo} isZh={isZh} cubingZh={cubingZh} />}

        <div className="comp-view-tabs">
          <LiquidGlassChips ariaLabel={tr({ zh: '比赛视图', en: 'Competition view' })}
            items={[
              ...(hasPodiumTab ? [{ value: 'podium' as const, label: compRecords.length || recordNews.length
                ? tr({ zh: '纪录和领奖台', en: 'Records & Podiums' }) : tr({ zh: '领奖台', en: 'Podiums' }) }] : []),
              { value: 'result', label: isZh ? '成绩' : isWca ? 'Results' : 'Live' },
              { value: 'psych', label: tr({ zh: '预排名', en: 'Psych Sheet' }) },
              { value: 'schedule', label: tr({ zh: '赛程', en: 'Schedule' }) },
              ...(showScramblesTab ? [{ value: 'scramble' as const, label: tr({ zh: '打乱', en: 'Scrambles' }) }] : []),
              ...(showSimilarTab ? [{ value: 'similar' as const, label: tr({ zh: '相似比赛', en: 'Similar' }) }] : []),
            ] as const} value={viewParam} onChange={onChangeView} />
          {isSchedule && (
            <ScheduleControls
              view={schedView}
              onViewChange={onChangeSchedView}
              detailsExpanded={schedDetailsExpanded}
              onToggleDetails={() => setSchedDetailsExpanded(v => !v)}
              isZh={isZh}
            />
          )}
          {/* 编辑模式铅笔已移除:编辑 / 提议 / 复盘 / 视频全收进点成绩弹窗(AttemptPopover),与选手页一致。 */}
          {/* 分享图布局不吃项目筛选,项目条一并隐藏 */}
          {!isPodium && !isScramble && !isSimilar && !(isSchedule && schedView === 'poster') && (
            <div className="comp-event-bar">
              <WcaEventSelector
                presentation="inline"
                availableEvents={availableEventIds}
                {...(isPsych
                  ? { selectedEvents: psychSelectedSet, onToggle: onTogglePsychEvent }
                  : isSchedule
                    ? { selectedEvents: schedSelectedSet, onToggle: onToggleSchedEvent }
                    : { selectedEvent: eventParam, onSelect: onSelectEvent })}
                isZh={isZh}
                onlyAvailable
                badges={isSchedule ? h2hBadges : isPsych ? {} : eventBadges}
                topBadges={isPsych ? {} : eventTopBadges}
                appendEvents={additionalEvents}
              />
              {/* 双轮只控制成绩表合并;预排名 / 赛程没有对应语义。 */}
              {viewParam === 'result' && currentIsDual && (
                <BoolToggle
                  value={showCombined}
                  onChange={setCombinedPref}
                  label={tr({ zh: '双轮', en: 'Dual'
                  })}
                  ariaLabel={tr({ zh: '合并双轮成绩', en: 'Combine dual rounds'
                  })}
                />
              )}
            </div>
          )}
        </div>

        {isScramble ? (
          <CompScramblesTab slug={slug} />
        ) : isSimilar ? (
          <SimilarCompsView series={similarComps} sameCity={sameCityComps} isZh={isZh} lang={isZh ? 'zh' : 'en'} />
        ) : isSchedule ? (
          scheduleContent(compNameTitle)
        ) : isPodium ? (
          <>
            {recordCounts && Object.values(recordCounts).some(count => count > 0) && <div className="comp-record-counts" title={tr({ zh: '全场所有轮次，单次与平均分别按最高纪录级别计数；新人世界纪录按首次还原与首场比赛另计', en: 'All rounds; each single and average counts at its highest record level. Newcomer WRs count separately for first solve and first competition.' })}>
              {Object.entries(recordCounts).filter(([, count]) => count > 0).map(([tag, count]) => <span key={tag}><RecordBadge record={tag} /> {count}</span>)}
            </div>}
            {recordNews.length > 0 && (
              <section className="comp-record-news" aria-labelledby="comp-record-news-heading">
                <div className="comp-record-news-heading">
                  <h2 id="comp-record-news-heading" className="comp-pod-section-h">{tr({ zh: '纪录快讯', en: 'Record News' })}</h2>
                  <button
                    type="button"
                    className="comp-modal-copy-btn"
                    onClick={() => newsCopy.copy(recordNews.map((news, index) => {
                      const message = tr(news.message);
                      return index === 0 ? `${message} | ${compNameTitle}${countryFlag(compFlagIso2(slug))}` : stripRecordNewsPrefix(message);
                    }).join('\n'), slug)}
                    title={tr({ zh: '复制全部纪录快讯', en: 'Copy all record news' })}
                    aria-label={tr({ zh: '复制全部纪录快讯', en: 'Copy all record news' })}
                  >
                    {newsCopy.copiedKey === slug ? <CopySuccessIcon size={14} /> : <Copy size={14} />}
                  </button>
                </div>
                <RecentRecordsList
                  isZh={isZh}
                  copyOnOpen={false}
                  filled={recordNews.map((news, index) => ({
                    id: `${slug}-${index}`,
                    eventId: news.event,
                    competitionId: slug,
                    formattedCn: `${news.message.zh} | ${compNameTitle}${countryFlag(compFlagIso2(slug))}`,
                    formattedEn: `${news.message.en} | ${compNameTitle}${countryFlag(compFlagIso2(slug))}`,
                    href: `/wca/comp/${slug}?view=result&event=${news.event}${news.round ? `&round=${news.round}` : ''}`,
                  }))}
                />
              </section>
            )}
            {compRecords.length > 0 && (
              <>
                <h2 className="comp-pod-section-h">{tr({ zh: '纪录', en: 'Records'
                })}</h2>
                <CompRecordsView
                  groups={compRecords}
                  users={data.users}
                  isZh={isZh}
                  onClickCuber={(n, eventId, roundId) => setModal({ kind: 'round', number: n, eventId, roundId })}
                />
              </>
            )}
            {(recordNews.length > 0 || compRecords.length > 0) && podiumGroups.length > 0 && (
              <h2 className="comp-pod-section-h">{tr({ zh: '领奖台', en: 'Podiums' })}</h2>
            )}
            {podiumGroups.length > 0 && <PodiumView
              groups={podiumGroups}
              users={data.users}
              isZh={isZh}
              pbMap={pbMap}
              compIso2={compFlagIso2(slug)}
              changeMap={changeMap}
              compId={slug}
              compName={compNameTitle}
              admin={isAdmin}
              loggedIn={loggedIn}
              meWcaId={meWcaId}
              reconMap={reconMap}
              onEdit={setEditTarget}
              onRefresh={refreshChanges}
              onClickCuber={(n, eventId, roundId) => setModal({ kind: 'round', number: n, eventId, roundId })}
            />}
            <CompetitionGroupAwards key={slug} rows={groupAwards.data?.rows ?? []} isZh={isZh} stale={groupAwards.data?.stale} error={groupAwards.error}
              renderTable={awards => {
                const first = awards[0];
                const roundId = roundNumToTypeId(data, first.eventId, first.roundNumber) || String(first.roundNumber);
                const round = data.events.find(ev => ev.i === first.eventId)?.rs.find(rd => rd.i === roundId)
                  ?? { i: roundId, e: first.eventId, f: first.roundFormat, co: 0, tl: 0, n: 0, s: first.provisional ? 2 : 1, rn: first.roundNumber, tt: 0, name: '' };
                const users: Record<string, User> = {};
                const awardedPlaces = new Map<number, number>();
                const awardByNumber = new Map<number, typeof first>();
                const results: LiveResult[] = awards.map(award => {
                  const user = Object.values(data.users).find(u => award.wcaId ? u.wcaid === award.wcaId : u.number === award.competitorNumber && data.source === 'cubing')
                    ?? { number: -award.sourcePersonId, name: award.name, wcaid: award.wcaId || '', region: '' };
                  users[String(user.number)] = user;
                  awardedPlaces.set(user.number, award.place);
                  awardByNumber.set(user.number, award);
                  const original = data.resultsByRound[roundKey(first.eventId, roundId)]?.find(r => r.n === user.number);
                  const matching = original && original.a === award.average && original.b === award.best
                    && original.v.length === award.attempts.length && original.v.every((v, i) => v === award.attempts[i]);
                  return { ...(matching ? original : {}), i: award.sourcePersonId, c: data.compId, n: user.number,
                    e: first.eventId, r: roundId, f: first.roundFormat, b: award.best, a: award.average, v: award.attempts,
                    sr: matching ? original.sr : '', ar: matching ? original.ar : '' };
                });
                return <ResultsTable results={results} users={users} round={round} awardedPlaces={awardedPlaces}
                  isZh={isZh} pbMap={pbMap} compIso2={compFlagIso2(slug)} compId={slug} compName={compNameTitle}
                  loggedIn={loggedIn} meWcaId={meWcaId} reconMap={reconMap}
                  onClickCuber={number => {
                    if (number > 0) setModal({ kind: 'round', number, eventId: first.eventId, roundId });
                    else {
                      const award = awardByNumber.get(number);
                      if (award?.wcaId) window.location.assign(currentEntryHref((isZh ? '/zh' : '') + '/wca/persons/' + award.wcaId + '?tab=group-awards'));
                    }
                  }} />;
              }} />
          </>
        ) : !isPsych ? (
          <>
            {resultPath && !resolvedResult && fullLoaded && (
              <p role="status">{tr({
                zh: '此链接无法唯一确定选手，请从成绩表选择选手。',
                en: 'This link cannot uniquely identify a competitor. Select a competitor from the results.',
              })}</p>
            )}
            {(!isWca || hasMyResults || !showCombined) && (
              <div className="comp-selectors comp-result-controls">
                {!showCombined && <SearchInput
                  value={resultSearch}
                  onChange={value => void setResultSearch(value)}
                  placeholder={tr({ zh: '搜索选手 / WCA ID', en: 'Search person / WCA ID' })}
                  ariaLabel={tr({ zh: '搜索选手 / WCA ID', en: 'Search person / WCA ID' })}
                />}
                {!isWca && <select
                  className="comp-select comp-filter-select"
                  value={filterParam}
                  onChange={e => onChangeFilter(e.target.value)}
                >
                  {filterOptions.map(f => (
                    <option key={f.value} value={f.value}>{(isZh ? f.labelZh : f.labelEn)}</option>
                  ))}
                </select>}
                {hasMyResults && (
                  <button
                    type="button"
                    className="comp-select"
                    onClick={() => setModal({ kind: 'mine' })}
                    aria-haspopup="dialog"
                    aria-label={tr({ zh: '我的成绩', en: 'My results' })}
                  >
                    {tr({ zh: '我', en: 'Me' })}
                  </button>
                )}
              </div>
            )}

            {showCombined && dualPair && currentRound ? (
              <CombinedDualRoundsTable
                data={data}
                ev={currentRound.ev}
                r1={dualPair.r1}
                r2={dualPair.r2}
                isZh={isZh}
                pbMap={pbMap}
                compIso2={compFlagIso2(slug)}
                memberSet={filterMemberSet}
                onClickCuber={n => setModal({ kind: 'all', number: n })}
              />
            ) : (
              <ResultsTable
                results={filteredResults}
                search={resultSearch}
                users={data.users}
                round={currentRound?.rd}
                isZh={isZh}
                pbMap={pbMap}
                advancers={advancers}
                sortable
                compIso2={compFlagIso2(slug)}
                changeMap={changeMap}
                compId={slug}
                compName={compNameTitle}
                admin={isAdmin}
                loggedIn={loggedIn}
                meWcaId={meWcaId}
                reconMap={reconMap}
                onEdit={setEditTarget}
                onRefresh={refreshChanges}
                onClickCuber={n => {
                  if (currentRound) {
                    setModal({ kind: 'round', number: n, eventId: currentRound.ev.i, roundId: currentRound.rd.i });
                  } else {
                    setModal({ kind: 'all', number: n });
                  }
                }}
              />
            )}
          </>
        ) : !fullLoaded ? (
          // 分片首屏只带当前项目的选手 — 预排名要全场报名者,等后台的全量请求(已在飞)落地。
          <div className="comp-loading">
            <div className="comp-loading-label"><LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…' })}</LoadingIndicator></div>
          </div>
        ) : (
          <PsychSheet
            data={data}
            isZh={isZh}
            eventIds={psychEventIds}
            pbMap={pbMap}
            onClickCuber={n => setModal({ kind: 'all', number: n })}
          />
        )}
      </div>

      {modal?.kind === 'round' && (
        <RoundResultModal
          number={modal.number}
          eventId={modal.eventId}
          roundId={modal.roundId}
          data={data}
          compName={compNameTitle}
          compStartDate={compInfo?.start_date ? compInfo.start_date.slice(0, 10) : ''}
          compIso2={compInfo?.country_iso2?.toLowerCase() || compFlagIso2(slug)}
          isZh={isZh}
          pbMap={pbMap}
          changeMap={changeMap}
          onShowAll={() => setModal({ kind: 'all', number: modal.number })}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'all' && (
        <CuberModal
          number={modal.number}
          data={data}
          isZh={isZh}
          pbMap={pbMap}
          changeMap={changeMap}
          onSelectRound={(eventId, roundId) => {
            setModal({ kind: 'round', number: modal.number, eventId, roundId });
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'mine' && hasMyResults && meCompetitor && (
        <CuberModal
          number={meCompetitor.number}
          data={data}
          isZh={isZh}
          pbMap={pbMap}
          changeMap={changeMap}
          personal
          loading={!fullLoaded}
          onSelectRound={(eventId, roundId) => {
            setModal({ kind: 'round', number: meCompetitor.number, eventId, roundId });
          }}
          onClose={() => setModal(null)}
        />
      )}
      {editTarget && (
        <ResultChangeEditor
          target={editTarget}
          existingChanges={changeMap.get(personRoundChangeKey(editTarget.wcaId, editTarget.eventId, editTarget.roundTypeId)) ?? []}
          onClose={() => setEditTarget(null)}
          onSaved={() => refreshChanges()}
        />
      )}
    </div>
  );
}

// WCA 的 venue / venue_details 等字段是 markdown，最常见是 [文本](url) 外链 ——
// 解析成真链接渲染，其余文本原样；否则前端会把 [文本](url) 当纯文本直出。
function renderWcaText(text: string): React.ReactNode {
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  const out: React.ReactNode[] = [];
  let last = 0, key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={key++} className="comp-info-link" href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}</a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length ? out : text;
}

function CompetitionActions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  const label = tr({ zh: '更多比赛操作', en: 'More competition actions' });
  usePanelClamp(open, panel, trigger);
  usePopoverDismiss(open, () => setOpen(false), panel, trigger);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>('a, button:enabled')?.focus({ preventScroll: true });
  }, [open]);
  return <span className="comp-title-actions">
    <button ref={trigger} type="button" className="comp-title-more" aria-label={label}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Ellipsis size={21} aria-hidden />
    </button>
    {/* Keep the calendar mounted so a pending sign-in can finish with the menu closed. */}
    <span ref={panel} hidden={!open} className="compact-select-popup comp-title-menu"
      role="dialog" aria-label={label} data-site-surface="popover" data-af-glass-optics="frosted"
      onClick={event => {
        if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
      }}>
      {children}
    </span>
  </span>;
}

function RegistrationNumber({ number, cubingSlug }: { number: number; cubingSlug: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  usePanelClamp(open, panelRef);
  usePopoverDismiss(open, () => setOpen(false), panelRef, triggerRef);
  useEffect(() => {
    if (open) linkRef.current?.focus({ preventScroll: true });
  }, [open]);
  const label = tr({ zh: '我的粗饼报名编号', en: 'My Cubing China registration number' });
  return <span className="info-tooltip">
    <button ref={triggerRef} type="button" className="comp-registration-number"
      aria-label={`${label}: ${number}`} aria-expanded={open} aria-haspopup="dialog"
      onClick={() => setOpen(value => !value)}>{label} {number}</button>
    {open && <div ref={panelRef} className="info-tooltip-pop comp-registration-pop" data-site-surface="popover" data-af-glass-optics="frosted" role="dialog" aria-label={label}>
      <div>{label}</div>
      <a ref={linkRef} className="comp-info-link" href={`https://cubing.com/competition/${cubingSlug}/registration`}
        target="_blank" rel="noopener noreferrer">
        {tr({ zh: '打开签到二维码', en: 'Open check-in QR code' })}
      </a>
    </div>}
  </span>;
}

function CompAddress({ address, isZh, countryIso2, tripId, preview }: {
  address: string; isZh: boolean; countryIso2: string; tripId?: string; preview?: TripPreview;
}) {
  const douyin = useDouyinToolSurface();
  const user = useAuthUser();
  const [account, setAccount] = useState<{ user: typeof user; location: AccountLocation | null } | null>(null);
  const canPlan = !!tripId && !douyin;
  const [itinerary, setItinerary] = useState<{ user: typeof user; id: string; origin: string } | null>(null);
  const [menu, setMenu] = useState<'closed' | 'open' | { user: typeof user; tripId: string }>('closed');
  const planning = canPlan && typeof menu === 'object' && menu.user === user && menu.tripId === tripId;
  const open = menu === 'open' || planning;
  const dismiss = useCallback(() => setMenu('closed'), []);
  const { copied, copy } = useCopy();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  usePanelClamp(open, panelRef, triggerRef);
  usePopoverDismiss(open, dismiss, panelRef, triggerRef);
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>('.comp-address-option')?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (!user) return;
    // Share the profile lookup with map ordering. Settings can be saved over this page.
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      setAccount(null);
      const timeout = setTimeout(() => request.abort(), 4_000);
      void fetchAccountBasicProfile(request.signal).then(({ countryIso2, regionCode, cityName }) => {
        if (controller === request) setAccount({ user, location: { countryIso2, regionCode, cityName } });
      }).catch(() => {
        if (controller === request) setAccount({ user, location: null });
      }).finally(() => clearTimeout(timeout));
    };
    refresh();
    window.addEventListener(ACCOUNT_LOCATION_CHANGED, refresh);
    return () => {
      window.removeEventListener(ACCOUNT_LOCATION_CHANGED, refresh);
      controller?.abort();
      controller = undefined;
    };
  }, [user]);
  const location = !user ? null : account?.user === user ? account.location : undefined;
  const nationality = location?.countryIso2?.trim().toUpperCase() ?? '';
  const [tripSchedule, setTripSchedule] = useState<{ id: string; schedule: TripPreview['schedule'] }>();
  useEffect(() => {
    if (!open || !canPlan || !tripId) return;
    // Reuse the competition page's cached or in-flight schedule without delaying the menu.
    void prefetchCompSchedule(tripId).then(data => {
      if (!data?.activities.length) return;
      const start = Math.min(...data.activities.map(a => Date.parse(a.startTime)));
      const end = Math.max(...data.activities.map(a => Date.parse(a.endTime)));
      const beijing = (ms: number) => formatCompDateTime(ms, 'Asia/Shanghai');
      if (!(end > start) || beijing(start).slice(0, 10) !== preview?.startDate ||
        beijing(end).slice(0, 10) !== preview?.endDate) return;
      setTripSchedule({ id: tripId, schedule: {
        arriveBy: beijing(start - 30 * 60_000), leaveAt: beijing(end + 10 * 60_000), finish: 'day',
      } });
    }).catch(() => {});
  }, [open, canPlan, tripId, preview?.startDate, preview?.endDate]);
  const prepared = useRef<Promise<string> | null>(null);
  useEffect(() => {
    if (!open || !canPlan) return;
    void import('@/components/CompetitionTripDialog').catch(() => {});
    // Resolve the default once per menu, after the profile lookup. Reuse it
    // across pointer intent and click, but never across account changes.
    if (location === undefined) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2_500);
    prepared.current = tripOrigin(location, isZh, controller.signal).finally(() => clearTimeout(timeout));
    return () => {
      prepared.current = null;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [open, canPlan, location, isZh, user]);
  useEffect(() => {
    if (!planning || !tripId || !prepared.current) return;
    let cancelled = false;
    void prepared.current.then(city => {
      if (cancelled || !triggerRef.current?.isConnected || !panelRef.current) return;
      dismiss();
      setItinerary({ user, id: tripId, origin: city });
    });
    return () => { cancelled = true; };
  }, [planning, tripId, location, isZh, user, dismiss]);
  const preferChineseMaps = /^[A-Z]{2}$/.test(nationality) ? nationality === 'CN' : isZh;
  // WCA 地址可能包含 Markdown 链接；复制保留完整地址，地图检索去掉室内指引。
  const text = address.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1');
  const encoded = encodeURIComponent(compMapAddress(text, isZh, countryIso2));
  const providers = preferChineseMaps ? ['amap', 'baidu', 'google'] as const : ['google', 'amap', 'baidu'] as const;
  const maps = {
    amap: { label: tr({ zh: '高德地图', en: 'Amap' }), url: 'https://uri.amap.com/search?keyword=' + encoded + '&src=cuberoot&callnative=1' },
    baidu: { label: tr({ zh: '百度地图', en: 'Baidu Maps' }), url: 'https://api.map.baidu.com/geocoder?address=' + encoded + '&output=html&src=webapp.cuberoot.web' },
    google: { label: tr({ zh: '谷歌地图', en: 'Google Maps' }), url: 'https://www.google.com/maps/search/?api=1&query=' + encoded },
  };
  const copyLabel = tr({ zh: '复制地址', en: 'Copy address' });
  const copiedLabel = tr({ zh: '已复制', en: 'Copied' });
  const menuLabel = tr({ zh: '地址选项', en: 'Address options' });
  const routeLabel = tr({ zh: '路线', en: 'Routes' });
  return (
    <div className="comp-address-row">
      <Tooltip content={copied ? copiedLabel : menuLabel} disabled={open}>
        {tip => (
          <button {...tip} ref={triggerRef} type="button" className="comp-address-trigger"
            aria-label={`${text} (${menuLabel} ${copyLabel})`} aria-expanded={open} aria-haspopup="dialog"
            onClick={() => {
              copy(text);
              if (open) dismiss();
              else setMenu('open');
            }}>
            {canPlan && <TrainFront size={17} className="comp-address-train" aria-hidden="true" />}
            <span>{text}</span>
            <span className="comp-address-icon" aria-hidden="true">
              {copied && <CopySuccessIcon />}
            </span>
          </button>
        )}
      </Tooltip>
      {open && <div ref={panelRef} className="compact-select-popup comp-address-menu" data-site-surface="popover" data-af-glass-optics="frosted"
        role="dialog" aria-label={menuLabel}>
          {canPlan &&
            <button type="button" className="compact-select-option comp-address-option"
              onPointerEnter={() => {
                const origin = prepared.current;
                void origin?.then(city => {
                  if (prepared.current === origin) warmTrip(tripId, city, isZh ? 'zh' : 'en');
                });
              }}
              disabled={planning} aria-busy={planning} onClick={() => setMenu({ user, tripId })}>
              <TrainFront size={20} aria-hidden="true" />
              {planning ? tr({ zh: '正在获取出发城市…', en: 'Finding departure city…' }) : routeLabel}
            </button>}
          {providers.map(provider => <a key={provider}
            className="compact-select-option comp-address-option" href={maps[provider].url} target="_blank" rel="noopener noreferrer"
            onClick={event => {
              dismiss();
              triggerRef.current?.focus({ preventScroll: true });
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent)
                || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
              const isAndroid = /Android/i.test(navigator.userAgent);
              if (!isIos && !isAndroid) return;
              event.preventDefault();
              if (provider === 'google') {
                window.location.href = isIos ? 'comgooglemaps://?q=' + encoded : maps.google.url;
              } else if (provider === 'baidu') {
                window.location.href = 'baidumap://map/geocoder?address=' + encoded + '&src=' + (isIos ? 'ios' : 'andr') + '.cuberoot.web';
              } else {
                window.location.href = (isIos ? 'iosamap' : 'androidamap') + '://poi?sourceApplication=cuberoot&' + (isIos ? 'name' : 'keywords') + '=' + encoded + '&dev=0';
              }
            }}>
            <img src={'/icons/maps/' + provider + '.ico'} width={20} height={20} alt="" />
            {maps[provider].label}
          </a>)}
      </div>}
      {canPlan && itinerary && itinerary.id === tripId && itinerary.user === user &&
        <CompetitionTripDialog compId={itinerary.id} initialOrigin={itinerary.origin}
          preview={preview && tripSchedule?.id === tripId ? { ...preview, schedule: tripSchedule.schedule } : preview} onClosed={() => {
          setItinerary(null);
          triggerRef.current?.focus({ preventScroll: true });
        }}/>}
      <span className="sr-only" role="status">{copied ? copiedLabel : ''}</span>
    </div>
  );
}

function CompInfoPanel({
  info, isZh, cubingZh, zone, compId,
}: { compId: string; zone: string; info: CompInfo; isZh: boolean; cubingZh: CubingZhMeta | null }) {
  const dateStr = info.start_date ? formatDateRangeIso(info.start_date, info.end_date) : '';
  const country = info.country_iso2 ? countryName(info.country_iso2.toUpperCase(), isZh) : '';
  const location = resolveCompLocation(info, cubingZh, isZh);
  const tripId = !info.provisional && info.country_iso2 === 'CN' && !info.cancelled_at && info.end_date >= formatCompDateTime(new Date().toISOString(), 'Asia/Shanghai').slice(0, 10) ? compId : undefined;
  const preview = tripId && info.city ? {
    name: localizeCompName(compId, decodeEntities(info.name), isZh, { date: info.start_date, explicitNameZh: cubingZh?.nameZh }),
    destination: localizeCity(info.city.split(',')[0].trim(), isZh, info.country_iso2),
    startDate: info.start_date, endDate: info.end_date,
  } : undefined;
  const cityStr = [info.city ? localizeCity(info.city, isZh, info.country_iso2) : '', country].filter(Boolean).join(tr({ zh: '，', en: ', ' }));
  const todayIso = formatCompDateTime(new Date().toISOString(), zone).slice(0, 10);
  const isPast = (iso: string) => !!iso && iso.slice(0, 10) < todayIso;
  const rows: { label: string; value: React.ReactNode; past?: boolean; hideLabel?: boolean; compact?: boolean }[] = [];
  if (dateStr) {
    const wd = weekdayRangeLabel(info.start_date, info.end_date, isZh);
    rows.push({ label: tr({ zh: '日期', en: 'Date' }), hideLabel: true, compact: true, value: wd ? `${dateStr} ${wd}` : dateStr });
  }
  if (info.competitor_limit) {
    rows.push({ label: tr({ zh: '上限', en: 'Limit' }), compact: true, value: info.competitor_limit });
  }
  const openDt = formatCompDateTime(info.registration_open, zone);
  const closeDt = formatCompDateTime(info.registration_close, zone);
  if (openDt && closeDt) {
    const regOpenIso = openDt.slice(0, 10);
    const regCloseIso = closeDt.slice(0, 10);
    const closeLabel = regCloseIso === regOpenIso ? closeDt.slice(11)
      : regCloseIso.slice(0, 4) === regOpenIso.slice(0, 4) ? `${regCloseIso.slice(5)} ${closeDt.slice(11)}`
      : closeDt;
    rows.push({
      label: tr({ zh: '报名时间', en: 'Registration'
    }),
      value: `${openDt}~${closeLabel}`,
      past: isPast(regCloseIso),
    });
  }
  if (cubingZh?.withdrawDeadline) {
    const value = formatCubingDeadline(cubingZh.withdrawDeadline, zone);
    if (value) rows.push({ label: tr({ zh: '退赛截止', en: 'Cancellation deadline' }), value, past: isPast(value) });
  }
  if (cubingZh?.reopenAt) {
    const value = formatCubingDeadline(cubingZh.reopenAt, zone);
    if (value) rows.push({ label: tr({ zh: '重开报名', en: 'Registration reopens' }), value, past: isPast(value) });
  }
  if (info.event_change_deadline_date) {
    const d = formatCompDateTime(info.event_change_deadline_date, zone);
    rows.push({ label: tr({ zh: '修改截止', en: 'Event change deadline' }), value: d, past: isPast(d) });
  }
  if (info.waiting_list_deadline_date) {
    const d = formatCompDateTime(info.waiting_list_deadline_date, zone);
    rows.push({ label: tr({ zh: '候补截止', en: 'Waiting list deadline'
    }), value: d, past: isPast(d) });
  }
  if (cityStr && !location.hasLocalizedAddress) {
    rows.push({ label: tr({ zh: '城市', en: 'City' }), value: cityStr });
  }
  if (location.hasLocalizedAddress) {
    rows.push({ label: tr({ zh: '地点', en: 'Location' }), hideLabel: true, value: <CompAddress tripId={tripId} preview={preview} address={location.address} isZh={isZh} countryIso2={info.country_iso2} /> });
  } else {
    if (location.address) rows.push({ label: tr({ zh: '地址', en: 'Address' }), value: <CompAddress tripId={tripId} preview={preview} address={location.address} isZh={isZh} countryIso2={info.country_iso2} /> });
    if (info.venue_details) rows.push({ label: tr({ zh: '详情', en: 'Details'
    }), value: renderWcaText(info.venue_details) });
  }
  if (rows.length === 0) return null;
  const activeRows = rows.filter(r => !r.past);
  const pastRows = rows.filter(r => r.past);
  return (
    <CompInfoRows activeRows={activeRows} pastRows={pastRows} isZh={isZh} />
  );
}

function CompInfoRows({
  activeRows, pastRows, isZh,
}: {
  activeRows: { label: string; value: React.ReactNode; hideLabel?: boolean; compact?: boolean }[];
  pastRows: { label: string; value: React.ReactNode }[];
  isZh: boolean;
}) {
  return (
    <dl className={`comp-info-panel${isZh ? ' comp-info-panel--zh' : ''}`}>
      {activeRows.map((r, i) => (
        <div key={r.label} className={`comp-info-row${r.hideLabel ? ' comp-info-row--unlabelled' : ''}${r.compact ? ' comp-info-row--compact' : ''}`}>
          {!r.hideLabel && <dt className="comp-info-label">{r.label}</dt>}
          <dd className="comp-info-value">
            {r.value}
            {i === 0 && pastRows.length > 0 && (
              <PastRowsPopover rows={pastRows} isZh={isZh} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PastRowsPopover({
  rows, isZh,
}: { rows: { label: string; value: React.ReactNode }[]; isZh: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span
      ref={ref}
      className="comp-info-past-popover"
      data-open={open ? 'true' : 'false'}
    >
      <button
        type="button"
        className="comp-info-past-trigger"
        onClick={() => setOpen(o => !o)}
        aria-label={(isZh ? `已过期 ${rows.length} 项` : `${rows.length} past`)}
      >
        <Info size={14} />
      </button>
      <div className="comp-info-past-panel" role="dialog">
        <dl className="comp-info-past-list">
          {rows.map(r => (
            <div key={r.label} className="comp-info-past-item">
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </span>
  );
}

// 该轮赛制的把数:ao5/未知=5, mo3=3, boN=N。mo3 项目(6x6/7x7/FMC 等)只出 3 列,不渲染空的 4/5。
function formatAttemptCount(f: string): number {
  return f === 'a' || f === '' ? 5 : f === 'm' ? 3 : parseInt(f, 10) || 1;
}

// 详情列表头:每把一个数字列头 (1..count),与 /wca/persons 成绩表一致(取代单个「详情」合并表头)。
// 右对齐对齐其下右对齐的成绩值。
function attemptNumHeaders(count: number) {
  return Array.from({ length: count }, (_, i) => (
    <th key={`att-${i}`} className="th-detail th-attempt-n">{i + 1}</th>
  ));
}

// 可排序列头按钮(成绩表 / 预排名共用):无方框纯文字 + 方向箭头。
function CompSortBtn({ active, dir, onClick, children }: { active: boolean; dir: 'asc' | 'desc'; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`comp-sort-btn${active ? ' is-active' : ''}`} onClick={onClick}>
      {children}{active ? (dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : null}
    </button>
  );
}

interface ResultsTableProps {
  results: LiveResult[];
  search?: string;
  users: Record<string, User>;
  round: RoundMeta | undefined;
  isZh: boolean;
  pbMap: Record<string, PbByEvent | null>;
  advancers?: Set<number>;
  onClickCuber: (number: number) => void;
  compIso2?: string;
  // 成绩变更:整场比赛变更链(按 personRoundChangeKey 索引)+ 比赛 id / 名 + 管理员门控 + 编辑回调。
  changeMap?: Map<string, ResultChange[]>;
  compId?: string;
  compName?: string;
  admin?: boolean;
  loggedIn?: boolean;            // 任何登录用户:可在成绩弹窗里展开「提议修改」。
  meWcaId?: string | null;       // 当前登录用户的 wcaId:本人页面罚时即时。
  // 逐把成绩 → 复盘 id 映射:命中则该把成绩弹窗显示「查看复盘」,否则「去复盘」(预填 submit)。
  reconMap?: Map<string, number> | null;
  onEdit?: (t: ResultChangeTarget) => void;
  onRefresh?: () => void;
  // 列头可点排序(平均 / 单次 / 第 N 把)。默认关:领奖台等复用场景保持名次序。
  sortable?: boolean;
  /** Upstream organizer-category places must not be recalculated as overall places. */
  awardedPlaces?: ReadonlyMap<number, number>;
}

const RESULT_WINDOW_SIZE = 8;

function ResultsTable({ results, search = '', users, round, isZh, pbMap, advancers, onClickCuber, compIso2, changeMap, compId, compName, admin, loggedIn, meWcaId, reconMap, onEdit, onRefresh, sortable, awardedPlaces }: ResultsTableProps) {
  // 排序:点列头(平均/单次/第 N 把)升→降→取消;无效成绩(DNF/DNS/空)恒垫底,默认 null=按名次序。
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' }>({ key: null, dir: 'asc' });
  const toggleSort = useCallback((key: string) => {
    setSort(prev => prev.key !== key ? { key, dir: 'asc' } : prev.dir === 'asc' ? { key, dir: 'desc' } : { key: null, dir: 'asc' });
  }, []);
  // 切项目 / 轮次重置排序(把数 / 量纲不同)。
  const roundKey = `${round?.e}:${round?.i}`;
  const [sortedRound, setSortedRound] = useState(roundKey);
  if (sortedRound !== roundKey) {
    setSortedRound(roundKey);
    setSort({ key: null, dir: 'asc' });
  }
  // 成绩变更覆盖层感知的有效值(订正后的 best/average),供名次 + 列头排序按订正值排。
  const eff = useMemo(() => makeEffRank(users, changeMap), [users, changeMap]);
  const displayResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matching = query ? results.filter(r => {
      const user = users[String(r.n)];
      return `${user?.name ?? ''} ${user?.wcaid ?? ''} ${r.n}`.toLowerCase().includes(query);
    }) : results;
    if (!sort.key) return matching;
    const k = sort.key, dir = sort.dir;
    const valOf = (r: LiveResult): number =>
      k === 'average' ? eff(r).a : k === 'single' ? eff(r).b : (r.v[Number(k.slice(3))] ?? 0);
    return matching.slice().sort((a, b) => {
      const va = valOf(a), vb = valOf(b);
      const ia = !(va > 0), ib = !(vb > 0);   // DNF/DNS/空 = 无效
      if (ia && ib) return 0;
      if (ia) return 1;
      if (ib) return -1;
      return dir === 'asc' ? va - vb : vb - va;
    });
  }, [results, search, users, sort, eff]);

  const windowed = displayResults.length > 80;
  const handlers = useRef({ onClickCuber, onEdit, onRefresh });
  useEffect(() => { handlers.current = { onClickCuber, onEdit, onRefresh }; }, [onClickCuber, onEdit, onRefresh]);
  const handleClickCuber = useCallback((number: number) => handlers.current.onClickCuber(number), []);
  const handleEdit = useCallback((target: ResultChangeTarget) => handlers.current.onEdit?.(target), []);
  const handleRefresh = useCallback(() => handlers.current.onRefresh?.(), []);

  if (!round) return null;
  const isAverageFormat = isAvgRankedFormat(round.f);
  // 多盲 Bo3 显示非官方 Mo3 平均(WCA 不追踪);Bo1/Bo2 无平均不显示
  const isMbldMo3 = isMbldEvent(round.e) && round.f === '3';
  const showAvg = isAverageFormat || isBlindAvgEvent(round.e) || isMbldMo3;
  const singleFirst = !isAverageFormat; // 按单次排名的项目 (含 3 盲 bo5 / 4/5 盲 bo3):单次列在平均列前
  const formatAttempts = formatAttemptCount(round.f);
  // cubing.live 源把 v 补零到 5 列(Mo3 的最少步 = [21,24,24,0,0]),WCA 源则按赛制给实际长度。
  // 统一先砍尾部 0,否则 3 把项目会多出第 4/5 列,且长度=5 会被 isAo5Bracketed 误加去尾括号。
  const maxRowAttempts = results.reduce((m, r) => Math.max(m, trimEmptyAttempts(r.v).length), 0);
  const attemptCount = Math.max(formatAttempts, maxRowAttempts);
  // 竞赛名次 (并列同名次,Reg 9f15);领奖台奖牌色按名次而非行序染 (并列第一 → 两金,无银)。
  const places = computePlaces(results, isAverageFormat, eff);
  // 名次按选手号索引:排序打散行序后,名次列仍显示竞赛名次(而非当前行号)。
  const placeByN = new Map<number, number | null>();
  results.forEach((r, i) => placeByN.set(r.n, awardedPlaces?.get(r.n) ?? places[i] ?? null));
  // 列头排序按钮(仅 sortable 时)。
  const sortBtn = (key: string, label: ReactNode): ReactNode => !sortable ? label : (
    <CompSortBtn active={sort.key === key} dir={sort.dir} onClick={() => toggleSort(key)}>{label}</CompSortBtn>
  );

  const columnCount = (showAvg ? 4 : 3) + attemptCount;
  // Stable geometry across rounds, including windows that mount while scrolling.
  const tableWidth = `calc(var(--result-place) + var(--result-person) + ${showAvg ? 2 : 1} * var(--result-summary) + ${attemptCount} * var(--result-attempt))`;
  const renderRows = (start: number, end: number) => displayResults.slice(start, end).map((r, offset) => {
    const idx = start + offset;
    return (
      <ResultsTableRow
        key={r.i || `${r.n}:${idx}`}
        rowIndex={idx + 2}
        r={r}
        u={users[String(r.n)]}
        pb={pbMap[users[String(r.n)]?.wcaid]}
        changes={changeMap?.get(personRoundChangeKey(users[String(r.n)]?.wcaid ?? '', r.e, r.r))}
        place={placeByN.get(r.n) ?? null}
        advanced={advancers?.has(r.n) ?? false}
        isOdd={idx % 2 === 1}
        showAvg={showAvg}
        singleFirst={singleFirst}
        attemptCount={attemptCount}
        isZh={isZh}
        compIso2={compIso2}
        compId={compId}
        compName={compName}
        admin={admin}
        loggedIn={loggedIn}
        meWcaId={meWcaId}
        reconMap={reconMap}
        onEdit={handleEdit}
        onRefresh={handleRefresh}
        onClickCuber={handleClickCuber}
      />
    );
  });

  return (
    <div className="comp-table-wrap sticky-scroll-mobile">
      <table aria-rowcount={displayResults.length + 1} style={{ width: tableWidth }} className={`comp-table comp-results-table${isMbldEvent(round.e) ? ' comp-results-table-mbld' : ''}${compIso2 === 'cn' && isZh ? ' comp-table-cn' : ''}`}>
        <colgroup>
          <col style={{ width: 'var(--result-place)' }} />
          <col style={{ width: 'var(--result-person)' }} />
          {Array.from({ length: showAvg ? 2 : 1 }, (_, i) => <col key={`summary-${i}`} style={{ width: 'var(--result-summary)' }} />)}
          {Array.from({ length: attemptCount }, (_, i) => <col key={`attempt-${i}`} style={{ width: 'var(--result-attempt)' }} />)}
        </colgroup>
        <thead>
          <tr>
            <th className="th-place">{tr({ zh: '名次', en: 'Place' })}</th>
            <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
            })}</th>
            {(() => {
              const avgTh = showAvg ? (
                <th key="avg" className={`th-avg${!singleFirst ? ' is-rank-col' : ''}`}>
                  {sortBtn('average', <>{tr({ zh: '平均', en: 'Average' })}{isMbldMo3 && <UnofficialMark />}</>)}
                </th>
              ) : null;
              const bestTh = <th key="best" className={`th-best${singleFirst ? ' is-rank-col' : ''}`}>{sortBtn('single', tr({ zh: '单次', en: 'Best' }))}</th>;
              return singleFirst ? [bestTh, avgTh] : [avgTh, bestTh];
            })()}
            {sortable
              ? Array.from({ length: attemptCount }, (_, i) => (
                  <th key={`att-${i}`} className="th-detail th-attempt-n">{sortBtn(`att${i}`, i + 1)}</th>
                ))
              : attemptNumHeaders(attemptCount)}
          </tr>
        </thead>
        {windowed ? Array.from({ length: Math.ceil(displayResults.length / RESULT_WINDOW_SIZE) }, (_, group) => {
          const start = group * RESULT_WINDOW_SIZE;
          return <ResultsTableWindow
            key={`${compId}|${round.e}|${round.i}|${search}|${sort.key}|${sort.dir}|${group}`}
            count={Math.min(RESULT_WINDOW_SIZE, displayResults.length - start)}
            columns={columnCount}
            initial={group === 0}
            renderRows={() => renderRows(start, start + RESULT_WINDOW_SIZE)}
          />;
        }) : <tbody>
          {renderRows(0, displayResults.length)}
          {displayResults.length === 0 && (
            <tr><td colSpan={columnCount} className="comp-empty">{search.trim()
              ? tr({ zh: '没有匹配的选手', en: 'No matching competitors' })
              : tr({ zh: '此轮暂无成绩', en: 'No results yet' })}</td></tr>
          )}
        </tbody>}
      </table>
    </div>
  );
}

// Table-specific viewport windows: keep native table layout and measured row
// heights (change histories can make a row taller). Visibility updates one window
// instead of reconciling the full table on every scroll event.
function ResultsTableWindow({ count, columns, initial, renderRows }: {
  count: number; columns: number; initial: boolean; renderRows: () => ReactNode;
}) {
  const ref = useRef<HTMLTableSectionElement>(null);
  const [visible, setVisible] = useState(initial);
  const height = useRef<number | undefined>(undefined);
  const [retained, setRetained] = useState(false);
  const mounted = visible || retained;
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Rendering is interruptible so a new touch/scroll need not wait for a whole
    // window. The overscan gives this work time to finish before it is visible.
    const observer = new IntersectionObserver(([entry]) => {
      startTransition(() => setVisible(entry.isIntersecting));
    }, { rootMargin: '600px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element || !mounted) return;
    const observer = new ResizeObserver(([entry]) => {
      // Cache the browser's measurement without another render or forced layout.
      height.current = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [mounted]);
  return <tbody ref={ref}
    // Preserve focused controls and portals owned by a row after interaction,
    // including touch devices where pressing a button does not focus it.
    onFocusCapture={() => setRetained(true)}
    onClickCapture={() => setRetained(true)}
  >
    {mounted ? renderRows() : <tr aria-hidden="true">
      <td className="comp-result-spacer" colSpan={columns}
        style={{ height: height.current ?? `calc(var(--comp-result-row-height) * ${count})` }} />
    </tr>}
  </tbody>;
}

// Each row receives its own data, so background metadata and other rounds do not
// rebuild thousands of attempt buttons. Callbacks stay current via table handlers.
type ResultsTableRowProps = Pick<ResultsTableProps,
  'isZh' | 'compIso2' | 'compId' | 'compName' | 'admin' | 'loggedIn' | 'meWcaId' | 'reconMap' | 'onEdit' | 'onRefresh' | 'onClickCuber'> & {
  r: LiveResult;
  u: User | undefined;
  pb: PbByEvent | null | undefined;
  changes: ResultChange[] | undefined;
  place: number | null;
  advanced: boolean;
  isOdd: boolean;
  showAvg: boolean;
  singleFirst: boolean;
  attemptCount: number;
  rowIndex: number;
};

const ResultsTableRow = memo(function ResultsTableRow({
  r, u, pb, changes, place, advanced, isOdd, showAvg, singleFirst, attemptCount, rowIndex,
  isZh, compIso2, compId, compName, admin, loggedIn, meWcaId, reconMap, onEdit, onRefresh, onClickCuber,
}: ResultsTableRowProps) {
  if (!u) return null;
  const fullCuberName = displayCuberName(u.name, isZh);
  const cuberName = displayCuberName(u.name, isZh, { compactForeign: compIso2 === 'cn' && isZh });
  const { singleRank, averageRank } = classifyPr(r, pb ?? null);
  const singleBadge = prBadgeFor(singleRank);
  const averageBadge = prBadgeFor(averageRank);
  const wcaid = u.wcaid;
  // 只取 approved:pending 提议绝不进官方值,也不让其 note 漏到官方单元(见 splitChainByStatus)。
  const { approved: chain } = splitChainByStatus(wcaid ? changes : undefined);
  // 当前有效值 = live 值叠加变更链最新(行内改某次后即时反映)。
  const effBest = effectiveFieldValue(chain, 'best', r.b);
  const effAvg = effectiveFieldValue(chain, 'average', effectiveAvg(r));
  const effAttempts = trimEmptyAttempts(effectiveAttempts(chain, r.v));
  const penalties = effectiveAttemptPenalties(chain);
  const penaltyNote = effectiveAttemptPenaltyNote(chain);
  const approvedVideos = effectiveAttemptVideos(chain);
  const pendingVideos = pendingAttemptVideos(chain);
  const calcHref = compId ? calcCompetitionHref({
    eventId: r.e,
    attempts: effAttempts,
    personName: fullCuberName,
    personNumber: r.n,
    wcaId: wcaid,
    competitionId: compId,
    competitionName: compName,
    roundTypeId: r.r,
  }) : null;
  const calcLabel = tr({
    zh: `把 ${fullCuberName} 的成绩带到计算器`,
    en: `Open ${fullCuberName}'s results in calculator`,
  });
  const cls = [advanced ? 'row-advanced' : '', isOdd ? 'row-odd' : ''].filter(Boolean).join(' ');
  return (
    <tr
      aria-rowindex={rowIndex}
      className={`${cls} comp-row-clickable`}
      onClick={() => onClickCuber(r.n)}
    >
      <td className={`td-place${place === 1 ? ' is-gold' : place === 2 ? ' is-silver' : place === 3 ? ' is-bronze' : ''}`}>
        {place ?? '-'}
        {calcHref && (
          <Link
            href={calcHref}
            prefetch={false}
            className="comp-calc-link"
            aria-label={calcLabel}
            title={calcLabel}
            onClick={e => e.stopPropagation()}
          >
            <Calculator size={13} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        )}
      </td>
      <td className="td-person comp-result-person-cell">
        <WcaPersonIdentity wcaId={u.wcaid} flag={<Flag iso2={regionToIso2(u.region)} spanClassName="country-flag" imgClassName="country-flag-ct" />}>
          <Link
            href={compResultHref(compId ?? '', { eventId: r.e, roundId: r.r }, u)}
            prefetch={false}
            onClick={e => e.stopPropagation()}
            onNavigate={e => { e.preventDefault(); onClickCuber(r.n); }}
            className="cuber-name cuber-link comp-result-person-link"
            title={`${fullCuberName}\n${regionDisplay(u.region, isZh)}`}
          >
            <span className="comp-result-person-name">{cuberName}</span>
          </Link>
        </WcaPersonIdentity>
        {/* 行级编辑铅笔已移除:管理员经点成绩弹窗里的「编辑变更记录…」打开整条变更编辑器。 */}
      </td>
      {(() => {
        const avgCell = showAvg ? (
          <td key="avg" className={`td-avg${!singleFirst ? ' is-rank-col' : ''}`}>
            <span className="record-num-cell">
              <ResultChangeChain oldValues={changeChainOldValues(chain, 'average')} eventId={r.e} kind="average" note={chain?.[chain.length - 1]?.note} />
              {formatLive(effAvg, r.e, true)}
              <ResultRecordBadge tag={String(r.ar || '')} keatoned={r.ak} iso2={regionToIso2(u.region)} fallback={averageBadge} eventId={r.e} isAvg />

            </span>
          </td>
        ) : null;
        const bestCell = (
          <td key="best" className={`td-best${singleFirst ? ' is-rank-col' : ''}`}>
            <span className="record-num-cell">
              <ResultChangeChain oldValues={changeChainOldValues(chain, 'best')} eventId={r.e} kind="single" note={chain?.[chain.length - 1]?.note} />
              {formatLive(effBest, r.e, false)}
              <ResultRecordBadge tag={r.sr} keatoned={r.sk} iso2={regionToIso2(u.region)} fallback={singleBadge} eventId={r.e} isAvg={false} />

            </span>
          </td>
        );
        return singleFirst ? [bestCell, avgCell] : [avgCell, bestCell];
      })()}
      {Array.from({ length: attemptCount }).map((_, i) => {
        const hasSlot = i < effAttempts.length;            // 该轮赛制下这把存在(空位/DNF 也算);超出=空格不可点
        const av = effAttempts[i] ?? 0;
        const pen = penalties[i] ?? 0;
        const reconId = hasSlot
          ? findReconForPersonAttempt(reconMap, compId ?? '', wcaid ?? '', r.e, r.r, i + 1)
          : undefined;
        // 复盘目标:有复盘→详情(所有人可看);没复盘→/recon/submit 预填身份字段。
        const reconHref = reconId
          ? `/recon/${reconId}${isZh ? '?lang=zh' : ''}`
          : buildReconSubmitHref({
              wcaEventId: r.e, roundTypeId: r.r, solveNum: i + 1,
              personId: wcaid ?? '', personName: u.name ?? '', personCountry: regionToIso2(u.region),
              compId: compId ?? '', compName: compName ?? '', compCountry: compIso2,
              rawTimeSec: pen > 0 && av > 0 ? (av - pen) / 100 : undefined,
            });
        const isOwner = !!meWcaId && meWcaId === wcaid;
        return (
        <td key={i} className={`td-attempt ${isAo5Bracketed(effAttempts, i) ? 'td-attempt-trimmed' : ''} ${reconId ? 'td-attempt-has-recon' : ''}`}>
          {hasSlot && (
            // 选手页同款统一弹窗:复盘 / 判罚原因 / 编辑提议 / 管理员变更记录(全站一致)。
            <AttemptPopover
              value={av}
              eventId={r.e}
              penalty={pen}
              penaltyNote={penaltyNote}
              format={(v) => formatLive(v, r.e, false)}
              oldValues={attemptOldValues(chain, i)}
              showOldBelow={false}
              reconHref={reconHref}
              hasRecon={!!reconId}
              reconId={reconId}
              reconClassName="att-trig-recon"
              plainClassName="att-trig-plain"
              canEdit={loggedIn}
              isAdmin={admin}
              isOwner={isOwner}
              video={{
                approved: approvedVideos[i],
                pending: pendingVideos[i],
                onAdd: loggedIn ? (url) =>
                  recordAttemptVideos({
                    target: { wcaId: wcaid, competitionId: compId ?? '', eventId: r.e, roundTypeId: r.r, resultId: r.i },
                    currentAttempts: effAttempts,
                    index: i, videoUrl: url, existingChain: chain, propose: !admin,
                  }).then(() => onRefresh?.()) : undefined,
              }}
              onEdit={(newValue, note) =>
                recordAttemptEdit({
                  target: { wcaId: wcaid, competitionId: compId ?? '', eventId: r.e, roundTypeId: r.r, resultId: r.i },
                  currentAttempts: effAttempts, currentBest: effBest, currentAverage: effAvg,
                  index: i, newValue, note,
                }).then(() => onRefresh?.())
              }
              onSetOriginal={(originalValue, note) =>
                recordAttemptOriginal({
                  target: { wcaId: wcaid, competitionId: compId ?? '', eventId: r.e, roundTypeId: r.r, resultId: r.i },
                  currentAttempts: effAttempts, currentBest: effBest, currentAverage: effAvg,
                  index: i, originalValue, note, existingChain: chain, propose: !admin,
                }).then(() => onRefresh?.())
              }
              onSetPenalty={(penaltyCs, note) =>
                recordAttemptPenalty({
                  target: { wcaId: wcaid, competitionId: compId ?? '', eventId: r.e, roundTypeId: r.r, resultId: r.i },
                  currentAttempts: effAttempts,
                  index: i, penaltyCs, note, existingChain: chain, propose: !admin && !isOwner,
                }).then(() => onRefresh?.())
              }
              onEditRecord={admin && wcaid ? () => onEdit?.({
                wcaId: wcaid,
                competitionId: compId ?? '',
                eventId: r.e,
                roundTypeId: r.r,
                resultId: r.i,
                currentAttempts: effAttempts,
                currentBest: effBest,
                currentAverage: effAvg,
                currentSingleRecord: typeof r.sr === 'string' ? r.sr : null,
                currentAverageRecord: typeof r.ar === 'string' ? r.ar : null,
                personName: u.name ?? null,
                compName: compName ?? null,
              }) : undefined}
            />
          )}
        </td>
        );
      })}
    </tr>
  );
});

interface PodiumViewProps {
  groups: PodiumGroup[];
  users: Record<string, User>;
  isZh: boolean;
  pbMap: Record<string, PbByEvent | null>;
  compIso2?: string;
  onClickCuber: (number: number, eventId: string, roundId: string) => void;
  changeMap?: Map<string, ResultChange[]>;
  compId?: string;
  compName?: string;
  admin?: boolean;
  loggedIn?: boolean;
  meWcaId?: string | null;
  reconMap?: Map<string, number> | null;
  onEdit?: (t: ResultChangeTarget) => void;
  onRefresh?: () => void;
}

// 领奖台:逐项目列出决赛前三,复用 ResultsTable 的列结构/记录标志/成绩格式化。
function PodiumView({ groups, users, isZh, pbMap, compIso2, onClickCuber, changeMap, compId, compName, admin, loggedIn, meWcaId, reconMap, onEdit, onRefresh }: PodiumViewProps) {
  if (groups.length === 0) {
    return <div className="comp-empty">{tr({ zh: '暂无领奖台', en: 'No podiums yet'
    })}</div>;
  }
  return (
    <div className="comp-podiums">
      {groups.map(g => (
        <section key={g.ev.i} className="comp-podium-group">
          <h3 className="comp-podium-event">
            <EventIcon event={g.ev.i} className="comp-podium-icon" />
            <span>{eventDisplayName(g.ev.i, isZh)}</span>
          </h3>
          <ResultsTable
            results={g.rows}
            users={users}
            round={g.rd}
            isZh={isZh}
            pbMap={pbMap}
            compIso2={compIso2}
            changeMap={changeMap}
            compId={compId}
            compName={compName}
            admin={admin}
            loggedIn={loggedIn}
            meWcaId={meWcaId}
            reconMap={reconMap}
            onEdit={onEdit}
            onRefresh={onRefresh}
            onClickCuber={n => onClickCuber(n, g.ev.i, g.rd.i)}
          />
        </section>
      ))}
    </div>
  );
}

interface CompRecordsViewProps {
  groups: CompRecordGroup[];
  users: Record<string, User>;
  isZh: boolean;
  onClickCuber: (number: number, eventId: string, roundId: string) => void;
}

// 比赛纪录:逐项目列出本场产生的官方纪录 (单次 / 平均),复用成绩表的列结构与记录标志。
function CompRecordsView({ groups, users, isZh, onClickCuber }: CompRecordsViewProps) {
  if (groups.length === 0) return null;
  return (
    <div className="comp-records">
      {groups.map(g => {
        const attemptCount = g.rows.reduce((m, e) => Math.max(m, trimEmptyAttempts(e.res.v).length), 0);
        // 合并同一 (选手, 轮次) 的单次 + 平均纪录到一行:同轮的 res/详情完全相同,只是
        // 分别破了单次纪录和平均纪录,原本拆成两行重复。按 g.rows 既有顺序(已 WR→大洲→NR
        // 排好)首次出现建行,后续同 (选手, 轮次) 并入对应单次/平均槽;不同轮次仍各自成行。
        const mergedRows: { n: number; roundId: string; res: LiveResult; single?: CompRecordEntry; average?: CompRecordEntry }[] = [];
        const mergedIdx = new Map<string, number>();
        for (const e of g.rows) {
          const key = `${e.res.n}:${e.roundId}`;
          let i = mergedIdx.get(key);
          if (i === undefined) { i = mergedRows.length; mergedIdx.set(key, i); mergedRows.push({ n: e.res.n, roundId: e.roundId, res: e.res }); }
          if (e.type === 'single') mergedRows[i].single = e; else mergedRows[i].average = e;
        }
        return (
          <section key={g.ev.i} className="comp-record-group">
            <h3 className="comp-podium-event">
              <EventIcon event={g.ev.i} className="comp-podium-icon" />
              <span>{eventDisplayName(g.ev.i, isZh)}</span>
            </h3>
            <div className="comp-table-wrap sticky-scroll-mobile">
              <table className="comp-table">
                <thead>
                  <tr>
                    <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
                    })}</th>
                    <th className="th-best">{tr({ zh: '单次', en: 'Best'
                    })}</th>
                    <th className="th-avg">{tr({ zh: '平均', en: 'Average' })}</th>
                    {attemptNumHeaders(attemptCount)}
                  </tr>
                </thead>
                <tbody>
                  {mergedRows.map((row, idx) => {
                    const u = users[String(row.n)];
                    if (!u) return null;
                    const iso2 = regionToIso2(u.region);
                    const atts = trimEmptyAttempts(row.res.v);
                    return (
                      // allow-static-onclick: 数据表整行点击(<tr> 不能是 <button>),与本页其它成绩表同款,点开成绩详情
                      <tr
                        key={`${row.n}:${row.roundId}`}
                        className={`${idx % 2 === 1 ? 'row-odd' : ''} comp-row-clickable`}
                        onClick={() => onClickCuber(row.n, g.ev.i, row.roundId)}
                      >
                        <td className="td-person">
                          <WcaPersonIdentity wcaId={u.wcaid} flag={<Flag iso2={iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}>
                            <span className="cuber-name" title={regionDisplay(u.region, isZh)}>
                              {displayCuberName(u.name, isZh)}
                            </span>
                          </WcaPersonIdentity>
                        </td>
                        <td className="td-best">
                          {row.single && (
                            <span className="record-num-cell">
                              {formatLive(row.single.value, g.ev.i, false)}
                              <RecordBadge record={row.single.tag} variant="inline" iso2={iso2} />
                            </span>
                          )}
                        </td>
                        <td className="td-avg">
                          {row.average && (
                            <span className="record-num-cell">
                              {formatLive(row.average.value, g.ev.i, true)}
                              <RecordBadge record={row.average.tag} variant="inline" iso2={iso2} />
                            </span>
                          )}
                        </td>
                        {Array.from({ length: attemptCount }).map((_, i) => (
                          <td key={i} className={`td-attempt ${isAo5Bracketed(atts, i) ? 'td-attempt-trimmed' : ''}`}>
                            {formatLive(atts[i] ?? 0, g.ev.i, false)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

interface CombinedDualRoundsTableProps {
  data: CompData;
  ev: EventMeta;
  r1: RoundMeta;
  r2: RoundMeta;
  isZh: boolean;
  pbMap: Record<string, PbByEvent | null>;
  compIso2?: string;
  memberSet: Set<number> | null;
  onClickCuber: (number: number) => void;
}

// 双轮合并榜:每位选手两行 (按轮次顺序),名次按两轮更好的成绩 (Reg 9v4),更好那轮高亮、
// 另一轮淡灰。复用 ResultsTable 的列结构/记录标志/成绩格式化。
function CombinedDualRoundsTable({ data, ev, r1, r2, isZh, pbMap, compIso2, memberSet, onClickCuber }: CombinedDualRoundsTableProps) {
  const byAvg = isAvgRankedFormat(r1.f);
  const showAvg = byAvg || isBlindAvgEvent(ev.i);
  const singleFirst = !byAvg;
  const r1res = data.resultsByRound[roundKey(ev.i, r1.i)] || [];
  const r2res = data.resultsByRound[roundKey(ev.i, r2.i)] || [];
  const rows = useMemo(() => {
    const filt = (arr: LiveResult[]) => (memberSet ? arr.filter(r => memberSet.has(r.n)) : arr);
    return buildDualRows(filt(r1res), filt(r2res), byAvg);
  }, [r1res, r2res, byAvg, memberSet]);
  const advancers = useMemo(
    () => dualAdvancers(ev, rows, data.resultsByRound, byAvg),
    [ev, rows, data.resultsByRound, byAvg],
  );

  const formatAttempts = formatAttemptCount(r1.f);
  const maxRowAttempts = [...r1res, ...r2res].reduce((m, r) => Math.max(m, trimEmptyAttempts(r.v).length), 0);
  const attemptCount = Math.max(formatAttempts, maxRowAttempts);
  const fixedCols = 3 + (showAvg ? 2 : 1); // place + person + round + best (+ avg)

  return (
    <div className="comp-table-wrap sticky-scroll-mobile">
      <table className={`comp-table comp-table-dual${compIso2 === 'cn' && isZh ? ' comp-table-cn' : ''}`}>
        <thead>
          <tr>
            <th className="th-place">{tr({ zh: '名次', en: 'Place' })}</th>
            <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
            })}</th>
            <th className="th-dual-round">
              <span className="wp-th-info">
                {tr({ zh: '轮次', en: 'Round' })}
                <InfoTooltip content={(isZh ? ROUND_HINT_ZH : ROUND_HINT_EN)} />
              </span>
            </th>
            {(() => {
              const avgTh = showAvg ? <th key="avg" className={`th-avg${!singleFirst ? ' is-rank-col' : ''}`}>{tr({ zh: '平均', en: 'Average' })}</th> : null;
              const bestTh = <th key="best" className={`th-best${singleFirst ? ' is-rank-col' : ''}`}>{tr({ zh: '单次', en: 'Best'
            })}</th>;
              return singleFirst ? [bestTh, avgTh] : [avgTh, bestTh];
            })()}
            {attemptNumHeaders(attemptCount)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const u = data.users[String(row.n)];
            if (!u) return null;
            const fullCuberName = displayCuberName(u.name, isZh);
            const cuberName = displayCuberName(u.name, isZh, { compactForeign: compIso2 === 'cn' && isZh });
            const advanced = advancers.has(row.n);
            const subRows: { rd: RoundMeta; res: LiveResult; roundNo: 1 | 2 }[] = [];
            if (row.r1) subRows.push({ rd: r1, res: row.r1, roundNo: 1 });
            if (row.r2) subRows.push({ rd: r2, res: row.r2, roundNo: 2 });
            const span = subRows.length;
            const pb = pbMap[u.wcaid];
            return subRows.map((sr, si) => {
              const isBetter = sr.roundNo === row.betterRound;
              const { singleRank, averageRank } = classifyPr(sr.res, pb);
              const singleBadge = prBadgeFor(singleRank);
              const averageBadge = prBadgeFor(averageRank);
              const atts = trimEmptyAttempts(sr.res.v);
              const trCls = [
                advanced ? 'row-advanced' : '',
                idx % 2 === 1 ? 'row-odd' : '',
                isBetter ? 'dual-row-better' : 'dual-row-worse',
                si === span - 1 ? 'dual-row-last' : '',
              ].filter(Boolean).join(' ');
              const avgCell = showAvg ? (
                <td key="avg" className={`td-avg${!singleFirst ? ' is-rank-col' : ''}`}>
                  <span className="record-num-cell">
                    {formatLive(effectiveAvg(sr.res), ev.i, true)}
                    <ResultRecordBadge tag={String(sr.res.ar || '')} keatoned={sr.res.ak} iso2={regionToIso2(u.region)} fallback={averageBadge} eventId={ev.i} isAvg />

                  </span>
                </td>
              ) : null;
              const bestCell = (
                <td key="best" className={`td-best${singleFirst ? ' is-rank-col' : ''}`}>
                  <span className="record-num-cell">
                    {formatLive(sr.res.b, ev.i, false)}
                    <ResultRecordBadge tag={sr.res.sr} keatoned={sr.res.sk} iso2={regionToIso2(u.region)} fallback={singleBadge} eventId={ev.i} isAvg={false} />

                  </span>
                </td>
              );
              return (
                <tr
                  key={`${row.n}:${sr.roundNo}`}
                  className={`${trCls} comp-row-clickable`}
                  onClick={() => onClickCuber(row.n)}
                >
                  {si === 0 && (
                    <td className="td-place dual-td-span" rowSpan={span}>{row.hasResult ? row.place : '-'}</td>
                  )}
                  {si === 0 && (
                    <td className="dual-td-span dual-td-person" rowSpan={span}>
                      <WcaPersonIdentity wcaId={u.wcaid} flag={<Flag iso2={regionToIso2(u.region)} spanClassName="country-flag" imgClassName="country-flag-ct" />}>
                        <span className="cuber-name" title={`${fullCuberName}\n${regionDisplay(u.region, isZh)}`}>
                          {cuberName}
                        </span>
                      </WcaPersonIdentity>
                    </td>
                  )}
                  <td className="td-dual-round">{roundLabel(sr.rd.i)}</td>
                  {singleFirst ? [bestCell, avgCell] : [avgCell, bestCell]}
                  {Array.from({ length: attemptCount }).map((_, i) => (
                    <td key={i} className={`td-attempt ${isAo5Bracketed(atts, i) ? 'td-attempt-trimmed' : ''}`}>
                      {formatLive(atts[i] ?? 0, ev.i, false)}
                    </td>
                  ))}
                </tr>
              );
            });
          })}
          {rows.length === 0 && (
            <tr><td colSpan={fixedCols + attemptCount} className="comp-empty">{tr({ zh: '此轮暂无成绩', en: 'No results yet'
            })}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// 选手名:有 WCA ID 时链到选手主页 (stopPropagation 避免同时触发整行的弹窗 onClick).
function CuberNameLink({ u, isZh }: { u: User; isZh: boolean }) {
  return <PersonLink wcaId={u.wcaid ?? ''} name={u.name} isZh={isZh}
    className="cuber-name cuber-link" title={regionDisplay(u.region, isZh)}
    onClick={event => event.stopPropagation()}
    flag={<><Flag iso2={regionToIso2(u.region)} spanClassName="country-flag" imgClassName="country-flag-ct" />{' '}</>} />;
}

// 单项目预排名顺序 → 每个选手在该项目里的名次 (1-based) + 参赛人数. 名次和复用此函数:
// 排序口径与单项预排名一致 (盲拧/bo 看单次, 否则看平均), 无成绩的报名选手仍按 Infinity 落到末尾.
function rankEventPsych(
  data: CompData,
  eventId: string,
  pbMap: Record<string, PbByEvent | null>,
): { rankOf: Map<number, number>; participants: number } {
  const numbers = new Set<number>();
  for (const rd of data.events.find(e => e.i === eventId)?.rs ?? []) {
    for (const r of data.resultsByRound[`${eventId}:${rd.i}`] ?? []) numbers.add(r.n);
  }
  if (numbers.size === 0) {
    for (const u of Object.values(data.users)) {
      if (u.eventIds?.includes(eventId)) numbers.add(u.number);
    }
  }
  const ev = data.events.find(e => e.i === eventId);
  const fmt = ev?.rs[ev.rs.length - 1]?.f ?? '';
  const singleRanked = isBlindAvgEvent(eventId) || !isAvgRankedFormat(fmt);
  const rankKey = (v: number | undefined) => (v && v > 0 ? v : Infinity);
  const cmp = (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0);
  const arr = [...numbers].map(n => {
    const u = data.users[String(n)];
    const pb = u?.wcaid ? pbMap[u.wcaid] : null;
    return { n, single: pb?.[eventId]?.single?.best, average: pb?.[eventId]?.average?.best };
  });
  arr.sort((x, y) => {
    if (singleRanked) {
      const s = cmp(rankKey(x.single), rankKey(y.single));
      return s !== 0 ? s : cmp(rankKey(x.average), rankKey(y.average));
    }
    const a = cmp(rankKey(x.average), rankKey(y.average));
    return a !== 0 ? a : cmp(rankKey(x.single), rankKey(y.single));
  });
  const rankOf = new Map<number, number>();
  arr.forEach((x, i) => rankOf.set(x.n, i + 1));
  return { rankOf, participants: arr.length };
}

interface PsychSheetProps {
  data: CompData;
  isZh: boolean;
  eventIds: string[];
  pbMap: Record<string, PbByEvent | null>;
  onClickCuber: (number: number) => void;
}

function PsychSheet({ data, isZh, eventIds, pbMap, onClickCuber }: PsychSheetProps) {
  const user = useAuthUser();
  const [teamFilter, setTeamFilter] = useState('');
  const directory = useWcaTeams(Object.values(data.users).flatMap(u => u.wcaid ? [u.wcaid] : []));
  const filteredTeamMembers = new Set(directory.assignments.filter(a => String(a.teamId) === teamFilter).map(a => a.wcaId));
  const matchesTeam = (u: User) => !teamFilter || filteredTeamMembers.has(u.wcaid ?? '');
  const teamSelector = <ListSelect
    value={teamFilter} onChange={setTeamFilter}
    items={wcaTeamSelectItems(directory.teams)}
    allLabel={tr({ zh: '全部战队', en: 'All teams' })}
    ariaLabel={tr({ zh: '战队', en: 'Team' })}
    disabled={!directory.ready} searchable
  />;

  // 0 项 = 报名名单; 1 项 = 单项预排名; 2+ 项 = 名次和 (下方 sorRows 分支).
  const eventId = eventIds.length === 1 ? eventIds[0]! : '';
  const router = useRouter();
  // 预排名整行点击:有 WCA ID 直接去选手主页;无 ID 的新人退回弹窗.
  const onRowClick = (u: User) => {
    if (u.wcaid) router.push(`/${(i18n.language.startsWith('zh') ? 'zh' : 'en')}/wca/persons/${u.wcaid}`);
    else onClickCuber(u.number);
  };
  const userEvents = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const ev of data.events) {
      const inEvent = new Set<number>();
      for (const rd of ev.rs) {
        for (const r of data.resultsByRound[`${ev.i}:${rd.i}`] ?? []) inEvent.add(r.n);
      }
      for (const n of inEvent) {
        if (!map.has(n)) map.set(n, []);
        map.get(n)!.push(ev.i);
      }
    }
    if (map.size === 0) {
      for (const u of Object.values(data.users)) {
        if (u.eventIds?.length) map.set(u.number, [...u.eventIds]);
      }
    }
    return map;
  }, [data]);

  // 按单次排名的项目 (盲拧 + bo1/bo2/bo3 等非平均赛制):预排名也按单次排序、单次列在前.
  const singleRanked = useMemo(() => {
    if (!eventId) return false;
    if (isBlindAvgEvent(eventId)) return true;
    const ev = data.events.find(e => e.i === eventId);
    const fmt = ev?.rs[ev.rs.length - 1]?.f ?? '';
    return !isAvgRankedFormat(fmt);
  }, [data, eventId]);

  const psychRows = useMemo(() => {
    if (!eventId) return [];
    const numbers = new Set<number>();
    for (const rd of data.events.find(e => e.i === eventId)?.rs ?? []) {
      for (const r of data.resultsByRound[`${eventId}:${rd.i}`] ?? []) {
        numbers.add(r.n);
      }
    }
    if (numbers.size === 0) {
      for (const u of Object.values(data.users)) {
        if (u.eventIds?.includes(eventId)) numbers.add(u.number);
      }
    }
    const rankKey = (v: number | undefined) => (v && v > 0 ? v : Infinity);
    const cmp = (a: number, b: number) => a < b ? -1 : a > b ? 1 : 0;
    const arr = [...numbers]
      .map(n => {
        const u = data.users[String(n)];
        if (!u) return null;
        const pb = u.wcaid ? pbMap[u.wcaid] : null;
        const single = pb?.[eventId]?.single?.best;
        const average = pb?.[eventId]?.average?.best;
        const singleTag = pb?.[eventId]?.single?.recordTag;
        const averageTag = pb?.[eventId]?.average?.recordTag;
        return { n, u, single, average, singleTag, averageTag };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    arr.sort((x, y) => {
      if (singleRanked) {
        const bySingle = cmp(rankKey(x.single), rankKey(y.single));
        if (bySingle !== 0) return bySingle;
        return cmp(rankKey(x.average), rankKey(y.average));
      }
      const byAvg = cmp(rankKey(x.average), rankKey(y.average));
      if (byAvg !== 0) return byAvg;
      return cmp(rankKey(x.single), rankKey(y.single));
    });
    return arr;
  }, [data, eventId, pbMap, singleRanked]);

  const rosterRows = useMemo(() => {
    if (eventId) return [];
    const all = Object.values(data.users);
    all.sort((a, b) => Number(Boolean(user?.wcaId && b.wcaid === user.wcaId)) - Number(Boolean(user?.wcaId && a.wcaid === user.wcaId)) || a.number - b.number);
    return all;
  }, [data, eventId, user?.wcaId]);

  // 名次和 (2+ 项): 每位选手在每个所选项目的预排名相加. 报名了但缺该项 → 计 "参赛人数+1"
  // (比该项倒数第一再差一名), 与 /wca/sum-of-ranks 口径一致. 全程用已加载的 pbMap, 不发请求.
  const sorRows = useMemo(() => {
    if (eventIds.length < 2) return [];
    const perEvent = eventIds.map(e => ({ e, ...rankEventPsych(data, e, pbMap) }));
    const numbers = new Set<number>();
    for (const pe of perEvent) for (const n of pe.rankOf.keys()) numbers.add(n);
    const rows = [...numbers].map(n => {
      const u = data.users[String(n)];
      if (!u) return null;
      let total = 0;
      let done = 0;
      const ranks = perEvent.map(pe => {
        const rk = pe.rankOf.get(n);
        if (rk != null) { total += rk; done += 1; return { rank: rk, missing: false }; }
        const penalty = pe.participants + 1;
        total += penalty;
        return { rank: penalty, missing: true };
      });
      return { n, u, ranks, total, done };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
    rows.sort((a, b) => a.total - b.total || b.done - a.done || a.n - b.n);
    return rows;
  }, [data, eventIds, pbMap]);

  // 单项预排名:点「平均 / 单次」列头排序(升→降→取消);无成绩(无 PB)恒垫底,默认 null=按预排名序。
  const [sort, setSort] = useState<{ key: 'average' | 'single' | null; dir: 'asc' | 'desc' }>({ key: null, dir: 'asc' });
  const toggleSort = useCallback((key: 'average' | 'single') => {
    setSort(prev => prev.key !== key ? { key, dir: 'asc' } : prev.dir === 'asc' ? { key, dir: 'desc' } : { key: null, dir: 'asc' });
  }, []);
  useEffect(() => { setSort({ key: null, dir: 'asc' }); }, [eventId]);
  const displayRows = useMemo(() => {
    if (!sort.key) return psychRows;
    const k = sort.key, dir = sort.dir;
    return psychRows.slice().sort((a, b) => {
      const va = (k === 'average' ? a.average : a.single) ?? 0;
      const vb = (k === 'average' ? b.average : b.single) ?? 0;
      const ia = !(va > 0), ib = !(vb > 0);
      if (ia && ib) return 0;
      if (ia) return 1;
      if (ib) return -1;
      return dir === 'asc' ? va - vb : vb - va;
    });
  }, [psychRows, sort]);

  if (eventIds.length >= 2) {
    return (
      <>
      <div className="comp-selectors">{teamSelector}</div>
      <div className="comp-table-wrap sticky-scroll-mobile">
        <table className="comp-table comp-sor-table">
          <thead>
            <tr>
              <th className="th-place">{tr({ zh: '名次', en: 'Rank' })}</th>
              <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
            })}</th>
              {eventIds.map(e => (
                <th key={e} className="comp-sor-evcol"><EventIcon event={e} className="comp-sor-evicon" /></th>
              ))}
              <th className="comp-sor-total-col">
                {tr({ zh: '名次和', en: 'Total' })}
                <InfoTooltip
                  content={tr({ zh: '把所选项目的预排名名次相加(数字越小越靠前)。\n灰色斜体的「(数字)」表示该选手没报这项,按该项「参赛人数+1」(比最后一名再差一名)计入。', en: 'Psych-sheet positions across the selected events added up (lower is better).\nA grey italic "(n)" means the cuber isn’t registered for that event, counted as that event’s "participants + 1" (one worse than last).'
                })}
                />
              </th>
            </tr>
          </thead>
          <tbody>
            {sorRows.map((row, idx) => ({ ...row, position: idx + 1 })).filter(row => matchesTeam(row.u)).map((row, idx) => (
              <tr
                key={row.n}
                className={`${idx % 2 === 1 ? 'row-odd' : ''} comp-row-clickable`}
                onClick={() => onRowClick(row.u)}
              >
                <td className="td-place">{row.position}</td>
                <td className="td-person">
                  <CuberNameLink u={row.u} isZh={isZh} />
                </td>
                {row.ranks.map((r, j) => (
                  <td
                    key={eventIds[j]}
                    className={`comp-sor-evcell${r.missing ? ' is-missing' : r.rank <= 3 ? ` podium-${r.rank}` : ''}`}
                    title={r.missing
                      ? ((isZh ? `未报名 ${eventDisplayName(eventIds[j]!, true)},按「参赛人数+1」= ${r.rank} 计入` : `Not registered for ${eventDisplayName(eventIds[j]!, false)} — counted as participants+1 = ${r.rank}`))
                      : undefined}
                  >{r.missing ? `(${r.rank})` : r.rank}</td>
                ))}
                <td className="comp-sor-total-col">{row.total}</td>
              </tr>
            ))}
            {!sorRows.some(row => matchesTeam(row.u)) && (
              <tr><td colSpan={eventIds.length + 3} className="comp-empty">{tr({ zh: '暂无数据', en: 'No data'
            })}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      </>
    );
  }

  // 预排名名次按选手号索引:点列头排序打散后,名次列仍显示预排名位次(而非当前行号)。
  const rankByN = new Map<number, number>(psychRows.map((r, i) => [r.n, i + 1]));

  return (
    <>
      <div className="comp-selectors">{teamSelector}</div>
      <div className="comp-table-wrap sticky-scroll-mobile">
      <table className="comp-table">
        {eventId ? (
          <>
            <thead>
              <tr>
                <th className="th-place">{tr({ zh: '名次', en: 'Rank' })}</th>
                <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
                })}</th>
                {(() => {
                  const avgTh = (
                    <th key="avg" className={`th-avg${!singleRanked ? ' is-rank-col' : ''}`}>
                      <CompSortBtn active={sort.key === 'average'} dir={sort.dir} onClick={() => toggleSort('average')}>{tr({ zh: '平均', en: 'Average' })}</CompSortBtn>
                    </th>
                  );
                  const singleTh = (
                    <th key="single" className={`th-best${singleRanked ? ' is-rank-col' : ''}`}>
                      <CompSortBtn active={sort.key === 'single'} dir={sort.dir} onClick={() => toggleSort('single')}>{tr({ zh: '单次', en: 'Single' })}</CompSortBtn>
                    </th>
                  );
                  return singleRanked ? [singleTh, avgTh] : [avgTh, singleTh];
                })()}
              </tr>
            </thead>
            <tbody>
              {displayRows.filter(row => matchesTeam(row.u)).map((row, idx) => {
                const isOdd = idx % 2 === 1;
                return (
                  <tr
                    key={row.n}
                    className={`${isOdd ? 'row-odd' : ''} comp-row-clickable`}
                    onClick={() => onRowClick(row.u)}
                  >
                    <td className="td-place">{rankByN.get(row.n) ?? idx + 1}</td>
                    <td className="td-person">
                      <CuberNameLink u={row.u} isZh={isZh} />
                    </td>
                    {(() => {
                      const avgCell = (
                        <td key="avg" className={`td-avg${!singleRanked ? ' is-rank-col' : ''}`}>
                          {row.average ? (
                            <span className="record-num-cell">
                              {formatWcaResult(row.average, eventId, 'average')}
                              <RecordBadge record={row.averageTag || 'PR'} variant="inline" iso2={regionToIso2(row.u.region)} />
                            </span>
                          ) : '—'}
                        </td>
                      );
                      const singleCell = (
                        <td key="single" className={`td-best${singleRanked ? ' is-rank-col' : ''}`}>
                          {row.single ? (
                            <span className="record-num-cell">
                              {formatWcaResult(row.single, eventId, 'single')}
                              <RecordBadge record={row.singleTag || 'PR'} variant="inline" iso2={regionToIso2(row.u.region)} />
                            </span>
                          ) : '—'}
                        </td>
                      );
                      return singleRanked ? [singleCell, avgCell] : [avgCell, singleCell];
                    })()}
                  </tr>
                );
              })}
              {!psychRows.some(row => matchesTeam(row.u)) && (
                <tr><td colSpan={4} className="comp-empty">{tr({ zh: '暂无数据', en: 'No data'
                })}</td></tr>
              )}
            </tbody>
          </>
        ) : (
          <>
            <thead>
              <tr>
                <th className="th-place">#</th>
                <th className="th-person wca-person-column">{tr({ zh: '选手', en: 'Person'
                })}</th>
                <th>{tr({ zh: '项目', en: 'Events'
                })}</th>
              </tr>
            </thead>
            <tbody>
              {rosterRows.filter(matchesTeam).map((u, idx) => {
                const isOdd = idx % 2 === 1;
                const evs = userEvents.get(u.number) ?? [];
                return (
                  <tr
                    key={u.number}
                    className={`${isOdd ? 'row-odd' : ''} comp-row-clickable`}
                    onClick={() => onRowClick(u)}
                  >
                    <td className="td-place">{idx + 1}</td>
                    <td className="td-person">
                      <CuberNameLink u={u} isZh={isZh} />
                    </td>
                    <td className="comp-roster-events">
                      {evs.map(e => (
                        <EventIcon key={e} event={e} className="comp-roster-event" title={e} />
                      ))}
                    </td>
                  </tr>
                );
              })}
              {!rosterRows.some(matchesTeam) && (
                <tr><td colSpan={3} className="comp-empty">{tr({ zh: '暂无数据', en: 'No data'
                })}</td></tr>
              )}
            </tbody>
          </>
        )}
      </table>
    </div>
    </>
  );
}

interface CuberModalProps {
  number: number;
  data: CompData;
  isZh: boolean;
  pbMap: Record<string, PbByEvent | null>;
  changeMap?: Map<string, ResultChange[]>;
  personal?: boolean;
  loading?: boolean;
  onSelectRound: (eventId: string, roundId: string) => void;
  onClose: () => void;
}

function CuberModal({ number, data, isZh, pbMap, changeMap, personal = false, loading = false, onSelectRound, onClose }: CuberModalProps) {
  const [search, setSearch] = useState('');
  const backdropProps = useModalBackdrop(onClose);
  const [downloadState, setDownloadState] = useState<'idle' | 'busy' | 'error'>('idle');
  const cardRef = useRef<HTMLDivElement>(null);
  const query = search.trim().toLowerCase();
  // Literal matching keeps decimal points and other punctuation safe to search.
  function highlight(value: string | number): ReactNode {
    const text = String(value);
    if (!query) return text;
    const lower = text.toLowerCase();
    const parts: ReactNode[] = [];
    let start = 0;
    let match = lower.indexOf(query);
    while (match !== -1) {
      parts.push(text.slice(start, match));
      parts.push(<mark className="comp-modal-search-match" key={match}>{text.slice(match, match + query.length)}</mark>);
      start = match + query.length;
      match = lower.indexOf(query, start);
    }
    parts.push(text.slice(start));
    return parts;
  }
  const u = data.users[String(number)];
  const rows = useMemo(() => {
    if (!u) return [];
    const out: { ev: EventMeta; rd: RoundMeta; result: LiveResult }[] = [];
    for (const ev of data.events) {
      const evRows: { ev: EventMeta; rd: RoundMeta; result: LiveResult }[] = [];
      for (const rd of ev.rs) {
        const arr = data.resultsByRound[roundKey(ev.i, rd.i)] || [];
        const hit = arr.find(r => r.n === number);
        if (hit) {
          const { approved: chain } = splitChainByStatus(u.wcaid
            ? changeMap?.get(personRoundChangeKey(u.wcaid, ev.i, rd.i)) : undefined);
          evRows.push({ ev, rd, result: {
            ...hit,
            b: effectiveFieldValue(chain, 'best', hit.b),
            a: effectiveFieldValue(chain, 'average', hit.a),
            v: effectiveAttempts(chain, hit.v),
          } });
        }
      }
      evRows.reverse();
      out.push(...evRows);
    }
    return out;
  }, [u, data, number, changeMap]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!u && !personal) return null;
  const pb = u ? pbMap[u.wcaid] ?? null : null;

  const groups: { ev: EventMeta; entries: typeof rows }[] = [];
  let cur: { ev: EventMeta; entries: typeof rows } | null = null;
  for (const row of rows) {
    if (!cur || cur.ev.i !== row.ev.i) {
      cur = { ev: row.ev, entries: [] };
      groups.push(cur);
    }
    cur.entries.push(row);
  }

  async function handleDownload() {
    const node = cardRef.current;
    if (!node || !u) return;
    setDownloadState('busy');
    // Same treatment as the round modal: expand off internal scroll for the capture,
    // and hide chrome (close button + the download/lang controls themselves).
    const body = node.querySelector<HTMLElement>('.comp-modal-body');
    const closeBtn = node.querySelector<HTMLElement>('.comp-modal-close');
    const actions = node.querySelector<HTMLElement>('.comp-modal-header-actions');
    const searchBar = node.querySelector<HTMLElement>('.comp-modal-search');
    const prevSearchDisplay = searchBar?.style.display ?? '';
    const prevCardMaxHeight = node.style.maxHeight;
    const prevBodyOverflowY = body?.style.overflowY ?? '';
    const prevBodyOverflowX = body?.style.overflowX ?? '';
    const prevCloseDisplay = closeBtn?.style.display ?? '';
    const prevActionsDisplay = actions?.style.display ?? '';
    node.style.maxHeight = 'none';
    if (body) { body.style.overflowY = 'visible'; body.style.overflowX = 'visible'; }
    if (closeBtn) closeBtn.style.display = 'none';
    if (actions) actions.style.display = 'none';
    if (searchBar) searchBar.style.display = 'none';
    try {
      const dataUrl = await exportNodeToPng(node);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${data.slug}-${u.wcaid || number}-all-${isZh ? 'zh' : 'en'}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloadState('idle');
    } catch (e) {
      console.error('[comp screenshot] failed:', e);
      setDownloadState('error');
      setTimeout(() => setDownloadState('idle'), 2000);
    } finally {
      node.style.maxHeight = prevCardMaxHeight;
      if (body) { body.style.overflowY = prevBodyOverflowY; body.style.overflowX = prevBodyOverflowX; }
      if (closeBtn) closeBtn.style.display = prevCloseDisplay;
      if (actions) actions.style.display = prevActionsDisplay;
      if (searchBar) searchBar.style.display = prevSearchDisplay;
    }
  }

  return (
    <div className="comp-modal-backdrop" {...backdropProps}>
      <div ref={cardRef} className="comp-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="comp-modal-header comp-cuber-modal-header">
          <div className="comp-modal-title">
            {u && <PersonLink wcaId={u.wcaid ?? ''} name={u.name} isZh={isZh}
              className={u.wcaid ? 'cuber-link-modal' : 'cuber-link-static'}
              flag={<><Flag iso2={regionToIso2(u.region)} className="comp-flag" />{' '}</>} />}
          </div>
          <div className="comp-modal-search">
            <SearchInput
              value={search}
              onChange={setSearch}
              type="search"
              placeholder={tr({ zh: '搜索成绩', en: 'Search results' })}
            />
          </div>
          <div className="comp-modal-header-actions">
            <LangToggle soft variant="inline" />
            <button
              type="button"
              className="comp-modal-copy-btn"
              onClick={handleDownload}
              disabled={downloadState === 'busy' || loading || !u}
              title={tr({ zh: '下载为图片', en: 'Download as image' })} aria-label={tr({ zh: '下载为图片', en: 'Download as image' })}
            >
              <Download size={14} />
            </button>
          </div>
          <button type="button" className="comp-modal-close" onClick={onClose} aria-label="Close">
            <XIcon size={18} />
          </button>
        </header>
        <div className="comp-modal-body">
          {loading ? (
            <div className="comp-empty" role="status"><LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…' })}</LoadingIndicator></div>
          ) : groups.length === 0 ? (
            <div className="comp-empty">{personal
              ? tr({ zh: '本场比赛暂无你的成绩', en: 'No results for you at this competition yet' })
              : tr({ zh: '暂无成绩', en: 'No results' })}</div>
          ) : (
            groups.map(g => {
              const aoxr = summarizeAoxr(g.ev.i, g.entries.map(en => ({
                round_type_id: en.rd.i,
                average: en.result.a,
              })), g.ev.rs.map(rd => rd.i));
              // mo3/bo3 项目只出实际把数列,不渲染空的 4/5(与主成绩表同口径)
              const attemptCount = g.entries.reduce(
                (m, en) => Math.max(m, formatAttemptCount(en.rd.f), trimEmptyAttempts(en.result.v).length),
                1,
              );
              return (
              <div key={g.ev.i} className="comp-modal-group">
                <table className="comp-modal-table" aria-label={eventDisplayName(g.ev.i, isZh)}>
                  <thead>
                    <tr>
                      <th aria-label={tr({ zh: '轮次', en: 'Round' })}>
                        <EventIcon event={g.ev.i} title={eventDisplayName(g.ev.i, isZh)} />
                      </th>
                      <th aria-label={tr({ zh: '名次', en: 'Place' })}>#</th>
                      <th>{tr({ zh: '单次', en: 'Best'
                    })}</th>
                      <th>{tr({ zh: '平均', en: 'Average' })}</th>
                      {attemptNumHeaders(attemptCount)}
                    </tr>
                  </thead>
                  <tbody>
                    {g.entries.map(en => {
                      const { result } = en;
                      const isAverageFormat = isAvgRankedFormat(en.rd.f) || isBlindAvgEvent(en.ev.i);
                      const showAvg = isAverageFormat || (isMbldEvent(en.ev.i) && en.rd.f === '3'); // 多盲 Bo3 非官方 Mo3
                      const { singleRank, averageRank } = classifyPr(result, pb);
                      const singleBadge = prBadgeFor(singleRank);
                      const averageBadge = prBadgeFor(averageRank);
                      const arr = data.resultsByRound[roundKey(en.ev.i, en.rd.i)] || [];
                      // 名次与成绩表同口径:按成绩变更覆盖层订正后的值重排再取竞赛名次。
                      const rankEff = makeEffRank(data.users, changeMap);
                      const rankedArr = arr.slice().sort(rankComparator(isAverageFormat, rankEff));
                      const atts = trimEmptyAttempts(result.v);
                      const rIdx = rankedArr.findIndex(rr => rr.n === number);
                      const place = rIdx >= 0 && result.b !== 0
                        ? (computePlaces(rankedArr, isAverageFormat, rankEff)[rIdx] ?? '-')
                        : '-';
                      return (
                        <tr
                          key={`${en.ev.i}:${en.rd.i}`}
                          className="comp-modal-row-clickable"
                          onClick={() => onSelectRound(en.ev.i, en.rd.i)}
                        >
                          <td>{highlight(roundLabel(en.rd.i))}</td>
                          <td>{highlight(place)}</td>
                          <td>
                            {highlight(formatLive(result.b, result.e, false))}
                            <ResultRecordBadge tag={result.sr} keatoned={result.sk} iso2={regionToIso2(u?.region ?? '')} fallback={singleBadge} eventId={result.e} isAvg={false} />
                          </td>
                          <td>
                            {showAvg ? highlight(formatLive(effectiveAvg(result), result.e, true)) : ''}
                            {showAvg && <ResultRecordBadge tag={String(result.ar || '')} keatoned={result.ak} iso2={regionToIso2(u?.region ?? '')} fallback={averageBadge} eventId={result.e} isAvg />}
                          </td>
                          {Array.from({ length: attemptCount }).map((_, i) => (
                            <td key={i} className={`td-attempt ${isAo5Bracketed(atts, i) ? 'td-attempt-trimmed' : ''}`}>
                              {highlight(formatLive(atts[i] ?? 0, result.e, false))}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                    {aoxr && aoxr.x > 1 && <tr>
                      <td colSpan={3} title={tr({
                        zh: '打满全部轮次，且每轮都有有效平均；各轮平均再取平均。',
                        en: 'The mean of all round averages, after completing every round with a valid average.',
                      })}><strong>Ao{aoxr.x}R</strong></td>
                      <td><strong>{highlight(formatWcaResult(aoxr.value, g.ev.i, 'average'))}</strong></td>
                      <td colSpan={attemptCount} />
                    </tr>}
                  </tbody>
                </table>
              </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

interface RoundResultModalProps {
  number: number;
  eventId: string;
  roundId: string;
  data: CompData;
  compName: string;
  /** 比赛首日 ISO 日期(yyyy-mm-dd),副标题第一行用 */
  compStartDate?: string;
  /** 比赛所在国家 iso2(小写),副标题第一行国旗用 */
  compIso2?: string;
  isZh: boolean;
  pbMap: Record<string, PbByEvent | null>;
  changeMap?: Map<string, ResultChange[]>;
  onShowAll: () => void;
  onClose: () => void;
}

function RoundResultModal({ number, eventId, roundId, data, compName, compStartDate, compIso2, isZh, pbMap, changeMap, onShowAll, onClose }: RoundResultModalProps) {
  const backdropProps = useModalBackdrop(onClose);
  const { copied, copy } = useCopy();
  const [copying, setCopying] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'busy' | 'error'>('idle');
  const cardRef = useRef<HTMLDivElement>(null);
  // 破 PR 时显示「这成绩在 WCA 历史能排第几」(NR/WR)。渲染期同步读 rank-client 模块缓存 →
  // 比赛页已预热则秒出;未命中才在 effect 里单查,回来 bump tick 重渲染。
  const [, setRankTick] = useState(0);

  const prefetchRef = useRef<Promise<{ cn: string; en: string; url: string } | null> | null>(null);
  const prefetchKeyRef = useRef<string>('');
  const hasEventsRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const u = data.users[String(number)];
    const ev = data.events.find(e => e.i === eventId);
    const rd = ev?.rs.find(r => r.i === roundId);
    const arr = data.resultsByRound[roundKey(eventId, roundId)] || [];
    const result = arr.find(rr => rr.n === number);
    if (!u || !ev || !rd || !result) return;

    const pb = pbMap[u.wcaid];
    const { singleRank, averageRank } = classifyPr(result, pb);
    const singleTagForCopy = result.sr ? String(result.sr) : (singleRank ? 'PR' : '');
    const avgTagForCopy = result.ar ? String(result.ar) : (averageRank ? 'PR' : '');

    const personIso2 = regionToIso2(u.region).toUpperCase();
    const compNameZh = localizeCompName(data.slug, decodeEntities(data.name), true);
    const compNameEn = localizeCompName(data.slug, decodeEntities(data.name), false);
    const compIso2 = compFlagIso2(data.slug);
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const events: Array<Record<string, unknown>> = [];
    const newcomerSource = (type: 'single' | 'average') => data.newcomerRecords?.find(record =>
      record.eventId === eventId && record.roundId === roundId && record.personNumber === number
      && record.type === type && record.value === (type === 'single' ? result.b : result.a))?.source;
    if (singleTagForCopy && result.b > 0) {
      events.push({
        tag: singleTagForCopy, rec_type: 'single', attempt_result: result.b,
        newcomer_source: singleTagForCopy === 'NWR' ? newcomerSource('single') : undefined,
        event_id: result.e, person_name: u.name, person_iso2: personIso2,
        comp_name: compNameZh, comp_name_en: compNameEn, comp_iso2: compIso2,
        url, previous_pr: pb?.[result.e]?.single?.best ?? null, pr_rank: singleRank,
      });
    }
    if (avgTagForCopy && result.a > 0) {
      events.push({
        tag: avgTagForCopy, rec_type: 'average', attempt_result: result.a,
        newcomer_source: avgTagForCopy === 'NWR' ? newcomerSource('average') : undefined,
        event_id: result.e, person_name: u.name, person_iso2: personIso2,
        comp_name: compNameZh, comp_name_en: compNameEn, comp_iso2: compIso2,
        url, previous_pr: pb?.[result.e]?.average?.best ?? null, pr_rank: averageRank,
      });
    }
    hasEventsRef.current = events.length > 0;
    if (events.length === 0) return;

    const key = JSON.stringify(events);
    if (key === prefetchKeyRef.current) return;
    prefetchKeyRef.current = key;

    prefetchRef.current = fetch(apiUrl('/v1/wca/format-record'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events }),
    })
      .then(async r => {
        if (!r.ok) return null;
        const json = await r.json() as { cn: string; en: string; url: string; error?: string };
        return json.error ? null : json;
      })
      .catch(() => null);
  }, [data, number, eventId, roundId, pbMap]);

  useEffect(() => {
    const u = data.users[String(number)];
    const ev = data.events.find(e => e.i === eventId);
    const rd = ev?.rs.find(r => r.i === roundId);
    const arr = data.resultsByRound[roundKey(eventId, roundId)] || [];
    const result = arr.find(rr => rr.n === number);
    if (!u || !ev || !rd || !result) return;
    const pb = pbMap[u.wcaid];
    const { singleRank, averageRank } = classifyPr(result, pb);
    const country = regionToIso2(u.region).toUpperCase();
    const isAvgFmt = isAvgRankedFormat(rd.f) || isBlindAvgEvent(eventId);
    const avgVal = effectiveAvg(result);
    // PR(rank 1)或带地区纪录标签(sr/ar)都要世界名次:前者显示 PR/WRn,后者显示 记录/WRn。
    const wantSingle = (singleRank === 1 || !!result.sr) && result.b > 0;
    const wantAvg = (averageRank === 1 || !!result.ar) && isAvgFmt && avgVal > 0;
    // 只在缓存未命中(undefined)时才单查;本场与跨场新成绩均由服务端统一去重。
    const tasks: Promise<unknown>[] = [];
    if (wantSingle && getCachedRankForWca(result.e, result.b, 'single', country) === undefined) {
      tasks.push(fetchRankForWca(result.e, result.b, 'single', country));
    }
    if (wantAvg && getCachedRankForWca(result.e, avgVal, 'average', country) === undefined) {
      tasks.push(fetchRankForWca(result.e, avgVal, 'average', country));
    }
    if (tasks.length === 0) return;
    let cancelled = false;
    Promise.all(tasks).then(() => { if (!cancelled) setRankTick(t => t + 1); });
    return () => { cancelled = true; };
  }, [data, number, eventId, roundId, pbMap]);

  const u = data.users[String(number)];
  const ev = data.events.find(e => e.i === eventId);
  const rd = ev?.rs.find(r => r.i === roundId);
  const arr = data.resultsByRound[roundKey(eventId, roundId)] || [];
  const result = arr.find(rr => rr.n === number);

  if (!u || !ev || !rd || !result) return null;

  const pb = pbMap[u.wcaid];
  const { singleRank, averageRank } = classifyPr(result, pb);
  const singleBadge = prBadgeFor(singleRank);
  const averageBadge = prBadgeFor(averageRank);
  const isAverageFormat = isAvgRankedFormat(rd.f) || isBlindAvgEvent(eventId);
  // 多盲 Bo3 也展示非官方 Mo3(不参与排名,仅附加显示)
  const showAvgSection = isAverageFormat || (isMbldEvent(eventId) && rd.f === '3');
  // 名次与成绩表同口径:按成绩变更覆盖层订正后的值重排再取竞赛名次(并列同名次)。
  const rankEff = makeEffRank(data.users, changeMap);
  const rankedArr = arr.slice().sort(rankComparator(isAverageFormat, rankEff));
  const rankedPlaces = computePlaces(rankedArr, isAverageFormat, rankEff);
  const rIdx = rankedArr.findIndex(rr => rr.n === number);
  const place = rIdx >= 0 && result.b !== 0 ? rankedPlaces[rIdx] : null;
  const iso2 = regionToIso2(u.region);
  const { approved: chain } = splitChainByStatus(u.wcaid ? changeMap?.get(personRoundChangeKey(u.wcaid, result.e, result.r)) : undefined);
  const attempts = trimEmptyAttempts(effectiveAttempts(chain, result.v));
  const penalties = effectiveAttemptPenalties(chain);
  const penaltyNote = effectiveAttemptPenaltyNote(chain);

  const singleTagForCopy = result.sr ? String(result.sr) : (singleRank ? 'PR' : '');
  const avgTagForCopy = result.ar ? String(result.ar) : (averageRank ? 'PR' : '');
  const canCopy = (singleTagForCopy && result.b > 0) || (avgTagForCopy && result.a > 0);

  // 渲染期同步读名次缓存(命中则秒出;未命中=undefined,上面的 effect 会单查后 bump 重渲染)。
  const country = iso2.toUpperCase();
  // 当前排名由服务端合并官方快照与近期成绩后按选手去重。
  // pbMap 是赛前 PB,不能据此再次补人数:已入库的新 PB 会被重复计入。
  const singleRankInfo = getCachedRankForWca(result.e, result.b, 'single', country);
  const avgRankInfo = getCachedRankForWca(result.e, effectiveAvg(result), 'average', country);

  // 破 PR:把 PR 框 + NR/WR 名次拼成一个右上角标组「PR/NR3/WR3」(只 PR 带框,名次纯文本,/ 分割).
  const renderPrMark = (info: RankResult | null | undefined) => (
    <span className="comp-pr-mark">
      <RecordBadge record="PR" variant="standalone" />
      {info?.national && <span className="comp-pr-mark-rank">/NR{info.national.rank}</span>}
      {info?.world && <span className="comp-pr-mark-rank">/WR{info.world.rank}</span>}
    </span>
  );

  // 地区纪录标签(NR/CR/AsR…)+ 世界名次拼成右上角标组「AsR/WR3」(与 PR mark 同款整体上标,
  // 内部 badge 归 baseline,名次纯文本紧随其后);WR 本身=世界第一不附 /WRn。
  // 拿到 tag 时全国名次必然是 1,不重复写;只有全被日掩、什么级别都没落地时才补 /NRn。
  const renderRecordMark = (tag: string, info: RankResult | null | undefined, k?: KeatonedInfo | null, isAvg = false) => (
    <span className="comp-pr-mark">
      <RecordBadge
        record={tag || null}
        keatoned={k}
        keatonedEventId={result.e}
        keatonedIsAvg={isAvg}
        variant="inline"
        iso2={iso2}
      />
      {(!tag || tag === 'NWR') && info?.national && <span className="comp-pr-mark-rank">/NR{info.national.rank}</span>}
      {info?.world && tag.toUpperCase() !== 'WR' && <span className="comp-pr-mark-rank">/WR{info.world.rank}</span>}
    </span>
  );

  // 弹窗里给「日掩」一句完整交代:被谁、在哪场、多快 —— badge 只是记号,来龙去脉在这.
  // 级别跟 badge 同一套写法(CR 按选手所在洲展开成 AsR/ER/…),否则两处对不上。
  // 压过它的常常就是本人同日更靠后的一轮(一天只可能在一场比赛),这时链去本场没意义,直接点破。
  const renderKeatonedNote = (k: KeatonedInfo, isAvg: boolean) => {
    const who = displayCuberName(k.byPerson, tr({ zh: true, en: false }));
    const v = formatLive(k.byValue, result.e, isAvg);
    const level = (iso2 ? expandContinentRecord(k.level, iso2) : k.level) || k.level;
    const prefix = tr({
      zh: `按规则 9i2「同日只认最好」,这条 ${level} 不予认定 —— `,
      en: `Under Regulation 9i2 only the best result of the day counts, so this ${level} is not recognized — `,
    });
    if (k.byPerson && k.byPerson === u.name && k.byComp === data.slug) {
      return (
        <div className="comp-keatoned-note">
          {prefix}
          {tr({ zh: `同一天本人打出了更快的 ${v}。`, en: `the same person went faster (${v}) that same day.` })}
        </div>
      );
    }
    return (
      <div className="comp-keatoned-note">
        {prefix}
        {tr({ zh: '同一天 ', en: '' })}
        <Link href={`/wca/comp/${k.byComp}?view=result&event=${result.e}`}>{k.byCompName}</Link>
        {tr({ zh: ` 的 ${who} 打出了 ${v}。`, en: ` saw ${who} get ${v} that same day.` })}
      </div>
    );
  };

  async function handleCopy() {
    if (!hasEventsRef.current || !prefetchRef.current) return;
    setCopying(true);
    try {
      const json = await prefetchRef.current;
      if (!json) throw new Error('prefetch failed');
      const text = `${isZh ? json.cn : json.en}\n${json.url}`;
      if (!await copy(text)) console.error('[comp copy] clipboard write failed');
    } catch (error) {
      console.error('[comp copy] failed:', error);
    } finally {
      setCopying(false);
    }
  }

  async function handleDownload() {
    const node = cardRef.current;
    if (!node) return;
    setDownloadState('busy');
    // Body scrolls internally (max-height: 90vh); html-to-image renders overflow:auto
    // regions with the browser's native scrollbar baked into the image. Expand to full
    // content height for the capture, then restore. Close button + footer (copy/lang/
    // download/所有) are chrome, not part of the result — hide them for the capture too.
    const body = node.querySelector<HTMLElement>('.comp-round-modal-body');
    const closeBtn = node.querySelector<HTMLElement>('.comp-modal-close');
    const footer = node.querySelector<HTMLElement>('.comp-round-modal-footer');
    const prevCardMaxHeight = node.style.maxHeight;
    const prevBodyOverflowY = body?.style.overflowY ?? '';
    const prevCloseDisplay = closeBtn?.style.display ?? '';
    const prevFooterDisplay = footer?.style.display ?? '';
    node.style.maxHeight = 'none';
    if (body) body.style.overflowY = 'visible';
    if (closeBtn) closeBtn.style.display = 'none';
    if (footer) footer.style.display = 'none';
    try {
      const dataUrl = await exportNodeToPng(node);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${data.slug}-${eventId}-${roundId}-${u.wcaid || number}-${isZh ? 'zh' : 'en'}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloadState('idle');
    } catch (e) {
      console.error('[comp screenshot] failed:', e);
      setDownloadState('error');
      setTimeout(() => setDownloadState('idle'), 2000);
    } finally {
      node.style.maxHeight = prevCardMaxHeight;
      if (body) body.style.overflowY = prevBodyOverflowY;
      if (closeBtn) closeBtn.style.display = prevCloseDisplay;
      if (footer) footer.style.display = prevFooterDisplay;
    }
  }

  return (
    <div className="comp-modal-backdrop comp-modal-backdrop-2" {...backdropProps}>
      <div ref={cardRef} className="comp-round-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="comp-modal-header">
          <div className="comp-modal-title">
            <PersonLink wcaId={u.wcaid ?? ''} name={u.name} isZh={isZh} className="cuber-link-modal"
              flag={<><Flag iso2={iso2} className="comp-flag" />{' '}</>} />
            {place !== null && <span className="comp-round-modal-place">#{place}</span>}
          </div>
          <button type="button" className="comp-modal-close" onClick={onClose} aria-label="Close">
            <XIcon size={18} />
          </button>
        </header>
        <div className="comp-round-modal-body">
          <div className="comp-round-modal-subtitle">
            <span className="comp-round-modal-subtitle-line">
              {/* 旗内联在比赛名文本流里(不是 flex 兄弟):名字折行时 flex 的居中会把旗顶到两行中间 */}
              <span>
                {compIso2 && <Flag iso2={compIso2} className="comp-flag comp-round-modal-subtitle-flag" />}
                {stripCompYear(compName, compStartDate)}
              </span>
            </span>
            <span className="comp-round-modal-subtitle-line">
              {/* 日期跟轮次同行:比赛名常常长到把「日期 + 旗 + 名」那行挤成折行(2026- / 07-02) */}
              {compStartDate && <span className="comp-round-modal-subtitle-date">{compStartDate}</span>}
              <EventIcon event={ev.i} className="comp-round-modal-subtitle-icon" />
              <span>{eventDisplayName(ev.i, isZh)}{tr({ zh: '', en: ' ' })}{roundDisplayName(rd.name, isZh)}</span>
            </span>
          </div>
          <section className="comp-round-modal-section">
            <div className="comp-round-modal-label">{tr({ zh: '详情', en: 'Attempts'
            })}</div>
            <div className="comp-round-modal-value">
              {attempts.length === 0
                ? '—'
                : attempts.map((value, i) => {
                    const bracketed = (rd.f === 'a' || rd.f === '5') && isAo5Bracketed(attempts, i);
                    return (
                      <span key={i}>
                        {i > 0 && ', '}
                        {bracketed && '('}
                        <SolveValue
                          value={value}
                          penalty={penalties[i]}
                          note={penaltyNote}
                          format={v => formatLive(v, result.e, false)}
                        />
                        {bracketed && ')'}
                      </span>
                    );
                  })}
            </div>
          </section>
          <section className="comp-round-modal-section">
            <div className="comp-round-modal-label">
              {tr({ zh: '平均', en: 'Average' })}
              {isMbldEvent(eventId) && rd.f === '3' && <UnofficialMark />}
            </div>
            <div className="comp-round-modal-value">
              {showAvgSection && effectiveAvg(result) !== 0 ? (
                (!result.ar && !result.ak && averageBadge === 'PR') ? (
                  <span className="comp-pr-value">
                    {formatLive(effectiveAvg(result), result.e, true)}
                    {renderPrMark(avgRankInfo)}
                  </span>
                ) : (result.ar || result.ak) ? (
                  <span className="comp-pr-value">
                    {formatLive(effectiveAvg(result), result.e, true)}
                    {renderRecordMark(String(result.ar || ''), avgRankInfo, result.ak, true)}
                  </span>
                ) : (
                  <span className="record-num-cell">
                    {formatLive(effectiveAvg(result), result.e, true)}
                    {averageBadge ? <RecordBadge record={averageBadge} variant="inline" /> : null}
                  </span>
                )
              ) : '—'}
            </div>
            {showAvgSection && result.ak && renderKeatonedNote(result.ak, true)}
          </section>
          <section className="comp-round-modal-section">
            <div className="comp-round-modal-label">{tr({ zh: '单次', en: 'Best'
            })}</div>
            <div className="comp-round-modal-value">
              {result.b !== 0 ? (
                (!result.sr && !result.sk && singleBadge === 'PR') ? (
                  <span className="comp-pr-value">
                    {formatLive(result.b, result.e, false)}
                    {renderPrMark(singleRankInfo)}
                  </span>
                ) : (result.sr || result.sk) ? (
                  <span className="comp-pr-value">
                    {formatLive(result.b, result.e, false)}
                    {renderRecordMark(String(result.sr || ''), singleRankInfo, result.sk, false)}
                  </span>
                ) : (
                  <span className="record-num-cell">
                    {formatLive(result.b, result.e, false)}
                    {singleBadge ? <RecordBadge record={singleBadge} variant="inline" /> : null}
                  </span>
                )
              ) : '—'}
            </div>
            {result.b !== 0 && result.sk && renderKeatonedNote(result.sk, false)}
          </section>
        </div>
        <footer className="comp-modal-footer comp-round-modal-footer">
          {canCopy && (
            <button
              type="button"
              className="comp-modal-copy-btn"
              onClick={handleCopy}
              disabled={copying}
              title={tr({ zh: '复制为推送文案', en: 'Copy as push text'
            })} aria-label={tr({ zh: '复制为推送文案', en: 'Copy as push text'
            })}
            >
              {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} />}
            </button>
          )}
          <LangToggle soft variant="inline" />
          <button
            type="button"
            className="comp-modal-copy-btn comp-round-modal-download-btn"
            onClick={handleDownload}
            disabled={downloadState === 'busy'}
            title={tr({ zh: '下载为图片', en: 'Download as image' })} aria-label={tr({ zh: '下载为图片', en: 'Download as image' })}
          >
            <Download size={14} />
          </button>
          <button type="button" className="comp-modal-close-btn" onClick={onShowAll}>
            {tr({ zh: '所有', en: 'All' })}
          </button>
        </footer>
      </div>
    </div>
  );
}

// tooltip 必须跟着实际生效的源走:指示灯的 status 是 isWcaLive ? wcaLiveStatus : cubingWsStatus,
// 以前这里写死 cubing.com,于是国外比赛(走 WCA Live)出问题时 tooltip 指着一个好着的源。
function LiveIndicator({ status, source }: { status: WsStatus; isZh: boolean; source: 'cubing' | 'wca_live' }) {
  const label = (() => {
    switch (status) {
      case 'open':       return tr({ zh: '实时', en: 'Live'
    });
      case 'connecting': return tr({ zh: '连接中', en: 'Connecting'
    });
      case 'closed':     return tr({ zh: '已断开', en: 'Disconnected'
    });
      case 'error':      return tr({ zh: '连接失败', en: 'Error'
    });
      default:           return '';
    }
  })();
  if (!label) return null;
  return (
    <span
      className={`comp-live-indicator status-${status}`}
      title={source === 'wca_live'
        ? tr({ zh: 'WCA Live 轮次成绩(每 15 秒拉取)', en: 'WCA Live round results (polled every 15s)' })
        : tr({ zh: '粗饼成绩实时更新，断线自动重试', en: 'Cubing China live results with automatic reconnection' })}
    >
      <span className="comp-live-dot" />
      {label}
    </span>
  );
}
