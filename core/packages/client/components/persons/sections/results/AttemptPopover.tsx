'use client';

import { installedCommunityDisabled, useInstalledCommunityDisabled } from '@/lib/installed-content';
// 点击任意一把成绩 → 统一弹窗(替代旧的「有罚才弹 / 没罚直接跳」+ 铅笔编辑模式)。
// 分区(自上而下):
//   ① 复盘 + 动画演示:有复盘→直接内嵌 3D 播放器(ReconPlayerCanvas,画面内播放/暂停浮层)+ 解法文本(SolutionView,点字 scrub),
//      顶部「查看完整复盘」跳详情页;没复盘→/recon/submit 预填「去复盘」(带上已填视频)。
//   ② 判罚原因:有罚时只读展示(没填原因显示「未记录」)。
//   数帧记录与入口按当前账号权限展示。
//   ③ 比赛视频:复盘自带 videoUrl(随复盘一并取)+ 已批准 + 待审核,以封面展示;登录用户可粘贴链接(非管理员→待审核)。
//   ④ 编辑(登录用户):按需展开成绩更正、罚时和原因。
//      管理员/本人罚时即时;其余进待审核(沿用 result-watch 提议/审核流)。
//   ⑤ 编辑变更记录(管理员):打开整条变更记录编辑模态(onEditRecord)。
// 触发件用真 <button>(iOS Safari tap 可靠),浮层 portal 到 body + position:fixed,逃出表格 overflow 裁切;
// 两页共享 result-change.css 的弹窗样式。
//
// 性能:选手页一张表可有数千把成绩,若每把都常驻整套弹窗 state(~12 useState + 3 useEffect + 视频/复盘等重逻辑),
// 整表 re-render(reconLookup / changeMap / livePrRanks 陆续到达)
// 就要 reconcile 数千个重组件 → 100~350ms 长任务、鼠标一顿一顿。故拆成两层:
//   · <AttemptPopover>(常驻)= 极轻触发 <button>,只持 open,无 recon/编辑 state;
//   · <AttemptPopoverBody>(懒挂载)= 点开那一把才挂,承载复盘/编辑/视频/定位全部重逻辑。
// 公开 API 不变(选手页 AttemptsList / comp 页 CompDetailPage 均无需改动)。

import { createContext, type ReactNode, useMemo, lazy, Suspense, useContext, useState, useRef, useEffect, useCallback, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Box, Check, ChevronRight, Clapperboard, History, Quote, SquarePen, Video, X } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import { tr } from '@/i18n/tr';
import { parseHumanResult, resultInputHint } from '@/lib/result-watch-api';
import { maxPenaltySteps, canPenalizeAttempt, PENALTY_STEP_CS } from '@cuberoot/shared/result-penalty';
import { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { getRecon } from '@/lib/recon-api';
import type { ReconSolve } from '@cuberoot/shared';
import { getReconScramble } from '@cuberoot/shared/recon-completion';
import { VideoCoverThumb } from '@/components/VideoCoverThumb';
import { SolveValue } from './SolveValue';
import { AttemptBelow } from './AttemptBelow';
import { ReviewContext, type ReviewMarker } from '../timing-review/context';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { reviewKey, type ReviewAttempt } from '@cuberoot/shared/timing-review';
import MoreToggle from '@/components/MoreToggle';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import './result-change.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

// 懒挂载弹窗不会阻止静态依赖下载；3D 与解法代码只在展示复盘时加载。
const ReconPlayerCanvas = lazy(() => import('@/components/recon/ReconPlayerCanvas'));
const SolutionView = lazy(() => import('@/components/SolutionView'));

const PLAYER_H = 252;

const uniq = (a: string[]): string[] => Array.from(new Set(a));
const splitLines = (s: string | undefined): string[] => (s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

// 复盘懒取(点开才拉),模块级缓存按 reconId 去重。整条 ReconSolve 复用:既给播放器(打乱/解法/项目),也给视频封面。
const reconCache = new Map<number, Promise<ReconSolve | null>>();
function loadRecon(id: number): Promise<ReconSolve | null> {
  let p = reconCache.get(id);
  if (!p) {
    p = getRecon(id).catch(() => null);
    reconCache.set(id, p);
  }
  return p;
}

// 把视频链接拼进 /recon/submit 预填 URL(无复盘时,「去复盘」带上已知视频)。
function withVideoParam(href: string, video: string): string {
  if (!video.trim()) return href;
  const sep = href.includes('?') ? '&' : '?';
  return `${href}${sep}video=${encodeURIComponent(video)}`;
}

// 触发 <button> 的 UA 复位:不碰 font-variant-numeric(.wp-att 提供 tabular-nums)、不碰 color/text-align
// (由 .wp-att-recon/.wp-att-tonew + .wp-att 类控制)→ 数字对齐与颜色提示不受影响。
const triggerReset: CSSProperties = {
  appearance: 'none', WebkitAppearance: 'none',
  background: 'none', border: 0, margin: 0, padding: 0,
  fontFamily: 'inherit', fontSize: 'inherit', fontWeight: 'inherit', lineHeight: 'inherit', cursor: 'pointer',
  position: 'relative',
};

const reasonStyle: CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: 2,
  padding: '7px 9px 5px', marginTop: 1, borderTop: '1px solid var(--border-default)',
};
const reasonLabelStyle: CSSProperties = { fontSize: '0.66rem', color: 'var(--muted-foreground)' };
const reasonTextStyle: CSSProperties = { fontSize: '0.82rem', color: 'var(--foreground)', lineHeight: 1.35 };
const reasonEmptyStyle: CSSProperties = { fontSize: '0.82rem', color: 'var(--muted-foreground)', fontStyle: 'italic', lineHeight: 1.35 };

// ── 复盘(播放器 + 解法)区 ──
const reconSectionStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 10 };
const playerWrapStyle: CSSProperties = {
  position: 'relative', width: '100%', height: PLAYER_H,
  borderRadius: 9, overflow: 'hidden', background: 'var(--background)', border: '1px solid var(--border-default)',
};
const playerLoadingStyle: CSSProperties = {
  ...playerWrapStyle, display: 'flex', alignItems: 'center', justifyContent: 'center',
  color: 'var(--muted-foreground)', fontSize: '0.8rem',
};
// 打乱行(解法前):等宽、可换行,与详情页 .detail-scramble-line 同观感。
const scrambleLineStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)', fontSize: '0.8rem', lineHeight: 1.45,
  color: 'var(--foreground)', wordBreak: 'break-word', whiteSpace: 'pre-wrap',
  padding: '6px 8px', borderRadius: 7, background: 'var(--muted, var(--background))',
};
// 解法不再内部纵向截断(用户要求内容完整不遮挡):只在超长单行时横向滚动,整体高度交给弹窗外层。
const solutionWrapStyle: CSSProperties = { overflowX: 'auto' };

const PublicReports = lazy(() => import('../timing-review/PublicReports'));
const InlineAttemptReview = lazy(() => import('../timing-review/InlineReview'));

type CompetitionAttempt = Pick<ReviewAttempt, 'round' | 'attempt'> & { personId: string };

type QuoteTarget = { number: number; eventId: string; roundId: string; attempt: number };
export const AttemptQuoteContext = createContext<((target: QuoteTarget) => (() => void) | null) | null>(null);

interface AttemptPopoverProps {
  quoteTarget?: QuoteTarget;
  competitionAttempt?: CompetitionAttempt;
  reviewTarget?: Omit<ReviewAttempt, 'eventId' | 'value'> & { personId: string; marker?: ReviewMarker };
  value: number;
  eventId: string;
  penalty?: number;
  penaltyNote?: string | null;
  format: (v: number) => string;
  cls?: string;
  oldValues: number[];
  rankBadge?: React.ReactNode;
  reconHref: string;             // 复盘目标:有复盘→详情,没复盘→/recon/submit 预填
  hasRecon: boolean;
  reconId?: number;              // 有复盘时:点开懒取整条复盘,内嵌播放器 + 解法 + 视频封面
  canEdit?: boolean;             // 任何登录用户:可展开编辑/提议
  isAdmin?: boolean;             // 管理员:任意改动即时
  isOwner?: boolean;             // 本人:罚时即时
  onEdit?: (newValue: number, note?: string) => Promise<void> | void;
  onSetOriginal?: (originalValue: number, note?: string) => Promise<void> | void;
  onSetPenalty?: (penaltyCs: number, note?: string) => Promise<void> | void;
  onEditRecord?: () => void;     // 管理员:打开整条变更记录编辑模态
  // 比赛视频(逐把链接):approved=已批准(本把),pending=待审核(本把),onAdd=提交一条链接(非管理员→pending)。
  video?: {
    approved?: string;
    pending?: string;
    onAdd?: (url: string) => Promise<void> | void;
  };
  // 触发件命中/未命中复盘的可点提示类:选手页默认 wp-att-recon/wp-att-tonew(--wp-accent==--accent),
  // comp 直播页传共享 att-trig-recon/att-trig-plain(同 --accent,见 result-change.css)。
  reconClassName?: string;
  plainClassName?: string;
  // 被改那把的旧值堆到下方(绝对定位,需所在格 position:relative + 留底部空间)。comp 表格行高紧,传 false 关掉。
  showOldBelow?: boolean;
}

type BodyProps = Omit<AttemptPopoverProps, 'competitionAttempt' | 'cls' | 'oldValues' | 'rankBadge' | 'reconClassName' | 'plainClassName' | 'showOldBelow'>;
type SelectedAttempt = BodyProps & { competitionAttempt: CompetitionAttempt };
const OpenCompetitionAttempt = createContext<((selection: SelectedAttempt) => void) | null>(null);
const PersonReviews = lazy(() => import('../timing-review/PrivateReviews'));

// 数帧会话放在虚拟表格外，滚动或直播排名更新移除原行时仍可继续。
export function CompetitionAttempts({ competition, children }: {
  competition: Pick<WcaCompetition, 'id' | 'name' | 'country_iso2' | 'start_date'>;
  children: ReactNode;
}) {
  const [selected, select] = useState<SelectedAttempt | null>(null);
  const close = useCallback(() => select(null), []);
  const { id, name, country_iso2, start_date } = competition;
  const comps = useMemo(() => [{ id, name, country_iso2, start_date }], [id, name, country_iso2, start_date]);
  const competitionAttempt = selected?.competitionAttempt;
  return (
    <OpenCompetitionAttempt.Provider value={select}>
      {children}
      {selected && competitionAttempt && (
        <Suspense fallback={<LoadingIndicator />}>
          <PersonReviews person={competitionAttempt.personId} comps={comps} onSessionClose={close}>
            <AttemptPopoverBody {...selected} onClose={close}
              reviewTarget={{ ...competitionAttempt, compId: id, date: start_date }} />
          </PersonReviews>
        </Suspense>
      )}
    </OpenCompetitionAttempt.Provider>
  );
}

// ── 常驻层:极轻触发 <button> ──────────────────────────────────────────
// 只持 open,不碰复盘/编辑 state、不读 localStorage。关闭时 DOM/开销与一段
// 静态成绩几乎无异;数千把成绩同表也不再拖垮 reconcile。点开才挂 <AttemptPopoverBody>。
export function AttemptPopover({
  value, penalty, format, cls, oldValues, rankBadge, hasRecon,
  reconClassName = 'wp-att-recon', plainClassName = 'wp-att-tonew', showOldBelow = true,
  competitionAttempt, ...bodyProps
}: AttemptPopoverProps) {
  const openCompetitionAttempt = useContext(OpenCompetitionAttempt);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const marker = bodyProps.reviewTarget?.marker;
  const counted = marker?.counted;
  const marked = marker?.issue || (counted && counted.state !== 'clear' && counted.state !== 'inconclusive');
  const description = marker?.issue || marker?.clear || marker?.unknown || (counted && tr({ zh: '已数帧', en: 'Counted' }));

  return (
    <>
      <button
        type="button"
        className={`${cls ?? ''} ${hasRecon ? reconClassName : plainClassName}${marked ? ' trv-marked' : ''}`}
        style={triggerReset}
        aria-description={description}
        title={description ?? tr({ zh: '点击查看 / 复盘 / 编辑', en: 'Click to view / reconstruct / edit' })}
        onClick={(e) => {
          e.stopPropagation();
          if (competitionAttempt && openCompetitionAttempt) {
            openCompetitionAttempt({ ...bodyProps, competitionAttempt, value, penalty, format, hasRecon });
          } else setOpen(o => !o);
        }}
      >{marker?.clear && <Check className="trv-check" size={12} strokeWidth={2.5} aria-hidden />}
        {marker?.unknown && <span className="trv-check trv-unknown" aria-hidden>?</span>}
        <SolveValue value={value} penalty={penalty} format={format} note={(penalty ?? 0) > 0 ? bodyProps.penaltyNote : undefined} />{rankBadge}{showOldBelow && <AttemptBelow oldValues={oldValues} format={format} />}</button>
      {open && (
        <AttemptPopoverBody
          onClose={close}
          value={value}
          penalty={penalty}
          format={format}
          hasRecon={hasRecon}
          {...bodyProps}
        />
      )}
    </>
  );
}

// ── 懒挂载层:承载复盘 / 编辑 / 视频 / 定位的全部重逻辑 ──────────────────
// 仅在对应那把成绩被点开时挂载;卸载即清空全部编辑/复盘 state(无需手动 reset)。
function AttemptPopoverBody({
  onClose, reviewTarget, quoteTarget,
  value, format, eventId, penalty, penaltyNote, reconHref, hasRecon, reconId,
  canEdit, isAdmin, isOwner, onEdit, onSetOriginal, onSetPenalty, onEditRecord, video,
}: BodyProps & { onClose: () => void }) {
  const getQuoteAction = useContext(AttemptQuoteContext);
  const quote = quoteTarget && getQuoteAction?.(quoteTarget);
  const quoting = useRef(false);
  const review = useContext(ReviewContext);
  const marker = reviewTarget && review?.person === reviewTarget.personId
    ? review.markers.get(reviewKey({ ...reviewTarget, eventId })) : undefined;
  const reportPath = reviewTarget && [reviewTarget.personId, reviewTarget.compId, eventId, reviewTarget.round, reviewTarget.attempt]
    .map(encodeURIComponent).join('/');
  const reviewDirtyRef = useRef(false);
  const reviewZoomRef = useRef(false);
  const setReviewDirty = useCallback((d: boolean) => { reviewDirtyRef.current = d; }, []);
  const setReviewZoom = useCallback((z: boolean) => { reviewZoomRef.current = z; }, []);
  const { motionRef, close } = useDialogMotion(onClose);
  const requestClose = useCallback(() => {
    if (reviewZoomRef.current) return;
    if (reviewDirtyRef.current && !window.confirm(tr({ zh: '放弃未保存的更改？', en: 'Discard unsaved changes?' }))) return;
    close();
    return true;
  }, [close]);
  const backdrop = useModalDismiss(requestClose);
  const communityDisabled = useInstalledCommunityDisabled();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  const pn = penalty ?? 0;

  const [mode, setMode] = useState<'orig' | 'next' | 'penalty'>('orig');
  const [orig, setOrig] = useState('');
  const [next, setNext] = useState('');
  const attemptText = mode === 'orig' ? orig : mode === 'next' ? next : '';
  const attemptValue = parseHumanResult(attemptText, eventId, 'single');
  const invalidAttempt = !!attemptText.trim() && attemptValue == null;
  const [pen, setPen] = useState(() => (pn > 0 ? String(Math.round(pn / PENALTY_STEP_CS)) : '1'));
  const [note, setNote] = useState(penaltyNote ?? '');
  const [busy, setBusy] = useState(false);
  const [reconSolve, setReconSolve] = useState<ReconSolve | null>(null);
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const [vidInput, setVidInput] = useState('');
  const [vidBusy, setVidBusy] = useState(false);

  const reason = penaltyNote?.trim();
  const maxPenaltyCount = maxPenaltySteps(eventId, value);
  const allowPenalty = canPenalizeAttempt(eventId, value);
  const pendingForMode = !isAdmin && !(mode === 'penalty' && isOwner);

  // 复盘内嵌:打乱 / 解法 / 项目(详情页同源取法),只在懒取到 reconSolve 后渲染播放器。
  const reconScramble = reconSolve ? getReconScramble(reconSolve) : '';
  const reconSolution = reconSolve ? (reconSolve.solution || reconSolve.recon || '') : '';
  const reconEvent = reconSolve?.event || eventId;
  const showReconSection = hasRecon && !!reconId;

  // 视频:已批准(本把)+ 复盘自带 + 本次刚加 → 确认封面;待审核单独标记。
  const reconVideos = reconSolve ? splitLines(reconSolve.videoUrl) : [];
  const approvedVideos = splitLines(video?.approved);
  const pendingVideos = splitLines(video?.pending);
  const confirmedVideos = uniq([...reconVideos, ...approvedVideos, ...justAdded]);
  const pendingOnlyVideos = uniq(pendingVideos).filter((u) => !confirmedVideos.includes(u));
  const canAddVideo = !communityDisabled && !!canEdit && !!video?.onAdd;
  const showVideoSection = confirmedVideos.length > 0 || pendingOnlyVideos.length > 0 || canAddVideo;
  // 无复盘时「去复盘」带上已知视频(已批准 + 本次刚加)→ /recon/submit 预填。
  const reconLinkHref = hasRecon ? reconHref : withVideoParam(reconHref, uniq([...approvedVideos, ...justAdded]).join('\n'));

  // 有复盘:挂载即懒取整条复盘(缓存按 reconId 去重)→ 内嵌播放器 + 解法 + 视频封面。
  useEffect(() => {
    if (!reconId) return;
    let alive = true;
    void loadRecon(reconId).then((s) => { if (alive) setReconSolve(s); });
    return () => { alive = false; };
  }, [reconId]);

  useEffect(() => {
    const previous = document.activeElement;
    motionRef.current?.querySelector<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true });
    return () => { if (!quoting.current && previous instanceof HTMLElement) previous.focus({ preventScroll: true }); };
  }, [motionRef]);

  const addVideo = async () => {
    const u = vidInput.trim();
    if (vidBusy || !u || !video?.onAdd || installedCommunityDisabled()) return;
    setVidBusy(true);
    try {
      await video.onAdd(u);
      setJustAdded((prev) => (prev.includes(u) ? prev : [...prev, u]));
      setVidInput('');
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setVidBusy(false);
    }
  };

  const save = async () => {
    if (busy || installedCommunityDisabled()) return;
    const n = note.trim() || undefined;
    let action: (() => Promise<void> | void) | null = null;
    if (invalidAttempt) return;
    if (mode !== 'penalty') {
      const apply = mode === 'orig' ? onSetOriginal : onEdit;
      if (attemptValue != null && attemptValue !== value) action = () => apply?.(attemptValue, n);
    } else {
      const penCs = pen === '' ? 0 : Number(pen) * PENALTY_STEP_CS;
      const noteChanged = n !== (penaltyNote ?? undefined);
      if (penCs !== pn || noteChanged) action = () => onSetPenalty?.(penCs, n);
    }
    if (!action) { onClose(); return; }
    setBusy(true);
    try {
      await action();
      onClose();
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="att-backdrop" ref={motionRef} {...backdrop}>
      <div className="att-dialog" data-site-surface="popover" data-af-glass-optics="frosted"
        role="dialog" aria-modal="true" aria-label={tr({ zh: '单次成绩', en: 'Attempt result' })}
        tabIndex={-1} onClick={e => e.stopPropagation()}>
        <header className="att-heading">
          <strong><SolveValue value={value} format={format} penalty={pn} note={reason} /></strong>
          {reviewTarget && <span>{tr({ zh: `第 ${reviewTarget.attempt} 把`, en: `Attempt ${reviewTarget.attempt}` })}</span>}
          <button type="button" className="att-close touch-target" onClick={requestClose} aria-label={tr({ zh: '关闭', en: 'Close' })}>
            <X size={16} strokeWidth={2.4} />
          </button>
        </header>
        <div className="att-content">
          {quote && <button type="button" className="att-action" onClick={() => {
            if (!requestClose()) return;
            quoting.current = true;
            quote();
          }}>
            <Quote size={19} aria-hidden />
            <span>{tr({ zh: '引用成绩', en: 'Quote result' })}</span>
            <ChevronRight size={16} aria-hidden />
          </button>}
          {/* ① 复盘 + 动画演示(内嵌播放器 + 解法);没复盘 → 去复盘 */}
          {showReconSection ? (
            <div className="att-recon" style={reconSectionStyle}>
              <Link
                href={reconHref}
                prefetch={false}
                className="att-action"
                onClick={onClose}
              >
                <Box size={19} aria-hidden />
                <span>{reconSolve?.recordType === 'timing' ? tr({ zh: '查看起拍表', en: 'View pickup and putdown' }) : tr({ zh: '查看复盘详情', en: 'View reconstruction details' })}</span>
                <ChevronRight size={16} aria-hidden />
              </Link>
              {reconSolve?.recordType === 'timing' ? (
                <div>{tr({ zh: '起表 / 拍表', en: 'Pickup / putdown' })}: {reconSolve.pickupTime?.toFixed(3)}s / {reconSolve.putdownTime?.toFixed(3)}s</div>
              ) : reconScramble ? (
                <Suspense fallback={<div style={playerLoadingStyle}><LoadingIndicator>{tr({ zh: '载入复盘…', en: 'Loading…' })}</LoadingIndicator></div>}>
                  <div style={playerWrapStyle}>
                    <ReconPlayerCanvas
                      event={reconEvent}
                      scramble={reconScramble}
                      displayText={reconSolution}
                      playerRef={playerRef}
                      fillPane
                      hideControls
                    />
                  </div>
                  {/* 解法前先放打乱(用户要求);点解法文字可 scrub 播放器 */}
                  <div style={scrambleLineStyle}>{reconScramble}</div>
                  {reconSolution && (
                    <div style={solutionWrapStyle}>
                      <SolutionView text={reconSolution} html={reconSolve?.solutionHtml} event={reconEvent} scramble={reconScramble} playerRef={playerRef} />
                    </div>
                  )}
                </Suspense>
              ) : (
                <div style={playerLoadingStyle}><LoadingIndicator>{tr({ zh: '载入复盘…', en: 'Loading…' })}</LoadingIndicator></div>
              )}
            </div>
          ) : (
            <Link
              href={reconLinkHref}
              prefetch={false}
              className="att-action"
              onClick={onClose}
            >
              <Box size={19} aria-hidden />
              <span>{tr({ zh: '复盘', en: 'Reconstruct' })}</span>
              <ChevronRight size={16} aria-hidden />
            </Link>
          )}

          {/* ② 判罚原因(只读) */}
          {pn > 0 && (
            <div style={reasonStyle}>
              <span style={reasonLabelStyle}>{tr({ zh: '判罚原因', en: 'Penalty reason' })}</span>
              {reason
                ? <span style={reasonTextStyle}>{reason}</span>
                : <span style={reasonEmptyStyle}>{tr({ zh: '未记录', en: 'not recorded' })}</span>}
            </div>
          )}

          {reportPath && !marker?.counted && <Suspense fallback={null}><PublicReports path={reportPath} /></Suspense>}
          {reviewTarget && review && (review.canEdit || marker?.counted) && review.person === reviewTarget.personId && (
            <Suspense fallback={
              <section className="trv trv-inline" aria-label={tr({ zh: '数帧', en: 'Frame count' })}>
                <small role="status">{tr({ zh: '正在读取数帧记录…', en: 'Loading frame count…' })}</small>
              </section>
            }>
              <InlineAttemptReview
                attempt={{ compId: reviewTarget.compId, eventId, round: reviewTarget.round, attempt: reviewTarget.attempt, date: reviewTarget.date, value }}
                marker={marker}
                reportPath={reportPath ?? ''}
                close={onClose}
                onDirtyChange={setReviewDirty}
                onZoomChange={setReviewZoom}
              />
            </Suspense>
          )}

          {reportPath && WCA_TIMED_EVENT_ORDER.some(id => id === eventId) && (
            <Link href={`/frame-count?mode=film&attempt=${encodeURIComponent(reportPath)}`} prefetch={false}
              className="att-action" onClick={onClose}>
              <Clapperboard size={19} aria-hidden />
              <span>{tr({ zh: '制作比赛视频', en: 'Make a competition film' })}</span>
              <ChevronRight size={16} aria-hidden />
            </Link>
          )}
          {showVideoSection && (
            <div className="att-video">
              {!canAddVideo && <span style={reasonLabelStyle}>{tr({ zh: '视频', en: 'Video' })}</span>}
              {(confirmedVideos.length > 0 || pendingOnlyVideos.length > 0) && (
                <div className="att-thumbs">
                  {confirmedVideos.map(u => <VideoCoverThumb key={u} url={u} />)}
                  {pendingOnlyVideos.map(u => (
                    <VideoCoverThumb key={u} url={u} pending pendingLabel={tr({ zh: '待审核', en: 'pending' })} />
                  ))}
                </div>
              )}
              {canAddVideo && (
                <details name="attempt-actions">
                  <MoreToggle as="summary" className="att-action">
                    <Video size={19} aria-hidden />
                    <span>{tr({ zh: '添加视频', en: 'Add video' })}</span>
                  </MoreToggle>
                  <form className="att-form" onSubmit={e => { e.preventDefault(); void addVideo(); }}>
                    <div className="att-link">
                      <input autoComplete="off" inputMode="url" aria-label={tr({ zh: '视频链接', en: 'Video link' })}
                        placeholder={tr({ zh: '粘贴视频链接', en: 'Paste video link' })}
                        value={vidInput} onChange={e => setVidInput(e.target.value)} />
                      <button type="submit" className="btn-primary" disabled={vidBusy || !vidInput.trim()}>
                        {vidBusy ? '…' : tr({ zh: '添加', en: 'Add' })}
                      </button>
                    </div>
                    {!isAdmin && <small>{tr({ zh: '管理员审核后公开', en: 'Public after admin approval' })}</small>}
                  </form>
                </details>
              )}
            </div>
          )}

          {canEdit && !communityDisabled && (
            <details name="attempt-actions" className="att-edit">
              <MoreToggle as="summary" className="att-action">
                <SquarePen size={19} aria-hidden />
                <span>{isAdmin ? tr({ zh: '编辑成绩', en: 'Edit result' }) : tr({ zh: '提议修改', en: 'Propose an edit' })}</span>
              </MoreToggle>
              <form className="att-form" onSubmit={e => { e.preventDefault(); void save(); }}>
                <label>
                  {tr({ zh: '操作', en: 'Action' })}
                  <select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
                    {allowPenalty && <option value="penalty">{tr({ zh: '罚时(每档 +2)', en: 'Penalty (+2 each)' })}</option>}
                    <option value="orig">{tr({ zh: '更正前(原始)', en: 'Original (before)' })}</option>
                    <option value="next">{tr({ zh: '更正后(改判)', en: 'Corrected (after)' })}</option>
                  </select>
                </label>
                {mode === 'orig' && (
                  <label>
                    {tr({ zh: '原始值', en: 'Original value' })}
                    <input autoComplete="off" value={orig} onChange={e => setOrig(e.target.value)} />
                  </label>
                )}
                {mode === 'next' && (
                  <label>
                    {tr({ zh: '改判为', en: 'Corrected to' })}
                    <input autoComplete="off" value={next} onChange={e => setNext(e.target.value)} />
                  </label>
                )}
                {mode === 'penalty' && allowPenalty && (
                  <label>
                    {tr({ zh: '罚时', en: 'Penalty' })}
                    <select value={pen} onChange={e => setPen(e.target.value)}>
                      {Array.from({ length: maxPenaltyCount }, (_, i) => i + 1).map(n => (
                        <option key={n} value={n}>+{n * 2}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  {tr({ zh: '原因', en: 'Reason' })}
                  <input autoComplete="off" value={note} onChange={e => setNote(e.target.value)} />
                </label>
                {invalidAttempt && <small role="alert">{tr(resultInputHint(eventId))}</small>}
                <div className="att-save">
                  {pendingForMode && <small>{tr({ zh: '管理员审核后生效', en: 'Requires admin approval' })}</small>}
                  <button type="submit" className="btn-primary" disabled={busy || invalidAttempt}>
                    {busy ? '…' : (pendingForMode ? tr({ zh: '提交', en: 'Submit' }) : tr({ zh: '保存', en: 'Save' }))}
                  </button>
                </div>
              </form>
            </details>
          )}
          {isAdmin && onEditRecord && !communityDisabled && (
            <button type="button" className="att-action" onClick={() => { onEditRecord(); onClose(); }}>
              <History size={19} aria-hidden />
              <span>{tr({ zh: '编辑变更记录', en: 'Edit change record' })}</span>
              <ChevronRight size={16} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
