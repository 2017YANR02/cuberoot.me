'use client';
import '@cuberoot/timer-ui/compact-select.css';

/**
 * /scramble/gen — "Comp" mode: unified competition scramble sheet UX.
 * Single tab merges 模拟 + WCA paths:
 *   - 不填 / 自由文本 → 配置项目 + 轮数,点 生成 走 cubing/scramble 出随机打乱
 *   - 输入比赛或链接 → 自动加载 WCA 已公布打乱 (/v1/wca/scrambles)
 * 两条路径共用 SheetView + PDF 管道。
 */
import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQueryStates, parseAsString } from 'nuqs';
import Link from '@/components/AppLink';
import { MoreTogglePanel } from '@/components/MoreToggle';
import { RefreshCw, Download, X, Edit3, Image as ImageIcon, ImageOff, Dices } from '@app-foundation/icons/lucide';
import { Spinner } from '@/components/Spinner/Spinner';
import { EventIcon } from '@/components/EventIcon';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import WcaEventSelector from '@/components/WcaEventSelector';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import EventScrambleOptions from './EventScrambleOptions';
import NumberCommitInput from '@/components/NumberCommitInput';
import { onIvyModeChange } from '@/lib/scramble-ivy-mode';
import { onRediModeChange } from '@/lib/scramble-redi-mode';
import { on222ModeChange } from '@/lib/scramble-222-mode';
import { on333ModeChange } from '@/lib/scramble-333-mode';
import { on555ModeChange } from '@/lib/scramble-555-mode';
import { activeEventOf } from './_active-view';
import { CompPicker } from '@/components/CompPicker';
import { CompCell } from '@/components/CompCell/CompCell';
import { ClearButton } from '@/components/ClearButton';
import { loadComps, isCancelledComp, type Comp } from '@/lib/comp-search';
import { loadNoScrambleIds } from '@/lib/comp-no-scrambles';
import { loadFlagData, flagDataVersion } from '@/lib/country-flags';
import { localizeCompName } from '@/lib/comp-localize';
import { type WcaScrambleRow } from '@/lib/wca-results-api';
import { fetchCompName } from '@/lib/comp-wcif';
import { apiUrl } from '@/lib/api-base';
import { eventDisplayName } from '@/lib/wca-events';
import { VARIANT_LABEL, VARIANT_ORDER, dataVariantOfStage, variantDataRef, type ScrambleVariant } from '@/lib/scramble-variants';
import { TNOODLE_WCA_EVENTS, TWIZZLE_NONWCA_EVENTS, TWIZZLE_NONWCA_APPEND, tnoodleRandomScramble } from '@/lib/cubing-scramble';
import { CSTIMER_NONWCA_APPEND, CSTIMER_EVENT_IDS, CSTIMER_EVENTS, cstimerScramble, isCstimerEvent } from '@/lib/cstimer-scramble';
import { SHAPE_MOD_APPEND, SHAPE_MOD_EVENT_IDS, SHAPE_MOD_EVENTS, isShapeModEvent, shapeModSourceEvent } from '@/lib/shape-mod-scramble';
import { NATIVE_SCRAMBLE_APPEND, NATIVE_SCRAMBLE_EVENT_IDS, NATIVE_SCRAMBLE_EVENTS, isNativeScrambleEvent, nativeScramble, nativeScramblePracticeHint } from '@/lib/native-scramble';

// 配置菜单的完整项目顺序:WCA + twizzle 非 WCA + cstimer + shape-mod + native。
const TNOODLE_EVENT_IDS = [...TNOODLE_WCA_EVENTS, ...TWIZZLE_NONWCA_EVENTS, ...CSTIMER_EVENT_IDS, ...SHAPE_MOD_EVENT_IDS, ...NATIVE_SCRAMBLE_EVENT_IDS];
const TN_APPEND_EVENTS = [...TWIZZLE_NONWCA_APPEND, ...CSTIMER_NONWCA_APPEND, ...SHAPE_MOD_APPEND, ...NATIVE_SCRAMBLE_APPEND];
const CSTIMER_EVENT_ORDER: ReadonlyArray<string> = CSTIMER_EVENTS.map((e) => e.id);
const SHAPE_MOD_EVENT_ORDER: ReadonlyArray<string> = SHAPE_MOD_EVENTS.map((e) => e.id);
const NATIVE_SCRAMBLE_EVENT_ORDER: ReadonlyArray<string> = NATIVE_SCRAMBLE_EVENTS.map((e) => e.id);
import {
  allowedFormats, FORMAT_LABEL, formatAttempts, DEFAULT_EXTRA_COUNT,
  defaultEventConfig, defaultRoundConfig, groupIdxOf, groupLetter,
  type EventConfig, type WcaFormat,
} from './_wca-round';
import type { RoundSheetInput } from './_tnoodle-pdf';
import ScrambleImageDownload from '@/components/ScrambleImageDownload';
import ClockColorPicker from './ClockColorPicker';
import ProgressButton from './ProgressButton';
import CopyAllScramblesButton, { scrambleClipboardText } from './CopyAllScramblesButton';
import { scrambleEventPickerGroups } from './_event-picker';
import TranslationsPicker from './TranslationsPicker';
import SheetView, { type AttemptScramble, type RoundSheet } from './SheetView';
import CompCrossAnalysis, { type CrossFilter, type Metric, METRIC_OFFSET } from './CompCrossAnalysis';
import { useStepMap, type StepMetric, type StepMapState } from './useStepMap';
import { SubsetColorPicker, useSubsetSelection } from '@/components/SubsetColorPicker/SubsetColorPicker';
import { useCrossMap } from './useCrossMap';
import { useCompSteps, compStepKey } from './useCompSteps';
import { displaySq1ForEvent } from '@cuberoot/shared/sq1-notation';
import { useF2leoStepMap } from './useF2leoStepMap';
import { useStageFamilyStepMap, useVariantStepMap, VARIANT_WASM_ID } from './useVariantStepMap';
import { getRustCrossPool, poolSizeForDevice, type PoolNeed } from '@/lib/rust-cross-pool';
import { persistItem, readPersistedItem } from '@/lib/safe-storage';
import BoolToggle from '@/components/BoolToggle';

const GENERATOR_TAG = 'TNoodle-WCA-1.2.3-port';

// 变体 (key 与 /scramble/analyzer + /scramble/stats 对齐);标签 + 顺序走共享
// lib/scramble-variants(单一真源,别再各写一份)。
// 条件式 second_layer 只在离线统计集出现，不属于 WCA 打乱生成器。
type VariantKey = Exclude<ScrambleVariant, 'second_layer'>;
// 333(整解)在 VARIANT_ORDER 里(首页+stats 方法下拉),但 gen 无整解求解引擎,排除。
const VARIANTS: { key: VariantKey; zh: string; en: string }[] =
  VARIANT_ORDER
    .filter((key): key is VariantKey => key !== '333' && key !== 'second_layer')
    .map((key) => ({ key, ...VARIANT_LABEL[key] }));
// 每变体:阶段集 + 实时引擎能力。std=现有 cross WASM(5 阶段);f2leo/pseudo_f2leo=
// F2leoSolverWasm 浏览器当场算(4 阶段,无 xxxxc);其余暂仅靠预计算(comp_steps 未生成
// → 无数据时显示提示)。后端 comp_steps_<variant> 出齐后这些会自动秒载。
const STD_STAGES: Metric[] = ['cross', 'xc', 'xxc', 'xxxc', 'xxxxc'];
const F2L_STAGES: Metric[] = ['cross', 'xc', 'xxc', 'xxxc'];
// engine:'variant' = VariantSolverWasm 小表浏览器现算(pair 已接;eo/pseudo/pseudo_pair
// solver 就绪后从 'none' 改 'variant')。'none' = 仅 comp_steps 预计算,无 client 引擎。
const VARIANT_SPEC: Record<VariantKey, { stages: Metric[]; engine: 'std' | 'f2leo' | 'variant' | 'stagefamily' | 'none' }> = {
  half_xcross: { stages: ['half_cross', 'half_xcross', 'half_xxcross', 'half_xxxcross'], engine: 'std' },
  std: { stages: STD_STAGES, engine: 'std' },
  // UI 聚合方法:真题生成只含已有 WCA 步数数据的小花 / 第一层阶段。
  lbl: { stages: ['bdaisy', 'bfirst_face', 'bfirst_layer'], engine: 'none' },
  daisy: { stages: ['bdaisy'], engine: 'stagefamily' },
  first_layer: { stages: ['bfirst_face', 'bfirst_layer'], engine: 'stagefamily' },
  // EO 是 UI 聚合方法:EOLine 变体的两阶段(beo/beoline)并进来,细分落阶段下拉。engine 按
  // 阶段所属数据变体取(见 dataVariant / variantEngine)—— EO+十字系列走 VariantSolverWasm,
  // EO / EOLine 走 EoDrSolverWasm,不能只看方法。
  eo: { stages: ['beo', 'beoline', ...STD_STAGES], engine: 'variant' },
  pair: { stages: F2L_STAGES, engine: 'variant' },
  pseudo: { stages: F2L_STAGES, engine: 'variant' },
  pseudo_pair: { stages: F2L_STAGES, engine: 'variant' },
  f2leo: { stages: F2L_STAGES, engine: 'f2leo' },
  pseudo_f2leo: { stages: F2L_STAGES, engine: 'f2leo' },
  // 块族:UI 聚合为方法 'block'(阶段=块形状);数据层按 metric 经 BLOCK_STAGE_VARIANT
  // 映射回 123/222/223/123x2(comp_steps 文件 + WASM need 都按底层变体取)。
  // Roux223SolverWasm / EoDrSolverWasm 浏览器现算,comp_steps 命中则秒出。
  block: { stages: ['b122', 'b123', 'b222', 'b223', 'bf2b'], engine: 'stagefamily' },
  '123': { stages: ['b122', 'b123'], engine: 'stagefamily' },
  '123x2': { stages: ['bf2b'], engine: 'stagefamily' },
  '222': { stages: ['b222'], engine: 'stagefamily' },
  '223': { stages: ['b223'], engine: 'stagefamily' },
  eoline: { stages: ['beo', 'beoline'], engine: 'stagefamily' },
  dr: { stages: ['bdr'], engine: 'stagefamily' },
  // htr 为条件式阶段(原始打乱不适用),不进 VARIANT_ORDER 下拉;条目仅满足类型完备。
  htr: { stages: [], engine: 'none' },
  // htr2(HTR 收尾)同 htr 条件式,不进 VARIANT_ORDER 下拉;条目仅满足类型完备。
  htr2: { stages: [], engine: 'none' },
  // fr(Floppy 还原)同 htr 条件式,不进 VARIANT_ORDER 下拉;条目仅满足类型完备。
  fr: { stages: [], engine: 'none' },
  // 333(整解)gen 无求解引擎,已从 VARIANTS 过滤掉;条目仅满足类型完备。
  '333': { stages: [], engine: 'none' },
};
const EMPTY_STEP: StepMapState = { map: null, ready: true, done: 0, total: 0, error: null };
const EMPTY_MAP_TN: Map<string, number[]> = new Map();
// 阶段下拉显示名走 lib/scramble-variants 的 stageLabel(b 前缀指标键已在表内别名)。

interface Props {
  t: (zh: string, en: string) => string;
  isZh: boolean;
  showPreview: boolean;
  onTogglePreview: () => void;
  /** GenPage header 提供的 portal 目标:CompPicker(及 loaded/readonly 两个变体)
   *  会通过 createPortal 渲染到这里。null 时 fallback 回 body 内联。 */
  compHeaderSlot?: HTMLDivElement | null;
  /** SQ1 打乱记号:true=简写(默认),false=WCA 官方完整 (x, y) /。涉及 sq1 才显开关。 */
  sq1Compact: boolean;
  onSq1CompactChange: (v: boolean) => void;
  /** 内嵌模式:固定加载某场 WCA 比赛(如 /wca/comp/[slug] 的「打乱」页)。设了它就:
   *  自动加载该比赛、不写 ?comp、隐藏比赛选择器 + 整套配置/生成 UI,只渲染已加载的打乱视图。
   *  其余行为(event/round 深链、十字分析、PDF)与普通 comp 模式一致。 */
  forcedCompId?: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

// 十字分析总开关(每行徽标 + 分布面板)。默认关 —— 不显式开「分析」就完全没有分析;
// 仅当用户曾手动开过(localStorage='1')才默认开。
const SHOW_CROSS_KEY = 'gen:showCross';
function readShowCross(): boolean {
  return readPersistedItem(SHOW_CROSS_KEY) === '1';
}
// 分析范围:本轮(默认) / 全部轮次。localStorage 记忆。
const SCOPE_ALL_KEY = 'gen:cxScopeAll';
function readScopeAll(): boolean {
  return readPersistedItem(SCOPE_ALL_KEY) === '1';
}
// 最优等态打乱:把展示的比赛打乱换成预计算的同态最短打乱(server optimal_scramble)。默认开,localStorage 记忆。
const SHOW_OPTIMAL_KEY = 'gen:cxShowOptimal';
function readShowOptimal(): boolean {
  return readPersistedItem(SHOW_OPTIMAL_KEY) !== '0';
}
const NO_SCRAMBLES: string[] = [];
// 用 3x3 打乱、可做十字步数分析的项目。多盲(mbf/mbo)拆成逐方块行后,每个方块就是
// 一条 333bf 式打乱,逐方块做十字分析与 333bf 完全一致,故纳入。
const FAMILY_333 = new Set(['333', '333oh', '333ft', '333fm', '333bf', '333mbf', '333mbo']);

// ── WCA load helpers (was ImportMode.tsx) ─────────────────────────────────
function inferFormat(event: string, nonExtraCount: number): WcaFormat {
  const allowed = allowedFormats(event);
  const COUNT: Record<WcaFormat, number> = { 'a': 5, 'm': 3, '5': 5, '3': 3, '2': 2, '1': 1 };
  return allowed.find((f) => COUNT[f] === nonExtraCount) ?? allowed[0];
}

/** 流式读取响应体,边收边报告字节进度。proxy 失败则 fallback 到 WCA 直拉。 */
async function streamFetchScrambles(
  compId: string,
  onProgress: (received: number, total: number) => void,
): Promise<WcaScrambleRow[] | null> {
  const candidates = [
    apiUrl(`/v1/wca/scrambles?compId=${encodeURIComponent(compId)}`),
    `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(compId)}/scrambles`,
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) continue;
      const total = Number(res.headers.get('Content-Length') ?? 0);
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let text = '';
      let received = 0;
      onProgress(0, total);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        received += value.length;
        onProgress(received, total);
      }
      text += decoder.decode();
      const json = JSON.parse(text);
      return Array.isArray(json) ? (json as WcaScrambleRow[]) : null;
    } catch {
      // try next candidate
    }
  }
  return null;
}

function buildSheetsFromWca(rows: WcaScrambleRow[]): RoundSheet[] {
  type Key = string;
  const groups = new Map<Key, WcaScrambleRow[]>();
  const roundTypes = new Map<string, Set<string>>();
  for (const r of rows) {
    let types = roundTypes.get(r.event_id);
    if (!types) { types = new Set(); roundTypes.set(r.event_id, types); }
    types.add(r.round_type_id);
    const k = `${r.event_id}|${r.round_type_id}|${r.group_id}`;
    let arr = groups.get(k);
    if (!arr) { arr = []; groups.set(k, arr); }
    arr.push(r);
  }
  // 按项目实际公布的轮次编号。组合制决赛 c 与复赛 2 必须分组后再排序。
  const roundsByEvent = new Map([...roundTypes].map(([ev, types]) =>
    [ev, [...types].sort((a, b) => roundChronologicalOrder(a) - roundChronologicalOrder(b))] as const));
  const groupCountByER = new Map<string, number>();
  for (const k of groups.keys()) {
    const [ev, ri] = k.split('|');
    const erKey = `${ev}|${ri}`;
    groupCountByER.set(erKey, (groupCountByER.get(erKey) ?? 0) + 1);
  }
  const sheets: RoundSheet[] = [];
  for (const [k, arr] of groups) {
    const [event, roundTypeId, groupId] = k.split('|');
    const roundIdx = roundsByEvent.get(event)!.indexOf(roundTypeId);
    const isFinal = roundTypeId === 'c' || roundTypeId === 'f';
    const main = arr.filter((r) => !r.is_extra).sort((a, b) => a.scramble_num - b.scramble_num);
    const extras = arr.filter((r) => r.is_extra).sort((a, b) => a.scramble_num - b.scramble_num);
    const totalGroups = groupCountByER.get(`${event}|${roundTypeId}`) ?? 1;
    // MBLD:每个 row(scramble_num)= 一把,其 scramble 字段是多行,逐行 = 一个魔方。
    // 拆成一把一张 sheet,每个魔方独占一行(各自出图),与本地生成路径同构。
    if (event === '333mbf' || event === '333mbo') {
      [...main, ...extras].forEach((r, ai) => {
        const cubeRows: AttemptScramble[] = r.scramble
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((s, ci) => ({ label: String(ci + 1), scramble: s, isExtra: r.is_extra }));
        sheets.push({
          event,
          roundIdx, roundTypeId, isFinal,
          groupIdx: groupIdxOf(groupId),
          format: inferFormat(event, main.length || 1),
          attemptNumber: ai,
          attempts: cubeRows,
          totalGroups,
        });
      });
      continue;
    }
    const attempts: AttemptScramble[] = [
      ...main.map((r, i) => ({ label: String(i + 1), scramble: r.scramble, isExtra: false, optimalScramble: r.optimal_scramble ?? undefined })),
      ...extras.map((r, i) => ({ label: `E${i + 1}`, scramble: r.scramble, isExtra: true, optimalScramble: r.optimal_scramble ?? undefined })),
    ];
    sheets.push({
      event,
      roundIdx, roundTypeId, isFinal,
      groupIdx: groupIdxOf(groupId),
      format: inferFormat(event, main.length || 1),
      attempts,
      totalGroups,
    });
  }
  sheets.sort((a, b) => {
    if (a.event !== b.event) return a.event.localeCompare(b.event);
    if (a.roundIdx !== b.roundIdx) return a.roundIdx - b.roundIdx;
    if (a.groupIdx !== b.groupIdx) return a.groupIdx - b.groupIdx;
    return (a.attemptNumber ?? 0) - (b.attemptNumber ?? 0);
  });
  return sheets;
}

export default function TNoodleMode({ t, isZh, showPreview, onTogglePreview, compHeaderSlot, sq1Compact, onSq1CompactChange, forcedCompId }: Props) {
  // URL 同步走 nuqs(全 replace,不堆历史):comp = 已加载比赛 id;event/round/group/attempt
  // = 深链选中态。其它键(mode 等,由 GenPage 持有)互不干扰。?mode= 等保留。
  const [urlQuery, setUrlQuery] = useQueryStates(
    {
      comp: parseAsString,
      event: parseAsString,
      round: parseAsString,
      group: parseAsString,
      attempt: parseAsString,
    },
    { history: 'replace', scroll: false },
  );
  // 增量改写 URL query:null/'' 删键(nuqs 把 null 当删键),否则设值。
  // 只动 patch 里的键,其余(comp/mode 等)原样保留(useQueryStates 批量 setter 默认行为)。
  const writeDeepLink = useCallback(
    (patch: Record<string, string | number | null>) => {
      const next: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(patch)) {
        next[k] = v === null || v === '' ? null : String(v);
      }
      setUrlQuery(next as Parameters<typeof setUrlQuery>[0]);
    },
    [setUrlQuery],
  );
  const urlComp = urlQuery.comp ?? '';

  // CompPicker 的当前文本(用户在输入框里看到/输入的内容)。
  // 在 mock 路径里它兼作 PDF 标题(空则 fallback 到今天日期)。
  const [compInput, setCompInput] = useState<string>('');

  // 一旦走 WCA 路径加载成功,记录 id + 原始英文名(显示由 CompCell + localizeCompName 处理)。
  // loadedCompId 同时是 mock vs wca 路径的判别(非 null = wca)。
  const [loadedCompId, setLoadedCompId] = useState<string | null>(null);
  const [loadedCompName, setLoadedCompName] = useState<string | null>(null);

  const [events, setEvents] = useState<Record<string, EventConfig>>({
    '333': defaultEventConfig('333'),
  });
  const [sheets, setSheets] = useState<RoundSheet[] | null>(null);
  const [viewedEvent, setViewedEvent] = useState<string | null>(null);
  const [viewedRoundIdx, setViewedRoundIdx] = useState<number | null>(null);
  // 深链选中的某一把:{分组序号, attempt label}。驱动行高亮 + 滚动定位,并写进 URL ?group=&attempt=。
  const [selected, setSelected] = useState<{ groupIdx: number; label: string } | null>(null);
  // 深链套用一次性闸:每个 comp 仅在加载后套用 URL 的 event/round/group/n 一次,之后让用户导航接管。
  const deepLinkAppliedRef = useRef<string | null>(null);
  // viewedEvent 套用后再补 round/选中把的中转(避开「切 event 清 round」的 effect 把 round 清掉)。
  const pendingDeepLinkRef = useRef<{ event: string; round: number | null; group: number | null; label: string | null } | null>(null);

  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState<{ done: number; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pdfBuilding, setPdfBuilding] = useState(false);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);

  const autoLoadedRef = useRef<string | null>(null);
  // 用户点垃圾桶可以中途取消生成 — generate() 每轮 tick 检一下,被置 true 就早退。
  const generateAbortRef = useRef(false);
  // loadWca() 过期请求守卫:每次调用领一个新世代号,reset() / 新一次 loadWca 都会递增它,
  // 让旧请求 resolve 时发现自己已过期而放弃 —— 否则「点 × 清空」和一个仍在途的 fetch 竞态,
  // fetch 慢慢回来后会把刚清掉的 loadedCompId / URL 悄悄写回去(bug:点 clear 又变回原比赛)。
  const loadGenRef = useRef(0);

  // 后台预生成 cache。用户调 event / rounds / sets 时,后台默默按当前配置 top up
  // 对应 scramble type 的 pool;点击 生成 时直接 drain pool 而不是现场算。
  // key = 传给 tnoodleRandomScramble 的 scramble type ('333bf' for MBLD, ev otherwise)。
  // targetRef 由 effect 实时写,fill loop 每轮重读 —— 配置中途上调 mbldCubes/sets
  // 时已 in-flight 的 fill 能跟上,不需要等 fill 退出再重启。
  const cacheRef = useRef<Record<string, string[]>>({});
  const cacheBusyRef = useRef<Set<string>>(new Set());
  const cacheTargetRef = useRef<Record<string, number>>({});
  // 打乱口径/引擎切换(222 wca↔optimal、333 wca↔m2p、555 rs↔rm)会改变输出,预生成的本地
  // 缓存必须作废并重灌;pregenGen 代际号让 in-flight fill 检测到切换后停手,免把旧口径混进新池。
  const pregenGenRef = useRef(0);
  const [scrambleModeVer, setScrambleModeVer] = useState(0);
  useEffect(() => {
    const invalidate = () => {
      pregenGenRef.current += 1;
      cacheRef.current = {};
      cacheTargetRef.current = {};
      setScrambleModeVer((v) => v + 1);
    };
    const uns = [on222ModeChange(invalidate), on333ModeChange(invalidate), on555ModeChange(invalidate), onRediModeChange(invalidate), onIvyModeChange(invalidate)];
    return () => uns.forEach((un) => un());
  }, []);

  const [flagVer, setFlagVer] = useState(flagDataVersion());
  useEffect(() => {
    loadFlagData().then((v) => { if (v !== flagVer) setFlagVer(v); });
  }, [flagVer]);

  // 非 WCA 阶数(nxn1、nxn8..nxn300)按 N 升序排，接在 WCA 项目之后。
  const customNxN = useMemo(
    () => Object.keys(events)
      .filter((id) => /^nxn\d+$/.test(id))
      .sort((a, b) => parseInt(a.slice(3), 10) - parseInt(b.slice(3), 10)),
    [events],
  );
  const enabledEvents = useMemo(
    () => [
      ...TNOODLE_WCA_EVENTS.filter((e) => events[e]),
      ...TWIZZLE_NONWCA_EVENTS.filter((e) => events[e]),
      ...CSTIMER_EVENT_ORDER.filter((e) => events[e]),
      ...SHAPE_MOD_EVENT_ORDER.filter((e) => events[e]),
      ...NATIVE_SCRAMBLE_EVENT_ORDER.filter((e) => events[e]),
      ...customNxN,
    ],
    [events, customNxN],
  );
  const configPickerGroups = useMemo(
    () => scrambleEventPickerGroups([...TNOODLE_EVENT_IDS, ...customNxN], TN_APPEND_EVENTS, isZh),
    [customNxN, isZh],
  );

  const toggleEvent = (e: string) => {
    setEvents((prev) => {
      const next = { ...prev };
      if (next[e]) delete next[e];
      else next[e] = defaultEventConfig(e);
      return next;
    });
  };

  // 高阶 NxN 入选 → defaultEventConfig 兜底。
  const addHighNxN = (n: number) => {
    const id = n >= 2 && n <= 7 ? String(n).repeat(3) : `nxn${n}`;
    setEvents((prev) => {
      if (prev[id]) return prev;
      return { ...prev, [id]: defaultEventConfig(id) };
    });
  };
  const setRoundCount = (e: string, count: number) => {
    setEvents((prev) => {
      const cfg = prev[e];
      if (!cfg) return prev;
      const rounds = [...cfg.rounds];
      while (rounds.length < count) rounds.push(defaultRoundConfig(e));
      while (rounds.length > count) rounds.pop();
      return { ...prev, [e]: { ...cfg, rounds } };
    });
  };

  const updateRound = (e: string, ri: number, patch: Partial<EventConfig['rounds'][number]>) => {
    setEvents((prev) => {
      const cfg = prev[e];
      if (!cfg) return prev;
      const rounds = cfg.rounds.map((r, i) => (i === ri ? { ...r, ...patch } : r));
      return { ...prev, [e]: { ...cfg, rounds } };
    });
  };

  const setMbldCubes = (e: string, cubes: number) => {
    setEvents((prev) => {
      const cfg = prev[e];
      if (!cfg) return prev;
      return { ...prev, [e]: { ...cfg, mbldCubes: cubes } };
    });
  };

  const setEventColors = (e: string, colors: Record<string, string> | undefined) => {
    setEvents((prev) => {
      const cfg = prev[e];
      if (!cfg) return prev;
      return { ...prev, [e]: { ...cfg, colors } };
    });
  };

  const totalAttempts = useMemo(() => {
    let n = 0;
    for (const ev of enabledEvents) {
      const cfg = events[ev];
      for (const r of cfg.rounds) {
        const sets = Math.max(1, r.scrambleSets);
        if (ev === '333mbf' || ev === '333mbo') {
          n += formatAttempts(r.format) * (cfg.mbldCubes ?? 8) * sets;
        } else if (ev === '333fm') {
          n += formatAttempts(r.format) * sets;
        } else {
          n += (formatAttempts(r.format) + DEFAULT_EXTRA_COUNT) * sets;
        }
      }
    }
    return n;
  }, [enabledEvents, events]);

  // Map event → cache/scramble key. WCA MBLD shares 333bf scramble; shape mods
  // borrow scramble from underlying WCA event (Pyramorphix → 222, Mirror → 333);
  // cstimer events keep their own id (worker dispatches by it).
  const scrambleTypeFor = (ev: string): string => {
    if (ev === '333mbf' || ev === '333mbo') return '333bf';
    if (isShapeModEvent(ev)) return shapeModSourceEvent(ev) ?? ev;
    return ev;
  };

  // Generate one scramble: native puzzles → shared pure generator;
  // cstimer ids → worker bridge; everything else → cubing.js / TNoodle pool.
  const generateOne = async (type: string): Promise<string> => {
    if (isNativeScrambleEvent(type)) return nativeScramble(type);
    if (isCstimerEvent(type) && type !== 'redi_cube') return cstimerScramble(type);
    return (await tnoodleRandomScramble(type)) ?? '';
  };

  const drawScramble = async (type: string): Promise<string> => {
    const q = cacheRef.current[type];
    const scramble = q?.length ? q.shift()! : await generateOne(type);
    if (!scramble.trim()) throw new Error('Empty scramble');
    return scramble;
  };

  // 后台预生成:用户在 configure 模式下调整时,按当前配置算出每种 scramble type
  // 需要的数量,默默 top up cache。WCA 加载路径 / 已生成视图 都跳过。
  useEffect(() => {
    if (forcedCompId || loadedCompId || sheets) return;
    const need = new Map<string, number>();
    for (const ev of enabledEvents) {
      const cfg = events[ev];
      if (!cfg) continue;
      const type = scrambleTypeFor(ev);
      let n = 0;
      for (const r of cfg.rounds) {
        const sets = Math.max(1, r.scrambleSets);
        if (ev === '333mbf' || ev === '333mbo') {
          n += formatAttempts(r.format) * (cfg.mbldCubes ?? 8) * sets;
        } else if (ev === '333fm') {
          n += formatAttempts(r.format) * sets;
        } else {
          n += (formatAttempts(r.format) + DEFAULT_EXTRA_COUNT) * sets;
        }
      }
      need.set(type, (need.get(type) ?? 0) + n);
    }
    // 先把 targetRef 同步到当前值;in-flight fill 会在每轮 while 重读到新 target。
    for (const [type, target] of need) cacheTargetRef.current[type] = target;
    for (const [type] of need) {
      if (cacheBusyRef.current.has(type)) continue;
      if ((cacheRef.current[type]?.length ?? 0) >= (cacheTargetRef.current[type] ?? 0)) continue;
      cacheBusyRef.current.add(type);
      const myGen = pregenGenRef.current;
      (async () => {
        try {
          while ((cacheRef.current[type]?.length ?? 0) < (cacheTargetRef.current[type] ?? 0)) {
            const s = await generateOne(type);
            if (!s.trim()) throw new Error('Empty scramble');
            if (pregenGenRef.current !== myGen) return; // 口径已切换,丢弃旧口径结果
            if (!cacheRef.current[type]) cacheRef.current[type] = [];
            cacheRef.current[type].push(s ?? '');
          }
        } catch (err) {
          console.warn('[gen/comp] background prefill failed', type, err);
        } finally {
          cacheBusyRef.current.delete(type);
        }
      })();
    }
  }, [enabledEvents, events, loadedCompId, sheets, forcedCompId, scrambleModeVer]);

  // ── mock 生成 ─────────────────────────────────────────────────
  const generate = async () => {
    generateAbortRef.current = false;
    setGenerating(true);
    setError(null);
    setPdfFailed(false);
    let done = 0;
    const total = totalAttempts;
    setGenProgress({ done: 0, total });
    const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0));
    // tick 内 throw 这个 sentinel,catch 里识别并静默退出 — 避开层层 break。
    // 延迟最多 1 个 scramble(in-flight 的 drawScramble 必须先 resolve)。
    const ABORT_SENTINEL = {};
    const tick = async () => {
      if (generateAbortRef.current) throw ABORT_SENTINEL;
      done += 1;
      setGenProgress({ done, total });
      if (done % 2 === 0) await yieldToUi();
    };
    try {
      const out: RoundSheet[] = [];
      const failed: string[] = [];
      outer: for (const ev of enabledEvents) {
        if (generateAbortRef.current) break outer;
        const eventStart = out.length;
        try {
          const cfg = events[ev];
          for (let ri = 0; ri < cfg.rounds.length; ri++) {
            if (generateAbortRef.current) break outer;
            const round = cfg.rounds[ri];
            const mainCount = formatAttempts(round.format);
            for (let g = 0; g < Math.max(1, round.scrambleSets); g++) {
              if (generateAbortRef.current) break outer;
              if (ev === '333mbf' || ev === '333mbo') {
                const cubesPerAttempt = cfg.mbldCubes ?? 8;
                for (let a = 0; a < mainCount; a++) {
                  const cubeRows: AttemptScramble[] = [];
                  for (let c = 0; c < cubesPerAttempt; c++) {
                    const s = await drawScramble('333bf');
                    cubeRows.push({ label: String(c + 1), scramble: s, isExtra: false });
                    await tick();
                  }
                  out.push({
                    event: ev, roundIdx: ri, groupIdx: g,
                    format: round.format,
                    attemptNumber: a,
                    attempts: cubeRows,
                    copies: round.copies,
                    totalGroups: round.scrambleSets,
                  });
                }
              } else if (ev === '333fm') {
                const type = scrambleTypeFor(ev);
                for (let a = 0; a < mainCount; a++) {
                  const s = await drawScramble(type);
                  await tick();
                  out.push({
                    event: ev, roundIdx: ri, groupIdx: g,
                    format: round.format,
                    attemptNumber: a,
                    attempts: [{ label: '1', scramble: s, isExtra: false }],
                    locales: round.locales,
                    copies: round.copies,
                    totalGroups: round.scrambleSets,
                  });
                }
              } else {
                const type = scrambleTypeFor(ev);
                const attempts: AttemptScramble[] = [];
                for (let i = 0; i < mainCount; i++) {
                  const s = await drawScramble(type);
                  attempts.push({ label: String(i + 1), scramble: s, isExtra: false });
                  await tick();
                }
                for (let i = 0; i < DEFAULT_EXTRA_COUNT; i++) {
                  const s = await drawScramble(type);
                  attempts.push({ label: `E${i + 1}`, scramble: s, isExtra: true });
                  await tick();
                }
                out.push({
                  event: ev, roundIdx: ri, groupIdx: g,
                  format: round.format,
                  attempts,
                  copies: round.copies,
                  totalGroups: round.scrambleSets,
                });
              }
            }
          }
        } catch (err) {
          if (err === ABORT_SENTINEL) throw err;
          console.error('[gen/comp] generate failed', ev, err);
          out.splice(eventStart); // Discard incomplete rounds of this event only.
          failed.push(ev);
        }
      }
      if (!generateAbortRef.current) {
        setError(failed.length ? t('生成失败，可重新生成：', 'Generation failed; regenerate to retry: ')
          + failed.map((ev) => eventDisplayName(ev, isZh)).join(', ') : null);
        setSheets(out.length ? out : null);
        // viewedEvent = null 让 activeEventOf 落到默认 (333 若存在,否则首项)。
        setViewedEvent(null);
        setViewedRoundIdx(null);
      }
    } catch (err) {
      if (err !== ABORT_SENTINEL) console.error('[gen/comp] generate failed', err);
      // abort 路径:静默退出,垃圾桶的 setSheets(null) 已经清场。
    } finally {
      setGenerating(false);
      setGenProgress(null);
    }
  };

  // ── WCA 加载(picker pick / URL paste / ?comp= 直链) ─────────
  // name 解析顺序: nameOverride → 本地索引 (loadComps) → WCA API (fetchCompName)
  // 本地索引 ~4.4MB 但全局缓存,picker 聚焦时就预热好了。WCA API 时不时被 CORS/网络挡
  // 或 upcoming 比赛延迟上线,本地拿到就直接用,绕开兜底成 slug "PleaseDontDNF..." 的坑。
  const loadWca = async (compId: string, nameOverride?: string) => {
    if (!compId) return;
    // 领一个世代号:reset() / 另一次 loadWca 会让它作废,resolve 时对比发现过期就整段放弃
    // (不 setError/setSheets/写 URL),避免旧请求盖掉用户已经 clear 掉的状态。
    const myGen = ++loadGenRef.current;
    setLoading(true);
    setLoadProgress({ done: 0, total: 0 });
    setError(null);
    setPdfFailed(false);
    try {
      const resolveName = async (): Promise<string | null> => {
        if (nameOverride) return nameOverride;
        const localComps = await loadComps().catch(() => [] as Comp[]);
        const local = localComps.find((c) => c.id === compId);
        if (local?.name) return local.name;
        return fetchCompName(compId);
      };
      const [data, name] = await Promise.all([
        streamFetchScrambles(compId, (done, total) => setLoadProgress({ done, total })),
        resolveName(),
      ]);
      if (myGen !== loadGenRef.current) return; // 过期:已被 reset() 或更新的 loadWca 取代
      if (!data || data.length === 0) {
        setError(t('未找到该比赛或暂无已公布的打乱', 'Competition not found or no published scrambles'));
        return;
      }
      const built = buildSheetsFromWca(data);
      setSheets(built);
      // viewedEvent = null 让 activeEventOf 落到默认 (333 若存在,否则首项)。
      setViewedEvent(null);
      setViewedRoundIdx(null);
      setLoadedCompId(compId);
      setLoadedCompName(name);
      // 内嵌模式(forcedCompId)不往 URL 写 ?comp —— 比赛页自己的 slug 已在路径里。
      if (!forcedCompId) setUrlQuery({ comp: compId });
    } catch (err) {
      if (myGen !== loadGenRef.current) return;
      setError(t('网络错误', 'Network error') + ': ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      if (myGen === loadGenRef.current) {
        setLoading(false);
        setLoadProgress(null);
      }
    }
  };

  const onPickComp = (c: Comp) => {
    setCompInput(localizeCompName(c.id, c.name, isZh));
    loadWca(c.id, c.name);
  };

  // 随机挑一场已结束/未取消/有项目的真比赛,跳过黑名单(WCA dump 抽出:2020 前
  // 真办过但没 scrambles 的 1675 场,2020+ 默认全有 scrambles 不过滤)。
  const pickRandomComp = async () => {
    const [all, noScrambles] = await Promise.all([
      loadComps().catch(() => [] as Comp[]),
      loadNoScrambleIds().catch(() => new Set<string>()),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const candidates = all.filter((c) =>
      !isCancelledComp(c) &&
      (c.events?.length ?? 0) > 0 &&
      (c.end_date || c.start_date) < today &&
      !noScrambles.has(c.id)
    );
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    onPickComp(pick);
  };

  // URL ?comp=... → mount/变更时自动加载一次。
  useEffect(() => {
    if (!urlComp || urlComp === loadedCompId || urlComp === autoLoadedRef.current || loading) return;
    autoLoadedRef.current = urlComp;
    loadWca(urlComp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlComp]);

  // 内嵌模式:forcedCompId → mount/变更时自动加载一次(同 urlComp 路径,只是数据源是 prop)。
  useEffect(() => {
    if (!forcedCompId || forcedCompId === loadedCompId || forcedCompId === autoLoadedRef.current || loading) return;
    autoLoadedRef.current = forcedCompId;
    loadWca(forcedCompId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forcedCompId]);

  // 切 event 时清掉旧的 round 选择,让默认落回新 event 的第一个轮次
  useEffect(() => {
    setViewedRoundIdx(null);
  }, [viewedEvent]);

  // ── 重置回配置模式 ─────────────────────────────────────────
  const reset = () => {
    loadGenRef.current++; // 作废任何仍在途的 loadWca(),防它 resolve 后把清空的状态写回来
    setSheets(null);
    setViewedEvent(null);
    setViewedRoundIdx(null);
    setSelected(null);
    setError(null);
    setPdfFailed(false);
    // mock 路径:保留 compInput(用户的标题文本)
    // wca 路径:清掉 loaded 状态 + compInput + URL ?comp 及深链参数
    if (loadedCompId) {
      setLoadedCompId(null);
      setLoadedCompName(null);
      setCompInput('');
      autoLoadedRef.current = null;
      deepLinkAppliedRef.current = null;
      setUrlQuery({ comp: null, event: null, round: null, group: null, attempt: null });
    }
  };

  // ── PDF 下载(两条路径共用) ────────────────────────────────
  const downloadPdf = async () => {
    if (!sheets || sheets.length === 0) return;
    setPdfFailed(false);
    setPdfBuilding(true);
    setPdfProgress({ done: 0, total: 1 });
    try {
      const { generateTnoodlePdf } = await import('./_tnoodle-pdf');
      const sheetInputs: RoundSheetInput[] = sheets.map((s) => ({
        event: s.event,
        roundIdx: s.roundIdx,
        isFinal: s.isFinal,
        groupIdx: s.groupIdx,
        format: s.format,
        attemptNumber: s.attemptNumber,
        attempts: s.attempts.map((a) => ({ label: a.label, isExtra: a.isExtra, scramble: displaySq1ForEvent(s.event, a.scramble, sq1Compact) })),
        locales: s.locales,
        copies: s.copies,
        totalGroups: s.totalGroups,
      }));
      const eventColors: Record<string, Record<string, string>> = {};
      if (!loadedCompId) {
        for (const ev of Object.keys(events)) {
          const c = events[ev].colors;
          if (c) eventColors[ev] = c;
        }
      }
      const title = loadedCompId
        ? (loadedCompName ?? loadedCompId)
        : (compInput.trim() || `Scrambles for ${todayIso()}`);
      const blob = await generateTnoodlePdf(sheetInputs, {
        competitionTitle: title,
        generatorTag: sheetInputs.some(({ event }) => isNativeScrambleEvent(event)) ? 'CubeRoot' : GENERATOR_TAG,
        isZh,
        showPreview,
        onProgress: (done, total) => setPdfProgress({ done, total }),
        eventColors,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/[^\w一-龥-]+/g, '_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error('[gen/comp] pdf failed', err);
      setPdfFailed(true);
    } finally {
      setPdfBuilding(false);
      setPdfProgress(null);
    }
  };

  // ── 视图衍生 ───────────────────────────────────────────────
  const eventsInSheets = useMemo(
    () => Array.from(new Set((sheets ?? []).map((s) => s.event))),
    [sheets],
  );
  const viewPickerGroups = useMemo(
    () => scrambleEventPickerGroups(eventsInSheets, TN_APPEND_EVENTS, isZh),
    [eventsInSheets, isZh],
  );
  const roundCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sheet of sheets ?? []) {
      counts[sheet.event] = Math.max(counts[sheet.event] ?? 0, sheet.roundIdx + 1);
    }
    return counts;
  }, [sheets]);

  // 深链套用:comp 加载完(sheets 就绪)后,把 URL 的 ?event/round/group/n 套到视图状态,
  // 每个 comp 只做一次。先 setViewedEvent,round/选中把交给下方「补 pending」effect 在
  // 「切 event 清 round」之后补回(否则 round 会被清掉)。
  useEffect(() => {
    if (!sheets || !loadedCompId) return;
    if (deepLinkAppliedRef.current === loadedCompId) return;
    const ev = urlQuery.event ?? '';
    if (!ev || !eventsInSheets.includes(ev)) { deepLinkAppliedRef.current = loadedCompId; return; }
    deepLinkAppliedRef.current = loadedCompId;
    const rawRound = urlQuery.round ?? '';
    const groupP = urlQuery.group ?? '';
    const nP = urlQuery.attempt ?? '';
    const gIdx = /^[A-Za-z]+$/.test(groupP) ? groupIdxOf(groupP) : null;
    // URL 使用从 1 开始的轮次，也接受 WCA 字母轮次代码。
    const roundP = Number(rawRound);
    const match = sheets.find(sh => sh.event === ev && (
      roundP > 0 ? sh.roundIdx + 1 === roundP : sh.roundTypeId === rawRound
    ));
    pendingDeepLinkRef.current = {
      event: ev,
      round: match?.roundIdx ?? null,
      group: gIdx,
      label: nP || null,
    };
    setViewedEvent(ev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, loadedCompId, eventsInSheets]);

  // viewedEvent 套用后(上面「切 event 清 round」的 effect 已把 round 清空)补回 round + 选中把。
  useEffect(() => {
    const p = pendingDeepLinkRef.current;
    if (!p || p.event !== viewedEvent) return;
    pendingDeepLinkRef.current = null;
    if (p.round !== null) setViewedRoundIdx(p.round);
    if (p.group !== null && p.label) setSelected({ groupIdx: p.group, label: p.label });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewedEvent]);
  // 3x3 系列(333/oh/ft/fm/bf)cross-step 分析:跟随当前事件视图。
  const activeView = activeEventOf(viewedEvent, eventsInSheets);
  const practiceHint = nativeScramblePracticeHint(activeView);
  const is333Family = FAMILY_333.has(activeView ?? '');
  const analysisScrambles = useMemo(() => {
    const out: string[] = [];
    if (!is333Family) return out;
    const seen = new Set<string>();
    for (const sh of sheets ?? []) {
      if (sh.event !== activeView) continue;
      for (const a of sh.attempts) {
        if (a.scramble && !seen.has(a.scramble)) { seen.add(a.scramble); out.push(a.scramble); }
      }
    }
    return out;
  }, [sheets, activeView, is333Family]);
  const [showCross, setShowCrossState] = useState(false);
  const setShowCross = (v: boolean) => {
    setShowCrossState(v);
    persistItem(SHOW_CROSS_KEY, v ? '1' : '0');
  };
  const [includeExtras, setIncludeExtras] = useState(true);
  // 分析范围:false=本轮(默认) / true=全部轮次。
  const [analysisAll, setAnalysisAllState] = useState(false);
  const setAnalysisAll = (v: boolean) => {
    setAnalysisAllState(v);
    persistItem(SCOPE_ALL_KEY, v ? '1' : '0');
  };
  // 最优等态打乱开关:开后把展示的打乱换成预计算的同态最短打乱(server optimal_scramble)。
  const [showOptimal, setShowOptimalState] = useState(true);
  const setShowOptimal = (v: boolean) => {
    setShowOptimalState(v);
    persistItem(SHOW_OPTIMAL_KEY, v ? '1' : '0');
  };
  // 本组件在批量模式下也会隐藏挂载；首帧固定默认值，挂载后再恢复偏好。
  useEffect(() => {
    setShowCrossState(readShowCross());
    setAnalysisAllState(readScopeAll());
    setShowOptimalState(readShowOptimal());
  }, []);
  // 十字分析里点某步 → 把命中打乱集合提上来,过滤下方打乱表(只渲染含命中打乱的 sheet)。
  const [crossFilter, setCrossFilter] = useState<CrossFilter | null>(null);
  // 指标 + 底色子集(原在 CompCrossAnalysis,提上来跟 toggles 同一行)。
  const [variant, setVariant] = useState<VariantKey>('std');
  const [metric, setMetric] = useState<Metric>('cross');
  // 底色子集:复用首页 / stats 同款 SubsetColorPicker(单一来源,勿再造),默认双色。
  const colorSel = useSubsetSelection('dual');
  const cxLetters = colorSel.selectedColors;
  const vspec = VARIANT_SPEC[variant];
  // metric 落在当前变体阶段集外(切变体后)→ 视为该变体首阶段(std=cross),避免越界取数。
  const safeMetric: Metric = vspec.stages.includes(metric) ? metric : vspec.stages[0];
  // UI 聚合方法 → 数据层底层变体由当前 metric 决定('block': b122/b123→123,b222→222,b223→223,
  // bf2b→123x2;'eo': beo/beoline→eoline,其余→eo);comp_steps 文件 + WASM need 都按它取。
  const logicalVariant = dataVariantOfStage(variant, safeMetric) as VariantKey;
  const sourceRef = variantDataRef(logicalVariant, safeMetric);
  const dataVariant = sourceRef.variant as VariantKey;
  // 引擎随数据变体走(块族 4 个变体同为 roux223;EO 的两半分属 variant / roux223)。
  const variantEngine = VARIANT_SPEC[dataVariant].engine;
  // 切变体后复位越界 metric(同步 select)。
  useEffect(() => {
    if (!VARIANT_SPEC[variant].stages.includes(metric)) setMetric(VARIANT_SPEC[variant].stages[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  // 关闭 / 非 333 / 非 std 引擎时不建 JS cross 表。
  const crossA = useCrossMap(showCross && is333Family && variantEngine === 'std' ? analysisScrambles : NO_SCRAMBLES);
  // 预计算步数表:每个变体取自己的 comp_steps 目录(命中秒出)。404 → std/f2leo 退实时
  // 引擎;无 client 引擎的变体(eo/pair/pseudo/pseudo_pair)显示「暂无数据」而非永远转圈。
  const compSteps = useCompSteps(showCross && is333Family ? loadedCompId : null, dataVariant as Exclude<VariantKey, 'lbl' | 'block' | 'htr' | 'htr2' | 'fr' | '333'>);
  const uncovered = useMemo(() => {
    if (!(showCross && is333Family) || !compSteps.ready) return NO_SCRAMBLES;
    if (!compSteps.map) return analysisScrambles;
    return analysisScrambles.filter((s) => compStepKey(compSteps.map!, s) === undefined);
  }, [showCross, is333Family, analysisScrambles, compSteps.ready, compSteps.map]);
  // std:非 cross 指标走实时 cross-step WASM(comp_steps 未覆盖的打乱);cross 走 JS crossA。
  const stdMetric = safeMetric;
  const stepUncovered = variantEngine === 'std' && stdMetric !== 'cross' ? uncovered : NO_SCRAMBLES;
  const stepLive = useStepMap(stepUncovered, stepUncovered.length === 0 ? null : (stdMetric as StepMetric));
  // f2leo / pseudo_f2leo:整变体一次算全 24 值(浏览器当场算,无需预计算)。
  const f2leoScrambles = variantEngine === 'f2leo' ? uncovered : NO_SCRAMBLES;
  const f2leoLive = useF2leoStepMap(f2leoScrambles, variantEngine === 'f2leo', variant === 'pseudo_f2leo');
  // f2leoLive(全 24)派生 cross-map + 当前 metric-map,复用现有 crossMap/step props(不改 CompCrossAnalysis)。
  const f2leoCrossMap = useMemo(() => {
    const m = new Map<string, number[]>();
    if (variantEngine === 'f2leo' && f2leoLive.map) for (const [s, v] of f2leoLive.map) m.set(s, v.slice(0, 6));
    return m;
    // f2leoLive 原地 mutate 同一 Map(引用不变),靠 done/crossReady 触发重算。
  }, [variantEngine, f2leoLive.map, f2leoLive.done, f2leoLive.crossReady]);
  const f2leoMetricMap = useMemo(() => {
    const m = new Map<string, number[]>();
    const off = METRIC_OFFSET[safeMetric];
    if (variantEngine === 'f2leo' && f2leoLive.map) {
      for (const [s, v] of f2leoLive.map) if (v.length >= off + 6) m.set(s, v.slice(off, off + 6));
    }
    return m;
  }, [variantEngine, f2leoLive.map, f2leoLive.done, f2leoLive.fullReady, safeMetric]);
  // pair / eo / pseudo / pseudo_pair:VariantSolverWasm 小表浏览器现算(comp_steps 未覆盖的打乱)。
  const variantScrambles = variantEngine === 'variant' ? uncovered : NO_SCRAMBLES;
  const variantLive = useVariantStepMap(
    variantScrambles,
    variantEngine === 'variant',
    VARIANT_WASM_ID[variant] ?? 0,
    vspec.stages.length,
  );
  // Daisy / 块族 / EO-DR 族:各自小型精确引擎浏览器现算(comp_steps 未覆盖的打乱)。
  const stageFamilyScrambles = variantEngine === 'stagefamily' ? uncovered : NO_SCRAMBLES;
  const stageFamilyLive = useStageFamilyStepMap(stageFamilyScrambles, variantEngine === 'stagefamily', dataVariant);
  const stageFamilyCrossMap = useMemo(() => {
    const m = new Map<string, number[]>();
    if (variantEngine === 'stagefamily' && stageFamilyLive.map) for (const [s, v] of stageFamilyLive.map) m.set(s, v.slice(0, 6));
    return m;
  }, [variantEngine, stageFamilyLive.map, stageFamilyLive.done, stageFamilyLive.crossReady]);
  const stageFamilyMetricMap = useMemo(() => {
    const m = new Map<string, number[]>();
    const off = METRIC_OFFSET[safeMetric];
    if (variantEngine === 'stagefamily' && stageFamilyLive.map) {
      for (const [s, v] of stageFamilyLive.map) if (v.length >= off + 6) m.set(s, v.slice(off, off + 6));
    }
    return m;
  }, [variantEngine, stageFamilyLive.map, stageFamilyLive.done, stageFamilyLive.fullReady, safeMetric]);
  const variantCrossMap = useMemo(() => {
    const m = new Map<string, number[]>();
    if (variantEngine === 'variant' && variantLive.map) for (const [s, v] of variantLive.map) m.set(s, v.slice(0, 6));
    return m;
  }, [variantEngine, variantLive.map, variantLive.done, variantLive.crossReady]);
  const variantMetricMap = useMemo(() => {
    const m = new Map<string, number[]>();
    const off = METRIC_OFFSET[safeMetric];
    if (variantEngine === 'variant' && variantLive.map) {
      for (const [s, v] of variantLive.map) if (v.length >= off + 6) m.set(s, v.slice(off, off + 6));
    }
    return m;
  }, [variantEngine, variantLive.map, variantLive.done, variantLive.fullReady, safeMetric]);
  // 按引擎统一选源喂 CompCrossAnalysis。cross 视图 gate 在 crossReady(秒出),深阶段 gate 在 fullReady。
  const cxCrossMap = variantEngine === 'f2leo' ? f2leoCrossMap
    : variantEngine === 'variant' ? variantCrossMap
    : variantEngine === 'stagefamily' ? stageFamilyCrossMap
    : (variantEngine === 'std' ? crossA.map : EMPTY_MAP_TN);
  const cxReady = variantEngine === 'f2leo' ? f2leoLive.crossReady
    : variantEngine === 'variant' ? variantLive.crossReady
    : variantEngine === 'stagefamily' ? stageFamilyLive.crossReady
    : (variantEngine === 'std' ? crossA.ready : true);
  const cxStep: StepMapState = variantEngine === 'f2leo'
    ? { map: f2leoMetricMap, ready: f2leoLive.fullReady, done: f2leoLive.done, total: f2leoLive.total, error: f2leoLive.error }
    : variantEngine === 'variant'
      ? { map: variantMetricMap, ready: variantLive.fullReady, done: variantLive.done, total: variantLive.total, error: variantLive.error }
      : variantEngine === 'stagefamily'
        ? { map: stageFamilyMetricMap, ready: stageFamilyLive.fullReady, done: stageFamilyLive.done, total: stageFamilyLive.total, error: stageFamilyLive.error }
        : (variantEngine === 'std' ? stepLive : EMPTY_STEP);
  const cxStepUncovered = variantEngine === 'f2leo' ? f2leoScrambles.length
    : variantEngine === 'variant' ? variantScrambles.length
    : variantEngine === 'stagefamily' ? stageFamilyScrambles.length
    : (variantEngine === 'std' ? stepUncovered.length : 0);
  // 逐行徽标取值(BADGE_ORDER 6 值),无数据 → undefined。
  const rowDigits = useCallback((scr: string, m: Metric): number[] | undefined => {
    const off = METRIC_OFFSET[m];
    // std cross 优先 JS 实时表(未收录比赛也有值);其余统一先查 comp_steps,再退引擎。
    if (variantEngine === 'std' && m === 'cross') { const d = crossA.map.get(scr); if (d) return d; }
    const pv = compSteps.map?.get(compStepKey(compSteps.map, scr) ?? '');
    if (pv && pv.length >= off + 6) return pv.slice(off, off + 6);
    if (variantEngine === 'std' && m === safeMetric) return stepLive.map?.get(scr);
    if (variantEngine === 'f2leo') {
      const fv = f2leoLive.map?.get(scr);
      if (fv && fv.length >= off + 6) return fv.slice(off, off + 6);
    }
    if (variantEngine === 'variant') {
      const fv = variantLive.map?.get(scr);
      if (fv && fv.length >= off + 6) return fv.slice(off, off + 6);
    }
    if (variantEngine === 'stagefamily') {
      const fv = stageFamilyLive.map?.get(scr);
      if (fv && fv.length >= off + 6) return fv.slice(off, off + 6);
    }
    return undefined;
  }, [variantEngine, crossA.map, compSteps.map, stepLive.map, f2leoLive.map, variantLive.map, stageFamilyLive.map, safeMetric]);
  // 稳定引用:CompCrossAnalysis 把它当 sheets333,身份不稳会让上报 filter 的 effect
  // 每 render 都 fire → setState 循环。
  const sheetsInEvent = useMemo(
    () => (sheets ? sheets.filter((s) => s.event === activeView) : []),
    [sheets, activeView],
  );
  const roundIdxsInEvent = useMemo(
    () => Array.from(new Set(sheetsInEvent.map((s) => s.roundIdx))).sort((a, b) => a - b),
    [sheetsInEvent],
  );
  const activeRoundIdx = viewedRoundIdx !== null && roundIdxsInEvent.includes(viewedRoundIdx)
    ? viewedRoundIdx
    : roundIdxsInEvent[0] ?? null;
  const visibleSheets = useMemo(
    () => (activeRoundIdx === null ? sheetsInEvent : sheetsInEvent.filter((s) => s.roundIdx === activeRoundIdx)),
    [sheetsInEvent, activeRoundIdx],
  );
  // 分析范围:本轮(默认)只看当前轮,全部看该项目所有轮。决定分布面板口径 + 筛选范围。
  const analysisSheets = analysisAll ? sheetsInEvent : visibleSheets;
  // 十字筛选生效时(面板可见 + 选了某步):在分析范围内只留含命中打乱的 sheet,
  // 且每个 sheet 只保留命中打乱行(label 不变,保住真实打乱序号);否则照常显示当前轮。
  const activeCrossFilter = showCross && is333Family ? crossFilter : null;
  const sheetsToRender = useMemo(() => {
    if (!activeCrossFilter) return visibleSheets;
    return analysisSheets
      .map((sh) => ({ ...sh, attempts: sh.attempts.filter((a) => activeCrossFilter.scrambles.has(a.scramble)) }))
      .filter((sh) => sh.attempts.length > 0);
  }, [activeCrossFilter, analysisSheets, visibleSheets]);
  // 最优等态打乱:数据(optimalScramble)来自 server 预计算(wca_scramble_optimal),随打乱一并拉到,
  // 前端零求解。本轮有任一把带最优数据时才给开关(否则开了也没得换)。
  const hasOptimal = useMemo(
    () => sheetsToRender.some((sh) => sh.attempts.some((a) => a.optimalScramble)),
    [sheetsToRender],
  );
  const optimalActive = showOptimal && showCross && is333Family && hasOptimal;
  // SQ1 显示/PDF 按「简写 / 完整」开关转换记号;最优开时把预计算的 optimalScramble 当 displayScramble
  // (展示换成同态最短打乱,分析/选中/深链仍走原始 scramble)。原始 sheets 保持不动。
  const convSheet = useCallback(
    (sh: RoundSheet): RoundSheet => {
      const base: RoundSheet = sh.event !== 'sq1'
        ? sh
        : { ...sh, attempts: sh.attempts.map((a) => ({ ...a, scramble: displaySq1ForEvent('sq1', a.scramble, sq1Compact) })) };
      if (!optimalActive) return base;
      return {
        ...base,
        attempts: base.attempts.map((a) => (a.optimalScramble ? { ...a, displayScramble: a.optimalScramble } : a)),
      };
    },
    [sq1Compact, optimalActive],
  );
  // 全部项目、轮次、组和备打一起复制;不受当前项目/轮次视图或分析筛选影响。
  // 文本与屏幕记号一致:SQ1 尊重简写开关,最优等态模式开启时复制展示值。
  const allScramblesText = useMemo(
    () => (sheets ?? []).flatMap((sh) => convSheet(sh).attempts
      .map((attempt) => attempt.displayScramble ?? attempt.scramble)
      .map(scrambleClipboardText)
      .filter(Boolean)).join('\n'),
    [sheets, convSheet],
  );
  // 切事件:重置轮次到该事件第一轮(位置=1)、清掉选中把,并把 URL 同步到 event。
  const selectEvent = (ev: string) => {
    setViewedEvent(ev);
    setSelected(null);
    if (loadedCompId) writeDeepLink({ event: ev, round: 1, group: null, attempt: null });
  };
  // 循环轮次:同事件内切到下一轮,清掉选中把,URL 更新 round=第几轮(清 group/attempt)。
  const cycleRound = (nextIdx: number) => {
    setViewedRoundIdx(nextIdx);
    setSelected(null);
    if (loadedCompId) writeDeepLink({ event: activeView, round: nextIdx + 1, group: null, attempt: null });
  };
  // 选中/取消某一把(来自 SheetView 行点击)。label=null 取消;否则写全套深链 event+round+group+attempt,
  // 保证即便用户没动事件选择器(停在默认事件/轮次)直接点把,URL 也是可复现的完整深链。
  const selectScramble = useCallback(
    (groupIdx: number, label: string | null) => {
      if (label === null) {
        setSelected(null);
        if (loadedCompId) writeDeepLink({ group: null, attempt: null });
        return;
      }
      setSelected({ groupIdx, label });
      if (loadedCompId) {
        writeDeepLink({
          event: activeView,
          round: activeRoundIdx !== null ? activeRoundIdx + 1 : 1,
          group: groupLetter(groupIdx),
          attempt: label,
        });
      }
    },
    [writeDeepLink, loadedCompId, activeView, activeRoundIdx],
  );
  // 单击 event icon:不同 event → 切到该 event (轮次重置成第一);同一 event 再点 → 循环到下一轮。
  const onEventIconClick = (ev: string) => {
    if (ev === activeView && roundIdxsInEvent.length > 1) {
      const cur = activeRoundIdx === null ? -1 : roundIdxsInEvent.indexOf(activeRoundIdx);
      const nextIdx = roundIdxsInEvent[(cur + 1) % roundIdxsInEvent.length];
      cycleRound(nextIdx);
      return;
    }
    selectEvent(ev);
  };

  const loaded = sheets && sheets.length > 0;

  // 「分析」打开 + 333 比赛已加载时,后台预热 StageSolver 共享池(拉 WASM + ~70MB 表)。
  // 与预计算数据并行加载 —— 用户点开某把行内解法时池已就绪,免去「加载求解器与数据表」首次等待。
  // need 跟随当前变体(std→cross / f2leo / 其余→variant),与行内解法器实际用的池一致。
  const prewarmNeed: PoolNeed | null = variantEngine === 'std' ? 'cross'
    : variantEngine === 'f2leo' ? 'f2leo'
    : variantEngine === 'variant' ? 'variant'
    : null;
  useEffect(() => {
    if (!(loaded && showCross && is333Family) || !prewarmNeed) return;
    getRustCrossPool(prewarmNeed, poolSizeForDevice());
  }, [loaded, showCross, is333Family, prewarmNeed]);

  const fmtKB = (b: number) => `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`;

  // picker 三态:已加载真比赛 / mock 已生成(标题 readonly) / picker 输入态
  const compPickerNode = (
    <div
      className="gen-control-group"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && loadedCompId && !loaded) e.preventDefault();
      }}
    >
      {loadedCompId ? (
        <div className="gen-tn-comp-display">
          <Link
            href={`/wca/comp/${encodeURIComponent(loadedCompId)}`}
            className="gen-tn-comp-link"
            title={localizeCompName(loadedCompId, loadedCompName || loadedCompId, isZh)}
          >
            {/* 选中的比赛旁边不显示日期 —— 年号保留(date={null}) */}
            <CompCell compId={loadedCompId} compName={loadedCompName} isZh={isZh} date={null} />
          </Link>
          <ClearButton
            variant="standalone"
            onClick={reset}
            isZh={isZh}
            ariaLabel={t('取消比赛', 'Clear competition')}
            title={t('取消比赛', 'Clear competition')}
          />
        </div>
      ) : loaded ? (
        <div className="gen-tn-comp-display">
          <span>{compInput || `Scrambles for ${todayIso()}`}</span>
          <ClearButton
            variant="standalone"
            onClick={() => {
              generateAbortRef.current = true;
              setSheets(null);
              setViewedEvent(null);
              setViewedRoundIdx(null);
              setSelected(null);
              setEvents({});
            }}
            isZh={isZh}
            ariaLabel={t('清空所有项目', 'Clear all events')}
            title={t('清空所有项目', 'Clear all events')}
          />
        </div>
      ) : (
        <div className="gen-tn-comp-picker-row">
          <CompPicker
            className="gen-tn-comp-picker"
            value={compInput}
            onChange={setCompInput}
            onUrlPaste={(wcaId) => loadWca(wcaId)}
            onPick={onPickComp}
            isZh={isZh}
            placeholder={t('WCA 比赛、链接或自定义名称', 'WCA comp, URL or name')}
            ariaLabel={t('搜索 WCA 比赛、粘贴比赛链接或输入自定义名称', 'Search for a WCA competition, paste a competition URL or enter a custom name')}
          />
          <button
            type="button"
            className="gen-btn gen-tn-comp-random"
            onClick={pickRandomComp}
            title={t('随机抽一场 WCA 比赛', 'Pick a random WCA competition')}
            aria-label={t('随机抽一场 WCA 比赛', 'Pick a random WCA competition')}
            disabled={loading}
          >
            <Dices size={14} />
          </button>
        </div>
      )}
    </div>
  );

  // 内嵌模式(forcedCompId)下,打乱图/下载图标行与下方「分析」控制行合并成一行(都靠左,
  // 图标在前);只在「分析」行确实会渲染时合并,否则(如 sq1 等非 333 系事件)图标仍独占一行。
  const showAnalysisRow = loaded && !!activeView && is333Family && sheetsInEvent.length > 0;

  const actionsNode = (
      <div className="gen-control-group gen-control-actions">
          {loaded ? (
            // loadedCompId 模式下顶部 picker 已有 × 清除按钮,这里不再重复;
            // mock(loaded 但无 compId)模式顶部是 readonly 标题,需要 Edit3 回配置态。
            loadedCompId ? null : (
              <button
                type="button"
                className="gen-btn"
                onClick={reset}
                title={t('重新配置', 'Reconfigure')}
                aria-label={t('重新配置', 'Reconfigure')}
              >
                <Edit3 size={14} />
              </button>
            )
          ) : loading ? (
            <ProgressButton
              primary
              icon={<RefreshCw size={14} className="gen-spin" />}
              label={(() => {
                if (!loadProgress) return t('加载中…', 'Loading…');
                const { done, total } = loadProgress;
                if (total > 0) return `${fmtKB(done)} / ${fmtKB(total)}`;
                if (done > 0) return fmtKB(done);
                return t('加载中…', 'Loading…');
              })()}
              progress={loadProgress}
              onClick={() => { /* no-op while loading */ }}
              disabled
              title={t('加载打乱', 'Load scrambles')}
            />
          ) : (
            <ProgressButton
              primary
              icon={<RefreshCw size={14} className={generating ? 'gen-spin' : ''} />}
              label={generating
                ? <span className="gen-btn-progress-num">{`${genProgress?.done ?? 0}/${genProgress?.total ?? totalAttempts}`}</span>
                : t(`生成 (${totalAttempts})`, `Generate (${totalAttempts})`)}
              progress={genProgress}
              onClick={generate}
              disabled={enabledEvents.length === 0 || generating}
              title={t('生成打乱', 'Generate scrambles')}
            />
          )}
          <button
            type="button"
            className="gen-btn"
            onClick={onTogglePreview}
            title={showPreview ? t('隐藏打乱图', 'Hide preview') : t('显示打乱图', 'Show preview')}
            aria-label={showPreview ? t('隐藏打乱图', 'Hide preview') : t('显示打乱图', 'Show preview')}
            aria-pressed={!showPreview}
          >
            {showPreview ? <ImageIcon size={14} /> : <ImageOff size={14} />}
          </button>
          {loaded && <CopyAllScramblesButton text={allScramblesText} t={t} />}
          {loaded && <ScrambleImageDownload className="gen-btn" sheets={(sheets ?? []).map(sheet => ({
            event: sheet.event,
            title: `${loadedCompId ? localizeCompName(loadedCompId, loadedCompName || loadedCompId, isZh) : compInput.trim() || 'CubeRoot'} ${eventDisplayName(sheet.event, isZh)} ${sheet.roundIdx + 1} / ${sheet.groupIdx + 1}`,
            rows: sheet.attempts.map(attempt => ({ label: attempt.label, scramble: attempt.scramble })),
          }))} />}
          {loaded && (
            <ProgressButton
              icon={<Download size={14} className={pdfBuilding ? 'gen-spin' : ''} />}
              label={pdfBuilding
                ? <span className="gen-btn-progress-num">{`${pdfProgress?.done ?? 0}/${pdfProgress?.total ?? 1}`}</span>
                : ''}
              progress={pdfProgress}
              onClick={downloadPdf}
              disabled={pdfBuilding}
              title={t('下载 PDF (tnoodle 风格)', 'Download PDF (tnoodle style)')}
            />
          )}
          {!loadedCompId && !loaded && (Object.keys(events).length > 0 || generating) && (
            <button
              type="button"
              className="gen-btn"
              onClick={() => {
                // 取消 in-flight 生成 + 清空 sheets + 清空 events,回到全空配置态。
                generateAbortRef.current = true;
                setSheets(null);
                setViewedEvent(null);
                setViewedRoundIdx(null);
                setSelected(null);
                setEvents({});
              }}
              title={generating ? t('取消生成', 'Cancel generation') : t('清空所有项目', 'Clear all events')}
              aria-label={generating ? t('取消生成', 'Cancel generation') : t('清空所有项目', 'Clear all events')}
            >
              <X size={14} />
            </button>
          )}
        </div>
  );

  // 比赛已加载:操作图标(打乱图开关 / 下载 PDF)挪到 header 输入框右侧,与比赛名同一行;
  // 配置态仍把操作(生成按钮等)留在正文 controls 行。无 header slot 时整体回落正文。
  // 内嵌模式(forcedCompId):没有比赛选择器 / 生成按钮,只在已加载后留打乱图开关 + 下载 PDF。
  const controlsNode = forcedCompId ? null : !compHeaderSlot ? (
    <div className={`gen-tn-controls${loaded ? ' is-loaded' : ''}`}>
      {compPickerNode}
      {actionsNode}
    </div>
  ) : loaded ? null : (
    <div className="gen-tn-controls">{actionsNode}</div>
  );

  return (
    <>
      {/* picker 提到 GenPage header;slot 不可用就 fallback 回 body。
          已加载时操作图标(打乱图 / 下载 PDF)也portal到 header,贴在比赛名右侧。 */}
      {compHeaderSlot ? createPortal(
        <>{compPickerNode}{loaded ? actionsNode : null}</>,
        compHeaderSlot,
      ) : null}

      {pdfFailed && loaded && (
        <p role="alert">{t('PDF 生成失败，请重新下载。', 'Could not generate the PDF. Try downloading it again.')}</p>
      )}
      {error && <div className="gen-tn-empty" style={{ color: 'var(--gen-accent)' }}>{error}</div>}

      {loaded ? (
        <div className="gen-view-picker gen-cx-switchrow">
          {forcedCompId ? (
            <div className="comp-event-bar">
              <WcaEventSelector
                presentation="inline"
                availableEvents={new Set(eventsInSheets)}
                onlyAvailable
                selectedEvent={activeView ?? undefined}
                onSelect={onEventIconClick}
                isZh={isZh}
                topBadges={roundCounts}
                badges={activeView && activeRoundIdx !== null ? { [activeView]: activeRoundIdx + 1 } : {}}
              />
              {activeView === 'sq1' && (
                <EventScrambleOptions event={activeView} isZh={isZh} sq1Compact={sq1Compact} onSq1CompactChange={onSq1CompactChange} />
              )}
            </div>
          ) : (
            <PuzzlePicker
              groups={viewPickerGroups}
              itemAction={(item) => (
                <EventScrambleOptions
                  event={item.id}
                  isZh={isZh}
                  sq1Compact={sq1Compact}
                  onSq1CompactChange={onSq1CompactChange}
                />
              )}
              selectedEvent={activeView ?? undefined}
              onSelect={onEventIconClick}
              isZh={isZh}
            />
          )}
          {forcedCompId && <div className="gen-cx-actions-inline">{actionsNode}</div>}
          {showAnalysisRow && (
            <BoolToggle label={t('分析', 'Analysis')} value={showCross} onChange={setShowCross} ariaLabel={t('显示十字步数分析', 'Show cross analysis')} />
          )}
        </div>
      ) : forcedCompId ? (
        // 内嵌模式未加载完:不渲染配置选择器(占位/加载提示在下方 event-list 槽)。
        null
      ) : (
        <>
          {!compHeaderSlot && <div className="gen-tn-controls">{compPickerNode}</div>}
          <div className="gen-config-toolbar">
            {/* 配置模式:复用首页项目下拉,多选时菜单保持打开。 */}
            <PuzzlePicker
              groups={configPickerGroups}
              itemAction={(item) => (
                <EventScrambleOptions
                  event={item.id}
                  isZh={isZh}
                  onAddOrder={addHighNxN}
                  sq1Compact={sq1Compact}
                  onSq1CompactChange={onSq1CompactChange}
                />
              )}
              selectedEvents={new Set(Object.keys(events))}
              onToggle={toggleEvent}
              isZh={isZh}
            />
            <div className="gen-config-toolbar-scroll">
              <div className="gen-tn-controls">{actionsNode}</div>
            </div>
          </div>
        </>
      )}

      {/* 已加载或内嵌时维持原有正文 controls;配置态已并入单行工具栏。 */}
      {(loaded || forcedCompId) && controlsNode}

      {loaded ? null : forcedCompId ? (
        // 内嵌模式:加载中 / 加载失败(error 已在上方渲染)的占位。
        !error ? (
          <div className="gen-tn-empty">
            <Spinner size={14} /> {t('加载打乱中…', 'Loading scrambles…')}
          </div>
        ) : null
      ) : enabledEvents.length === 0 ? (
        <div className="gen-tn-empty">{t('从项目菜单添加项目', 'Add an event from the puzzle menu')}</div>
      ) : (
        <div className="gen-tn-event-list">
          {enabledEvents.map((ev) => {
            const cfg = events[ev];
            return (
              <div key={ev} className="gen-tn-event-card is-on">
                <div className="gen-tn-event-header gen-tn-event-header--static">
                  <EventIcon event={ev} title={eventDisplayName(ev, isZh)} />
                  <label className="gen-tn-mini-num">
                    <span>{t('轮数', 'Rounds')}</span>
                    <NumberCommitInput
                      className="gen-tn-mini-num-input"
                      min={1}
                      max={4}
                      value={cfg.rounds.length}
                      onCommit={(count) => setRoundCount(ev, count)}
                    />
                  </label>
                  <button
                    type="button"
                    className="gen-tn-event-remove"
                    onClick={() => toggleEvent(ev)}
                    title={t('移除项目', 'Remove event')}
                    aria-label={t('移除项目', 'Remove event')}
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="gen-tn-event-body">
                  {cfg.rounds.map((r, ri) => (
                    <div key={ri} className="gen-tn-round-row">
                      <span className="gen-tn-round-num">R{ri + 1}</span>
                      {allowedFormats(ev).length > 1 ? (
                        <select
                          className="gen-tn-format-select"
                          value={r.format}
                          onChange={(e) => updateRound(ev, ri, { format: e.target.value as WcaFormat })}
                        >
                          {allowedFormats(ev).map((f) => (
                            <option key={f} value={f}>{FORMAT_LABEL[f]}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="gen-tn-format-static">{FORMAT_LABEL[r.format]}</span>
                      )}
                      <label className="gen-tn-mini-num">
                        <span>{t('组', 'Sets')}</span>
                        <NumberCommitInput
                          className="gen-tn-mini-num-input"
                          min={1} max={20}
                          value={r.scrambleSets}
                          onCommit={(n) => updateRound(ev, ri, { scrambleSets: n })}
                        />
                      </label>
                      <label className="gen-tn-mini-num">
                        <span>{t('份', 'Copies')}</span>
                        <NumberCommitInput
                          className="gen-tn-mini-num-input"
                          min={1} max={50}
                          value={r.copies}
                          onCommit={(n) => updateRound(ev, ri, { copies: n })}
                        />
                      </label>
                    </div>
                  ))}
                  {ev === '333fm' && cfg.rounds.map((r, ri) => (
                    <TranslationsPicker
                      key={`tx-${ri}`}
                      selected={r.locales ?? ['en']}
                      onChange={(next) => updateRound(ev, ri, { locales: next })}
                      isZh={isZh}
                    />
                  ))}
                  {(ev === '333mbf' || ev === '333mbo') && (
                    <div className="gen-tn-round-row">
                      <span className="gen-tn-round-num">{t('魔方', 'Cubes')}</span>
                      <NumberCommitInput
                        min={2} max={50}
                        className="gen-tn-mbld-cubes"
                        value={cfg.mbldCubes ?? 8}
                        onCommit={(n) => setMbldCubes(ev, n)}
                      />
                    </div>
                  )}
                  {ev === 'clock' && (
                    <ClockColorPicker
                      colors={cfg.colors}
                      onChange={(c) => setEventColors(ev, c)}
                      t={t}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loaded && activeView && (
        <>
          {practiceHint && <p>{t(practiceHint.zh, practiceHint.en)}</p>}
          {showAnalysisRow && (
            <MoreTogglePanel expanded={showCross} className="gen-analysis-panel">
              <div className="gen-cx-switchrow">
                {roundIdxsInEvent.length > 1 && (
                  <select
                    value={String(analysisAll)}
                    onChange={event => setAnalysisAll(event.currentTarget.value === 'true')}
                    aria-label={t('分析范围', 'Analysis scope')}
                    className="native-select"
                  >
                    <option value="true">{t('全部', 'All')}</option>
                    <option value="false">{t('本轮', 'This round')}</option>
                  </select>
                )}
                <BoolToggle
                  value={includeExtras}
                  onChange={setIncludeExtras}
                  label={t('备打', 'Extras')}
                  ariaLabel={t('备打', 'Extras')}
                />
                {hasOptimal && (
                  <BoolToggle
                    value={showOptimal}
                    onChange={setShowOptimal}
                    label={t('最优', 'Optimal')}
                    ariaLabel={t('展示最优等态打乱(同一魔方态、步数最短)', 'Show optimal-equivalent scramble (same state, fewest moves)')}
                  />
                )}
                <MethodStagePicker
                  openOnHover={false}
                  isZh={isZh} method={variant} stage={safeMetric} methods={VARIANTS.map(v => v.key)}
                  stagesOf={v => VARIANT_SPEC[v as VariantKey].stages}
                  onSelect={(v, s) => { setVariant(v as VariantKey); setMetric(s as Metric); }}
                />
                <div className="gen-cx-colorsel">
                  <SubsetColorPicker sel={colorSel} isZh={isZh} />
                </div>
              </div>
              {/* 面板收起后仍挂载，切换时重置步数筛选。 */}
              <CompCrossAnalysis key={`${showCross}:${activeView}:${activeRoundIdx}`} sheets333={analysisSheets} crossMap={cxCrossMap} ready={cxReady} pre={compSteps} step={cxStep} stepUncoveredCount={cxStepUncovered} engineless={variantEngine === 'none'} includeExtras={includeExtras} metric={safeMetric} letters={cxLetters} onFilterChange={setCrossFilter} t={t} />
            </MoreTogglePanel>
          )}
          <div className="gen-tn-sheets">
            {sheetsToRender.map((sh, i) => (
              <SheetView
                key={i}
                sheet={convSheet(sh)}
                compId={loadedCompId}
                isZh={isZh}
                t={t}
                showPreview={showPreview}
                rowDigits={showCross && is333Family ? rowDigits : undefined}
                analyzable={showCross && is333Family}
                copyOnClick
                metric={metric}
                variant={logicalVariant}
                selectedLabel={selected && sh.groupIdx === selected.groupIdx ? selected.label : null}
                onSelectScramble={(label) => selectScramble(sh.groupIdx, label)}
                clockColors={!loadedCompId && sh.event === 'clock' ? events[sh.event]?.colors : undefined}
                sq1Colors={!loadedCompId && sh.event === 'sq1' ? events[sh.event]?.colors : undefined}
                megaColors={!loadedCompId && sh.event === 'minx' ? events[sh.event]?.colors : undefined}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
