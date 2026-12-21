'use client';

// Ported from packages/client-vite/src/pages/trainer/components.tsx
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useEffect, useLayoutEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Trash2, Check, Star } from '@app-foundation/icons/lucide';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared';
import Link from '@/components/AppLink';
import { CaseThumb } from '@/components/CaseThumb';
import { groupAlgCases, type AlgTopGroup } from '@/lib/alg-case-groups';
import { LEVEL2_PICKER_MASK, DEFAULT_ALG_CUBE_ORIENTATION } from '@/lib/alg_thumb_plan';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { VisualCube } from '@/components/VisualCube';
import { SegmentTime, TimerScrambleHintText, type TimerScrambleHint } from '@cuberoot/timer-ui';
import '@cuberoot/timer-ui/timer-workspace.css';
import { TimerState } from '@/lib/trainer-store';
import type { TrainerSolve, TrainerPenalty, TrainerHistEntry } from '@/lib/trainer-store';
import { useSettings } from '@/app/[lang]/timer/_lib/settings';
import { formatMs as formatTimerMs, formatTimerTimingDisplay, effectiveMs, type ScrambleHist } from '@cuberoot/shared/timer';
import {
  useTrainerMarks, markStatus, MARK_STATUS_LABEL,
  type CaseMarks, type TrainerMarkBrush, type CaseMarkStatus,
} from '@/lib/trainer-marks';
import { caseKey, findCaseByKey } from '@/lib/trainer-case-key';
import { primaryCaseName, displayZbllToken } from '@/lib/alg_case_display';
import { tr } from '@/i18n/tr';

export function formatMs(ms: number, precision = 2): string {
  if (!Number.isFinite(ms) || ms < 0) ms = 0;
  const total = ms / 1000;
  const min = Math.floor(total / 60);
  const sec = total - min * 60;
  if (min > 0) return `${min}:${sec.toFixed(precision).padStart(precision + 3, '0')}`;
  return sec.toFixed(precision);
}

/** A solve's displayed time, accounting for its penalty (DNF / +2). */
export function formatSolveTime(solve: { ms: number; penalty?: TrainerPenalty }, precision?: 2 | 3): string {
  if (solve.penalty === 'DNF') return 'DNF';
  const ms = effectiveMs({ timeMs: solve.ms, penalty: solve.penalty ?? 'ok' });
  return (precision ? formatTimerMs(ms, precision) : formatMs(ms)) + (solve.penalty === '+2' ? '+' : '');
}

export function TimerDisplay({
  state, ms, penalty, font = 'lcd',
}: { state: TimerState; ms: number; penalty?: TrainerPenalty; font?: string }) {
  const cls =
    state === TimerState.AWAITING_READY ? 'is-awaiting' :
    state === TimerState.READY          ? 'is-ready'    :
    state === TimerState.RUNNING        ? 'is-running'  :
    state === TimerState.STOPPING       ? 'is-stopping' :
                                          'is-idle';
  // Penalty applies only to a finished solve being shown (idle / just-stopped).
  const showResult = state === TimerState.NOT_RUNNING || state === TimerState.STOPPING;
  const isDnf = showResult && penalty === 'DNF';
  const { hideTime, precision, runningPrecision } = useSettings();
  const text = formatTimerTimingDisplay({
    timingEnabled: true, hideTime, precision, runningPrecision,
    phase: showResult ? 'stopped' : state === TimerState.RUNNING ? 'running' : 'ready',
    displayMs: ms, lastPenalty: penalty ?? null, inspectionDisplayMs: 0, inspectionLimitSec: 0,
  });
  // 分钟冒号统一走 SegmentTime(Segment7 的 ':' 是横杠,换成 CSS 两点),与 /timer 共用。
  return (
    <div className={`trainer-timer tf-${font} ${cls}${isDnf ? ' is-dnf' : ''}`}>
      <SegmentTime text={text} />
    </div>
  );
}

/** 打乱正文。label(如「已复制」反馈)可选 —— 没有就只渲染打乱本身。 */
export function ScrambleHeader({ scramble, label, font = 'sans', placeholder, hint, concealed = false }: {
  scramble: string;
  hint?: TimerScrambleHint | null;
  concealed?: boolean;
  label?: string;
  font?: string;
  /** 打乱还没有时摆什么(虚拟集的打乱是现算的,要等上一两秒 —— 空着一条杠像坏了)。 */
  placeholder?: string;
}) {
  const textRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text || text.scrollHeight <= text.clientHeight) return;
    const current = text.querySelector('[data-hint="correction"], [data-hint="current"]');
    if (!current) {
      text.scrollTop = 0;
      return;
    }
    // Keep long corrections in view without scrolling the timer or its ancestors.
    const box = text.getBoundingClientRect();
    const move = current.getBoundingClientRect();
    if (move.top < box.top || move.bottom > box.bottom) {
      text.scrollTop += move.top - box.top - (box.height - move.height) / 2;
    }
  }, [scramble, hint]);
  return (
    <div data-timer-hide-ui={concealed ? '' : undefined}>
      {label && <div className="trainer-scramble-label" data-timer-hide-while-running>{label}</div>}
      <div ref={textRef} className={`trainer-scramble-text sf-${font}`} data-timer-hide-while-running>
        {hint ? <TimerScrambleHintText hint={hint} /> : scramble || placeholder || '—'}
      </div>
    </div>
  );
}

/**
 * 「点这张图 = 打开这个 case」的包装 —— 训练 / 复习的卡片、记忆模式的大图共用这一份。
 *
 * 有详情页(虚拟集如 LSLL)走真 `<a>`,中键 / Ctrl 点能新开;否则弹详情弹窗,用真
 * `<button>`(剥 UA 样式)—— 不用 div onClick,iOS Safari 的 tap 只在原生可交互元素上可靠。
 * 两者都没有就退回一个纯容器,不装成能点。
 */
export function CaseThumbAction({
  name, href, onOpen, className = '', children,
}: {
  /** 无障碍名,通常是 case 名(图本身没有可读文字)。 */
  name: string;
  href?: string;
  onOpen?: () => void;
  /** 额外类名(调用方自己的排版类)。 */
  className?: string;
  children: ReactNode;
}) {
  const viewLabel = tr({ zh: '查看该情况', en: 'View this case' });
  const cls = `trainer-solve-thumb${className ? ` ${className}` : ''}`;
  if (href) {
    return (
      <Link href={href} className={`${cls} is-clickable`} title={viewLabel}
        aria-label={`${name} — ${viewLabel}`} prefetch={false}>
        {children}
      </Link>
    );
  }
  if (onOpen) {
    return (
      <button type="button" className={`${cls} is-clickable`} onClick={onOpen}
        title={viewLabel} aria-label={`${name} — ${viewLabel}`}>
        {children}
      </button>
    );
  }
  return <div className={cls}>{children}</div>;
}

/** Both views come from the exact combined state; x2 brings the bottom to the top. */
export function DoubleZbllThumb({ top, bottom, scramble, orientation = DEFAULT_ALG_CUBE_ORIENTATION, size = 112, compact = false, onShowCase }: { top: AlgCase; bottom: AlgCase; scramble: string; orientation?: string; size?: number; compact?: boolean; onShowCase?: (c: AlgCase) => void }) {
  return <div className={`trainer-double-thumbs${compact ? ' is-compact' : ''}`}>
    {[{ c: top, setup: scramble, label: tr({ zh: '顶层', en: 'Top' }) },
      { c: bottom, setup: `${scramble} x2`, label: tr({ zh: '底层 翻转后', en: 'Bottom, after flipping' }) }].map(({ c, setup, label }) => (
      <figure key={label}>
        {/* Full-state plan view: a single-layer LL mask would hide all bottom pieces after x2. */}
        {onShowCase && !compact ? (
          <CaseThumbAction name={`${label} ${c.name}`} onOpen={() => onShowCase(c)}>
            <VisualCube view="plan" setup={setup} scheme={visualCubeSchemeForOrientation(orientation)} size={size} local alt={label} />
          </CaseThumbAction>
        ) : <VisualCube loading={compact ? 'lazy' : undefined} view="plan" setup={setup} scheme={visualCubeSchemeForOrientation(orientation)} size={size} local alt={label} />}
        {!compact && <CaseMarkBar k={caseKey(c)} />}
      </figure>
    ))}
  </div>;
}

export function SolveCard({
  puzzle, set, scramble, c, header, markSlot, onShowCase, showThumb = true, localThumb,
  font = 'sans', bottomCase,
}: {
  puzzle: AlgPuzzle;
  set: string;
  /** 展示的打乱(计时模式 = 所观察那条成绩的;不计时 = 当前题的)。 */
  scramble: string | null;
  c: AlgCase | null;
  bottomCase?: AlgCase;
  isZh: boolean;
  /** 卡片标题(如 `#3`)。省略 = 不渲染标题行(跟随当前题时无需「当前」字样)。 */
  header?: ReactNode;
  /** 标题行右侧的学习标记 pill(CaseMarkPill)。 */
  markSlot?: ReactNode;
  /** 点图弹出该情况的详情弹窗(元数据 / 公式)。 */
  onShowCase?: (c: AlgCase) => void;
  /** 打乱图开关(「打乱图」关时整卡不出 CaseThumb)。默认 true。 */
  showThumb?: boolean;
  /**
   * 默认本地渲染，让同时切换的卡片一起出图，不等待各自的网络请求。
   */
  localThumb?: boolean;
  /** 打乱字体档位,同主屏(用户在侧栏「打乱字体」里选的那个)。 */
  font?: string;
}) {
  // case 名不摆出来:训练时它就是答案的一半,而且卡片本体是「图 + 打乱」,名字只是重复。
  // 要看是哪个 case 就点图(详情弹窗 / 详情页),名字进图的 aria-label / title。
  const name = c ? primaryCaseName(puzzle, set, c) : null;
  return (
    <div className="trainer-solve-card">
      {/* 打乱排在图下方 —— 与主屏 / 记忆模式同序。head / body 两段是给 .trainer-run
          的 subgrid 用的:三列共用同一套行,三张图的顶边自然齐平。 */}
      <div className="trainer-card-head">
        {header != null && (
          <div className="trainer-card-header is-solve">
            <span className="trainer-card-slot">{header}</span>
          </div>
        )}
      </div>
      <div className="trainer-card-body">
        {!scramble || !c ? (
          <div className="trainer-stats-empty">{tr({ zh: '暂无成绩', en: 'No solves yet'
          })}</div>
        ) : (
          <>
            {/* 开图时标记图标一左一右夹着图；关图时标记与下方公式共用一行。 */}
            {showThumb && bottomCase ? <DoubleZbllThumb top={c} bottom={bottomCase} scramble={scramble} onShowCase={onShowCase} /> : showThumb && (
              <div className="trainer-figure">
                {markSlot}
                <CaseThumbAction
                  name={name ?? ''}
                  onOpen={onShowCase && c ? () => onShowCase(c) : undefined}
                >
                  <CaseThumb
                    puzzle={puzzle}
                    set={set}
                    sticker={c.sticker}
                    alg={c.algs.flat()[0]?.alg ?? c.standard ?? ''}
                    // 图从「实际打乱」渲染(含 pre/post-AUF),而非 case 规范 setup —— 否则
                    // 图与卡片上的打乱公式朝向对不上(3x3/2x2 才有 AUF;其余打乱==规范 setup)。
                    setup={scramble ?? c.setup}
                    // 少量当前/上一题直接本地绘制，不依赖图片接口或预取。
                    size={140}
                    local={localThumb ?? true}
                  />
                </CaseThumbAction>
              </div>
            )}
            {/* 打乱与主屏那条同一份渲染(同字号 / 同字体档位):两边并排摆着,字号不一样
                只会让人以为它们是两种东西。 */}
            <div className="trainer-scramble-line">
              {!showThumb && markSlot}
              <ScrambleHeader scramble={scramble} font={font} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function StatsList({
  solves, cases, puzzle, set, observingIdx, onPick, onClear,
}: {
  solves: TrainerSolve[];
  cases: AlgCase[];
  puzzle: AlgPuzzle;
  set: string;
  observingIdx: number;
  onPick: (i: number) => void;
  onClear: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const { precision } = useSettings();
  const listId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const updateTop = () => {
      const top = `${Math.round(card.getBoundingClientRect().top + window.scrollY)}px`;
      if (card.style.getPropertyValue('--results-top') !== top) card.style.setProperty('--results-top', top);
    };
    updateTop();
    window.addEventListener('resize', updateTop);
    const topbar = card.closest('.trainer-root')?.querySelector('.trainer-topbar');
    const observer = new ResizeObserver(updateTop);
    if (topbar) observer.observe(topbar);
    return () => { window.removeEventListener('resize', updateTop); observer.disconnect(); };
  }, []);
  return (
    <div ref={cardRef} className="trainer-stats-card trainer-results-card">
      <div className="trainer-results-header">
        <MoreToggle type="button" className="trainer-results-toggle" expanded={!collapsed} aria-controls={listId}
          aria-label={collapsed ? tr({ zh: '展开成绩', en: 'Expand results' }) : tr({ zh: '收起成绩', en: 'Collapse results' })}
          onClick={() => setCollapsed(value => !value)}>

          <span>{tr({ zh: '成绩', en: 'Results' })}</span>
        </MoreToggle>
        {solves.length > 0 && (
          <button type="button" className="trainer-icon-btn trainer-stats-clear" onClick={onClear}
            title={tr({ zh: '清空', en: 'Clear' })} aria-label={tr({ zh: '清空', en: 'Clear' })}>
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <div id={listId} className="trainer-results-scroll" hidden={collapsed}>
        {solves.length === 0 && <div className="trainer-stats-empty">{tr({ zh: '暂无成绩', en: 'No solves yet' })}</div>}
        {solves.length > 0 && <div className="trainer-stats-list">
          {/* 最新一条在最前 —— 刚练完那条才是要看的,不该滚到列表末尾去找。
              `s.i` 是这条在会话里的原始序号(高亮 / 点击回看都按它),倒序只换呈现。 */}
          {solves.slice().reverse().map((s, shownIndex) => {
            const c = findCaseByKey(cases, s.caseKey);
            const bottom = s.bottomKey ? findCaseByKey(cases, s.bottomKey) : undefined;
            const name = [c ? primaryCaseName(puzzle, set, c) : s.caseName, bottom ? primaryCaseName(puzzle, set, bottom) : ''].filter(Boolean).join(' / ');
            const time = formatSolveTime(s, precision);
            return (
              <button
                key={s.i}
                type="button"
                className={`trainer-stat-item${observingIdx === s.i ? ' is-active' : ''}${s.penalty === 'DNF' ? ' is-dnf' : ''}`}
                onClick={() => onPick(s.i)}
                title={`${name} ${time}`}
                aria-label={`${name} ${time}`}
              >
                {c && bottom ? <DoubleZbllThumb top={c} bottom={bottom} scramble={s.scramble} size={40} compact /> : c && (
                  <CaseThumb
                    puzzle={puzzle}
                    set={set}
                    sticker={c.sticker}
                    alg={c.algs.flat()[0]?.alg ?? c.standard ?? ''}
                    setup={s.scramble || c.setup}
                    size={48}
                    // 新近 40 把立即本地绘制；更早的记录接近视口后才生成。
                    local
                    loading={shownIndex < 40 ? undefined : 'lazy'}
                  />
                )}
                <span className="trainer-stat-time">{time}</span>
              </button>
            );
          })}
        </div>}
      </div>
    </div>
  );
}

/**
 * 不计时模式的「历史」面板:列出打乱历史(hist.list),但排除主屏当前题 —— 它已经有中央
 * 大图,底栏再放一遍没有信息增量。点某条 = 跳回查看那条打乱(主屏 + 上/下卡片一起切过去)。
 *
 * 每条只出**打乱图**(按该条**实际打乱**渲染,含 AUF —— 与主屏那张同源,不是 case 规范
 * setup):回看时认的就是那张图,名字和公式摆出来既占地方,又在训练模式下等于直接给答案。
 * case 名进 aria-label / title(读屏与 hover 仍拿得到),要看细节点开详情弹窗。
 *
 * 一屏只摆最新 HIST_PAGE 条,其余翻页看:上限 50 条铺开是四五行图,把主屏挤下去了。
 * 页码跟着当前所在那条走(换新打乱 / 点回看都会自动翻到它在的那页),手动翻页时不打断。
 */
const HIST_PAGE = 10;

/**
 * 页码窗口:首页、末页、当前页±1,中间断开处填省略号 —— 不论几页都恒定 ≤7 格,
 * 页码自己不会变成第二片刷屏。7 页以内直接全列(填不满窗口,折叠反而更难点)。
 */
export function histPageWindow(cur: number, count: number): (number | '…')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  let lo = Math.max(1, cur - 1);
  let hi = Math.min(count - 2, cur + 1);
  // 贴边时把窗口往里撑,免得头尾几页只剩两三个格子
  if (cur <= 2) hi = 3;
  if (cur >= count - 3) lo = count - 4;
  const out: (number | '…')[] = [0];
  if (lo > 1) out.push('…');
  for (let p = lo; p <= hi; p++) out.push(p);
  if (hi < count - 2) out.push('…');
  out.push(count - 1);
  return out;
}

/** 最新在前并排除当前游标项；保留原始下标供 jumpToHist 使用。 */
export function previousHistoryEntries<T>(list: readonly T[], currentIdx: number): ReadonlyArray<readonly [T, number]> {
  return list
    .map((entry, index) => [entry, index] as const)
    .filter(([, index]) => index !== currentIdx)
    .reverse();
}

export function HistoryList({
  hist, cases, puzzle, set, onPick, onShowCase,
}: {
  hist: ScrambleHist<TrainerHistEntry>;
  cases: AlgCase[];
  puzzle: AlgPuzzle;
  set: string;
  /** 点第 i 条:跳到该历史条目。 */
  onPick: (i: number) => void;
  /**
   * 同一下点击顺带弹出该 case 的详情(元数据 / 全部公式),与 SolveCard 的图和名字一个待遇。
   * 没有 meta 的集不传 —— 那时点一下就只是回看。
   */
  onShowCase?: (c: AlgCase) => void;
}) {
  // set 名当页首已给(topbar「3×3 · ZBLL …」),卡片里再顶个 "ZBLL " 冗余 —— 剥掉只留组号。
  const setPrefix = new RegExp('^' + set.toUpperCase() + '\\s+', 'i');

  // 同 StatsList:最新在最前。当前题由中央大图展示,历史栏只留其余条目。
  // `i` 必须是原始下标(onPick 按它),所以过滤、倒序时一直带着下标。
  const ordered = useMemo(
    () => previousHistoryEntries(hist.list, hist.idx),
    [hist.list, hist.idx],
  );
  const pageCount = Math.max(1, Math.ceil(ordered.length / HIST_PAGE));
  const [page, setPage] = useState(0);
  // 当前题变化后回到最新历史；手动翻页时 idx 不变,不会被抢回首页。
  useEffect(() => { setPage(0); }, [hist.idx]);
  const cur = Math.min(page, pageCount - 1);
  const shown = ordered.slice(cur * HIST_PAGE, cur * HIST_PAGE + HIST_PAGE);

  // 当前题由主屏展示；还没有其他打乱时，底部历史区不占位。
  if (ordered.length === 0) return null;

  return (
    <div className="trainer-stats-card">
      <div className="trainer-hist-grid">
        {shown.map(([e, i]) => {
          const c = findCaseByKey(cases, e.key);
          const bottom = e.bottomKey ? findCaseByKey(cases, e.bottomKey) : undefined;
          const name = [c ? primaryCaseName(puzzle, set, c) : e.name, bottom ? primaryCaseName(puzzle, set, bottom) : ''].filter(Boolean).join(' / ').replace(setPrefix, '');
          const alg = c ? (c.algs.flat()[0]?.alg ?? c.standard ?? '') : '';
          return (
            // 真 <button>:iOS Safari 的 tap 只在原生可交互元素上可靠(与 solve 卡同一理由)
            <button
              key={i}
              type="button"
              className="trainer-hist-item"
              // 回看那条打乱 + 摊开这个 case:一次点击两件事,因为它们是同一个意图
              // (「这题我看看」)。没有 meta 的集(虚拟集等)照弹 —— 弹窗里还有图和全部公式。
              onClick={() => { onPick(i); if (c && !bottom) onShowCase?.(c); }}
              title={`${name} ${e.scramble}`}
              aria-label={name}
            >
              {c && bottom ? <DoubleZbllThumb top={c} bottom={bottom} scramble={e.scramble} size={40} compact /> : c ? (
                <CaseThumb
                  puzzle={puzzle}
                  set={set}
                  sticker={c.sticker}
                  alg={alg}
                  // 图从该条的实际打乱渲染(含 pre/post-AUF),否则与回看时主屏那张对不上
                  setup={e.scramble || c.setup}
                  size={56}
                  // 每页最多 10 张,在本地同步生成可让新历史项与按钮同帧出现,不等 SVG 网络请求。
                  local
                />
              ) : (
                // 这一条的 case 已不在当前选集里(切过 set / 合练成员变了):没有图可画,
                // 退回名字,总好过一个空按钮。
                <span className="trainer-hist-name">{name}</span>
              )}
            </button>
          );
        })}
      </div>
      {pageCount > 1 && (
        <div className="trainer-hist-pages">
          {histPageWindow(cur, pageCount).map((p, slot) => (p === '…' ? (
            <span key={`gap${slot}`} className="trainer-hist-gap" aria-hidden>…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`trainer-hist-page${p === cur ? ' is-active' : ''}`}
              onClick={() => setPage(p)}
              aria-current={p === cur ? 'page' : undefined}
              title={p === 0
                ? tr({ zh: `最新 ${HIST_PAGE} 条`, en: `Latest ${HIST_PAGE}` })
                : tr({ zh: `再往前第 ${p} 页`, en: `Page ${p + 1}` })}
            >
              {p + 1}
            </button>
          )))}
        </div>
      )}
    </div>
  );
}

// CSS-drawn tri-state checkbox (no <input>): a native checkbox can't live inside
// a <button>, and the whole row is the real tap target. iOS Safari only reliably
// fires tap→click on native interactive elements, so the rows below are buttons.
function TriCheckbox({ checked, indeterminate }: { checked: boolean; indeterminate: boolean }) {
  const cls = checked ? ' is-checked' : indeterminate ? ' is-indeterminate' : '';
  return <span className={`trainer-checkbox${cls}`} aria-hidden />;
}

/** run 页卡片标题行右侧的学习标记直选按钮(不熟),
 *  再点一次 = 取消该标记。数字键 1、2 仍是快捷键(绑定在 TrainerRunClient 的
 *  keydown 里,title 里带提示),但不再渲染可见的数字小标。data-no-timer:按压不触发计时。
 *
 *  不摆「已掌握」—— 换到下一题就自动算掌握(见 TrainerRunClient 的 markPassedAsMastered),
 *  摆出来等于要用户手点一遍默认值。键盘 2 仍然在,当作把「不熟」直接提成「已掌握」的快捷键。
 *  只出图标、跟卡片标题挤同一行:卡片本体是图 + 打乱,标记是顺手一点的事,不该占两行文字。
 *  文字进 title / aria-label,不靠视觉也读得到。 */
export function CaseMarkBar({ k, onlyActive = false }: { k: string; onlyActive?: boolean }) {
  const marks = useTrainerMarks(s => s.marks);
  const applyMarks = useTrainerMarks(s => s.applyMarks);
  const st = markStatus(marks, k);
  const active = st === 'learning';
  const label = MARK_STATUS_LABEL.learning();
  if (onlyActive && !active) return null;
  return (
    <span className="trainer-mark-bar" data-no-timer>
      <button
        type="button"
        className={`trainer-mark-btn is-learning${active ? ' is-active' : ''}`}
        aria-pressed={active}
        aria-label={label}
        title={`${label} (1)`}
        onClick={() => applyMarks([k], { s: active ? null : 'learning' })}
      >
        <Star size={22} fill="currentColor" aria-hidden />
      </button>
    </span>
  );
}

/** case 图上的学习标记角标:右上状态(✓ 已掌握 / ● 不熟)。 */
export function TrainerMarkBadge({ status, inline = false }: { status: CaseMarkStatus; inline?: boolean }) {
  return (
    <span className={`trainer-mark-badge is-${status}${inline ? ' is-inline' : ''}`} aria-hidden>
      {status === 'mastered' ? <Check size={11} strokeWidth={3.5} /> : null /* learning = 纯色圆点 */}
    </span>
  );
}

export function CaseMarkBadges({ marks, k }: { marks: CaseMarks; k: string }) {
  const st = markStatus(marks, k);
  return st ? <TrainerMarkBadge status={st} /> : null;
}

/** Keep visited panels mounted for closing transitions; unopened cases stay lazy. */
function CasePickerPanel({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return <MoreTogglePanel id={id} expanded={open}>{children}</MoreTogglePanel>;
}

function TopThumb({ g, puzzle, set, hasSubLevel }: {
  g: AlgTopGroup; puzzle: AlgPuzzle; set: string; hasSubLevel: boolean;
}) {
  const alg = g.sample.algs.flat()[0]?.alg ?? g.sample.standard ?? '';
  if (hasSubLevel && puzzle === '3x3') {
    return <VisualCube loading="lazy" setup={g.sample.setup} algorithm={alg} view="oll" size={44} hideGreySides local />;
  }
  return <CaseThumb loading="lazy" puzzle={puzzle} set={set} sticker={g.sample.sticker}
    alg={alg} setup={g.sample.setup} local size={44} />;
}

export function CaseTreePicker({
  puzzle, set, cases, selected, onChange, marks, brush, onPaint, showSetName = true,
}: {
  puzzle: AlgPuzzle;
  set: string;
  cases: AlgCase[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  isZh: boolean;
  /** Omit a repeated prefix when the host already labels this set. */
  showSetName?: boolean;
  /** per-case 学习标记(角标显示)。 */
  marks?: CaseMarks;
  /** 画笔模式:非空时,点 cell / 组头 = 涂标记而不是改选择(由 onPaint 落地)。 */
  brush?: TrainerMarkBrush | null;
  onPaint?: (keys: string[]) => void;
}) {
  const { tops, hasSubLevel } = useMemo(() => {
    return groupAlgCases(cases);
  }, [cases]);

  const pickerId = useId();
  const groupsRef = useRef<HTMLDivElement>(null);
  const [columnCount, setColumnCount] = useState(1);
  useEffect(() => {
    const element = groupsRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setColumnCount(width >= 1100 ? 4 : width >= 800 ? 3 : width >= 520 ? 2 : 1);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const columns = tops.some(top => !top.label) ? 1 : columnCount;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);
  const toggleTop = (label: string) => {
    setExpanded(prev => prev === label ? null : label);
    setExpandedSub(null);
  };
  const toggleSub = (key: string) => setExpandedSub(prev => prev === key ? null : key);

  const painting = !!brush && !!onPaint;

  const totalSelected = cases.filter(c => selected.has(caseKey(c))).length;
  const allSelected = cases.length > 0 && totalSelected === cases.length;
  const noneSelected = totalSelected === 0;
  const toggleAll = () => {
    if (painting) { onPaint!(cases.map(caseKey)); return; }
    const next = new Set(selected);
    if (allSelected) {
      for (const c of cases) next.delete(caseKey(c));
    } else {
      for (const c of cases) next.add(caseKey(c));
    }
    onChange(next);
  };

  const toggleBulk = (bulk: AlgCase[]) => {
    if (painting) { onPaint!(bulk.map(caseKey)); return; }
    const allOn = bulk.every(c => selected.has(caseKey(c)));
    const next = new Set(selected);
    if (allOn) {
      for (const c of bulk) next.delete(caseKey(c));
    } else {
      for (const c of bulk) next.add(caseKey(c));
    }
    onChange(next);
  };

  return (
    <div className={`trainer-set-block${painting ? ' is-painting' : ''}`}>
      <button type="button" className="trainer-set-header" onClick={toggleAll} aria-pressed={allSelected ? true : noneSelected ? false : 'mixed'}>
        <TriCheckbox checked={allSelected} indeterminate={!allSelected && !noneSelected} />
        <span>{tr({ zh: '全选', en: 'Select all'
        })}</span>
        <span style={{ color: 'var(--muted-foreground)' }}>
          ({totalSelected}/{cases.length})
        </span>
      </button>

      <div ref={groupsRef} className="trainer-top-groups" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns }, (_, column) => (
      <div className="trainer-picker-column" key={column}>
      {tops.filter((_, index) => index % columns === column).map(top => {
        const topIndex = tops.indexOf(top);
        const isExpanded = !top.label || expanded === top.label;
        const panelId = `${pickerId}-top-${topIndex}`;
        const topSelectedCount = top.allCases.filter(c => selected.has(caseKey(c))).length;
        const topAll = topSelectedCount === top.allCases.length && top.allCases.length > 0;
        const topNone = topSelectedCount === 0;
        return (
          <div className={`trainer-subgroup${!top.label ? ' is-ungrouped' : ''}${isExpanded ? ' is-expanded' : ''}`} key={top.label || '_root'}>
            {top.label && (
              <div className="trainer-subgroup-header" onClick={() => toggleTop(top.label)}>
                <button
                  type="button"
                  className="trainer-bulk-toggle"
                  aria-label={`${tr({ zh: '选择', en: 'Select' })} ${top.label}`}
                  aria-pressed={topAll ? true : topNone ? false : 'mixed'}
                  onClick={e => { e.stopPropagation(); toggleBulk(top.allCases); }}
                >
                  <TriCheckbox checked={topAll} indeterminate={!topAll && !topNone} />
                </button>
                <MoreToggle
                  type="button"
                  className="trainer-group-expand"
                  expanded={isExpanded}
                  aria-controls={panelId}
                  aria-label={`${tr({ zh: '展开或收起', en: 'Toggle' })} ${top.label}`}
                  onClick={(e) => { e.stopPropagation(); toggleTop(top.label); }}
                >
                  <TopThumb g={top} puzzle={puzzle} set={set} hasSubLevel={hasSubLevel} />
                  <span className="trainer-group-name">{showSetName && `${set.toUpperCase()} `}{set === 'zbll' ? displayZbllToken(top.label) : top.label}</span>
                  <span style={{ color: 'var(--muted-foreground)' }}>
                    ({topSelectedCount}/{top.allCases.length})
                  </span>

                </MoreToggle>
              </div>
            )}

            <CasePickerPanel open={isExpanded} id={panelId}>
              {hasSubLevel ? (
                <div className="trainer-sub-subgroup-row">
                  {Array.from(top.subs.entries()).map(([subLabel, subCases], subIndex) => {
                    const subKey = `${top.label}/${subLabel}`;
                    const subExpanded = !subLabel || expandedSub === subKey;
                    const subPanelId = `${panelId}-sub-${subIndex}`;
                    const subSelectedCount = subCases.filter(c => selected.has(caseKey(c))).length;
                    const subAll = subSelectedCount === subCases.length;
                    const subNone = subSelectedCount === 0;
                    const subSampleAlg = subCases[0]?.algs.flat()[0]?.alg ?? subCases[0]?.standard ?? '';
                    const pickerMask = puzzle === '3x3' ? LEVEL2_PICKER_MASK[set] : undefined;
                    return (
                      <div
                        className={`trainer-sub-subgroup${subExpanded ? ' is-expanded' : ''}`}
                        key={subLabel || '_sub_root'}
                      >
                        {subLabel && (
                          <div className="trainer-sub-subgroup-header" onClick={() => toggleSub(subKey)}>
                            <button
                              type="button"
                              className="trainer-bulk-toggle"
                              aria-label={`${tr({ zh: '选择', en: 'Select' })} ${subLabel}`}
                              aria-pressed={subAll ? true : subNone ? false : 'mixed'}
                              onClick={e => { e.stopPropagation(); toggleBulk(subCases); }}
                            >
                              <TriCheckbox checked={subAll} indeterminate={!subAll && !subNone} />
                            </button>
                            <MoreToggle
                              type="button"
                              className="trainer-group-expand"
                              expanded={subExpanded}
                              aria-controls={subPanelId}
                              aria-label={`${tr({ zh: '展开或收起', en: 'Toggle' })} ${subLabel}`}
                              onClick={(e) => { e.stopPropagation(); toggleSub(subKey); }}
                            >
                              <CaseThumb loading="lazy" puzzle={puzzle} set={set} sticker={subCases[0].sticker}
                                alg={subSampleAlg} setup={subCases[0].setup} size={36} mask={pickerMask} local />
                              <span className="trainer-group-name">{set === 'zbll' ? displayZbllToken(subLabel) : subLabel}</span>
                              <span style={{ color: 'var(--muted-foreground)' }}>
                                ({subSelectedCount}/{subCases.length})
                              </span>

                            </MoreToggle>
                          </div>
                        )}
                        <CasePickerPanel open={subExpanded} id={subPanelId}>
                          <div className="trainer-case-grid">
                            {subCases.map(c => <CaseCell key={caseKey(c)}
                              c={c} puzzle={puzzle} set={set} selected={selected} onChange={onChange}
                              marks={marks} painting={painting} onPaint={onPaint} />)}
                          </div>
                        </CasePickerPanel>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="trainer-case-grid">
                  {top.allCases.map(c => <CaseCell key={caseKey(c)}
                    c={c} puzzle={puzzle} set={set} selected={selected} onChange={onChange}
                    marks={marks} painting={painting} onPaint={onPaint} />)}
                </div>
              )}
            </CasePickerPanel>
          </div>
        );
      })}
      </div>
      ))}
      </div>
    </div>
  );
}

function CaseCell({
  c, puzzle, set, selected, onChange, marks, painting, onPaint,
}: {
  c: AlgCase;
  puzzle: AlgPuzzle;
  set: string;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  marks?: CaseMarks;
  painting?: boolean;
  onPaint?: (keys: string[]) => void;
}) {
  const k = caseKey(c);
  const isOn = selected.has(k);
  const toggle = () => {
    if (painting && onPaint) { onPaint([k]); return; }
    const next = new Set(selected);
    if (isOn) next.delete(k); else next.add(k);
    onChange(next);
  };
  return (
    <button type="button" className={`trainer-case-cell${isOn ? ' is-selected' : ''}`}
      aria-pressed={isOn} onClick={toggle}>
      <span className="trainer-case-cell-thumb">
        <CaseThumb loading="lazy"
          puzzle={puzzle}
          set={set}
          sticker={c.sticker}
          alg={c.algs.flat()[0]?.alg ?? c.standard ?? ''}
          setup={c.setup}
          local
          size={64}
        />
        {marks && <CaseMarkBadges marks={marks} k={k} />}
      </span>
      <span className="trainer-case-cell-name">{primaryCaseName(puzzle, set, c)}</span>
    </button>
  );
}
