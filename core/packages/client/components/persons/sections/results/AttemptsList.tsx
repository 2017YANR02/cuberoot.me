'use client';
// 选手页详细成绩的「各次成绩」单元 — ByCompList / ByEventView 共用。
// 每一把成绩点击 → 统一弹窗 AttemptPopover(复盘 + 判罚原因 + 编辑/提议 + 管理员变更记录),
// 不再分「有复盘直接跳 / 编辑模式行内改 / 没复盘跳 submit」三条路 —— 全收进弹窗。

import { reviewKey } from '@cuberoot/shared/timing-review';
import { ReviewContext, states } from '../timing-review/context';
import { useContext, type CSSProperties } from 'react';
import { tr } from '@/i18n/tr';
import { formatWcaResult } from '@/lib/wca-format-result';
import { isAo5Bracketed, trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { findReconForAttempt, buildReconSubmitHref, type ReconAttemptInfo } from '@/lib/recon-attempt-lookup';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { AttemptPopover } from './AttemptPopover';

// 同轮各列共享最长的旧成绩链高度，保证复盘数据与轮次标签同行。
export function attemptHistoryStyle(attemptOlds: number[][]): CSSProperties | undefined {
  const lines = Math.max(0, ...attemptOlds.map(values => values.length));
  return lines ? { '--wp-history-lines': lines } as CSSProperties : undefined;
}

export interface AttemptsListProps {
  attempts: number[];
  best: number;
  eventId: string;
  compId: string;
  roundTypeId: string;
  reconLookup: Map<string, ReconAttemptInfo> | null;
  isZh: boolean;
  admin?: boolean;
  isOwner?: boolean;             // 本人页面:罚时即时生效(其余改动仍需审核)。
  canEdit?: boolean;            // 任何登录用户:可在弹窗里展开编辑/提议。
  // 「#」开关开 + 该轮有复盘 → 在每把成绩下方补 STM / TPS 两行(标签在轮次列,见 ByEventView/ByCompList)。
  showReconStats?: boolean;
  showTimingStats?: boolean;
  // submit 预填上下文(无复盘 solve 点击跳 /recon/submit 用)
  personId: string;
  personName: string;
  personCountry?: string;
  compName: string;
  compCountry?: string;
  compDate?: string;
  attemptOlds?: number[][];
  penalties?: number[];
  penaltyNote?: string | null;   // 罚时原因(整条记录共享)→ 弹窗内展示
  attemptVideos?: string[];      // 各把已批准的比赛视频(下标对齐 attempts)→ 弹窗内封面展示
  pendingVideos?: string[];      // 各把待审核的比赛视频提议
  onAddVideo?: (index: number, url: string) => Promise<void> | void;  // 提交某把的视频链接(非管理员→待审核)
  // 每把单次的时间序 PR 名次(下标对齐 attempts);最好那把 == 单次列 singleRank。
  attemptRanks?: (number | null)[] | null;
  // 该轮最佳单次的区域纪录(WR/CR/NR):最好那把优先显示它(与单次列同优先级)。
  singleRecord?: string | null;
  // 详细成绩网格列数(--att-cols):ByEventView 传统一的 maxAttempts(与表头序号同列对齐);
  // ByCompList 不传 → 按本行真实把数,避免尾部空列占宽。
  cols?: number;
  onEdit?: (index: number, newValue: number, note?: string) => Promise<void> | void;
  onSetOriginal?: (index: number, originalValue: number, note?: string) => Promise<void> | void;
  onSetPenalty?: (index: number, penaltyCs: number, note?: string) => Promise<void> | void;
  onEditRecord?: () => void;     // 管理员:打开整条变更记录编辑模态(原行级铅笔的功能)。
}

export function AttemptsList({
  attempts, best, eventId, compId, roundTypeId, reconLookup, isZh, admin, isOwner, canEdit, showReconStats, showTimingStats,
  personId, personName, personCountry, compName, compCountry, compDate,
  attemptOlds, penalties, penaltyNote, attemptVideos, pendingVideos, onAddVideo,
  attemptRanks, singleRecord, cols, onEdit, onSetOriginal, onSetPenalty, onEditRecord,
}: AttemptsListProps) {
  // 砍掉尾部「未进行的把」(0 占位):3 把项目(多盲 / 三四五盲 / 最少步 / 六七阶)及未过晋级线
  // 的行不再拖 2 个空 —;length≠5 后 isAo5Bracketed 也不会给非 Ao5 误加括号。
  const review = useContext(ReviewContext);
  const atts = trimEmptyAttempts(attempts);
  if (atts.length === 0) return <span className="wp-text-mute">—</span>;
  const colCount = cols ?? Math.max(atts.length, 1);
  const wrapped = atts.length > colCount;
  const validNums = atts.filter((x) => x > 0);
  const minValid = validNums.length > 0 ? Math.min(...validNums) : 0;
  const langQuery = (isZh && '?lang=zh') || '';   // recon 详情页读 ?lang;AppLink 另管 /zh 前缀
  const fmt = (v: number) => formatWcaResult(v, eventId, 'single');
  // 逐把复盘信息(id 跳详情 + stm/tps 展示);下标对齐 atts。
  const recs = atts.map((_, i) => findReconForAttempt(reconLookup, compId, eventId, roundTypeId, i + 1));
  // 「#」开 + 该轮任一把有 stm/tps → 在成绩网格追加 STM / TPS 两行(与轮次列标签对齐)。
  const showStats = !!showReconStats && recs.some((r) => r && ((r.stm ?? 0) > 0 || (r.tps ?? 0) > 0));
  // 每把的 PR 角标:最好那把优先区域纪录(同单次列),否则用时间序名次(1→PR,n→PRn)。
  const rankTag = (i: number, isBestAtt: boolean): string | undefined => {
    if (isBestAtt && singleRecord) return singleRecord;
    const rk = attemptRanks?.[i] ?? null;
    return rk ? (rk === 1 ? 'PR' : `PR${rk}`) : undefined;
  };
  const rankBadge = (i: number, isBestAtt: boolean) => {
    const tag = rankTag(i, isBestAtt);
    return tag ? <RecordBadge record={tag} iso2={personCountry} variant="inline" /> : null;
  };
  return (
    <span className="wp-attempts-flow" style={{ '--att-cols': colCount } as CSSProperties}>
      {atts.map((a, i) => {
        if (a === undefined) return null;
        const pen = penalties?.[i] ?? 0;
        const isBest = validNums.length > 0 && a > 0 && a === minValid && a === best;
        const cls = `wp-att ${isBest ? 'wp-att-best' : ''} ${isAo5Bracketed(atts, i) ? 'wp-att-trimmed' : ''} ${pen > 0 ? 'wp-att-haspen' : ''}`;
        const reconId = recs[i]?.id;
        // 复盘目标:有复盘→详情页(所有人可看);没复盘→/recon/submit 预填好身份字段。
        const reconHref = reconId
          ? `/recon/${reconId}${langQuery}`
          : buildReconSubmitHref({
              wcaEventId: eventId, roundTypeId, solveNum: i + 1,
              personId, personName, personCountry, compId, compName, compCountry, compDate,
              // 有罚时 → 原始成绩 = 显示值 − 罚时(厘秒 → 秒);无罚时交给表单自动取官方值。
              rawTimeSec: pen > 0 && a > 0 ? (a - pen) / 100 : undefined,
              // 这把在选手页显示的名次角标(PR119 / 区域纪录)→ 预填「单次纪录」。
              singleRecordTag: rankTag(i, isBest),
            });
        const target = review?.person === personId && a !== 0 ? { compId, eventId, round: roundTypeId, attempt: i + 1, value: a, date: compDate?.slice(0, 10) ?? '' } : null;
        const status = target && review?.rows?.get(reviewKey(target))?.state;
        const action = !target ? '' : status ? tr(states[status]) : tr({ zh: '开始数帧', en: 'Count frames' });
        const attempt = review && target ? (
          <button key={i} type="button" disabled={!review.rows} className={cls + ' trv-attempt'} data-status={status}
            onClick={() => review.open(target)} title={action} aria-label={fmt(a) + ' ' + action}>
            {fmt(a)}{status && <sup aria-hidden>{({ pending: '…', clear: '✓', suspected: '?', inconclusive: '–', confirmed: '!' })[status]}</sup>}
            {rankBadge(i, isBest)}
          </button>
        ) : (
          <AttemptPopover
            key={i}
            reportPath={[personId, compId, eventId, roundTypeId, i + 1].map(encodeURIComponent).join('/')}
            value={a}
            eventId={eventId}
            penalty={pen}
            penaltyNote={penaltyNote}
            format={fmt}
            cls={cls}
            oldValues={attemptOlds?.[i] ?? []}
            rankBadge={rankBadge(i, isBest)}
            reconHref={reconHref}
            hasRecon={!!reconId}
            reconId={reconId}
            canEdit={canEdit}
            isAdmin={admin}
            isOwner={isOwner}
            video={{
              approved: attemptVideos?.[i],
              pending: pendingVideos?.[i],
              onAdd: onAddVideo ? (url) => onAddVideo(i, url) : undefined,
            }}
            onEdit={(v, note) => onEdit?.(i, v, note)}
            onSetOriginal={(v, note) => onSetOriginal?.(i, v, note)}
            onSetPenalty={(cs, note) => onSetPenalty?.(i, cs, note)}
            onEditRecord={onEditRecord}
          />
        );
        if (!wrapped) return attempt;
        const info = recs[i];
        const stats: { label: string; value: string }[] = [];
        if (showStats && info?.stm != null && info.stm > 0) {
          stats.push({ label: 'STM', value: String(info.stm) });
        }
        if (showStats && info?.tps != null && info.tps > 0) {
          stats.push({ label: eventId === 'sq1' ? 'SPS' : 'TPS', value: info.tps.toFixed(2) });
        }
        if (showTimingStats && info?.pickupTime != null) {
          stats.push({ label: tr({ zh: '起表', en: 'Pickup' }), value: info.pickupTime.toFixed(3) });
        }
        if (showTimingStats && info?.putdownTime != null) {
          stats.push({ label: tr({ zh: '拍表', en: 'Putdown' }), value: info.putdownTime.toFixed(3) });
        }
        if (showTimingStats && info?.pickupTime != null && info.putdownTime != null) {
          stats.push({ label: tr({ zh: '起拍', en: 'Total' }), value: (info.pickupTime + info.putdownTime).toFixed(3) });
        }
        return (
          <span key={i} className="wp-att-stack">
            {attempt}
            {stats.map(({ label, value }) => (
              <span key={label} className="wp-att-sub wp-att-inline-stat"><span>{label}</span><span>{value}</span></span>
            ))}
          </span>
        );
      })}
      {!wrapped && (showStats || showTimingStats) && Array.from({ length: Math.max(0, colCount - atts.length) }, (_, k) => (
        <span key={`pad-${k}`} aria-hidden="true" />
      ))}
      {!wrapped && showStats && (
        <>
          {Array.from({ length: colCount }, (_, i) => {
            const s = recs[i]?.stm;
            return <span key={`stm-${i}`} className="wp-att wp-att-sub">{s != null && s > 0 ? s : ''}</span>;
          })}
          {Array.from({ length: colCount }, (_, i) => {
            const p = recs[i]?.tps;
            return <span key={`tps-${i}`} className="wp-att wp-att-sub">{p != null && p > 0 ? p.toFixed(2) : ''}</span>;
          })}
        </>
      )}
      {!wrapped && showTimingStats && ['pickup', 'putdown', 'total'].flatMap((kind) =>
        Array.from({ length: colCount }, (_, i) => {
          const info = recs[i];
          const value = kind === 'pickup' ? info?.pickupTime : kind === 'putdown' ? info?.putdownTime
            : info?.pickupTime != null && info?.putdownTime != null ? info.pickupTime + info.putdownTime : null;
          return <span key={`${kind}-${i}`} className="wp-att wp-att-sub">{value == null ? '' : value.toFixed(3)}</span>;
        })
      )}
    </span>
  );
}
