'use client';

/**
 * 统一「求解」中心的标签导航(/scramble 各魔方求解 + 子工具入口)。
 *
 * 项目行 = 单个 PuzzlePicker 下拉(2026-07-12 由「WCA 图标行 + 更多下拉」两件套收成一个):
 * WCA 组 + 非 WCA 家族组同在一个弹层;项目=3×3 时再出一行子标签
 * (最优解 / 分布 / 阶段 / CFOP / DR)。
 *
 * 关键:5 个项目共用一个路由 /scramble/solver?event=<id>(按 event 分发求解器),但只有
 * 3×3(event=333,cubeopt 要 SharedArrayBuffer)是发 COOP/COEP 的文档;其余 event 是普通
 * 文档(rust-cross worker/跨域表在 COEP 下会被拦死,绝不能套)。Next 软导航不换响应头,
 * 所以**只有跨 333 边界**(进/出 event=333)才用原生 <a> 硬导航,非 333 之间一律 AppLink
 * 软导航(秒切、不刷新)。两者都带真实 href,中键/Ctrl 新开正常。
 *
 * active 状态完全由各页以 props 传入(本组件不读 useSearchParams,避免 Suspense/SSG
 * 退化、秒渲染)。
 *
 * `mode="dist"`(独立 /scramble/stats 页顶部)例外:该页自己已有一个更全的 PuzzlePicker
 * (WCA 全项目 + 非 WCA 家族,含无在线求解器的 4x4/5x5/魔表等),项目行在这里不重复渲染,
 * 只用于 3×3 时的子标签行判定(此时 puzzle 传参仍要给,子标签行才知道要不要出)。
 */

import PageHeading from '@/components/PageHeading';
import AppLink from '@/components/AppLink';
import { EVENT_ID, NATIVE_SOLVER_IDS, PUZZLE_BY_EVENT, type SolvePuzzle } from '@/lib/solver-routes';
import { useParams } from 'next/navigation';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { CSTIMER_SOLVABLE_IDS } from '@/lib/cstimer-scramble';
import { TWIZZLE_NONWCA_APPEND } from '@/lib/cubing-scramble';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName } from '@/lib/wca-events';
import { useT } from '@/hooks/useT';
import './solve_tabs.css';

export type { SolvePuzzle } from '@/lib/solver-routes';
export type SolveSub = 'optimal' | 'distribution' | 'stage' | 'cfop' | 'fmc';

interface SolveTabsProps {
  /** 当前项目;dist 模式落在 4 项目之外的事件时传 null(项目行不高亮) */
  puzzle: SolvePuzzle | null;
  mode: 'solve' | 'dist';
  /** 当前子标签(仅 puzzle==='3x3' && mode==='solve' 有效) */
  sub?: SolveSub;
  /** 当前 3×3 打乱（切换 3×3 子标签时透传，避免输入丢失） */
  scramble?: string;
}

export function withSolveTabScramble(href: string, scramble?: string): string {
  const clean = scramble?.trim().replace(/\s+/g, '_');
  if (!clean) return href;
  return `${href}${href.includes('?') ? '&' : '?'}scramble=${encodeURIComponent(clean)}`;
}

// 求解模式 5 个项目统一走一个路由 /scramble/solver?event=<id>,由该路由按 event 分发到
// 对应求解器(333→cubeopt/COEP、222/pyram/skewb→PuzzleOptimalSolver、sq1→SQ1),和分布
// /scramble/stats?event= 完全对称。event 是真正的选择器(决定渲染哪个求解器),无冗余路由名。
const SOLVE_BASE = '/scramble/solver';
// mode='solve'(求解/分析页,分布嵌在下方)的顶部项目行放出**全部 WCA 项目**:有求解器的 5 个
// 跳求解器,其余(4x4/5x5/6x6/7x7/魔表/五魔/各盲/最少步 等)无求解器,跳到该项目的分布页
// /scramble/stats?event=<id>(那里有其打乱长度/难度分布)。这样这一行就是页面唯一、覆盖全 WCA
// 项目的选择器。废止项(脚拧/八板/十二板/旧多盲)不放。
const ALL_WCA_SELECTOR_EVENTS = new Set(ALL_EVENT_IDS.filter((id) => !CANCELLED_EVENT_IDS.has(id)));
const STATS_BASE = '/scramble/stats';

const withEvent = (href: string, eventId: string) =>
  `${href}${href.includes('?') ? '&' : '?'}event=${eventId}`;
const solveHrefFor = (p: SolvePuzzle) => withEvent(SOLVE_BASE, EVENT_ID[p]);

// 3×3 子标签:最优解 / 分布同属 solver 的 COEP 文档;阶段/CFOP/DR 是另一个工具
// /scramble/analyzer(非 COEP),均属 333 带 event=333。
const SUB_ROUTE: Record<SolveSub, string> = {
  optimal: '/scramble/solver?event=333',
  distribution: '/scramble/solver?event=333&tool=distribution',
  stage: '/scramble/analyzer?tool=stage&event=333',
  cfop: '/scramble/analyzer?tool=cfop&event=333',
  fmc: '/scramble/analyzer?tool=fmc&event=333',
};

// COEP 边界 = 全站唯一发 COOP/COEP 的文档 = /scramble/solver?event=333(或裸 /scramble/solver
// = 默认 333)。其余 event 是普通文档。跨这条边界(进/出 333)必须硬导航换文档头。
const is333Href = (href: string) => {
  if (href !== SOLVE_BASE && !href.startsWith(`${SOLVE_BASE}?`)) return false;
  const q = href.split('?')[1];
  if (!q) return true; // 裸 /scramble/solver = 默认 333
  const ev = new URLSearchParams(q).get('event');
  return ev === null || ev === '333';
};

export default function SolveTabs({ puzzle, mode, sub, scramble }: SolveTabsProps) {
  const params = useParams();
  const lang = params?.lang;
  const prefix = lang === 'zh' ? '/zh' : '';
  const t = useT();

  // 当前是不是 COEP 的 3×3 solver 文档(最优解 / 分布之间可软切换)。
  const currentIsSolver = mode === 'solve'
    && puzzle === '3x3'
    && (sub === 'optimal' || sub === 'distribution');

  // 跨 solver 边界 → 硬导航(原生 a),否则软导航(AppLink)
  const tab = (key: string, href: string, active: boolean, content: React.ReactNode, extraClass = '') => {
    const cls = `solve-tab${active ? ' is-active' : ''}${extraClass ? ` ${extraClass}` : ''}`;
    const hard = currentIsSolver !== is333Href(href);
    if (hard) {
      return (
        <a key={key} href={`${prefix}${href}`} className={cls} aria-current={active ? 'page' : undefined}>
          {content}
        </a>
      );
    }
    return (
      <AppLink key={key} href={href} className={cls} aria-current={active ? 'page' : undefined}>
        {content}
      </AppLink>
    );
  };

  return (
    <>
      {mode === 'solve' && <PageHeading backHref="/scramble">{t('求解', 'Solve')}</PageHeading>}
    <nav className="solve-tabs" aria-label={t('求解中心导航', 'Solve center navigation')}>
      {/* 项目行:一个下拉装下全部项目 —— WCA 组(有求解器的跳求解器,其余跳分布页)+ 非 WCA
          家族组(ivy 等,数据驱动)。求解/分布合页后这是页面顶部唯一的项目选择器(分布区不再
          自带选择器,跟随这里的 ?event)。独立 /scramble/stats 页(mode='dist')不渲染 ——
          那页自己已有一个更全的 PuzzlePicker,这里再出一份是重复的第二行菜单。 */}
      {mode === 'solve' && (
        <div className="solve-tab-evrow">
          <PuzzlePicker
            isZh={lang === 'zh'}
            wcaEvents={ALL_WCA_SELECTOR_EVENTS}
            availableEvents={CSTIMER_SOLVABLE_IDS}
            additionalGroups={[{
              id: 'native-solvers', label: t('其他项目', 'Other puzzles'),
              items: NATIVE_SOLVER_IDS.map(id => ({
                id,
                label: eventDisplayName(id, lang === 'zh'),
                iconClass: TWIZZLE_NONWCA_APPEND.find(puzzle => puzzle.id === id)?.iconClass,
              })),
            }]}
            selectedEvent={puzzle ? EVENT_ID[puzzle] : undefined}
            linkFor={(id) => {
              const p = PUZZLE_BY_EVENT[id];
              const href = p ? solveHrefFor(p) : withEvent(STATS_BASE, id);
              return { href, hard: currentIsSolver !== is333Href(href) };
            }}
          />
        </div>
      )}

      {/* 子标签(仅 3×3):最优解 / 分布 / 阶段 / CFOP / DR */}
      {puzzle === '3x3' && (
        <div className="solve-tab-row solve-tab-subs">
          {tab('optimal', withSolveTabScramble(SUB_ROUTE.optimal, scramble), sub === 'optimal', t('最优解', 'Optimal'), 'solve-tab-sub')}
          {tab('distribution', withSolveTabScramble(SUB_ROUTE.distribution, scramble), sub === 'distribution', t('分布', 'Distribution'), 'solve-tab-sub')}
          {tab('stage', withSolveTabScramble(SUB_ROUTE.stage, scramble), sub === 'stage', t('阶段', 'Stage'), 'solve-tab-sub')}
          {tab('cfop', withSolveTabScramble(SUB_ROUTE.cfop, scramble), sub === 'cfop', 'CFOP', 'solve-tab-sub')}
          {tab('fmc', withSolveTabScramble(SUB_ROUTE.fmc, scramble), sub === 'fmc', 'DR', 'solve-tab-sub')}
        </div>
      )}
    </nav>
    </>
  );
}
