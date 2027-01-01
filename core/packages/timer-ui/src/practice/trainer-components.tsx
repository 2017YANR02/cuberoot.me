'use client';

// Ported from packages/client-vite/src/pages/trainer/components.tsx
import MoreToggle from './MoreToggle';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Trash2, Check, Star } from 'lucide-react';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import Link from './PracticeHost';
import { CaseThumb } from './PracticeHost';
import { CaseTreePicker as SharedCaseTreePicker } from '@cuberoot/timer-ui/practice/CaseTreePicker';
import { DEFAULT_ALG_CUBE_ORIENTATION } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { visualCubeSchemeForOrientation } from '@cuberoot/puzzle-render-core/support/alg-orientation';
import { VisualCube } from './PracticeHost';
import { TrainerTimer, ScrambleHeader } from '@cuberoot/timer-ui/practice/TrainerStage';
import '@cuberoot/timer-ui/timer-workspace.css';
import { TimerState } from './trainer-store';
import type { TrainerSolve, TrainerPenalty, TrainerHistEntry } from './trainer-store';
import { useSettings } from './PracticeHost';
import { formatMs as formatTimerMs, effectiveMs, type ScrambleHist } from '@cuberoot/shared/timer';
import {
  useTrainerMarks, markStatus, MARK_STATUS_LABEL,
  type CaseMarks, type TrainerMarkBrush, type CaseMarkStatus,
} from './trainer-marks';
import { caseKey, findCaseByKey } from '@cuberoot/shared/practice/trainer-case-key';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { tr } from './messages';
import { pairName, targetOf } from './lsll/chain';

export function TrainerLoadError({ onRetry, timerHref }: { onRetry: () => void; timerHref?: string }) {
  return (
    <div className="trainer-root">
      <div className="load-retry">
        <span role="alert">{tr({ zh: '训练题库加载失败', en: 'Could not load training cases.' })}</span>
        {timerHref && <Link className="trainer-progress-link" href={timerHref} prefetch={false}>
          {tr({ zh: '仅用计时器练习', en: 'Practice with timer only' })}
        </Link>}
        <button className="btn-primary" type="button" onClick={onRetry}>{tr({ zh: '重试', en: 'Retry' })}</button>
      </div>
    </div>
  );
}

export function TrainerSummary({ solves }: { solves: TrainerSolve[] }) {
  const { precision } = useSettings();
  const times = solves.filter(s => s.penalty !== 'DNF').map(s => s.ms + (s.penalty === '+2' ? 2000 : 0));
  const best = times.reduce((a,b) => Math.min(a,b), Infinity);
  const mean = times.reduce((a,b) => a+b, 0) / times.length;
  const time = (ms: number) => Number.isFinite(ms) ? formatSolveTime({ ms }, precision) : '–';
  return <div className="trainer-summary">
    <span>{tr({zh:'计时次数', en:'Attempts'})}<strong>{solves.length}</strong></span>
    <span>{tr({zh:'平均用时', en:'Mean'})}<strong>{time(mean)}</strong></span>
    <span>{tr({zh:'最佳单次', en:'Best'})}<strong>{time(best)}</strong></span>
  </div>;
}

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
  const phase = state === TimerState.AWAITING_READY ? 'holding' :
    state === TimerState.READY ? 'ready' : state === TimerState.RUNNING ? 'running' :
    state === TimerState.STOPPING ? 'stopping' : 'idle';
  return <TrainerTimer state={phase} ms={ms} penalty={penalty} font={font} settings={useSettings()} />;
}

export { ScrambleHeader };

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
  const sourceSet = c?.srcSet ?? set;
  const name = c ? primaryCaseName(puzzle, sourceSet, c) : null;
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
                    set={sourceSet}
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
  onClear?: () => void;
}) {
  const { precision } = useSettings();
  const summary = solves.length > 0 && <TrainerSummary solves={solves} />;
  const results = (
    <>
      {solves.length === 0 && <div className="trainer-stats-empty">{tr({ zh: '暂无成绩', en: 'No solves yet' })}</div>}
      {solves.length > 0 && <div className="trainer-stats-list">
        {/* 最新一条在最前 —— 刚练完那条才是要看的,不该滚到列表末尾去找。
            `s.i` 是这条在会话里的原始序号(高亮 / 点击回看都按它),倒序只换呈现。 */}
        {solves.slice().reverse().map((s, shownIndex) => {
          const c = findCaseByKey(cases, s.caseKey);
          const bottom = s.bottomKey ? findCaseByKey(cases, s.bottomKey) : undefined;
          const name = set === 'lsll' ? pairName(s.chain?.target ?? targetOf(c)) ?? 'ZBLS → ZBLL'
            : [c ? primaryCaseName(puzzle, set, c) : s.caseName, bottom ? primaryCaseName(puzzle, set, bottom) : ''].filter(Boolean).join(' / ');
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
                  set={c.srcSet ?? set}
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
    </>
  );
  // The dialog owns its title, clear action and scrolling. Only the sidebar collapses.
  if (!onClear) return <>{summary}{results}</>;
  return (
    <ResultsSidebar onClear={onClear} hasSolves={solves.length > 0} summary={summary}>
      {results}
    </ResultsSidebar>
  );
}

function ResultsSidebar({ onClear, hasSolves, summary, children }: {
  onClear: () => void;
  hasSolves: boolean;
  summary: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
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
        {hasSolves && (
          <button type="button" className="trainer-icon-btn trainer-stats-clear" onClick={onClear}
            title={tr({ zh: '清空', en: 'Clear' })} aria-label={tr({ zh: '清空', en: 'Clear' })}>
            <Trash2 size={14} />
          </button>
        )}
      </div>
      {!collapsed && summary}
      <div id={listId} className="trainer-results-scroll" hidden={collapsed}>{children}</div>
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
                  set={c.srcSet ?? set}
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

/** run 页卡片标题行右侧的学习标记直选按钮(不熟),
 *  再点一次 = 取消该标记。数字键 1、2 仍是快捷键(绑定在 TrainerRunClient 的
 *  keydown 里,title 里带提示),但不再渲染可见的数字小标。data-no-timer:按压不触发计时。
 *
 *  不摆「已掌握」—— 换到下一题就自动算掌握(见 TrainerRunClient 的 markPassedAsMastered),
 *  摆出来等于要用户手点一遍默认值。键盘 2 仍然在,当作把「不熟」直接提成「已掌握」的快捷键。
 *  只出图标、跟卡片标题挤同一行:卡片本体是图 + 打乱,标记是顺手一点的事,不该占两行文字。
 *  文字进 title / aria-label,不靠视觉也读得到。 */
export function CaseMarkBar({ k, onlyActive = false, shortcut = true }: { k: string; onlyActive?: boolean; shortcut?: boolean }) {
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
        title={shortcut ? `${label} (1)` : label}
        onClick={() => applyMarks([k], { s: active ? null : 'learning' })}
      >
        <Star size={22} fill="currentColor" aria-hidden />
      </button>
    </span>
  );
}

/** case 图上的学习标记角标:右上状态(✓ 已掌握 / ● 不熟)。 */
export function TrainerMarkBadge({ status, inline = false }: { status: CaseMarkStatus | 'none'; inline?: boolean }) {
  return (
    <span className={`trainer-mark-badge is-${status}${inline ? ' is-inline' : ''}`} aria-hidden>
      {status === 'mastered' ? <Check size={11} strokeWidth={3.5} /> : null /* learning = 纯色圆点 */}
    </span>
  );
}

export function CaseMarkBadges({ marks, k }: { marks: CaseMarks; k: string }) {
  const st = markStatus(marks, k);
  return <>
    {st && <TrainerMarkBadge status={st} />}
    <span className="sr-only">{st ? MARK_STATUS_LABEL[st]() : tr({ zh: '未学', en: 'Unlearned' })}</span>
  </>;
}

function CaseSelectionLegend() {
  return (
    <div className="trainer-case-legend">
      {(['mastered', 'learning'] as const).map(status => (
        <span key={status}><TrainerMarkBadge status={status} inline />{MARK_STATUS_LABEL[status]()}</span>
      ))}
      <span><TrainerMarkBadge status="none" inline />{tr({ zh: '未学', en: 'Unlearned' })}</span>
      <span><span className="trainer-selection-swatch" aria-hidden />{tr({ zh: '已选', en: 'Selected' })}</span>
    </div>
  );
}

export function CaseTreePicker({ marks, brush, ...props }: Omit<React.ComponentProps<typeof SharedCaseTreePicker>, 'thumbnail' | 'badge' | 'legend' | 'painting'> & {
  marks?: CaseMarks;
  brush?: TrainerMarkBrush | null;
}) {
  return <SharedCaseTreePicker {...props}
    painting={!!brush && !!props.onPaint}
    legend={marks && <CaseSelectionLegend />}
    badge={marks ? key => <CaseMarkBadges marks={marks} k={key} /> : undefined}
    thumbnail={(item, size, options) => {
      const alg = item.algs.flat()[0]?.alg ?? item.standard ?? '';
      return options?.oll
        ? <VisualCube loading="lazy" setup={item.setup} algorithm={alg} view="oll" size={size} hideGreySides local />
        : <CaseThumb item={item} loading="lazy" puzzle={props.puzzle} set={props.set} sticker={item.sticker}
            alg={alg} setup={item.setup} size={size} mask={options?.mask} local />;
    }} />;
}
