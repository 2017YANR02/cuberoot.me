'use client';

/**
 * StageSolver — Rust→WASM 逐阶段最优解浏览器(analyzer 主面板 + gen 行内展开共用)。
 *
 * 方法:Standard(cross/xc/xxc/xxxc/xxxxc)+ EO / Pair / Pseudo / Pseudo+Pair / F2LEO /
 * Pseudo F2LEO —— 全部小表 client 端现算「逐视角最优步数 + 具体可执行转动序列 + 多解」。
 *
 * 与旧 RustCrossSection 的关键差异:
 *   1. 7 个方法(新增 F2LEO / Pseudo F2LEO 的解法枚举,引擎 solve_moves 已支持)。
 *   2. 解法下拉菜单 + 单个共享 3D 播放器:选择解法 → 同一个播放器换 alg 播放
 *      (修「只有第一条能看动画」;避免 N 个 WebGL 上下文爆显存)。播放器就是 /recon
 *      详情页那一个(CuberReconPlayer → ReconPlayerBase,跑站内 `/sim` 引擎):
 *      同样的方位字母、右上角背面小窗、共享 <PlaybackBar>。
 *   3. 算完自动选最优视角 → 立刻出解 + 动画,无需先点格子。
 *   4. 池走站内共享单例(getRustCrossPool),gen 多行 / analyzer 复用,表只拉一次。
 *      表下载已按需分层:mt_* 全部 WASM 现场生成(零下载),纯十字只要 pt_cross(gz 50KB),
 *      XCross 及以上才补 pt_cross_C4E0(gz 20MB,见 ensureXCrossTables)。
 */

import { browserClipboardTransport } from './browser-clipboard';
import MoreToggle from './MoreToggle';
import BoolToggle from './BoolToggle';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Info, X, SlidersHorizontal, ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { CompactSelect } from './CompactSelect';
import { MethodStagePicker, StageSolverNativeMenuContext } from './TimerPuzzlePicker';
import { Spinner } from './Spinner';
import CuberReconPlayer from './CuberReconPlayer';
import type { ReconPlayerHandle } from './recon/ReconPlayerBase';
import { SubsetColorPicker, useSubsetSelection, COLOR_NAME, type ColorLetter } from './TimerColorSubsetPicker';
import { CUBE_FILL, CUBE_ON_FILL, CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { solverStageMask } from '@cuberoot/puzzle-render-core/engine/nxn/solverStageMask';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import CubeColorChip from './CubeColorChip';
import { useModalBackdrop } from './useModalDismiss';
import { TimerRoomDialog } from './TimerRoomDialog';
import { usePanelClamp } from './usePanelClamp';
import { createContext, useContext } from 'react';
import { createRustCrossPool, FR_NOT_HTR, HTR_NOT_DR, HTR2_NOT_HTR, type MovesTimed, type RustCrossPool, type SolItem, TABLE_BYTES, TABLE_SETS, XCROSS_TABLES } from './stage-solver/rust-cross-client';
import { onXCrossProgress, type XCrossProgress } from './stage-solver/rust-cross-tables';
import { getRustCrossPool, dropRustCrossPool, isRustCrossPoolReady, poolSizeForDevice } from './stage-solver/rust-cross-pool';
import { normalizeWcaScramble as normalizeScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { rankXCrossSolutions } from './stage-solver/xcross-ranking';
import {
  STAGE_SOLVER_FULL_CUBE_PREFERENCE as FULL_CUBE_PREFERENCE, STAGE_SOLVER_MASK_LABEL,
  STAGE_SOLVER_METHODS, STAGE_SOLVER_VARIANT_IDS as VARIANT_ID, VARIANT_STAGES, methodStageLabel,
  STAGE_SOLVER_DEFAULT_SLACK as SOL_SLACK, STAGE_SOLVER_DEFAULT_LIMIT,
  STAGE_SOLVER_SLACK_OPTIONS as SLACK_OPTIONS, STAGE_SOLVER_LIMIT_OPTIONS as LIMIT_OPTIONS,
  STAGE_SOLVER_NO_LIMIT_CAP as NO_LIMIT_CAP,
  STAGE_SOLVER_MOVE_FACES as MOVE_FACES, STAGE_SOLVER_MOVE_CELLS as CR_CELLS,
  STAGE_SOLVER_DEFAULT_FACES, STAGE_SOLVER_DEFAULT_CELLS as CR_DEFAULT,
  STAGE_SOLVER_SLOT_LABELS as SLOT_LABELS,
  bestStageSolverFace, stageSolverSplitLeadingRotations as splitLeadRot,
  stageSolverKind as kindOf, stageSolverNeed as needOf, stageSolverStageIndex,
  sortStageSolverCandidates, stageSolverMoveLength as moveLen,
  stageSolverRestrictionKind, stageSolverMoveBits, stageSolverMoveRestriction, stageSolverToggleMoveCell,
  stageSolverSlotCount as slotCount, stageSolverHasBase as hasBase,
  stageSolverSlotCombinations as kCombos, stageSolverComboArity as comboArity,
  bestStageSolverY, rotateSolutionY,
  formatStageSolverBytes as fmtBytes, STAGE_SOLVER_INFO_TITLE, stageSolverInfoModel, summarizeStageSolverTables,
  HALF_SLOT_AUTO, changeHalfSlot, halfSlotView, halfSlotGoal, halfSlotMenus, halfSlotChipColors, stageSlotColors, STAGE_SOLVER_NO_SOLUTION,
  type HalfSlotMenu, type HalfSlotSelection, type StageSolverMethod,
} from '@cuberoot/shared/timer/scramble-variants';
import './StageSolver.css';
import './timer-room.css';


const SOLUTION_ROW_MOVE_MS = 240;

function measureSolutionRows(row: HTMLElement, playerHeight: number) {
  const listTop = row.parentElement?.getBoundingClientRect().top ?? 0;
  const tops = new Map([[row, row.getBoundingClientRect().top - listTop]]);
  // Include rows that can move into view when the player's space changes sides.
  for (const direction of ['previousElementSibling', 'nextElementSibling'] as const) {
    for (let sibling = row[direction]; sibling instanceof HTMLElement; sibling = sibling[direction]) {
      const { top, bottom } = sibling.getBoundingClientRect();
      if (direction === 'previousElementSibling' ? bottom < -playerHeight : top > window.innerHeight + playerHeight) break;
      if (sibling.classList.contains('stsv-solution-row')) tops.set(sibling, top - listTop);
    }
  }
  return tops;
}

// 求解已用时。深阶段能跑到几分钟,纯秒数(「214s」)读起来要心算 → 过分钟改 m:ss。
function fmtElapsed(sec: number): string {
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

// 'htr' 是条件式阶段:输入须已处于该视角 DR 才有 DR→HTR 步数;非 DR 视角引擎返回
// HTR_NOT_DR 哨兵 → 格子显示 '-'(同 native analyzer CSV),且不参与最优(min)统计。
// 'htr2'(HTR phase-2,G3→solved)同理:输入须已处于该视角 HTR,否则引擎返回
// HTR2_NOT_HTR 哨兵 → 同样显示 '-' 且不参与 min。
// 'fr'(Floppy 还原,HTR→FR)同理:输入须已处于该视角 HTR,否则引擎返回 FR_NOT_HTR 哨兵。
export type Method = StageSolverMethod;
// 方法名走全站单一真源 lib/scramble-variants(VARIANT_LABEL),别再本地复制一份。
// 这里只定引擎支持的方法顺序(按 WASM kind 分组),标签 = variantLabel(key, isZh)。
// 块族(原 123/222/223)聚合为一个方法 'block',块形状落在阶段下拉。
export const METHOD_KEYS: Method[] = [...STAGE_SOLVER_METHODS];
// 阶段键序 + 显示名同样走 scramble-variants(VARIANT_STAGES / stageLabel),
// WASM 阶段索引 i ↔ VARIANT_STAGES[method][i],与 /scramble/stats 完全同名。
type Kind = ReturnType<typeof kindOf>;

// 6 视角:rot ""/z2/z'/z/x'/x → 底面 D/U/L/R/F/B(与 ROTS / solve*Stage 返回序一致)。
// 视角格直接填该底面十字色(取自 lib/cube-colors 全站单一来源),不再写字母。
const FACES: { face: CubeFace; rot: string }[] = [
  { face: 'D', rot: '' },
  { face: 'U', rot: 'z2' },
  { face: 'L', rot: "z'" },
  { face: 'R', rot: 'z' },
  { face: 'F', rot: "x'" },
  { face: 'B', rot: 'x' },
];
// 6 视角底面 → 色字母,供「底色」子集过滤(只显示选中底色对应的面):U=白 D=黄 F=绿 B=蓝 L=橙 R=红。
const FACE_LETTER: Record<CubeFace, ColorLetter> = {
  U: 'W', D: 'Y', F: 'G', B: 'B', L: 'O', R: 'R',
};

// 3 行,每行 6 列、列宽一致:面 / 宽 / (中层 M E S + 旋转 x y z 同行,严格按列对齐 —— M 在 u 下、
// x 在 r 下,xyz 落在与 rfb 同列)。
const CR_ROWS: { key: string; cells: number[] }[] = [
  { key: 'face', cells: [0, 1, 2, 3, 4, 5] },
  { key: 'wide', cells: [6, 7, 8, 9, 10, 11] },
  { key: 'sliceRot', cells: [12, 13, 14, 15, 16, 17] },
];
// Slot order follows the F/R/B/L side ring used by stageSlotColors.
const SLOT_SIDE_POS = [['B', 'L'], ['R', 'B'], ['F', 'R'], ['L', 'F']] as const;
// 无障碍/悬浮标题:槽位方位 + 两侧颜色名(如 "BL Blue Red" / "BL 蓝 红")。
const SolverLanguage = createContext<'en' | 'zh'>('en');

function slotTitle(viewIdx: number | null, slotIdx: number, language: 'en' | 'zh'): string {
  const label = SLOT_LABELS[slotIdx];
  const colors = viewIdx === null ? null : stageSlotColors(viewIdx, slotIdx);
  if (!colors) return label;
  return `${label} ${[...colors].map(c => COLOR_NAME[c as ColorLetter][language]).join(' ')}`;
}

// 4 槽里选中 3 槽(xxxc)时,补集恰是那 1 个「未解、留到最后」的槽。返回它;非 3 槽返回 null。
function complementSlot(slots: number[]): number | null {
  if (slots.length !== 3) return null;
  const set = new Set(slots);
  const rest = [0, 1, 2, 3].filter((i) => !set.has(i));
  return rest.length === 1 ? rest[0] : null;
}

// 单个槽位色标:两片侧贴纸颜色左右竖分(竖线分隔),对应 F2L 槽的两片侧面。
// 色块本身是共用的(components/CubeColorChip);这里只管「哪个槽是哪两片」和标题。
// 定不了颜色(无视角)时退回方位文字,不留空。struck = 划掉(表示这是留到最后的未解槽)。
function SlotChip({ viewIdx, slotIdx, struck = false }: { viewIdx: number | null; slotIdx: number; struck?: boolean }) {
  const colors = viewIdx === null ? null : stageSlotColors(viewIdx, slotIdx);
  const language = useContext(SolverLanguage);
  const base = slotTitle(viewIdx, slotIdx, language);
  const title = struck ? `${({ zh: '留到最后(未解)', en: 'Left last (unsolved)' })[language]}: ${base}` : base;
  if (!colors) return <span className={`stsv-slot-fallback${struck ? ' is-struck' : ''}`} title={title}>{SLOT_LABELS[slotIdx]}</span>;
  return (
    <CubeColorChip
      colors={colors}
      title={title}
      className={`stsv-slot-chip${struck ? ' is-struck' : ''}`}
    />
  );
}
// Walk the side-face ring from the first exposed edge so adjacent chips share a color.
function orderSlotChips(slots: number[]): number[] {
  if (slots.length < 2) return slots;
  const start = slots.find(slot =>
    !slots.some(other => SLOT_SIDE_POS[other][1] === SLOT_SIDE_POS[slot][0])
  ) ?? slots[0];
  const ordered = [start];
  while (ordered.length < slots.length) {
    const right = SLOT_SIDE_POS[ordered[ordered.length - 1]][1];
    const next = slots.find(slot => SLOT_SIDE_POS[slot][0] === right && !ordered.includes(slot));
    if (next === undefined) return [...ordered, ...slots.filter(slot => !ordered.includes(slot))];
    ordered.push(next);
  }
  return ordered;
}

// 一个槽位组合(1~3 个槽)的色标行:每槽一个 chip 顺排。
// complement:已解满 3 槽(xxxc)时,不画 3 个已解格,改画那 1 个未解槽并划掉(仅无自由对的方法用,
// pair/pseudo_pair 的补集是自由对而非未解槽,不适用)。
function SlotChips({ viewIdx, slots, complement = false }: { viewIdx: number | null; slots: number[]; complement?: boolean }) {
  const comp = complement ? complementSlot(slots) : null;
  return (
    <span className="stsv-slot-chips">
      {comp != null
        ? <SlotChip viewIdx={viewIdx} slotIdx={comp} struck />
        : (viewIdx == null ? slots : orderSlotChips(slots)).map((s, i) => <SlotChip key={`${s}-${i}`} viewIdx={viewIdx} slotIdx={s} />)}
    </span>
  );
}

// 槽位/基态选择器:原生 <select> 无法在 <option> 里画色块 → 自绘下拉,选项用 SlotChips 展示。
// 结构/交互对齐 SubsetColorPicker(usePanelClamp 钳视口 + 点外/Esc 关);value=''=自动(最优)。
interface SlotSelectOption { value: string; slots: number[] }
function SlotChipSelect({
  label, value, autoLabel, options, viewIdx, onChange, complement = false,
}: {
  label: string;
  value: string;
  autoLabel: string;
  options: SlotSelectOption[];
  viewIdx: number | null;
  onChange: (v: string) => void;
  complement?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  usePanelClamp(open, panelRef);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const cur = options.find((o) => o.value === value);
  const pick = (v: string) => { onChange(v); setOpen(false); btnRef.current?.focus(); };

  return (
    <div ref={rootRef} className="stsv-slotsel">
      <button
        ref={btnRef}
        type="button"
        className={`stsv-slotsel-btn${open ? ' is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        {cur ? <SlotChips viewIdx={viewIdx} slots={cur.slots} complement={complement} /> : <span className="stsv-slotsel-auto">{autoLabel}</span>}
        <ChevronDown size={13} className="stsv-slotsel-caret" />
      </button>
      {open && (
        <div ref={panelRef} className="stsv-slotsel-panel" role="listbox" aria-label={label}>
          <button
            type="button"
            role="option"
            aria-selected={value === ''}
            className={`stsv-slotsel-opt${value === '' ? ' is-active' : ''}`}
            onClick={() => pick('')}
          >
            <span className="stsv-slotsel-auto">{autoLabel}</span>
          </button>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              className={`stsv-slotsel-opt${o.value === value ? ' is-active' : ''}`}
              onClick={() => pick(o.value)}
            >
              <SlotChips viewIdx={viewIdx} slots={o.slots} complement={complement} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Separate the terminal y pre-rotation from the fixed view rotations. */
function splitYPreRotation(lead: string) {
  const match = lead.match(/(?:^| )(y[2']?)$/);
  return { viewRotation: match ? lead.slice(0, match.index) : lead, yRotation: match?.[1] };
}

function HalfSlotPicker({ menu, onChange }: { menu: HalfSlotMenu; onChange(value: string): void }) {
  const nativeMenu = useContext(StageSolverNativeMenuContext);
  const items = menu.options.map(o => ({
    value: o.value, ariaLabel: o.ariaLabel ?? o.label,
    label: <span className="stsv-slot-chips">{o.chips?.map(colors =>
      <CubeColorChip colors={colors} key={colors} title="" />)}{menu.key === 'piece' && o.chips ? null : o.label}</span>,
    gridPosition: o.row && o.column ? { row: o.row, column: o.column } : undefined,
  }));
  const current = items.find(o => o.value === menu.value) ?? items[0];
  return <div className="stsv-control" data-no-swipe><span>{menu.label}</span>
    {nativeMenu ? <button className="stsv-slotsel-btn timer-native-menu-trigger" type="button"
      aria-label={menu.label + ' · ' + current.ariaLabel} aria-haspopup="menu" onClick={async e => {
        const id = await nativeMenu(e.currentTarget, { selected: 'option-' + menu.value,
          groups: [{ label: menu.label, items: menu.options.map(o => ({ id: 'option-' + o.value, label: o.label, accessibilityLabel: o.ariaLabel, colors: halfSlotChipColors(o)?.flat() })) }] });
        if (id !== undefined) onChange(id.slice(7));
      }}>{current.label}<ChevronDown size={13} /></button> :
      <CompactSelect ariaLabel={menu.label} valueText={current.ariaLabel} keyboardListNavigation value={menu.value} label={current.label}
        items={items} onChange={onChange} dataNoTimer triggerClassName="stsv-slotsel-btn" unstyledTrigger
        popupClassName={menu.key === 'piece' ? 'stsv-half-slot-menu stsv-half-piece-menu' : 'stsv-half-slot-menu'} />}
  </div>;
}

// 受限 xcross「限制过宽未在节点预算内判定」哨兵(worker 把 Rust -2 映射成此值):该视角多半可解,但
// 含较多 wide/slice/rotation 搬中心 move → no-center 启发式偏松、分支爆炸撞预算,价值低 → 显 '⋯' +
// 提示缩小,而非卡死或误标无解。纯面 / 面+少量 slice 等常用限制恒在预算内秒出精确解。
const XCR_TOO_BROAD = 0xfffffffe;
const isTooBroad = (v: number | null | undefined): boolean => v === XCR_TOO_BROAD;
// 条件式阶段(htr / htr2 / fr)在非 DR / 非 HTR 视角返回哨兵(三者同值 0xffffffff):
// 该格显示 '-',且不参与 best / min 统计。受限 xcross「太宽」哨兵同样不入 min(显 '⋯')。
const isSentinel = (v: number | null | undefined): boolean => v === HTR_NOT_DR || v === HTR2_NOT_HTR || v === FR_NOT_HTR || v === XCR_TOO_BROAD;

interface Props {
  onBlockingChange?(blocked: boolean): void;
  onDismissChange?(dismiss: (() => boolean) | null): void;
  scramble: string;
  lang: 'zh' | 'en';
  initialMethod?: Method;
  initialStage?: number;
  /** 深链初始视角(0..5 = FACES 索引 D/U/L/R/F/B);首次就绪时锁定该视角并出解,覆盖默认自动选最优。 */
  initialFace?: number;
  initialSubsetKey?: string;
  initialBottom?: string;
  /** 选中方法/阶段变化时回调(analyzer 用它把 method/stage 同步进 URL,可分享/可深链)。 */
  onSelectionChange?: (method: Method, stage: number) => void;
  /** 深链初始槽位组合(逗号分隔索引,如 "2" / "0,1");''/缺省 = 自动挑最优。 */
  initialSlot?: string;
  /** 槽位选择变化时回调(analyzer 用它把 slot 同步进 URL,可分享/可深链)。 */
  onSlotChange?: (slot: string) => void;
  /** 深链初始基态(自由对单槽索引 "0".."3";''/缺省 = 自动);仅 pair/pseudo_pair 有意义。 */
  initialBase?: string;
  /** 基态选择变化时回调(analyzer 用它把 base 同步进 URL,可分享/可深链)。 */
  onBaseChange?: (base: string) => void;
  /** gen 行内:更紧凑的间距 + 略小播放器。 */
  compact?: boolean;
  /** Keep all solution rows visible with the player directly after the selected row. */
  inlineSolutions?: boolean;
  /** Place the player beside the inline list when the timer is in the upper fold pane. */
  playerBesideList?: boolean;
  /** Timer stage practice: reveal solution moves only on request. */
  allowProgressiveReveal?: boolean;
  /** Opt-in experimental ranking; ordinary callers retain length order. */
  practicalSolutions?: boolean;
  settingsSlot?: HTMLElement | null; navigationSlot?: HTMLElement | null;
  scrambleEditAction?: ReactNode;
  onPrevScramble?: () => void;
  onNextScramble?: () => void;
}

export default function StageSolver({ scramble, lang, initialMethod = 'std', initialStage = 0, initialBottom, initialSubsetKey, initialFace = FACES.findIndex(({ face }) => FACE_LETTER[face] === initialBottom), onSelectionChange, initialSlot = '', onSlotChange, initialBase = '', onBaseChange, compact = false, inlineSolutions = false, playerBesideList = false, allowProgressiveReveal = false, practicalSolutions = false, settingsSlot, navigationSlot, scrambleEditAction, onPrevScramble, onNextScramble, onDismissChange, onBlockingChange }: Props) {
  const playerInList = inlineSolutions && !playerBesideList;
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const [revealEnabled, setRevealEnabled] = useState(false);
  const [revealPreferenceReady, setRevealPreferenceReady] = useState(false);
  const [showFullCube, setShowFullCube] = useState(false);
  useEffect(() => {
    try {
      setRevealEnabled(localStorage.getItem('timer.solverHints.progressiveReveal') === '1');
      if (inlineSolutions) setShowFullCube(localStorage.getItem(FULL_CUBE_PREFERENCE) === '1');
    }
    catch { /* Storage is optional. */ }
    setRevealPreferenceReady(true);
  }, [inlineSolutions]);
  const progressiveReveal = allowProgressiveReveal && revealEnabled;
  const changeRevealEnabled = (enabled: boolean) => {
    setRevealEnabled(enabled);
    try { localStorage.setItem('timer.solverHints.progressiveReveal', enabled ? '1' : '0'); }
    catch { /* Keep the preference for this mounted panel. */ }
  };
  const changeShowFullCube = (enabled: boolean) => {
    setShowFullCube(enabled);
    try { localStorage.setItem(FULL_CUBE_PREFERENCE, enabled ? '1' : '0'); }
    catch { /* Keep the preference for this mounted panel. */ }
  };

  // 视角格 / 解法头的目标描述(块类方法按 method+stage 给语义,其余 = 该面十字)。
  const faceDesc = (face: string) =>
    method === 'half_xcross' ? t(`${face} 底 ${methodStageLabel('half_xcross', VARIANT_STAGES.half_xcross[stage], true)}`, `${face}-bottom ${methodStageLabel('half_xcross', VARIANT_STAGES.half_xcross[stage], false)}`) : method === 'block' ? (stage === 0
      ? t(`${face} 底 1x2x2 方块`, `${face}-bottom 1x2x2 square`)
      : stage === 1
        ? t(`${face} 底 1x2x3 块`, `${face}-bottom 1x2x3 block`)
        : stage === 2
          ? t(`${face} 底 2x2x2 块`, `${face}-bottom 2x2x2 block`)
          : stage === 3
            ? t(`${face} 底 2x2x3 块`, `${face}-bottom 2x2x3 block`)
            : t(`${face} 底双 1x2x3 块(F2B)`, `${face}-bottom first 2 blocks (F2B)`))
      : method === 'eoline' ? (stage === 0
        ? t(`${face} 底 EO(整棱定向)`, `${face}-bottom EO (all edges oriented)`)
        : t(`${face} 底 EOLine`, `${face}-bottom EOLine`))
      : method === 'daisy' ? t(`${face} 色小花`, `${face}-colour Daisy`)
        : method === 'first_layer' ? (stage === 0
          ? t(`${face} 底面`, `${face}-bottom First Face`)
          : t(`${face} 底层`, `${face}-bottom First Layer`))
        : method === 'dr' ? t(`${face} 轴 DR`, `${face}-axis DR`)
        : method === 'htr' ? t(`${face} 轴 HTR(需已处于该轴 DR)`, `${face}-axis HTR (requires DR on this axis)`)
          : method === 'htr2' ? t(`${face} 轴 HTR 收尾(需已处于该轴 HTR)`, `${face}-axis HTR-finish (requires HTR on this axis)`)
            : method === 'fr' ? t(`${face} 轴 Floppy 还原(需已处于该轴 HTR)`, `${face}-axis Floppy Reduction (requires HTR on this axis)`)
              : t(`${face} 面十字`, `${face}-face cross`);

  const initialNeed = needOf(initialMethod);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(() => (
    isRustCrossPoolReady(initialNeed) ? 'ready' : 'loading'
  ));
  const [errMsg, setErrMsg] = useState('');
  const [method, setMethod] = useState<Method>(initialMethod);
  const [stage, setStage] = useState(initialStage);
  const [limit, setLimit] = useState<number>(STAGE_SOLVER_DEFAULT_LIMIT); // 展示条数(最短优先)
  const [slack, setSlack] = useState<number>(SOL_SLACK); // 搜索深度 = 最优 + slack(用户可调,默认 +2)
  const [counts, setCounts] = useState<(number | null)[]>([null, null, null, null, null, null]);
  const [computing, setComputing] = useState(false);
  const [selFace, setSelFace] = useState<number | null>(null);
  const [moves, setMoves] = useState<MovesTimed | null>(null);
  const [movesLoading, setMovesLoading] = useState(false);
  const [revealed, setRevealed] = useState<{ source: MovesTimed | null; context: string; counts: Record<number, number> } | null>(null);
  const [selSol, setSelSol] = useState(0); // 选中解法行(驱动共享播放器)
  const [selSlot, setSelSlot] = useState(initialSlot); // 用户指定固定已解槽组合(逗号分隔索引,''=自动)
  const selSlotRef = useRef(selSlot);
  selSlotRef.current = selSlot;
  const [selBase, setSelBase] = useState(initialBase); // 用户指定基态/自由对(单槽索引 "0".."3",''=自动)
  const selBaseRef = useRef(selBase);
  selBaseRef.current = selBase;
  const [rowRot, setRowRot] = useState<Record<number, number>>({}); // 每行 y 预转体次数 0..3
  const [totalMs, setTotalMs] = useState<number | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoBackdrop = useModalBackdrop(() => setInfoOpen(false)); // 求解器信息弹窗

  // 「底色」子集(六色/四色/双色/单色)——只显示选中底色对应的视角格(色中性 cross 选择)。
  // 纯显示/选择层:6 面照常全算,过滤只影响展示与「自动选最优」的候选集。
  const subsetSel = useSubsetSelection('dual', initialSubsetKey);
  const visibleColors = useMemo(() => new Set(subsetSel.selectedColors), [subsetSel.selectedColors]);
  const faceVisible = useCallback((i: number) => visibleColors.has(FACE_LETTER[FACES[i].face]), [visibleColors]);

  // 步法限制:6 个 move 面是否允许(U D L R F B 顺序);默认全允许。仅 std 纯十字阶段生效。
  const [allowedFaces, setAllowedFaces] = useState<boolean[]>(() => STAGE_SOLVER_DEFAULT_FACES.slice());
  const restrictionKind = stageSolverRestrictionKind(method);
  const singleFace = restrictionKind === 'single-face';
  const maskSupported = restrictionKind !== 'none';
  const isGridStage = restrictionKind === 'grid';
  const moveMask = useMemo(() => stageSolverMoveBits(allowedFaces).lo, [allowedFaces]);
  const [crCells, setCrCells] = useState<boolean[]>(() => CR_DEFAULT.slice());
  // 步法限制默认收起(省空间),用户按需展开。受限时头部给个「已限制」提示,收起也可见。
  const [mrOpen, setMrOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => {
    onDismissChange?.(() => {
      if (infoOpen) { setInfoOpen(false); return true; }
      if (settingsOpen) { setSettingsOpen(false); return true; }
      return false;
    });
    return () => onDismissChange?.(null);
  }, [infoOpen, settingsOpen, onDismissChange]);
  useEffect(() => {
    onBlockingChange?.(infoOpen || settingsOpen);
    return () => onBlockingChange?.(false);
  }, [infoOpen, settingsOpen, onBlockingChange]);
  const settingsId = useId();
  const solutionControlsRef = useRef<HTMLDivElement>(null);
  const crMask = useMemo(() => stageSolverMoveBits(crCells), [crCells]);
  const moveRestriction = useMemo(() => stageSolverMoveRestriction(method, isGridStage ? crCells : allowedFaces),
    [method, isGridStage, crCells, allowedFaces]);
  const crMaxRot = moveRestriction.restriction?.maxRot ?? 0;
  const crRestricted = isGridStage && moveRestriction.restricted;
  const crMaskRef = useRef(crMask);
  crMaskRef.current = crMask;
  const crMaxRotRef = useRef(crMaxRot);
  crMaxRotRef.current = crMaxRot;
  const useCrRef = useRef(!!moveRestriction.restriction);
  useCrRef.current = !!moveRestriction.restriction;
  const restricted = moveRestriction.restricted;
  const restrictedRef = useRef(restricted);
  restrictedRef.current = restricted;
  const activeMaskRef = useRef(moveRestriction.mask);
  activeMaskRef.current = moveRestriction.mask;

  // xcross 受限专用池(零表,worker 构造现场建 54-move transition;PDB 用到才按受限集建)。
  // 纯十字(k=0)、xcross/xxcross/…(k=stage)统一走这一个池;旧 cross-only 池已退役(宽动表有 bug)。
  const xcrPoolRef = useRef<RustCrossPool | null>(null);
  const getXcrPool = useCallback(() => {
    if (!xcrPoolRef.current) xcrPoolRef.current = createRustCrossPool(Math.min(3, poolSizeForDevice()), 'xcross_restrict');
    return xcrPoolRef.current;
  }, []);
  useEffect(() => () => {
    xcrPoolRef.current?.terminate(); xcrPoolRef.current = null;
  }, []);

  const poolRef = useRef<RustCrossPool | null>(null);
  // 共享 3D 播放器句柄(CuberReconPlayer 回填),供解法行 ▷ 跳到开头并播放。
  const playerRef = useRef<ReconPlayerHandle | null>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const previousPlayerRow = useRef<number | null>(null);
  const pendingInlineSelection = useRef<{ index: number; tops: Map<HTMLElement, number> | null } | null>(null);
  const normScramble = useMemo(() => normalizeScramble(scramble) ?? scramble, [scramble]);
  const halfContext = JSON.stringify([method, stage, normScramble]);
  const [halfChoice, setHalfChoice] = useState<{ context: string; face: number; selection: HalfSlotSelection } | null>(null);
  const half = method === 'half_xcross' && halfChoice?.context === halfContext ? halfChoice.selection : HALF_SLOT_AUTO;
  const scrambleRef = useRef(normScramble);
  scrambleRef.current = normScramble;
  const computeReq = useRef(0);
  const movesReq = useRef(0);
  const wantAuto = useRef(false); // 算完是否自动选最优视角
  // computing 的同步镜像。换阶段/方法那一帧里 compute() 已经同步把 selFace/counts 排队清空、
  // 把 wantAuto 立起来,但这些 setState 要下一次提交才生效;而「自动选最优」的 effect 在**同一次**
  // 提交里就会重跑(fetchMoves 身份随 method/stage 变),读到的还是上一阶段的 selFace ——
  // 它据此认定「用户已选好视角」并把 wantAuto 撤掉,这一轮算完便再没人去选:换个阶段就只剩
  // 六个数字,解法列表和动画都不出来(issue #53)。ref 让「正在算」与 compute() 同步生效。
  const computingRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;
  const previousScramble = useRef(normScramble);

  // 选中 method/stage 变化时上报(经 ref 取最新回调,只在 method/stage 真变时触发,不被回调身份变化牵连)。
  const onSelRef = useRef(onSelectionChange);
  onSelRef.current = onSelectionChange;
  useEffect(() => { onSelRef.current?.(method, stage); }, [method, stage]);

  const stages = VARIANT_STAGES[method];
  const need = needOf(method);
  // 设备并行度只在客户端可知;Node 21+ SSR 也有全局 navigator(hardwareConcurrency=构建机核数)
  // 会渲染出 4,移动端客户端是 2 → hydration mismatch。挂载后再取,水合期两端都渲染占位值。
  const [poolSize, setPoolSize] = useState<number | null>(null);
  // First Layer 会在 worker 内现场建约百 MB 的启发式表；多 worker 复制会让移动端迅速顶内存。
  useEffect(() => { setPoolSize(method === 'first_layer' ? 1 : poolSizeForDevice()); }, [method]);
  // std 池的第二段加载:纯十字只要 pt_cross(50KB),切到 XCross/F2L 阶段才补
  // pt_cross_C4E0(20MB)。为 true 时复用同一套 loading UI,只是表清单换成那张大表。
  const [xLoading, setXLoading] = useState(false);
  // std 池的大表是否已在 worker 里(第二段补过 / 建池时就带着)。求解器信息里要如实报出常驻的表,
  // 光看 TABLE_SETS.cross 只会看到 pt_cross 一张 136 KB —— 而 XCross 及以上真正吃的是那张
  // 52 MB 的 pt_cross_C4E0(issue #53)。
  const [xReady, setXReady] = useState(false);
  const tableRows = useCallback((names: readonly string[]) => (
    summarizeStageSolverTables(names.map(name => ({ name, bytes: TABLE_BYTES[name] ?? 0 })))
  ), []);
  // 正在下载的表(按内存降序)+ 合计,用于 loading 提示 —— 只列这一段在拉的。
  const tableInfo = useMemo(
    () => tableRows(xLoading ? XCROSS_TABLES : TABLE_SETS[need]),
    [need, xLoading, tableRows],
  );
  // 已常驻 worker 的表,用于「求解器信息」弹窗 —— std 池补过大表后要把它算进去。
  const residentInfo = useMemo(
    () => tableRows([...TABLE_SETS[need], ...(need === 'cross' && xReady ? XCROSS_TABLES : [])]),
    [need, xReady, tableRows],
  );
  const solverInfo = infoOpen ? stageSolverInfoModel({ workers: poolSize, totalMs, enumerationMs: moves?.ms, tables: residentInfo }, lang) : null;
  // 缓存、下载与生成共用一份准备进度；字节进度只表示下载路径。
  const [xProg, setXProg] = useState<XCrossProgress | null>(null);
  const xLoadReq = useRef(0);
  /** std 且 stage≥1(XCross 及以上)时确保大表就位;其余情形零成本。 */
  const ensureXCrossTables = useCallback(async (pool: RustCrossPool, kind: Kind, st: number) => {
    if (kind !== 'std' || st < 1) return;
    if (pool.hasXCross()) { setXReady(true); return; }
    const req = ++xLoadReq.current;
    setXLoading(true);
    try {
      await pool.ensureXCross();
      if (req === xLoadReq.current && poolRef.current === pool) setXReady(true);
    } finally {
      if (req === xLoadReq.current) setXLoading(false);
    }
  }, []);

  // 共享池:need(cross/variant/f2leo)变化时取/建对应池,等首个 worker 就绪。
  // poolSize 挂载后才可知(null=未挂载),到位前不建池(只 null→值 一次,不会重建)。
  // 加载不设硬超时(慢网下 60s 假报错比慢更糟):真实失败由 pool.ready reject 进 error,
  // 拖太久由 elapsed 计时驱动准备中与重试提示，重试 = 弃池重建。
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    if (poolSize == null) return;
    let cancelled = false;
    setErrMsg('');
    ++xLoadReq.current;
    setXLoading(false);
    const pool = getRustCrossPool(need, poolSize);
    poolRef.current = pool;
    // 换池(或重建)后大表状态跟着这个池走:std 池可能是先前用过、已带大表的那一个。
    setXReady(need === 'cross' && pool.hasXCross());
    if (pool.isReady()) {
      // 智能魔方完成一把后面板会收起再自动打开;共享池已 ready 时不要把热挂载
      // 误报成「首次加载」,否则用户会看到每把都在重载求解器。
      setStatus('ready');
    } else {
      setStatus('loading');
      pool.ready
        .then(() => { if (!cancelled) setStatus('ready'); })
        .catch((e) => { if (!cancelled) { setStatus('error'); setErrMsg(e?.message || String(e)); } });
    }
    return () => { cancelled = true; };
  }, [need, poolSize, retryTick]);
  const retryLoad = useCallback(() => {
    dropRustCrossPool();
    setRetryTick((n) => n + 1);
  }, []);

  // Acquire only when requested; pure cross no longer prefetches a 20 MB table.
  useEffect(() => {
    if (!xLoading && !(status === 'loading' && need === 'variant')) {
      setXProg(null);
      return;
    }
    return onXCrossProgress(setXProg);
  }, [status, need, xLoading]);
  // 求解经过秒数。深阶段(eo xxxxcross 实测几十秒到几分钟)光给转圈看不出还活着不活着,
  // 用户只能猜是不是卡死了(issue #60)。计时 + 下面的「已定视角数」就是进度。
  const [solveSec, setSolveSec] = useState(0);
  const solving = computing || movesLoading;
  useEffect(() => {
    if (!solving) return;
    setSolveSec(0);
    const id = setInterval(() => setSolveSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [solving]);
  // 已定下的视角数(引擎逐格回报,见 computeAll 的 onFace)。批算 6 视角时才有意义。
  const doneFaces = useMemo(() => counts.filter((v) => v != null).length, [counts]);

  // loading 经过秒数(给用户进度感;≥15s 提示仍在准备并出重试按钮)。
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (status !== 'loading' && !xLoading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status, xLoading, need, retryTick]);

  // 方法切换后把 stage 收进合法范围。
  useEffect(() => {
    if (stage >= stages.length) setStage(stages.length - 1);
  }, [stages.length, stage]);

  // 算 6 视角步数;返回结果数组供自动选最优。std 逐 face 并行,变体/f2leo 一次返 6 值。
  const computeAll = useCallback(async (): Promise<(number | null)[]> => {
    const pool = poolRef.current;
    const result: (number | null)[] = [null, null, null, null, null, null];
    if (!pool) return result;
    const my = ++computeReq.current;
    const scr = scrambleRef.current.trim();
    if (!scr) { computingRef.current = false; return result; }
    computingRef.current = true;
    setComputing(true);
    setTotalMs(null);
    const wall = performance.now();
    const kind = kindOf(method, stages[stage] ?? '');
    const engineStage = stageSolverStageIndex(method, stage);
    try {
      if (kind === 'std' && useCrRef.current) {
        // cross/xcross/xxcross/xxxcross/F2L 18 格受限(含宽/中层/转体)→ 统一走 XCrossRestrictSolver
        // (54-move + 中心追踪 + 多对 PDB);k=stage,纯十字 stage=0 即「0 对」纯十字。旧 cross-only
        // 引擎(CrossRestrictSolver)的宽动表会让中心-相对帧与真机失同步(解不还原),已退役。
        // grid 单调用:PDB 只建一次,6 视角 × C(4,k) 组合共用。无解 0xFFFFFFFF、太宽 0xFFFFFFFE。
        const vals = await getXcrPool().solveXCrossRestrictGrid(scr, crMaskRef.current.lo, crMaskRef.current.hi, crMaxRotRef.current, engineStage);
        if (computeReq.current === my) {
          for (let f = 0; f < 6; f++) result[f] = vals[f] ?? null;
          setCounts(result.slice());
        }
      } else if (kind === 'std') {
        // 未受限 / 仅 6 面子集:走老快引擎(masked 精确剪枝、零建表,零回归)。
        // XCross 及以上先确保 20MB 剪枝表就位(纯十字永不触发)。
        await ensureXCrossTables(pool, kind, engineStage);
        if (computeReq.current !== my) return result;
        await Promise.all(FACES.map(async (_f, f) => {
          try {
            const goal = halfSlotGoal(half, f);
            const value = goal ? (await pool.solveFace(scr, engineStage, f, activeMaskRef.current, goal.combo)).value : STAGE_SOLVER_NO_SOLUTION;
            if (computeReq.current !== my) return;
            result[f] = value;
            setCounts((prev) => { const n = prev.slice(); n[f] = value; return n; });
          } catch { /* skip face */ }
        }));
      } else {
        const stageMask = activeMaskRef.current;
        // 逐视角进度:variant/f2leo 的 6 视角网格是 worker 里一次同步 WASM 调用跑完的
        // (eo xxxxcross 实测几十秒到几分钟),引擎每定下一格就回报一次 → 这里立刻填进
        // counts,格子一个个出数,而不是六个转圈一起转到最后(issue #60)。
        const onFace = (f: number, v: number) => {
          if (computeReq.current !== my) return;
          result[f] = v;
          setCounts((prev) => { const n = prev.slice(); n[f] = v; return n; });
        };
        const vals = kind === 'f2leo'
          ? await pool.solveF2leoStage(scr, method === 'pseudo_f2leo', stage, stageMask, onFace)
          : kind === 'daisy'
            ? await pool.solveDaisyStage(scr)
          : kind === 'first_layer'
            ? await pool.solveFirstLayerStage(scr, stage)
          : kind === 'block222'
            ? await pool.solveBlock222Stage(scr)
            : kind === 'roux223'
              ? await pool.solveRoux223Stage(scr, stage)
              : kind === 'eodr'
                ? await pool.solveEoDrStage(scr, stageSolverStageIndex(method, stage))
                : kind === 'htr'
                  ? await pool.solveHtrStage(scr)
                  : kind === 'htr2'
                    ? await pool.solveHtr2Stage(scr)
                    : kind === 'fr'
                      ? await pool.solveFrStage(scr)
                      : await pool.solveVariantStage(scr, VARIANT_ID[method as 'pair' | 'eo' | 'pseudo' | 'pseudo_pair'], stage, stageMask, onFace);
        if (computeReq.current === my) {
          // 受限下无解的视角 = u32::MAX(0xFFFFFFFF)哨兵 → null('-')。
          for (let i = 0; i < 6; i++) { const v = vals[i]; result[i] = (v == null || v === 0xffffffff) ? null : v; }
          setCounts(result.slice());
        }
      }
    } finally {
      if (computeReq.current === my) {
        computingRef.current = false;
        setTotalMs(performance.now() - wall);
        setComputing(false);
      }
    }
    return result;
  }, [method, stage, half]);

  const compute = useCallback(async () => {
    ++computeReq.current; // supersede in-flight
    ++movesReq.current;
    setSelFace(null);
    setMoves(null);
    setCounts([null, null, null, null, null, null]);
    setTotalMs(null);
    wantAuto.current = true; // 算完自动选最优视角
    await computeAll();
  }, [computeAll]);

  // ready / 方法 / 阶段 变化时:自动批算全部 6 面(含重阶段,无「计算」按钮)。
  useEffect(() => {
    if (status === 'ready' && poolSize != null) void compute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, method, stage, poolSize, half]);

  // 打乱变化(WCA 选取 / 粘贴 / 编辑)→ 防抖后自动重算当前阶段。跳过首挂(上面已算)。
  useEffect(() => {
    if (previousScramble.current === normScramble) return;
    previousScramble.current = normScramble;
    if (statusRef.current !== 'ready') return;
    const id = setTimeout(() => { void compute(); }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normScramble]);

  const fetchMoves = useCallback(async (f: number) => {
    const pool = poolRef.current;
    if (!pool) return;
    const my = ++movesReq.current;
    setMovesLoading(true);
    setMoves(null);
    setSelSol(0);
    const practical = practicalSolutions && method === 'std' && (stage === 1 || stage === 2) && !useCrRef.current;

    // 流式累积:支持流式的引擎(std 6 面 cross/xcross/F2L + 受限 54-move xcross)每枚举到
    // 一条解就经 onPartial 推来。同长解在一个 DFS 深度内几乎同时枚举完(亚帧),整批刷会「一次蹦出」;
    // 这里把「到达」与「揭示」解耦——逐帧少量铺开成肉眼可见的瀑布,跨深度的真实时间间隔原样保留。
    // 同 HTM 再按 QTM 升序;Array.sort 稳定 → 原到达序(长度升序)兜底。
    const sortSols = (xs: SolItem[]) =>
      practical ? xs : sortStageSolverCandidates(xs);
    const acc: SolItem[] = [];
    const seen = new Set<string>();
    let bestLen = Infinity;
    let shown = 0;                          // 已揭示条数(瀑布,与到达解耦)
    let finalRes: MovesTimed | null = null; // 权威结果到位后瀑布排空到它为止
    let raf = 0;
    // 步长随剩余量放大 → 不论一批多大都在 ~0.2s 内铺完(快阶段不被拖慢),小批仍逐条可见。
    const render = () => {
      raf = 0;
      if (movesReq.current !== my) return;
      const sorted = sortSols(acc);
      const target = finalRes ? finalRes.sols.length : sorted.length;
      if (shown < target) shown += Math.max(1, Math.ceil((target - shown) / 16));
      if (shown > target) shown = target;
      if (finalRes && shown >= target) {
        setMoves({ ...finalRes, sols: sorted });        // 收尾:权威 len/ms 元数据
      } else {
        setMoves({ len: bestLen === Infinity ? 0xffffffff : bestLen, sols: sorted.slice(0, shown), ms: 0 });
      }
      if (shown < target) raf = requestAnimationFrame(render);
    };
    const onPartial = (sol: SolItem, len: number) => {
      if (movesReq.current !== my) return;
      const key = `${sol.m}|${sol.c}`; // 同 m 不同槽(c)算两条;xcr 的 c 恒空 → 按 m 去重
      if (seen.has(key)) return;
      seen.add(key);
      acc.push(sol);
      if (len < bestLen) bestLen = len;
      if (!raf) raf = requestAnimationFrame(render);
    };

    try {
      const scr = scrambleRef.current.trim();
      const kind = kindOf(method, stages[stage] ?? '');
      const engineStage = stageSolverStageIndex(method, stage);
      // 用户指定槽位:仅当其槽数与当前阶段一致时生效(切阶段后旧选择失配 → 回退自动)。
      const sc = slotCount(method, stage);
      const halfGoal = halfSlotGoal(half, f);
      if (!halfGoal) return;
      const combo = method === 'half_xcross' ? halfGoal.combo : sc >= 1 && comboArity(selSlotRef.current) === sc ? selSlotRef.current : '';
      // 用户指定基态(自由对单槽):仅 pair/pseudo_pair 生效,其余传 -1(引擎忽略)。
      const base = hasBase(method) && selBaseRef.current !== '' ? Number(selBaseRef.current) : -1;
      // 展示条数上限:limit=0(无上限)→ 极大 cap,引擎枚举该深度内全部解。
      const cap = limit === 0 ? NO_LIMIT_CAP : limit;
      // 搜索深度 = 最优 + slack(默认 +2;用户可在「最大步数」下拉调到 +0..6);cap=用户选的展示条数,
      // 引擎按长度升序收集、够数即停。条数填不满时(短解不够)如实返回更少。
      const movesMask = activeMaskRef.current;
      // 解法枚举同样要 XCross 大表(computeAll 一般已补过,直连深链/换阶段竞态时兜底)。
      await ensureXCrossTables(pool, kind, engineStage);
      if (movesReq.current !== my) return;
      const res = kind === 'std'
        ? (useCrRef.current
          ? await getXcrPool().solveXCrossRestrictMoves(scr, f, crMaskRef.current.lo, crMaskRef.current.hi, crMaxRotRef.current, slack, cap, engineStage, combo, onPartial)
          : await pool.solveMoves(scr, engineStage, f, { extra: slack, cap, combo, mask: movesMask, practical }, practical ? undefined : onPartial))
        : kind === 'f2leo'
          ? await pool.solveF2leoMoves(scr, method === 'pseudo_f2leo', f, stage, { extra: slack, cap, combo, mask: movesMask })
          : kind === 'daisy'
            ? await pool.solveDaisyMoves(scr, f, { extra: slack, cap })
          : kind === 'first_layer'
            ? await pool.solveFirstLayerMoves(scr, stage, f, { extra: slack, cap })
          : kind === 'block222'
            ? await pool.solveBlock222Moves(scr, f, { extra: slack, cap })
            : kind === 'roux223'
              ? await pool.solveRoux223Moves(scr, stage, f, { extra: slack, cap })
              : kind === 'eodr'
                ? await pool.solveEoDrMoves(scr, stageSolverStageIndex(method, stage), f, { extra: slack, cap })
                : kind === 'htr'
                  ? await pool.solveHtrMoves(scr, f, { extra: slack, cap })
                  : kind === 'htr2'
                    ? await pool.solveHtr2Moves(scr, f, { extra: slack, cap })
                    : kind === 'fr'
                      ? await pool.solveFrMoves(scr, f, { extra: slack, cap })
                      : await pool.solveVariantMoves(scr, VARIANT_ID[method as 'pair' | 'eo' | 'pseudo' | 'pseudo_pair'], f, stage, { extra: slack, cap, combo, base, mask: movesMask });
      if (movesReq.current === my) {
        if (practical) res.sols = rankXCrossSolutions(scr, res.sols, limit);
        // 最终权威结果(已去重/排序/截断)接管累积集,瀑布继续排空到它为止(同集合同序 → 无跳动)。
        acc.length = 0;
        acc.push(...res.sols);
        finalRes = res;
        if (!raf) raf = requestAnimationFrame(render);
        setSelSol(0);
        setCounts((prev) => { const next = prev.slice(); next[f] = res.len; return next; });
        // 新算出的解法载入后,把动画重置到开头(否则可能停在上一条的进度)。
        requestAnimationFrame(() => requestAnimationFrame(() => {
          try { playerRef.current?.jumpToMoveCount(0); } catch { /* */ }
        }));
      }
    } catch (e) {
      if (movesReq.current === my) setErrMsg(String(e));
    } finally {
      if (movesReq.current === my) setMovesLoading(false);
    }
  }, [method, stage, limit, slack, practicalSolutions, half]);

  const clickFace = useCallback((f: number) => {
    wantAuto.current = false;
    if (selFace === f) { setSelFace(null); setMoves(null); return; }
    setSelFace(f);
    void fetchMoves(f);
  }, [selFace, fetchMoves]);

  // 终止:WASM 同步求解无法中途打断 → 真正停掉 = terminate 在跑的 worker(pool.abort)。
  // 同时 bump req 丢弃在途结果(被 abort 的任务 reject('aborted'),由 req 守卫静默吞掉)。
  const stopMoves = useCallback(() => {
    ++movesReq.current;
    ++computeReq.current;
    ++xLoadReq.current;
    setXLoading(false);
    try { poolRef.current?.abort(); } catch { /* */ }
    setMovesLoading(false);
    computingRef.current = false;
    setComputing(false);
    wantAuto.current = false;
  }, []);

  // 切换槽位:同步 ref(fetchMoves 立即读到新值)+ 上报(进 URL 深链)后重算当前视角。
  // 若新固定槽含当前基态(自由对须与固定槽不交)→ 基态回「自动」,避免无效组合。
  const changeSlot = useCallback((v: string) => {
    selSlotRef.current = v;
    setSelSlot(v);
    onSlotChange?.(v);
    const fixed = new Set(v ? v.split(',').map(Number) : []);
    if (selBaseRef.current !== '' && fixed.has(Number(selBaseRef.current))) {
      selBaseRef.current = '';
      setSelBase('');
      onBaseChange?.('');
    }
    if (selFace !== null) void fetchMoves(selFace);
  }, [selFace, fetchMoves, onSlotChange, onBaseChange]);

  // 切换基态(自由对):同步 ref + 上报后重算当前视角。
  const changeBase = useCallback((v: string) => {
    selBaseRef.current = v;
    setSelBase(v);
    onBaseChange?.(v);
    if (selFace !== null) void fetchMoves(selFace);
  }, [selFace, fetchMoves, onBaseChange]);

  // 切方法/阶段/打乱 → 槽位回「自动」(旧选择对新阶段的槽数多半失配)。跳过首挂,
  // 否则会立刻清掉深链带进来的 initialSlot。
  const firstSlotReset = useRef(true);
  useEffect(() => {
    if (firstSlotReset.current) { firstSlotReset.current = false; return; }
    setHalfChoice(null);
    selSlotRef.current = '';
    setSelSlot('');
    onSlotChange?.('');
    selBaseRef.current = '';
    setSelBase('');
    onBaseChange?.('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method, stage, normScramble]);

  // 算完(computing→false)且要求自动选 → 选最优(min count)视角并出解(仅可见底色的面)。
  useEffect(() => {
    // computingRef 先于 computing 落地(见其声明处):这一帧还在算 = counts/selFace 都是上一轮的,
    // 什么都别做,更别把 wantAuto 撤掉。
    if (computing || computingRef.current || !wantAuto.current) return;
    // 已有选中视角:让它保持(该选中它的入口 —— 点击 / 深链 —— 自己会撤 wantAuto)。
    if (selFace !== null) return;
    let best = -1, bestV = Infinity;
    counts.forEach((v, i) => { if (faceVisible(i) && v != null && !isSentinel(v) && v < bestV) { bestV = v; best = i; } });
    if (best >= 0) { wantAuto.current = false; setSelFace(best); void fetchMoves(best); }
  }, [computing, counts, selFace, fetchMoves, faceVisible]);

  // 切「底色」后:若当前选中视角被过滤掉,改选可见面里的最优(无可见解则收起解法面板)。
  useEffect(() => {
    if (selFace === null || faceVisible(selFace) || (method === 'half_xcross' && computingRef.current && wantAuto.current)) return;
    let best = -1, bestV = Infinity;
    counts.forEach((v, i) => { if (faceVisible(i) && v != null && !isSentinel(v) && v < bestV) { bestV = v; best = i; } });
    if (best >= 0) { setSelFace(best); void fetchMoves(best); }
    else { setSelFace(null); setMoves(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subsetSel.subsetKey]);

  // 深链初始视角:首次就绪时锁定 initialFace 并直接出解(覆盖自动选最优),只跑一次。
  // 重阶段(非 eager,如 block/f2b)也能用——单视角按需求解正是点击视角的路径。
  const wantInitFace = useRef<number | null>(
    initialFace != null && Number.isInteger(initialFace) && initialFace >= 0 && initialFace <= 5 ? initialFace : null,
  );
  useEffect(() => {
    if (status !== 'ready' || wantInitFace.current == null) return;
    const f = wantInitFace.current;
    wantInitFace.current = null;
    wantAuto.current = false;
    setSelFace(f);
    void fetchMoves(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // 条数 / 最大步数变了且有选中格 → 重取。
  useEffect(() => {
    if (selFace !== null) void fetchMoves(selFace);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, slack]);

  // 步法限制变化(或切到/离开支持的阶段)→ 重算当前阶段并重新自动选最优视角。跳过首挂。
  const firstMaskRun = useRef(true);
  useEffect(() => {
    if (firstMaskRun.current) { firstMaskRun.current = false; return; }
    if (statusRef.current !== 'ready') return;
    void compute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveMask, maskSupported, crMask.lo, crMask.hi, crMaxRot, isGridStage]);

  // 信息弹窗:Esc 关。
  useEffect(() => {
    if (!infoOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setInfoOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoOpen]);

  // 新一批解法载入时:每条自动挑最顺手的 y 预转体(R/L 最多),用户仍可点 y 按钮覆盖。
  // 步法限制生效时不自动转体——y 转体会重标 F/R/B/L,可能把禁用的面转回解法里,破坏限制。
  useEffect(() => {
    if (!moves || restrictedRef.current) { setRowRot({}); return; }
    const next: Record<number, number> = {};
    moves.sols.forEach((sol, i) => { const r = bestStageSolverY(sol.m); if (r) next[i] = r; });
    setRowRot(next);
  }, [moves]);

  // 循环某行的 y 预转体(0→y→y2→y'→0),并把它设为选中行 + 把动画重置到开头。
  const cycleRot = useCallback((i: number) => {
    setRevealed(prev => prev ? { ...prev, counts: { ...prev.counts, [i]: 0 } } : null);
    setRowRot((prev) => ({ ...prev, [i]: (((prev[i] ?? 0) + 1) % 4) }));
    setSelSol(i);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try { playerRef.current?.jumpToMoveCount(0); } catch { /* */ }
    }));
  }, []);

  const copySol = useCallback((sol: string) => {
    void browserClipboardTransport(sol).catch(() => { /* clipboard blocked */ });
  }, []);

  // 选中解法:都把动画重置到开头(切换解法不该停在上一条的进度);play=true 再从头播放。
  // 双 rAF 等 alg 流到共享播放器生效后再 jumpToStart(同 sim PlayerControls 的写法)。
  const selectSol = useCallback((i: number, play: boolean) => {
    setSelSol(i);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const p = playerRef.current;
      try { p?.jumpToMoveCount(0); } catch { /* */ }
      if (play) { try { p?.play(); } catch { /* */ } }
    }));
  }, []);

  // 可见视角是否都已出数。「最优」标记只在整格算齐后才成立 —— 引擎现在逐格回报
  // (深阶段几十秒里陆续填),半格状态下的 min 只是「已算出的里最小」;中途按「终止」
  // 同样停在半格。用它把标记压到算齐为止,免得标记在格子间来回跳。
  const gridComplete = useMemo(
    () => FACES.every((_, i) => !faceVisible(i) || counts[i] != null),
    [counts, faceVisible],
  );

  // 最优步数(min),用于「best」标记 —— 所有并列最少的视角都算最优;htr/htr2 哨兵不参与。
  // 仅在当前「底色」可见的视角中取最优(被过滤掉的面不参与)。
  const bestVal = useMemo(() => {
    let v = Infinity;
    counts.forEach((c, i) => { if (faceVisible(i) && c != null && !isSentinel(c) && c < v) v = c; });
    return Number.isFinite(v) ? v : null;
  }, [counts, faceVisible]);

  // 最优视角索引(min-count 的第一个可见面)—— 槽位/基态色标在「未选视角」时用它定色,
  // 否则 SlotChip 无朝向可依 → 退回方位字母(BL/BR…)。选了视角就用 selFace。全 null 时给 null(退字母)。
  const bestFaceIdx = useMemo(() => bestStageSolverFace(counts, faceVisible), [counts, faceVisible]);
  // 槽位/基态下拉的定色视角:优先当前选中面,未选时退最优面(总能出色块,不再显字母)。
  const chipViewIdx = selFace ?? bestFaceIdx;
  const previousHalfFace = halfChoice?.context === halfContext ? halfChoice.face : undefined;
  const halfMenuFace = halfSlotView(half, subsetSel.subsetKey, chipViewIdx, previousHalfFace).face;
  function selectBottomColors(key: string) {
    if (method === 'half_xcross' && halfChoice?.context === halfContext) {
      const next = halfSlotView(half, key, halfMenuFace);
      setHalfChoice({ context: halfContext, ...next });
    }
    subsetSel.selectByKey(key);
  }

  // 当前 (方法, 阶段) 可选的槽位组合;.length<2 时(纯十字 k=0 / 满 F2L k=4)不显示选择器。
  const slotCombos = useMemo(() => kCombos(slotCount(method, stage)), [method, stage]);
  // 基态(自由对)可选项 = BL/BR/FR/FL 去掉已被「槽位」占用的固定槽(保证不交)。仅 pair/pseudo_pair 显示。
  const baseOptions = useMemo(() => {
    const fixed = new Set(selSlot ? selSlot.split(',').map(Number) : []);
    return [0, 1, 2, 3].filter((i) => !fixed.has(i));
  }, [selSlot]);

  // 解法行槽位标签。pair/pseudo_pair:combo 约定首位 = 自由对 tgt、其后 = 固定 xcross 槽
  // (见 enumerate_small),拆成「固定槽(槽位)」+「自由对(基态)」两段区分显示(固定在前)。
  // 其余方法只显示槽位色标。
  // c = 空格分隔的槽位标签(BL/BR/FR/FL);转成 slot 索引后用 SlotChips 画侧贴纸色标(替代方位字母)。
  const labelToSlots = (labels: string[]) =>
    labels.map((l) => SLOT_LABELS.indexOf(l as typeof SLOT_LABELS[number])).filter((i) => i >= 0);
  const renderSolSlots = (c: string) => {
    const toks = c.split(/\s+/).filter(Boolean);
    if (!hasBase(method)) return <SlotChips viewIdx={selFace} slots={labelToSlots(toks)} complement />;
    const free = toks[0];
    const fixed = toks.slice(1);
    return (
      <span className="stsv-sol-slots">
        {fixed.length > 0 && (
          <span title={t('已解固定槽(槽位)', 'Fixed solved slots')}>
            <SlotChips viewIdx={selFace} slots={labelToSlots(fixed)} />
          </span>
        )}
        <span title={t('基态(正在配的自由对)', 'Free pair (基态)')}>
          <SlotChips viewIdx={selFace} slots={labelToSlots([free])} />
        </span>
      </span>
    );
  };

  const selectedSolIndex = moves?.sols.length ? Math.min(selSol, moves.sols.length - 1) : 0;
  const prepareInlineSelection = (index: number, button: HTMLButtonElement) => {
    const row = button.parentElement;
    if (!playerInList || index === selectedSolIndex || !row) return;
    const canAnimate = typeof row.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pendingInlineSelection.current = {
      index,
      tops: canAnimate ? measureSolutionRows(row, playerContainerRef.current?.offsetHeight ?? 0) : null,
    };
  };
  const selSolAlg = moves && moves.sols.length > 0
    ? rotateSolutionY(moves.sols[selectedSolIndex].m, rowRot[selectedSolIndex] ?? 0)
    : null;
  const renderOrientation = (lead: string, title?: string) => {
    const shown = orientedFaceColors(lead);
    return <CubeColorChip localize={(copy) => t(copy.zh, copy.en)} className="cube-orientation-chip" title={title}
      colors={`${CUBE_COLOR_LETTER_FOR_FACE[shown.U]}${CUBE_COLOR_LETTER_FOR_FACE[shown.F]}`} />;
  };
  const orientationButton = (i: number, lead: string) => {
    const label = t('切换 y 预转体', 'Toggle y pre-rotation');
    const title = inlineSolutions ? lead : undefined;
    return (
      <button type="button" className="stsv-sol-orientation stsv-sol-orientation-icon" title={title}
        aria-label={title ? `${label} · ${title}` : label}
        onClick={(event) => {
          if (!progressiveReveal) prepareInlineSelection(i, event.currentTarget);
          cycleRot(i);
        }}>{renderOrientation(lead, title)}</button>
    );
  };
  const revealContext = JSON.stringify([normScramble, method, stage, selFace]);
  const revealedCount = (i: number) => revealed?.source === moves && revealed.context === revealContext
    ? revealed.counts[i] ?? 0 : 0;
  const solutionTokens = (alg: string) => splitLeadRot(alg).body.split(/\s+/).filter(Boolean);
  const solutionVisible = (i: number, alg: string) => !progressiveReveal || revealedCount(i) >= solutionTokens(alg).length;
  const solutionText = (i: number, alg: string) => solutionVisible(i, alg) ? splitLeadRot(alg).body
    : [...solutionTokens(alg).slice(0, revealedCount(i)), '…'].join(' ');
  const revealSolution = (i: number, count: number) => {
    setSelSol(i);
    setRevealed(prev => ({ source: moves, context: revealContext, counts: {
      ...(prev?.source === moves && prev.context === revealContext ? prev.counts : {}), [i]: count,
    } }));
  };
  const revealControls = (i: number, alg: string) => progressiveReveal && !solutionVisible(i, alg) && <>
    {!inlineSolutions && <button type="button" className="stsv-sol-orientation" disabled={movesLoading}
      aria-label={t('显示下一步', 'Reveal next move')}
      onClick={() => revealSolution(i, revealedCount(i) + 1)}>+1</button>}
    <button type="button" className="stsv-sol-orientation stsv-reveal-all" disabled={movesLoading}
      aria-label={t('显示完整解法', 'Reveal full solution')}
      onClick={() => revealSolution(i, solutionTokens(alg).length)}>{t('显示全部', 'Show all')}</button>
  </>;
  const solutionItems = moves?.sols.map((sol, i, solutions) => {
    const alg = rotateSolutionY(sol.m, rowRot[i] ?? 0);
    // Group by the same move count used to rank the solver results.
    const moveCount = moveLen(inlineSolutions ? sol.m : alg);
    const startsGroup = inlineSolutions && (i === 0 || moveLen(solutions[i - 1].m) !== moveCount);
    const showMoveCount = !inlineSolutions || (startsGroup && (selFace === null || counts[selFace] !== moveCount));
    const { lead, body } = splitLeadRot(alg);
    const visible = solutionVisible(i, alg);
    const displayedMoves = visible ? body : solutionTokens(alg).slice(0, revealedCount(i)).join(' ');
    const showMoves = !progressiveReveal || (inlineSolutions && (visible || displayedMoves.length > 0));
    return {
      value: i,
      alg,
      lead,
      startsGroup,
      visible,
      label: <span className="stsv-sol-option">
        {!inlineSolutions && renderOrientation(lead)}
        <span className="stsv-sol-slot-column">{sol.c && slotCombos.length >= 2 && renderSolSlots(sol.c)}</span>
        <code>
          {showMoves ? <>
            {!inlineSolutions && lead && <span className="stsv-sol-rotation">{lead} </span>}
            {displayedMoves}
          </> : !inlineSolutions && t(`解法 ${i + 1}`, `Solution ${i + 1}`)}
          {inlineSolutions && !visible && <>
            {displayedMoves && ' '}
            <span aria-hidden="true">+1</span>
            <span className="sr-only">{t(`显示解法 ${i + 1} 的下一步`, `Reveal next move in solution ${i + 1}`)}</span>
          </>}
        </code>
        <span className={showMoveCount ? 'stsv-sol-len' : 'sr-only'}>{moveCount}</span>
      </span>,
    };
  }) ?? [];
  // 动画:把前导整体转体(z2 y…)折进 setup(打乱之后),只播实际转动 → 开头转体不动画化。
  const selSolParts = selSolAlg != null ? splitLeadRot(selSolAlg) : null;
  const { viewRotation: selectedViewRotation, yRotation: selectedYRotation } = splitYPreRotation(selSolParts?.lead ?? '');
  const playerSetup = selSolParts && selSolParts.lead ? `${normScramble} ${selSolParts.lead}` : normScramble;
  const playerAlg = selSolParts && selSolAlg && solutionVisible(selectedSolIndex, selSolAlg)
    ? selSolParts.body || selSolAlg : null;
  const selectedCandidate = moves?.sols[selectedSolIndex];
  const stageKey = stages[stage];
  const mask = useMemo(() => inlineSolutions && !showFullCube && selectedCandidate && selFace !== null
    ? solverStageMask(stageKey, selectedCandidate, normScramble, FACES[selFace].face, half) : null,
  [inlineSolutions, showFullCube, selectedCandidate, selFace, stageKey, normScramble, half]);
  const playerRow = playerInList && playerAlg != null ? selectedSolIndex : null;
  useLayoutEffect(() => {
    const previousRow = previousPlayerRow.current;
    previousPlayerRow.current = playerRow;
    const selection = pendingInlineSelection.current;
    pendingInlineSelection.current = null;
    const container = playerContainerRef.current;
    if (!container || playerRow == null) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = selection?.index === playerRow ? selection : null;
    if (previousRow == null || previousRow === playerRow || !container.animate || reduceMotion) {
      if (from) container.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      return;
    }
    const listTop = container.parentElement?.getBoundingClientRect().top ?? 0;
    const shifts = [...(from?.tops ?? [])].flatMap(([row, top]) => {
      if (!row.isConnected) return [];
      const offset = top - (row.getBoundingClientRect().top - listTop);
      return Math.abs(offset) >= 1 ? [{ row, offset }] : [];
    });
    if (from) container.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const animations = shifts.map(({ row, offset }) => row.animate(
      [{ transform: `translateY(${offset}px)` }, { transform: 'translateY(0)' }],
      { duration: SOLUTION_ROW_MOVE_MS, easing: 'cubic-bezier(.25,.7,.25,1)', fill: 'backwards' },
    ));
    animations.push(container.animate(
      [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 180, delay: shifts.length ? SOLUTION_ROW_MOVE_MS : 0, easing: 'ease-out', fill: 'backwards' },
    ));
    return () => animations.forEach(animation => animation.cancel());
  }, [playerRow]);
  // Keep a stable key among the rows so moving the player preserves its canvas.
  const solutionPlayer = playerAlg != null ? (
    <div className="stsv-player" key="player" ref={playerContainerRef}>
      <CuberReconPlayer order={3} scramble={playerSetup} alg={playerAlg} playerRef={playerRef} backView={false}
        stickeringOverride={mask} />
    </div>
  ) : null;

  const settingsButton = (
    <>
        <button
          type="button"
          className="stsv-settings-toggle"
          onClick={() => setSettingsOpen((open) => !open)}
          aria-label={t('求解设置', 'Solver settings')}
          title={t('求解设置', 'Solver settings')}
          aria-expanded={settingsOpen}
          aria-controls={settingsId}
          aria-haspopup="dialog"
        >
          <SlidersHorizontal size={18} />
        </button>
    </>
  );
  const navigationButtons = (
    <>
        {onPrevScramble && <button type="button" className="stsv-settings-toggle" data-no-swipe
          onClick={onPrevScramble} aria-label={t('上一个打乱', 'Previous scramble')}
          title={t('上一个打乱', 'Previous scramble')}>
          <ArrowLeft size={18} aria-hidden="true" />
        </button>}
        {scrambleEditAction}
        {onNextScramble && <button type="button" className="stsv-settings-toggle" data-no-swipe
          onClick={onNextScramble} aria-label={t('下一个打乱', 'Next scramble')}
          title={t('下一个打乱', 'Next scramble')}>
          <ArrowRight size={18} aria-hidden="true" />
        </button>}
    </>
  );

  return (
    <SolverLanguage.Provider value={lang}>
    <section className={`stsv${compact ? ' stsv-compact' : ''}`} data-player-beside-list={playerBesideList ? '' : undefined}>
      {/* 控件常驻:求解器加载期间也能切方法/阶段/条数(切方法即换池),UI 不被 loading 替换。 */}
      <div className="stsv-controls">
        {/* 底色子集(色中性 cross 选择):只显示选中底色对应的视角格;复用 /scramble/stats 的同款 picker。 */}
        <div className="stsv-method-controls">
        <div className="stsv-control stsv-control-subset">
          <SubsetColorPicker sel={{ ...subsetSel, selectByKey: selectBottomColors }} language={lang} />
        </div>
        <div className={`stsv-control${inlineSolutions ? ' stsv-stage-control' : ''}`} data-no-swipe>
          <MethodStagePicker
            isZh={lang === 'zh'} method={method} stage={stages[stage] ?? stages[0]}
            openOnHover={!inlineSolutions}
            methods={METHOD_KEYS} stagesOf={key => VARIANT_STAGES[key as Method]}
            onSelect={(nextMethod, nextStage) => {
              setMethod(nextMethod as Method);
              setStage(VARIANT_STAGES[nextMethod as Method].indexOf(nextStage));
            }}
          />
        </div>
        </div>
        {method === 'half_xcross' && halfSlotMenus(stage, halfMenuFace, half, lang).map(menu =>
          <HalfSlotPicker key={menu.key} menu={menu} onChange={value => setHalfChoice({
            context: halfContext, face: halfMenuFace, selection: changeHalfSlot(half, menu.key, value),
          })} />)}
        {/* 槽位选择器仅在「有得选」时显示:k=4(满 F2L,唯一组合 BL BR FR FL,等于自动)
            和 k=0(纯十字无槽)都只有 ≤1 个组合,不显示。选项用侧贴纸色标(SlotChips)替代方位字母,
            视角(selFace)定色 —— 原生 <select> 无法在 <option> 里画色块,故走自绘下拉。 */}
        {slotCombos.length >= 2 && (
          <div className="stsv-control">
            <span>{t('槽位', 'Slot')}</span>
            <SlotChipSelect
              label={t('槽位', 'Slot')}
              autoLabel={t('最优', 'Best')}
              value={selSlot}
              viewIdx={chipViewIdx}
              options={slotCombos.map((c) => ({ value: c.join(','), slots: c }))}
              onChange={changeSlot}
              complement={!hasBase(method)}
            />
          </div>
        )}
        {/* 基态(自由对):仅 pair/pseudo_pair。选哪个槽是「正在配的那一对」,其余槽自动当固定已解。 */}
        {hasBase(method) && (
          <div className="stsv-control">
            <span>{t('基态', 'Free Pair')}</span>
            <SlotChipSelect
              label={t('基态', 'Free Pair')}
              autoLabel={t('最优', 'Best')}
              value={selBase}
              viewIdx={chipViewIdx}
              options={baseOptions.map((i) => ({ value: String(i), slots: [i] }))}
              onChange={changeBase}
            />
          </div>
        )}
        {settingsSlot ? createPortal(settingsButton, settingsSlot) : settingsButton}
        {navigationSlot ? createPortal(navigationButtons, navigationSlot)
          : settingsSlot ? createPortal(navigationButtons, settingsSlot) : navigationButtons}
        {/* 6 视角对比:点格选视角;最优(min)视角带 best 标记。与方法、阶段和设置入口同排展示。 */}
        {status === 'ready' && (
          <div className="stsv-angles">
            {FACES.map((f, i) => {
              if (!faceVisible(i)) return null; // 被「底色」过滤掉的面不显示
              // 该格还没出数才转圈 —— 批算期间引擎逐格回报,已定的格子直接显示步数。
              const loading = counts[i] == null && (computing || (selFace === i && movesLoading));
              // 「最优」只在整格算齐后才标:半格状态下 bestVal 只是「已算出的里最小」,
              // 第一个出数的格子必然暂时顶着最优标,后面来的更小值再把它抢走。
              const incompatible = method === 'half_xcross' && halfSlotGoal(half, i) === null;
              const isBest = gridComplete && counts[i] != null && counts[i] === bestVal;
              return (
                <button
                  key={f.face}
                  className={`stsv-angle${selFace === i ? ' is-sel' : ''}${isBest ? ' is-best' : ''}`}
                  disabled={incompatible}
                  onClick={() => clickFace(i)}
                  data-empty={counts[i] == null}
                  style={{ '--face-bg': CUBE_FILL[f.face], '--face-fg': CUBE_ON_FILL[f.face] } as CSSProperties}
                  title={incompatible ? t('此底色不满足所选半槽条件', 'This bottom cannot satisfy the half-slot filters') : `${faceDesc(f.face)}${t(' · 点击求解', ' · click to solve')}`}
                >
                  {counts[i] != null ? (
                    <span className="stsv-angle-n">{isTooBroad(counts[i]) ? '⋯' : isSentinel(counts[i]) ? '-' : counts[i]}</span>
                  ) : loading ? (
                    <Spinner size={12} label={t('求解中…', 'Solving…')} />
                  ) : (
                    <span className="stsv-angle-dot">·</span>
                  )}
                  {isBest && <span className="stsv-angle-best" role="img" aria-label={t('最优', 'best')} />}
                </button>
              );
            })}
          </div>
        )}
        {/* 求解进度 + 终止:显示在「最大数量」右侧。深阶段动辄几十秒到几分钟,进度 = 已定视角数
            (引擎逐格回报)+ 已用时;单视角枚举没有格子可数,只报用时。 */}
        {solving && (
          <span className="stsv-solving">
            {/* 播报只挂在「已定视角数」上 —— 秒数每秒都变,挂上去会让读屏器一秒念一次。 */}
            {computing && (
              <span className="stsv-solving-n" aria-live="polite">
                {doneFaces}/6 {t('视角', 'faces')}
              </span>
            )}
            <span className="stsv-elapsed">{fmtElapsed(solveSec)}</span>
            <button type="button" className="stsv-stop" onClick={stopMoves}>{t('终止', 'Stop')}</button>
          </span>
        )}
      </div>

      {settingsOpen && (
        <TimerRoomDialog title={t('求解设置', 'Solver settings')} language={lang}
          glassOptics="frosted" className="stsv stsv-settings-dialog af-glass-surface" overlayClassName="stsv-settings-overlay" onClose={() => setSettingsOpen(false)}>
        <div id={settingsId} className="stsv-settings">
          {allowProgressiveReveal && <BoolToggle value={revealEnabled} onChange={changeRevealEnabled}
            label={t('逐步揭示', 'Progressive reveal')} />}
          {inlineSolutions && <BoolToggle value={!showFullCube} onChange={masked => changeShowFullCube(!masked)}
            label={STAGE_SOLVER_MASK_LABEL[lang]} />}
          <div className="stsv-settings-limits">
            {/* 最大步数 = 比该面最优多几步(相对最优,跨面一致;cross 阶段也不会因绝对大值爆炸)。 */}
            <label className="stsv-control">
              <span>{t('步数上限', 'Move limit')}</span>
              <select className="stsv-control-select" value={slack} onChange={(e) => setSlack(Number(e.target.value))}>
                {SLACK_OPTIONS.map((k) => (
                  <option key={k} value={k}>{k === 0 ? t('最优', 'Opt') : `${t('最优', 'Opt')}+${k}`}</option>
                ))}
              </select>
            </label>
            <label className="stsv-control">
              <span>{t('数量上限', 'Count limit')}</span>
              <select className="stsv-control-select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                {LIMIT_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n === 0 ? t('无上限', '∞') : n}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="stsv-diag"
              onClick={() => setInfoOpen(true)}
              title={STAGE_SOLVER_INFO_TITLE[lang]}
              aria-label={STAGE_SOLVER_INFO_TITLE[lang]}
            >
              <Info size={15} />
            </button>
          </div>
          {/* 步法限制:std 全阶段(cross/xcross/xxcross/xxxcross/F2L)铺全 18 格(6面+6宽+3中层+3旋转,
              宽/中层/旋转走 54-move 受限引擎,纯 6 面仍走老快引擎零回归);其余方法保留 6 面 mask 勾选。 */}
          {isGridStage ? (
            <div className={`stsv-moverestrict stsv-mr-18${mrOpen ? ' is-open' : ''}`}>
              <MoreToggle
                type="button"
                className="stsv-mr-toggle"
                onClick={() => setMrOpen((o) => !o)}
                expanded={mrOpen}
              >

                <span className="stsv-mr-label">{t('转动限制', 'Allowed moves')}</span>
                {crRestricted && <span className="stsv-mr-active">{t('已限制', 'limited')}</span>}
              </MoreToggle>
              {mrOpen && (
                <div className="stsv-mr-body">
                  <div className="stsv-mr-rows">
                    {CR_ROWS.map((row) => (
                      <div key={row.key} className="stsv-mr-grid" role="group" aria-label={t('转动限制', 'Allowed moves')}>
                        {row.cells.map((ci) => (
                          <button
                            key={ci}
                            type="button"
                            className={`stsv-mr-cell${crCells[ci] ? ' is-on' : ''}`}
                            onClick={() => setCrCells((prev) => stageSolverToggleMoveCell(prev, ci))}
                            aria-pressed={crCells[ci]}
                            title={crCells[ci]
                              ? t(`允许 ${CR_CELLS[ci]}(点击禁用)`, `${CR_CELLS[ci]} allowed (click to forbid)`)
                              : t(`已禁用 ${CR_CELLS[ci]}(点击允许)`, `${CR_CELLS[ci]} forbidden (click to allow)`)}
                          >
                            {CR_CELLS[ci]}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                  {crRestricted && (
                    <button
                      type="button"
                      className="stsv-mr-reset"
                      onClick={() => setCrCells(CR_DEFAULT.slice())}
                    >
                      {t('全选', 'All')}
                    </button>
                  )}
                  {counts.some(isTooBroad) && (
                    <span className="stsv-mr-hint">
                      {t('⋯ = 该格限制过宽,未在预算内算出;缩小范围(尤其少选宽/中层/旋转)可得精确解',
                        '⋯ = restriction too broad to resolve within budget here; narrow it (esp. fewer wide/slice/rotation) for an exact result')}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : maskSupported ? (
            <div className={`stsv-moverestrict${mrOpen ? ' is-open' : ''}`}>
              <MoreToggle
                type="button"
                className="stsv-mr-toggle"
                onClick={() => setMrOpen((o) => !o)}
                expanded={mrOpen}
              >

                <span className="stsv-mr-label">{t('转动限制', 'Allowed moves')}{singleFace ? t('(限单面)', ' (one face)') : ''}</span>
                {restricted && <span className="stsv-mr-active">{t('已限制', 'limited')}</span>}
              </MoreToggle>
              {mrOpen && (
                <div className="stsv-mr-body">
                  <div className="stsv-mr-grid" role="group" aria-label={t('转动限制', 'Allowed moves')}>
                    {MOVE_FACES.map((f, i) => (
                      <button
                        key={f}
                        type="button"
                        className={`stsv-mr-cell${allowedFaces[i] ? ' is-on' : ''}`}
                        onClick={() => setAllowedFaces((prev) => stageSolverToggleMoveCell(prev, i, singleFace))}
                        aria-pressed={allowedFaces[i]}
                        title={allowedFaces[i]
                          ? t(`允许 ${f}(点击禁用)`, `${f} allowed (click to forbid)`)
                          : t(`已禁用 ${f}(点击允许)`, `${f} forbidden (click to allow)`)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  {restricted && (
                    <button
                      type="button"
                      className="stsv-mr-reset"
                      onClick={() => setAllowedFaces(STAGE_SOLVER_DEFAULT_FACES.slice())}
                    >
                      {t('全选', 'All')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : null}

        </div>
        </TimerRoomDialog>
      )}

      {(status === 'loading' || xLoading) && (
        <div className="stsv-loading">
          <div className="stsv-status">
            <Spinner size={14} />
            {xLoading
              ? t('准备 XCross 数据表…', 'Preparing XCross table…')
              : t('加载求解器与数据表(仅首次)…', 'Loading solver + tables (first time only)…')}
            {elapsed >= 3 && <span className="stsv-elapsed">{elapsed}s</span>}
          </div>
          {/* 大表那一段有真进度可报(21MB 走好几秒,只给转圈太难熬)。Content-Length 被代理
              剥掉时 total=0 → 只报已下多少,不画那条会骗人的进度条。 */}
          {xProg && <div className="stsv-status">
            {xProg.phase === 'cache'
              ? t('正在读取缓存…', 'Reading cached table…')
              : xProg.phase === 'ready'
                ? t('数据表已就绪，正在装载…', 'Table ready, loading…')
                : xProg.generation === 'failed'
                  ? t('现场生成不可用，继续下载…', 'Generation unavailable, downloading…')
                  : xProg.download === 'failed'
                    ? t('下载不可用，继续现场生成…', 'Download unavailable, generating…')
                    : t('下载与现场生成同时进行，完成后自动选用…', 'Downloading and generating; using the first ready table…')}
          </div>}
          {xProg && xProg.phase === 'racing' && xProg.download !== 'failed' && (
            <div className="stsv-prog">
              {xProg.total > 0 && (
                <div
                  className="stsv-prog-bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round((xProg.loaded / xProg.total) * 100))}
                >
                  <i style={{ width: `${Math.min(100, (xProg.loaded / xProg.total) * 100)}%` }} />
                </div>
              )}
              <span className="stsv-prog-text">
                {t('下载', 'Download')} {xProg.download === 'verifying' && t('校验中 · ', 'verifying · ')}
                {xProg.total > 0
                  ? `${(xProg.loaded / 1048576).toFixed(1)} / ${fmtBytes(xProg.total)} (${Math.min(100, Math.round((xProg.loaded / xProg.total) * 100))}%)`
                  : fmtBytes(xProg.loaded)}
              </span>
            </div>
          )}
          <ul className="stsv-tables">
            {tableInfo.rows.map((r) => (
              <li key={r.name}>
                <code>{r.name}</code>
                <span>{fmtBytes(r.bytes)}</span>
              </li>
            ))}
          </ul>
          <div className="stsv-tables-total">
            {poolSize == null
              ? t(
                `共 ${tableInfo.rows.length} 张表 ≈ ${fmtBytes(tableInfo.total)}`,
                `${tableInfo.rows.length} tables ≈ ${fmtBytes(tableInfo.total)}`,
              )
              : t(
                `共 ${tableInfo.rows.length} 张表 ≈ ${fmtBytes(tableInfo.total)} · ${poolSize} 路并行各一份`,
                `${tableInfo.rows.length} tables ≈ ${fmtBytes(tableInfo.total)} · one copy per worker × ${poolSize}`,
              )}
          </div>
          {elapsed >= 15 && (
            <div className="stsv-slow">
              {t('仍在准备数据表…', 'Still preparing tables…')}
              <button type="button" className="stsv-retry" onClick={retryLoad}>{t('重试', 'Retry')}</button>
            </div>
          )}
        </div>
      )}
      {status === 'error' && (
        <div className="stsv-status stsv-err">
          {t('初始化失败', 'Init failed')}: {errMsg}
          <button type="button" className="stsv-retry" onClick={retryLoad}>{t('重试', 'Retry')}</button>
        </div>
      )}

      {status === 'ready' && !xLoading && (
        <>
          {method === 'htr' && (
            <div className="stsv-hint">
              {t(
                'HTR 为条件式阶段:仅当该视角已处于 DR 时给出 DR→HTR 最优步数,否则显示 -。',
                'HTR is conditional: a view shows its optimal DR→HTR move count only when it is already in DR; otherwise it shows -.',
              )}
            </div>
          )}
          {method === 'htr2' && (
            <div className="stsv-hint">
              {t(
                'HTR 收尾为条件式阶段:仅当该视角已处于 HTR 时给出 HTR→还原最优步数,否则显示 -。',
                'HTR-finish is conditional: a view shows its optimal HTR→solved move count only when it is already in HTR; otherwise it shows -.',
              )}
            </div>
          )}
          {method === 'fr' && (
            <div className="stsv-hint">
              {t(
                'Floppy 还原为条件式阶段:仅当该视角已处于 HTR 时给出 HTR→FR 最优步数,否则显示 -。',
                'Floppy Reduction is conditional: a view shows its optimal HTR→FR move count only when it is already in HTR; otherwise it shows -.',
              )}
            </div>
          )}

          {selFace !== null && (!allowProgressiveReveal || revealPreferenceReady) && (
            <div className="stsv-result">
              {playerBesideList && solutionPlayer}
              <div className="stsv-sols">
                {movesLoading && (!moves || moves.sols.length === 0) && (
                  <div className="stsv-status"><Spinner size={14} />{t('搜索最优解…', 'Searching…')}</div>
                )}

                {moves && !movesLoading && moves.sols.length === 0 && (
                  <div className="stsv-empty">
                    {restricted && isSentinel(moves.len)
                      ? t('该转动限制下无解(或超出深度上限)', 'No solution under this move restriction (within the depth cap)')
                      : isSentinel(moves.len)
                        ? (method === 'htr2'
                          ? t('该视角未处于 HTR,HTR 收尾不适用', 'This view is not in HTR, so HTR-finish does not apply')
                          : method === 'fr'
                            ? t('该视角未处于 HTR,Floppy 还原不适用', 'This view is not in HTR, so Floppy Reduction does not apply')
                            : t('该视角未处于 DR,HTR 不适用', 'This view is not in DR, so HTR does not apply'))
                        : t('该视角已解(0 步)', 'Already solved (0 moves)')}
                  </div>
                )}

                {moves && moves.sols.length > 0 && (
                  <>
                    {movesLoading && (
                      <div className="stsv-sols-count">
                        <Spinner size={12} className="stsv-sols-spin" label={t('搜索中…', 'Searching…')} />
                      </div>
                    )}
                    {inlineSolutions ? (
                      <div className="stsv-solution-list" role="group" aria-label={t('解法', 'Solutions')}>
                        {solutionItems.flatMap(({ value, alg, lead, startsGroup, visible, label }) => {
                          const selected = value === selectedSolIndex;
                          const row = (
                            <div className={`stsv-solution-row${selected ? ' is-selected' : ''}${startsGroup && value > 0 ? ' stsv-solution-group-start' : ''}`} key={value}>
                              {orientationButton(value, lead)}
                              <button type="button" className="stsv-solution-choice" aria-pressed={visible ? selected : undefined}
                                disabled={!visible && movesLoading}
                                onClick={(event) => {
                                  if (!visible) {
                                    revealSolution(value, revealedCount(value) + 1);
                                    return;
                                  }
                                  prepareInlineSelection(value, event.currentTarget);
                                  selectSol(value, true);
                                  copySol(alg);
                                }}>{label}</button>
                              {selected && revealControls(value, alg)}
                            </div>
                          );
                          return selected && playerInList ? [row, solutionPlayer] : [row];
                        })}
                      </div>
                    ) : <div ref={solutionControlsRef} className="stsv-solution-controls">
                      {orientationButton(selectedSolIndex, selSolParts?.lead ?? '')}
                      {selectedViewRotation && (
                        <code className="stsv-sol-prefix">{selectedViewRotation}</code>
                      )}
                      {selectedYRotation && <button type="button" className="stsv-sol-yrot" data-no-timer
                        aria-label={t('切换 y 预转体', 'Toggle y pre-rotation')}
                        onClick={() => cycleRot(selectedSolIndex)}>{selectedYRotation}</button>}
                      <CompactSelect
                        className="stsv-solution-select"
                        showArrow
                        popupClassName="stsv-solution-menu"
                        contentAnchorRef={solutionControlsRef}
                        variant="plain"
                        dataNoTimer
                        ariaLabel={t('解法', 'Solution')}
                        value={selectedSolIndex}
                        valueText={progressiveReveal && selSolAlg ? solutionText(selectedSolIndex, selSolAlg) : selSolAlg ?? ''}
                        label={<span className="stsv-sol-option"><code>{selSolAlg ? solutionText(selectedSolIndex, selSolAlg) : ''}</code></span>}
                        items={solutionItems}
                        onChange={(i) => {
                          const alg = rotateSolutionY(moves.sols[i].m, rowRot[i] ?? 0);
                          selectSol(i, solutionVisible(i, alg));
                          if (solutionVisible(i, alg)) copySol(alg);
                        }}
                      />
                      {selSolAlg && revealControls(selectedSolIndex, selSolAlg)}
                    </div>}
                  </>
                )}
              </div>

              {!inlineSolutions && !playerBesideList && solutionPlayer}
            </div>
          )}
        </>
      )}

      {solverInfo && createPortal(
        <div className="stsv-modal-backdrop" {...infoBackdrop}>
          <div className="stsv-modal" data-af-glass-optics="frosted" data-site-surface="panel" role="dialog" aria-modal="true" aria-label={STAGE_SOLVER_INFO_TITLE[lang]} onClick={(e) => e.stopPropagation()}>
            <div className="stsv-modal-head">
              <strong>{STAGE_SOLVER_INFO_TITLE[lang]}</strong>
              <button className="stsv-modal-x" onClick={() => setInfoOpen(false)} aria-label={t('关闭', 'Close')}>
                <X size={16} />
              </button>
            </div>
            <dl className="stsv-modal-kv">
              {solverInfo.entries.map(entry => <div key={entry.key}><dt>{entry.label}</dt><dd>{entry.value}</dd></div>)}
            </dl>
            <div className="stsv-modal-tablehead">
              {solverInfo.tableHeading}
              <span>{solverInfo.perWorker}</span>
            </div>
            <ul className="stsv-modal-tables">
              {solverInfo.tableRows.map((r) => (
                <li key={r.name}>
                  <code>{r.name}</code>
                  <span>{r.size}</span>
                </li>
              ))}
            </ul>
            <p className="stsv-modal-note">{solverInfo.note}</p>
          </div>
        </div>,
        document.body,
      )}
    </section>
    </SolverLanguage.Provider>
  );
}
