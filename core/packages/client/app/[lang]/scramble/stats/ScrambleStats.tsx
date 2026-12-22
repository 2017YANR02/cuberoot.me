'use client';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { userErrorMessage } from '@/lib/user-error';
import PageHeading from '@/components/PageHeading';
import '@cuberoot/timer-ui/compact-select.css';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useQueryState, parseAsString, parseAsStringEnum, parseAsBoolean } from 'nuqs';
import { usePathname } from 'next/navigation';
import Link from '@/components/AppLink';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import DiscreteHistogram, { type HistSeries } from './_components/DiscreteHistogram';
import PuzzleDistView from './_components/PuzzleDistView';
import NoBarStats from './_components/NoBarStats';
import EnumeratedDistView from './_components/EnumeratedDistView';
import { ENUM_SPECS } from './_components/enumerated-specs';
import { PRECOMPUTED_EXACT_PUZZLES, PRECOMPUTED_EXACT_SPECS } from './_components/precomputed-exact-specs';
import { PUBLISHED_EXACT_PUZZLES } from './_components/published-exact-specs';
import Slide15DistView from './_components/Slide15DistView';
import SuperFloppyDistView from './_components/SuperFloppyDistView';
import BicDistView from './_components/BicDistView';
import Essential2x2View from './_components/Essential2x2View';
import { ESS_STAT_DATASETS, ESS_STAT_SLUGS, type EssStatSlug } from '@/lib/essential-2x2';
import PyraminxEssentialView from './_components/PyraminxEssentialView';
import SkewbFirstLayerDistView from './_components/SkewbFirstLayerDistView';
import ScrambleLengthView, {
  type EventLengthsJson, type EventLengthsAvgJson, MERGE_GROUPS, MERGED_HIDDEN, resolveEventLen, lengthAltMeta,
} from './_components/ScrambleLengthView';
import FirstAppearanceTimeline, { type TimelineEntry } from './_components/FirstAppearanceTimeline';
import FullScrambleList, { FullScrambleFilterBar } from './_components/FullScrambleList';
import AvgExamplesPanel, { type AvgGroupCase } from './_components/AvgExamplesPanel';
import ExactCoverageMatrix from './_components/ExactCoverageMatrix';
import ExactDistributionCoverage from './_components/ExactDistributionCoverage';
import ExactDistTable from './_components/ExactDistTable';
import {
  EXACT_STAGE_VARIANT, EXACT_VARIANT_STAGES, FRAME_NOTE, SLOT_LABEL, SLOT_OK,
  compactExact, exactCaseDepths as caseDepthsOf, exactColorsOf, exactMean, exactRatios,
  getExactCell, groupDigits, isColorFreeCell,
  type ExactColors, type ExactFull, type ExactSlot, type ExactStage,
} from './_data/exact_dist';
import {
  FIRST_LAYER_SOLVED_SECOND_LAYER_COUNTS,
  FIRST_LAYER_SOLVED_SECOND_LAYER_GOD,
  FIRST_LAYER_SOLVED_SECOND_LAYER_TOTAL,
} from './_data/first_layer_solved_dist';
import { FIRST_LAYER_SOLVED_SECOND_LAYER_EXAMPLES } from './_data/first_layer_solved_examples';
import {
  CUBE3_STATES, GOD_DIST_333, GOD_DIST_333_NORMALIZED, GOD_KIND_MARK, GOD_MEAN_HTM,
} from '@/lib/god-distance-333';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { CSTIMER_SOLVABLE_IDS } from '@/lib/cstimer-scramble';
import BoolToggle from '@/components/BoolToggle';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { HelpCircle } from '@app-foundation/icons/lucide';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { Flag } from '@/components/Flag';
import { ListSelect, type ListSelectItem } from '@/components/ListSelect';
import { compSourceLine } from '@/lib/comp-schedule';
import { localizeCompName } from '@/lib/comp-localize';
import { compFlagIso2, compCountryId, countryToIso2 } from '@/lib/country-flags';
import { useFlagData } from '@/hooks/useFlagData';
import { countryName } from '@/lib/country-name';
import { fetchByDifficultyCountries, type ByDifficultyCountry } from '@/lib/scramble-by-difficulty';
import { statsUrl } from '@/lib/stats-base';
import {
  uiVariantOf, uiVariantOptions, uiStagesOf, dataVariantOfStage,
  normalizeVariantDataRef, variantDataRef,
  type ScrambleVariant,
} from '@/lib/scramble-variants';
import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';
import { VariantSelect } from '@/components/VariantSelect';
import SolveTabs, { type SolvePuzzle } from '../_components/SolveTabs';
import {
  SubsetColorPicker, useUrlSubsetSelection, fillColorsForSubset,
  COLOR_HEX, type ColorLetter,
} from '@/components/SubsetColorPicker/SubsetColorPicker';
import './scramble_stats.css';
import { tr } from '@/i18n/tr';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface HistEntry {
  min: number;
  max: number;
  counts: Record<string, number>;
  counts_qtm?: Record<string, number>; // 333 整解阶段:QTM 计步直方图(HTM/QTM 可切)
  example_bins?: number[];
}

interface VariantData {
  sample_count: number;
  stages: string[];
  data: Record<string, Record<string, HistEntry>>;
}

interface SetData {
  label: string;
  label_zh: string | null;
  event?: string;            // per-event 子集(wca_333oh 等)带;顶级数据集无
  sample_count: number;
  variants: Record<string, VariantData>;
}

interface DistributionJson {
  meta: { generated_at: string; subset_keys: string[]; example_shards?: Record<string, Record<string, Record<string, string>>> };
  sets: Record<string, SetData>;
}

// 组平均分布(build_group_avg.ts):sets → variants → data → stage → subset → {ne,we}。
// 键 = round(组平均 × avg_denom) 的整数;显示时 ÷ avg_denom。ne = 不含备打,we = 含备打。
interface AvgHistEntry { min: number; max: number; counts: Record<string, number>; }
interface AvgSubHist { ne: AvgHistEntry; we: AvgHistEntry; }
interface AvgVariantData { stages: string[]; data: Record<string, Record<string, AvgSubHist>>; }
interface AvgSetData { label: string; label_zh: string | null; event?: string; sample_count: number; variants: Record<string, AvgVariantData>; }
interface DistributionAvgJson { meta: { generated_at: string; avg_denom: number; subset_keys: string[] }; sets: Record<string, AvgSetData>; }

// 组平均「示例组」(build_group_avg_examples.ts):按 (variant,stage) 分片,点柱只加载当前视图那片。
// 每片自包含:骨架 + comp meta + 每成员该 stage 的 6 色步数([B,G,O,R,W,Y] 序,-1=缺)。
// 覆盖策略 = 头尾极端 bin 完整 + 中间 bin 抽样(见 builder),故稀有柱子点开必有真实完整的组。
// 成员 = [scramble, num, extra, B,G,O,R,W,Y]。客户端按所选 subset 取 min 重算组平均。
type AvgExMember = [string, number, 0 | 1, number, number, number, number, number, number];
interface AvgExShard {
  meta: { generated_at: string; avg_denom: number; min_group: number; color_order: string; variant: string; stage: string };
  comps: Record<string, [string, string]>;
  groups: Array<{ c: string; e: string; r: string; g: string; m: AvgExMember[] }>;
}

type ExampleSample = [string, string, string, string?]; // [id, scramble, bottomColor, optScramble?]
type ExampleCompMeta = [string, string, number, string, string, (0 | 1)?]; // [compId, eventId, scrambleNum, roundType, group, isExtra?]
interface ExamplesSet {
  variants: Record<string, Record<string, Record<string, Record<string, ExampleSample[]>>>>;
  comps?: Record<string, [string, string]>;           // compId → [比赛名, 日期串]
  idMeta?: Record<string, ExampleCompMeta>;            // 全 id → [compId, 项目, 打乱序号]
}
interface ExamplesJson {
  meta: { generated_at: string };
  sets: Record<string, ExamplesSet>;
}

// 「首次出现」JSON(build_first_appearance.ts):每 (variant,stage,subset,bin) 最早一条 [id,scr,color]。
type FaSample = [string, string, string];
interface FaSet {
  label: string; label_zh: string | null; event?: string | null;
  variants: Record<string, { stages: string[]; data: Record<string, Record<string, Record<string, FaSample>>> }>;
}
interface FaDifficultyJson {
  meta: { generated_at: string };
  sets: Record<string, FaSet>;
  comps: Record<string, [string, string]>;
  idMeta: Record<string, ExampleCompMeta>;
}
interface FaDifficultyShard {
  meta: { generated_at: string };
  set: FaSet;
  comps: Record<string, [string, string]>;
  idMeta: Record<string, ExampleCompMeta>;
}
// 长度「首次出现」(build_scramble_lengths.ts):event → metric → len → [compId,round,group,num,text,isExtra]。
type FaLenEx = [string, string, string, number, string, (0 | 1)?];
interface FaLengthJson {
  meta: { generated_at: string };
  comps: Record<string, [string, string]>;
  events: Record<string, { htm: Record<string, FaLenEx>; qtm?: Record<string, FaLenEx> }>;
}
// 非 3x3 puzzle 整解步数「首次出现」(build_puzzle_first_appearance.ts):每 (puzzle,len) 最早一条。
// 条目同 FaLenEx 形;binsAlt 仅 sq1(slash 口径)。
interface FaPuzzleJson {
  meta: { generated_at: string };
  comps: Record<string, [string, string]>;
  puzzles: Record<string, { event: string; bins: Record<string, FaLenEx>; binsAlt?: Record<string, FaLenEx> }>;
}

type FirstAppearance = FaDifficultyJson | FaDifficultyShard | FaLengthJson | FaPuzzleJson;

// Keep successful responses for this page only. A failed download is retryable
// on the next tab change. A previous selection cannot replace the active table.
function useFirstAppearance(file: string | null) {
  const [attempt, setAttempt] = useState(0);
  const requests = useRef(new Map<string, Promise<FirstAppearance>>());
  const [result, setResult] = useState<{ file: string; data: FirstAppearance | null; attempt: number }>();
  useEffect(() => {
    if (!file) return;
    let active = true;
    let request = requests.current.get(file);
    if (!request) {
      request = fetch(statsUrl(`/stats/scramble/${file}.json`)).then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: FirstAppearance = await response.json();
        if (!data?.comps) throw new Error('Missing first-appearance competition data');
        return data;
      });
      requests.current.set(file, request);
    }
    void request.then(
      data => { if (active) setResult({ file, data, attempt }); },
      () => {
        requests.current.delete(file);
        if (active) setResult({ file, data: null, attempt });
      },
    );
    return () => { active = false; };
  }, [file, attempt]);
  const data = result?.file === file && result.attempt === attempt ? result.data : undefined;
  return { data, retry: () => setAttempt(value => value + 1) };
}

const EVENT_LABEL: Record<string, { zh: string; en: string
 }> = {
  '333': { zh: '3x3', en: '3x3' },
  '333oh': { zh: '3x3 单手', en: '3x3 OH'
},
  '333bf': { zh: '3x3 盲拧', en: '3x3 BLD'
},
  '333ft': { zh: '3x3 脚拧', en: '3x3 FT'
},
  '333mbf': { zh: '3x3 多盲', en: '3x3 MBLD' },
  '333fm': { zh: '3x3 最少步', en: '3x3 FMC' },
};
function eventLabel(e: string): string {
  const m = EVENT_LABEL[e];
  return m ? tr(m) : e;
}
// i18next 语言码 → 路由 lang 段('zh' / 'en'),供 AppLink/href 前缀用。
function uiLangOf(l: string): 'zh' | 'en' {
  return l.startsWith('zh') ? 'zh' : 'en';
}

// 难度 tab 目前只有三阶有数据 —— 这 6 个 WCA 项目全是三阶魔方、全用 TNoodle 三阶随机态打乱,
// 故它们的阶段难度分布完全相同,共用同一份 distribution 数据。其余项目(4x4/金字塔/SQ1 等)
// 暂无难度数据,选中显示占位(用户后续会逐个加入)。
const DIFFICULTY_EVENTS = new Set(['333', '333oh', '333bf', '333fm', '333ft', '333mbf', '333mbo']);

// ── 精确穷举数据集 ─────────────────────────────────────────────────────────
// 这批分布不进 distribution.json(19 个数据集不到 5KB,且计数超 Number 安全区),
// 而是 _data/exact_dist.ts 的 TS 常量。这里只合成一个同形状的空壳 SetData 塞进 sets,
// 让数据集下拉 / 阶段下拉 / variant 回退这些既有逻辑原样复用;真正的数值走 EXACT_DIST 旁路。
const EXACT_SET_KEY = 'exact';
const FIRST_LAYER_SOLVED_SET_KEY = 'first_layer_solved';
/** 图表区的锚点 id —— 覆盖矩阵在页尾,点一格得把视口带回图上。 */
const DIST_ANCHOR = 'dist-view';
/** 阶段属于哪个变体(阶段下拉按变体列选项,少设这一步会让下拉里没有刚选中的那档)。 */
const exactVariantOf = (st: ExactStage): string => EXACT_STAGE_VARIANT[st] ?? 'std';

/** 没有底色维度的曲线(整解 / 固定帧)的柱色:中性暖灰,不暗示任何一个底色。 */
const NEUTRAL_FILL = '#8B7D72';
/**
 * 方法 / 阶段下拉与 WCA 那套**逐项相同** —— 变体键与 stages 数组直接来自 EXACT_VARIANT_STAGES,
 * 那张表又被 tests/scramble_exact_dist.test.ts 钉在 distribution.json 上。所以「精确集少了几个
 * 方法」不可能悄悄发生:漏一项、多一项、顺序不同,测试当场红。
 * data 恒空(数值不走这里,走 EXACT_DIST 旁路);算没算得出来由格子自己说,不靠菜单藏。
 */
const EXACT_SET_META: SetData = {
  label: 'Full state space',
  label_zh: '完整状态空间',
  sample_count: 0,
  variants: Object.fromEntries(
    Object.entries(EXACT_VARIANT_STAGES).map(([v, stages]) => [
      v, { sample_count: 0, stages: stages as string[], data: {} },
    ]),
  ),
};

/** 离线遍历 26,880 个条件坐标所得；客户端只读常量，不现场搜索。 */
const FIRST_LAYER_SOLVED_SET_META: SetData = {
  label: 'First layer solved',
  label_zh: '第一层已还原',
  sample_count: FIRST_LAYER_SOLVED_SECOND_LAYER_TOTAL,
  variants: {
    second_layer: {
      sample_count: FIRST_LAYER_SOLVED_SECOND_LAYER_TOTAL,
      stages: ['second_layer'],
      data: {
        second_layer: {
          W: {
            min: 0,
            max: FIRST_LAYER_SOLVED_SECOND_LAYER_GOD,
            counts: FIRST_LAYER_SOLVED_SECOND_LAYER_COUNTS,
          },
        },
      },
    },
  },
};

// 列表要现场枚举(cross-trainer 的距离表)+ 现算打乱(min2phase WASM),两样都不该进
// 这个页面的首包 —— 点了柱子才拉。
const ExactCaseList = dynamic(() => import('./_components/ExactCaseList'), { ssr: false });

// ── 整解:cube20.org 的理论分布 ────────────────────────────────────────────
// 真题那条(整解最优步数,n=1,317,565)是从均匀随机态里抽的样,理论分布就是它的母体。
// 包成 ExactFull 的形状,直接复用精确集那套 BigInt 占比/紧凑写法 —— 不另写一套数值代码。
// d=16..19 走归一化值(cube20.org 只给两位有效数字,原值相加比真实尾部大 1.03%)。
const GOD_CELL: ExactFull = {
  kind: 'full',
  total: CUBE3_STATES,
  counts: GOD_DIST_333_NORMALIZED,
};
// 柱高/对数轴用的近似值(超 Number 安全区,只定形状);占比与柱顶数字走 ratios / exactLabel。
const GOD_COUNTS_APPROX: Record<string, number> = Object.fromEntries(
  GOD_DIST_333_NORMALIZED.map((c, d) => [String(d), Number(c)]),
);

// 长度 tab「合并/分开」只对属于某 MERGE_GROUP 的项目有意义(333↔单手、三盲↔多盲);
// 其余项目(4x4/5x5/魔表 等)无可合并对象,不显示该钮。
const LENGTH_MERGE_EVENTS = new Set(MERGE_GROUPS.flatMap((g) => g.members));

// 非 3x3 puzzle:WCA event_id → puzzle_distribution.json 的 key。选中这些项目时,
// 难度 tab 显示该 puzzle 的整解步数分布(数据来自独立 native solver 管线)。
// sq1 是近最优(双阶段上界),其余三个是精确最优 —— 口径差异在 PuzzleDistView 里标注。
const PUZZLE_EVENT_MAP: Record<string, string> = { '222': '222', pyram: 'pyraminx', skewb: 'skewb', sq1: 'sq1', clock: 'clock' };

// 页面标题单一来源:h1 与 document.title(浏览器标签页)都从这里取,改标题只改这一处。
const PAGE_TITLE = { zh: '打乱统计', en: 'Scramble Stats' };

// 下拉顺序 = distribution JSON 键枚举:数字键(123/222/223)永远最前,字符串键按
// build.ts VARIANTS 插入序 —— 123x2/eoline/dr 落尾部。标签走共享 lib/scramble-variants。
type VariantKey = ScrambleVariant;
type YMode = 'percent' | 'count';
type ChartMode = 'pdf' | 'cdf';

// 阶段显示名走全站单一真源 lib/scramble-variants 的 stageLabel(剥变体前缀/后缀)。

function computeStats(counts: Record<string, number>) {
  const entries = Object.entries(counts)
    .map(([k, v]) => [Number(k), v] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  if (entries.length === 0) return null;
  let total = 0, sum = 0, mode = entries[0][0], modeN = 0;
  for (const [x, v] of entries) {
    total += v;
    sum += x * v;
    if (v > modeN) { modeN = v; mode = x; }
  }
  const mean = total > 0 ? sum / total : 0;
  const pct = (p: number) => {
    const target = total * p;
    let cum = 0;
    for (const [x, v] of entries) {
      cum += v;
      if (cum >= target) return x;
    }
    return entries[entries.length - 1][0];
  };
  return {
    mean,
    mode,
    min: entries[0][0],
    max: entries[entries.length - 1][0],
    p10: pct(0.1),
    median: pct(0.5),
    p90: pct(0.9),
    p99: pct(0.99),
    total,
  };
}

// 2×2 / 金字塔 / 斜转的难度数据源。一个下拉装下整解与局部目标；每个项目只露适用档。
// 2×2 一个下拉装下全部 9 档(原先「数据源 3 档 + 面板内数据集 6 档」
// 两个菜单已合并 —— 它们本就不是正交的两个轴,每一档其实都是一组(总体, 统计量)):
//   整解 3 档:'wca'(WCA 真题采样)/ 'all'(全部 3,674,160 个状态)/ 'ess'(去重后 77,801 个本质状态)
//   局部目标 6 档:ESS_STAT_SLUGS(底面 / 底层 / 两角块;分母是商或子集,各档自报口径)
// 用 <optgroup> 分成两组,免得读者把 9 项读成并列的数据源。仅 2×2 有局部目标档(金字塔只有 3 档)。
type EssSrc = 'wca' | 'all' | 'ess' | 'skewb-fl' | EssStatSlug;

// 仅在独立 /scramble/stats 页接管浏览器标题。嵌入求解页时不渲染本组件 ——
// 否则它的 useDocumentTitle 会和求解器的标题互相覆盖(且 cleanup 把标题重置成品牌名)。
function StatsDocTitle() {
  useDocumentTitle(PAGE_TITLE.zh, PAGE_TITLE.en);
  return <PageHeading backHref="/scramble">{tr(PAGE_TITLE)}</PageHeading>;
}

export default function ScrambleStatsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  // 嵌入求解页(求解在上、分布在下同滚动页)时,本组件的 URL 状态键全部加 `d` 前缀,避开与
  // 求解器 / analyzer 共用同名键(scramble/variant/stage/colors/tool…)互相覆盖;唯独 `event`
  // 不前缀 —— 它是顶部项目选择器(SolveTabs)的共享键,分布要跟着求解区一起切项目。
  // 独立访问 /scramble/stats 时 embedded=false,键名不变,旧深链照常。
  const k = (key: string) => (embedded ? `d${key}` : key);
  const pathname = usePathname();

  // 难度/长度 大视图切换进 URL(?tab),push 进历史(后退能返回)。
  const [tab, setTab] = useQueryState(
    k('tab'),
    parseAsStringEnum<'difficulty' | 'length'>(['difficulty', 'length']).withDefault('difficulty').withOptions({ history: 'push' }),
  );
  const [data, setData] = useState<DistributionJson | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Shared WCA-event selector (above the tabs) — drives both the length tab and
  // the difficulty tab. event_lengths.json is tiny (~2KB), fetched once here.
  // merged 双语义:长度 tab = 折叠共打乱组(333+oh / bf+mbf);难度 tab = 全部六个
  // 三阶项目并成一个池(wca 合并 set)。
  // event 进 URL(nuqs):统一「求解」中心的项目行(?event=222 等)切分布时要响应式;
  // 也让分享/后退准确。filter 性质 → replace,不堆历史。
  const [event, setEvent] = useQueryState(
    'event', // 共享键:不前缀,跟随顶部项目选择器(SolveTabs)切项目。
    parseAsString.withDefault('333').withOptions({ history: 'replace' }),
  );
  const [carriedScrambleParam] = useQueryState('scramble', parseAsString);
  const carriedScramble = carriedScrambleParam?.replace(/_/g, ' ').trim() || undefined;
  // 合并同打乱项目(?merge):filter 性质 → replace,不堆历史。
  // 默认合并(三阶族折叠成 333 一个池)——但若挂载时 URL 已显式指向某个三阶族成员
  //(333bf/oh/ft/mbf/fm,常来自顶部 SolveTabs 直接选「三盲」等),说明用户就是要看该项目本身,
  // 默认改为分开,否则难度 tab 的 fold 效应(见下)会立刻把它折回 333。显式 ?merge= 仍优先。
  const mergedDefaultRef = useRef(!(event !== '333' && DIFFICULTY_EVENTS.has(event)));
  const [merged, setMerged] = useQueryState(k('merge'), parseAsBoolean.withDefault(mergedDefaultRef.current));
  const [lengthsData, setLengthsData] = useState<EventLengthsJson | null>(null);
  const [lengthsError, setLengthsError] = useState<string | null>(null);
  // Difficulty data source (top-level set: wca / xcross_2_col_10f). The actually
  // displayed set additionally routes through the event selector: wca + 333oh →
  // per-event set 'wca_333oh'; non-wca datasets are synthetic (no event split).
  // 数据集 / 方法(变体) / 阶段 全进 URL(?set / ?variant / ?stage),filter 性质 → replace。
  const [dataset, setDataset] = useQueryState(k('set'), parseAsString.withDefault('wca'));
  const [variantRaw, setVariantRaw] = useQueryState(k('variant'), parseAsString.withDefault('std'));
  const variant = variantRaw as VariantKey;
  const setVariant = setVariantRaw as unknown as (v: VariantKey) => void;
  const [stage, setStage] = useQueryState(k('stage'), parseAsString.withDefault('cross'));
  // 槽位(?slot)—— 精确穷举集专属维度,经验分布没有这个轴(分析器恒对 4 个 F2L 槽取 min)。
  // 只在精确集渲染,且按阶段动态列出有意义的档,故不污染 WCA 集的键空间。filter 性质 → replace。
  const [slotRaw, setSlot] = useQueryState(k('slot'), parseAsString.withDefault('unfixed'));
  // 叠加 WCA 真题对照(?ovl)、对数 y 轴(?log)—— 都是精确集下的显示口径,filter 性质 → replace。
  const [overlayOn, setOverlayOn] = useQueryState(k('ovl'), parseAsBoolean.withDefault(true));
  const [logY, setLogY] = useQueryState(k('log'), parseAsBoolean.withDefault(false));
  // 底色子集进 URL(?colors):首次挂载从 URL 还原,之后 subsetKey 变化写回(filter → replace)。
  const [colorsParam, setColorsParam] = useQueryState(k('colors'), parseAsString);
  const sel = useUrlSubsetSelection('cn', colorsParam, (key) => { void setColorsParam(key); });
  // 图表显示口径也进 URL:y 轴(百分比/数量,?y)、曲线(pdf/cdf,?chart)。
  const [yMode, setYMode] = useQueryState(k('y'), parseAsStringEnum<YMode>(['percent', 'count']).withDefault('percent'));
  const [chartMode, setChartMode] = useQueryState(k('chart'), parseAsStringEnum<ChartMode>(['pdf', 'cdf']).withDefault('pdf'));
  // 小魔方难度数据源(见 EssSrc 注释)。旧深链 ?dsrc=all / ?dsrc=wca 语义不变。
  const [essSrc, setEssSrc] = useQueryState(
    k('src'),
    parseAsStringEnum<EssSrc>(['wca', 'all', 'ess', 'skewb-fl', ...ESS_STAT_SLUGS]).withDefault('wca'),
  );
  // 组平均(?avg):观测单位 = 一组打乱的平均(某场某轮某组);备打开关(?avgx)仅 avg 时露。
  // filter 性质 → replace。数据懒加载(默认页不拉,省流量)。
  const [avgMode, setAvgMode] = useQueryState(k('avg'), parseAsBoolean.withDefault(false));
  const [avgExtras, setAvgExtras] = useQueryState(k('avgx'), parseAsBoolean.withDefault(false));
  const [avgData, setAvgData] = useState<DistributionAvgJson | null>(null);
  const [avgLen, setAvgLen] = useState<EventLengthsAvgJson | null>(null);
  // 整解(stage '333')专属:HTM(默认,真实数据)/ QTM(占位,数据后续用 15G 表生成)。
  const [optMetric, setOptMetric] = useState<'htm' | 'qtm'>('htm');
  // 长度 tab 第二计步口径(钮在顶栏):3x3-family HTM/QTM、sq1 WCA/slash;sq1 默认 slash。
  const [lenMetric, setLenMetric] = useState<'htm' | 'qtm'>('htm');
  const [exampleViews, setExampleViews] = useState<Record<string, { value?: ExamplesSet; error?: string; loading?: boolean }>>({});
  const exampleRequests = useRef(new Set<string>());
  const legacyExamples = useRef(new Map<string, Promise<ExamplesJson | ExamplesSet>>());
  const [selectedBin, setSelectedBin] = useState<number | null>(null);
  // 选中某国(country_id)→ 客户端筛预览 + 服务端筛全量真题;各国计数由示例面板按 bin 拉 facet。
  const [filterCountry, setFilterCountry] = useState<string | null>(null);
  // 组平均示例:按 (variant#stage) 分片缓存,点柱后按需加载 + 重算匹配组。
  const [avgShards, setAvgShards] = useState<Record<string, AvgExShard | null>>({});
  const [avgExLoading, setAvgExLoading] = useState(false);
  const [avgExError, setAvgExError] = useState<string | null>(null);
  // 整解(333)示例:原始 WCA 打乱 vs 最优(最短)等价打乱(同状态)。
  const [exView, setExView] = useState<'orig' | 'opt'>('orig');
  // 「下载全部」可用阶段(std 变体全量语料 gz);manifest 缺失则不显示按钮。
  const [bundleStages, setBundleStages] = useState<string[] | null>(null);
  // 视图:图表(默认)/ 首次出现时间线。难度 + 长度两 tab 共用;进 URL(?view),push 历史。
  const [viewMode, setViewMode] = useQueryState(
    k('view'),
    parseAsStringEnum<'chart' | 'timeline'>(['chart', 'timeline']).withDefault('chart').withOptions({ history: 'push' }),
  );
  const viewSelect = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => {
    // Restore a native selection made while the statistics scripts were loading.
    const select = viewSelect.current;
    const initial = select && Array.from(select.options).find(option => option.defaultSelected);
    if (initial && !initial.selected) void setViewMode(select.value === 'true' ? 'timeline' : 'chart');
  }, []);
  // 异步加载 comp→country 索引,完成后 bump version 触发重渲染拿示例卡片的比赛国旗 + 中文名
  useFlagData('competitions');

  useEffect(() => {
    // v= bump:2026-06-14 333 整解最优注入真实产出(240 雏形 → 226,965 样本),防缓存旧 JSON
    fetch(statsUrl('/stats/scramble/distribution.json') + '?v=20260614opt')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(userErrorMessage(e, { zh: '打乱统计加载失败，请重试。', en: 'Could not load scramble statistics.' })));
  }, []);

  useEffect(() => {
    fetch(statsUrl('/stats/scramble/event_lengths.json'))
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(setLengthsData)
      .catch((e) => setLengthsError(userErrorMessage(e, { zh: '打乱长度分布加载失败，请重试。', en: 'Could not load scramble length data.' })));
  }, []);

  // 「下载全部」manifest(std 变体哪些阶段有全量语料 gz);缺失静默不显示按钮。
  useEffect(() => {
    fetch(statsUrl('/stats/scramble/bundles/manifest.json') + '?v=20260614')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setBundleStages(j?.sets?.wca?.std ?? []))
      .catch(() => setBundleStages([]));
  }, []);

  // 组平均数据懒加载:仅首次切到「组平均」时拉(默认页不加载,省流量;缺失静默)。
  useEffect(() => {
    if (!avgMode || avgData) return;
    fetch(statsUrl('/stats/scramble/distribution_avg.json') + '?v=20260701avg')
      .then((r) => (r.ok ? r.json() : null)).then(setAvgData).catch(() => setAvgData(null));
  }, [avgMode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!avgMode || avgLen) return;
    fetch(statsUrl('/stats/scramble/event_lengths_avg.json') + '?v=20260701avg')
      .then((r) => (r.ok ? r.json() : null)).then(setAvgLen).catch(() => setAvgLen(null));
  }, [avgMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // 长度 tab 切项目:sq1 默认 slash,其余默认 HTM。
  useEffect(() => { setLenMetric(event === 'sq1' ? 'qtm' : 'htm'); }, [event]);

  // Events offered in the shared selector — those with length data.
  // Difficulty tab: merged(默认)把 6 个三阶项目折叠成一个 333 入口(= wca 合并池);
  // 分开时三阶族逐项可选(per-event sets)。synthetic 数据集(xcross)无项目拆分,恒折叠。
  // Length tab: hide the merged-away members (333oh / 333mbf) while merging is on.
  const availableEvents = useMemo(() => {
    const all = new Set(lengthsData ? Object.keys(lengthsData.events) : []);
    if (tab === 'difficulty') {
      // Exact WCA views remain discoverable while the remote corpus is loading.
      for (const id of ['222', 'pyram', 'skewb', 'clock']) all.add(id);
      if (merged || dataset !== 'wca') for (const id of DIFFICULTY_EVENTS) if (id !== '333') all.delete(id);
    } else if (merged) {
      for (const id of MERGED_HIDDEN) all.delete(id);
    }
    // 非 WCA 求解项目(ivy 等)不进 WCA 图标行;走 PuzzlePicker 分组下拉。
    return all;
  }, [lengthsData, merged, tab, dataset]);

  // Length tab merging hides member events — fold any merged member onto its rep.
  useEffect(() => {
    if (tab !== 'length' || !merged) return;
    const g = MERGE_GROUPS.find((g) => g.rep !== event && g.members.includes(event));
    if (g) setEvent(g.rep);
  }, [tab, merged, event]);

  // Difficulty tab merged(或 synthetic 数据集)折叠三阶族 — fold onto 333.
  useEffect(() => {
    if (tab === 'difficulty' && (merged || dataset !== 'wca') && event !== '333' && DIFFICULTY_EVENTS.has(event)) {
      setEvent('333');
    }
  }, [tab, dataset, merged, event]);

  // Effective distribution set: top-level dataset, routed through the event
  // selector for the WCA source (merged → 合并池; split → per-event set).
  const scrambleSet = useMemo(() => {
    if (dataset !== 'wca') return dataset;
    if (merged) return 'wca';
    return DIFFICULTY_EVENTS.has(event) ? `wca_${event}` : 'wca';
  }, [dataset, merged, event]);

  // Keep the selection on an event that actually has length data ('' = the
  // difficulty tab's merged-family pseudo-event, always valid there). Non-WCA
  // solvable puzzles (ivy 等)走全空间分布 / 无长度数据,跳过此回退。
  useEffect(() => {
    if (lengthsData && event !== '' && !PUZZLE_EVENT_MAP[event] && !CSTIMER_SOLVABLE_IDS.has(event) && !ENUM_SPECS[event] && !lengthsData.events[event]) {
      const first = Object.keys(lengthsData.events)[0];
      if (first) setEvent(first);
    }
  }, [lengthsData, event]);

  // sets = JSON 里的 + 两个离线穷举集。下游一切(数据集下拉 / currentSet / 阶段下拉)
  // 都从这里取,合成集因此不需要在各处特判「这个 set 存不存在」。
  const allSets = useMemo<Record<string, SetData> | null>(
    () => (data ? {
      ...data.sets,
      [FIRST_LAYER_SOLVED_SET_KEY]: FIRST_LAYER_SOLVED_SET_META,
      [EXACT_SET_KEY]: EXACT_SET_META,
    } : null),
    [data],
  );

  useEffect(() => {
    if (allSets && !allSets[dataset]) {
      const first = Object.keys(allSets).find((k) => !allSets[k].event);
      if (first) setDataset(first);
    }
  }, [allSets, dataset]);

  const currentSet = useMemo(() => allSets?.[scrambleSet] ?? null, [allSets, scrambleSet]);
  // URL 状态可能来自上一数据集(例如 WCA 的 std/cross)；本帧立刻投影到当前数据集的
  // 有效坐标，不能等 effect 下一拍，否则 <select> 的 value 没有对应 option，会显示空框。
  const sourceRef = currentSet
    ? (normalizeVariantDataRef(currentSet.variants, variant, stage) ?? variantDataRef(variant, stage))
    : variantDataRef(variant, stage);
  const sourceVariant = sourceRef.variant;
  const sourceStage = sourceRef.stage;

  // ── 精确穷举集的派生量 ────────────────────────────────────────────────
  const isExact = dataset === EXACT_SET_KEY;
  const isFirstLayerSolved = dataset === FIRST_LAYER_SOLVED_SET_KEY;
  // 槽位:切阶段后旧档可能不适用(如 XCross 的「固定相邻双槽」切到 Cross),回退 unfixed。
  const slot = (isExact && SLOT_OK[stage as ExactStage]?.includes(slotRaw as ExactSlot))
    ? (slotRaw as ExactSlot) : 'unfixed';
  useEffect(() => {
    if (isExact && slotRaw !== slot) setSlot(slot);
  }, [isExact, slotRaw, slot]);

  const currentStages = useMemo(() => {
    if (!currentSet) return [] as string[];
    return currentSet.variants[sourceVariant]?.stages ?? [];
  }, [currentSet, sourceVariant]);

  // 派生值负责当前帧正确显示；effect 只把规范值写回 URL，保证刷新与分享稳定。
  useEffect(() => {
    if (!currentSet) return;
    if (variant !== sourceVariant) setVariant(sourceVariant as VariantKey);
    if (stage !== sourceStage) setStage(sourceStage);
  }, [currentSet, variant, stage, sourceVariant, sourceStage]);

  const subsetKey = sel.subsetKey;
  const selectedColors = sel.selectedColors;
  const modeLabel = (isZh
      ? { cn: '六色底', quad: '四色底', dual: '双色底', single: '单色底' }[sel.colorMode]
      : { cn: 'CN', quad: 'Quad', dual: 'Dual', single: 'Single' }[sel.colorMode]);

  // 整解:作为独立「方法」(variant '333'),阶段仅有 '333' 自身;无配色维度,
  // 数据存在单一伪子集 'ALL',口径走 HTM/QTM 而非颜色选择器。
  const is333 = variant === '333';
  const effectiveSubset = is333 ? 'ALL' : isFirstLayerSolved ? 'W' : subsetKey;
  // 组平均可用性:难度族(限 wca 数据集、非整解 333 变体)或有分组元数据的长度项目;
  // 其余(非 WCA puzzle / 合成集 / 整解)隐藏钮并退回单条。avgOn = 已开且当前选择支持。
  const avgAvailable = tab === 'difficulty'
    ? (dataset === 'wca' && DIFFICULTY_EVENTS.has(event) && !is333)
    : !!lengthsData?.events[event];
  const avgOn = avgMode && avgAvailable;
  // 精确穷举:当前 (阶段, 槽位, 底色) 对应的数据格。三 / 五色底在这批数据里无对应口径 → null。
  // 固定帧那几档没有底色维度(钉死一个帧就把底面一并钉死了),一律折到存储键 W ——
  // 否则底色档一切,明明算好的曲线会被读成「还没算」,矩阵里那一格也不再高亮。
  const colorInert = isFirstLayerSolved || (isExact && isColorFreeCell(stage, slot));
  const exactColors: ExactColors | null = isExact
    ? (colorInert ? 'W' : exactColorsOf(subsetKey))
    : null;
  const exactCell = useMemo(
    () => (isExact ? getExactCell(stage, slot, subsetKey) : null),
    [isExact, stage, slot, subsetKey],
  );
  const exactFull: ExactFull | null = exactCell?.kind === 'full' ? exactCell : null;

  /**
   * 覆盖矩阵某一格的深链 —— 真 `<a>` 的 href,中键能开新标签,复制出去也能直接落到那一格。
   * 定位靠 (数据集, 变体, 阶段, 槽位, 底色) 五个键;显示口径(叠加、对数轴、y、曲线)是用户
   * 在这张图上刚调的,一并带走,别在跳一格之后被打回默认。锚点把视口带回图表 —— 矩阵在页尾,
   * 不带锚点的话「切过去了」这件事发生在屏幕外。
   */
  const exactHref = useMemo(() => (st: ExactStage, sl: ExactSlot, c: ExactColors): string => {
    const p = new URLSearchParams();
    if (event !== '333') p.set('event', event);
    if (tab !== 'difficulty') p.set(k('tab'), tab);
    p.set(k('set'), EXACT_SET_KEY);
    p.set(k('variant'), exactVariantOf(st));
    p.set(k('stage'), st);
    if (sl !== 'unfixed') p.set(k('slot'), sl);
    // 没有底色维度的格不写 colors —— 写了等于替用户把底色档改成单色底,
    // 他切回「取最优帧」时会发现自己的选择被这一跳悄悄改掉了。
    if (!isColorFreeCell(st, sl) && c !== 'BGORWY') p.set(k('colors'), c);
    if (!overlayOn) p.set(k('ovl'), 'false');
    if (logY) p.set(k('log'), 'true');
    if (yMode !== 'percent') p.set(k('y'), yMode);
    if (chartMode !== 'pdf') p.set(k('chart'), chartMode);
    return `${pathname}?${p.toString()}#${DIST_ANCHOR}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, embedded, event, tab, overlayOn, logY, yMode, chartMode]);

  // 当前直方图计数:整解 + QTM → counts_qtm(暂空);其余一律 counts。
  const activeCounts = useMemo<Record<string, number>>(() => {
    // 精确穷举:这里放的是**丢了精度的近似值**,只用来定 x 轴范围和 count 模式的柱高;
    // 真正的比例 / 柱顶数字 / 总数走下面 series 里的 ratios / exactLabel / exactTotal。
    if (isExact) {
      if (!exactFull) return {};
      const out: Record<string, number> = {};
      exactFull.counts.forEach((c, d) => { out[String(d)] = Number(c); });
      return out;
    }
    if (!currentSet) return {};
    const hist = currentSet.variants[sourceVariant]?.data[sourceStage]?.[effectiveSubset];
    if (!hist) return {};
    return (is333 && optMetric === 'qtm') ? (hist.counts_qtm ?? {}) : hist.counts;
  }, [isExact, exactFull, currentSet, sourceVariant, sourceStage, effectiveSubset, is333, optMetric]);

  // 切换阶段时重置整解口径(离开/进入 333 都回到 HTM)。
  useEffect(() => { setOptMetric('htm'); }, [stage]);

  const previewBins = useMemo<number[]>(
    () => Object.entries(activeCounts)
      .filter(([, count]) => count > 0)
      .map(([depth]) => Number(depth))
      .sort((a, b) => a - b),
    [activeCounts],
  );
  const downloadBins = useMemo<number[]>(() => {
    if (!currentSet) return [];
    return currentSet.variants[sourceVariant]?.data[sourceStage]?.[effectiveSubset]?.example_bins ?? [];
  }, [currentSet, sourceVariant, sourceStage, effectiveSubset]);

  // 精确穷举:哪几档能把状态**列全**(规则与上限在 _data/exact_dist,枚举路线在
  // lib/cross-trainer/exact-cases)。
  const exactCaseDepths = useMemo<number[]>(
    () => (isExact && exactFull ? caseDepthsOf(stage, slot, subsetKey, exactFull.counts) : []),
    [isExact, stage, slot, exactFull, subsetKey],
  );

  // Each view loads all its colors/bins together, so changing a bar stays instant.
  const isPerEvent = dataset === 'wca' && scrambleSet !== 'wca';
  const exampleShard = data?.meta.example_shards?.[scrambleSet]?.[sourceVariant]?.[sourceStage];
  const exampleKey = JSON.stringify([scrambleSet, sourceVariant, sourceStage, data?.meta.generated_at, exampleShard]);
  const exampleView = exampleViews[exampleKey];
  const examplesLoading = exampleView?.loading ?? false;
  const examplesError = exampleView?.error ?? null;
  const ensureExamplesLoaded = () => {
    if (!data || exampleView?.value || exampleRequests.current.has(exampleKey)) return;
    exampleRequests.current.add(exampleKey);
    setExampleViews(m => ({ ...m, [exampleKey]: { loading: true } }));
    const loadLegacy = async (): Promise<ExamplesSet> => {
      const url = statsUrl(isPerEvent ? `/stats/scramble/examples_${scrambleSet}.json` : '/stats/scramble/examples.json');
      let request = legacyExamples.current.get(url);
      if (!request) {
        request = fetch(url, { cache: 'no-store' }).then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json() as Promise<ExamplesJson | ExamplesSet>;
        });
        legacyExamples.current.set(url, request);
        void request.catch(() => { legacyExamples.current.delete(url); });
      }
      const legacy = await request;
      const value = isPerEvent ? legacy as ExamplesSet : (legacy as ExamplesJson).sets[dataset];
      if (!value) throw new Error('Missing example dataset');
      return value;
    };
    const load = async (): Promise<ExamplesSet> => {
      if (exampleShard) {
        try {
          const response = await fetch(statsUrl(`/stats/scramble/${exampleShard}`));
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const shard = await response.json() as ExamplesSet & { meta?: { content_hash?: string } };
          const version = new URLSearchParams(exampleShard.split('?')[1]).get('v');
          if (!version || shard.meta?.content_hash !== version || !shard.variants?.[sourceVariant]?.[sourceStage]) {
            throw new Error('Example shard version mismatch');
          }
          return shard;
        } catch {
          // A client and the static data can deploy independently; keep the old source usable.
        }
      }
      return loadLegacy();
    };
    void load().then(value => {
      setExampleViews(m => ({ ...m, [exampleKey]: { value } }));
    }).catch(error => {
      setExampleViews(m => ({ ...m, [exampleKey]: { error: String(error) } }));
    }).finally(() => { exampleRequests.current.delete(exampleKey); });
  };

  const handleBarClick = (bin: number) => {
    setSelectedBin(bin);
    ensureExamplesLoaded();
  };

  // 组平均示例:点柱时按需拉当前 (variant,stage) 分片(每片一次)。
  const ensureAvgExamplesLoaded = (v: string, st: string) => {
    const key = `${v}#${st}`;
    setAvgShards((m) => {
      if (key in m) return m; // 已请求 / 已加载
      setAvgExLoading(true); setAvgExError(null);
      fetch(statsUrl(`/stats/scramble/examples_avg/${v}__${st}.json?v=20260710avg`), { cache: 'no-store' })
        .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
        .then((j) => setAvgShards((mm) => ({ ...mm, [key]: j })))
        .then(() => setAvgExLoading(false))
        .catch((e) => { setAvgExError(userErrorMessage(e, { zh: '样例加载失败，请重试。', en: 'Could not load examples.' })); setAvgExLoading(false); setAvgShards((mm) => { const n = { ...mm }; delete n[key]; return n; }); });
      return { ...m, [key]: null };
    });
  };
  const handleAvgBarClick = (bin: number) => {
    setSelectedBin(bin);
    ensureAvgExamplesLoaded(sourceVariant, sourceStage);
  };

  useEffect(() => {
    // 组平均模式:重置选中(单条 bin 值在平均空间无意义),等用户点柱触发按需加载。
    if (avgOn) { setSelectedBin(null); return; }
    // 精确穷举是全状态空间的理论分布,不来自任何打乱池 —— 没有「示例打乱」可点。
    if (isExact || isFirstLayerSolved) { setSelectedBin(null); return; }
    if (previewBins.length > 0) {
      setSelectedBin(previewBins[0]);
      ensureExamplesLoaded();
    } else {
      setSelectedBin(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exampleKey, effectiveSubset, optMetric, previewBins.length, avgOn]);

  const exSet = exampleView?.value ?? null;
  const currentSamples = useMemo<ExampleSample[] | null>(() => {
    if (selectedBin === null) return null;
    if (isFirstLayerSolved) {
      return (FIRST_LAYER_SOLVED_SECOND_LAYER_EXAMPLES[String(selectedBin)] ?? [])
        .map((scramble, i) => [`second-layer-${selectedBin}-${i}`, scramble, '']);
    }
    if (!exSet) return null;
    return exSet.variants[sourceVariant]?.[sourceStage]?.[effectiveSubset]?.[String(selectedBin)] ?? null;
  }, [isFirstLayerSolved, exSet, sourceVariant, sourceStage, effectiveSubset, selectedBin]);

  // 各国占比条(仅合并 WCA 池:scrambleSet==='wca';per-event/xcross 无 country 数据 → undefined → 不画)。
  // 换 set/变体/阶段/底色/步数/度量 → 清国家筛选(避免筛着一个国家切走后列表空/口径错位)。
  useEffect(() => { setFilterCountry(null); }, [scrambleSet, variant, stage, effectiveSubset, selectedBin, optMetric]);

  // 同 (变体, 阶段, 底色) 的 WCA 真题经验分布 —— 精确集下用作叠加对照。
  // 只有「不固定槽」可比:真题分析器恒对 4 个 F2L 槽取 min,与固定槽是两回事。
  // 变体不能写死 std:伪十字的经验分布在 variants.pseudo 下,阶段键也带 pseudo_ 前缀。
  const overlayCounts = useMemo<Record<string, number> | null>(() => {
    if (!isExact || !overlayOn || slot !== 'unfixed' || !exactFull || !data) return null;
    // 口径对不上的格(EOCross:固定轴 vs 两轴取 min)有真题数据也不叠 —— 画出来的
    // 偏差列量的是两套定义的差,不是打乱池的偏差。理由直接显示在图下方。
    if (exactFull.noOverlay) return null;
    return data.sets.wca?.variants[sourceVariant]?.data[sourceStage]?.[subsetKey]?.counts ?? null;
  }, [isExact, overlayOn, slot, exactFull, data, sourceVariant, sourceStage, subsetKey]);

  // 整解 HTM 才有理论对照(QTM 那档的真题分布还没生成,cube20.org 的 QTM 表也没搬)。
  const godOverlayAvailable = !isExact && is333 && optMetric === 'htm';
  const godOverlayOn = godOverlayAvailable && overlayOn;

  const series = useMemo<HistSeries[]>(() => {
    if (Object.keys(activeCounts).length === 0) return [];
    // 精确穷举:精确值全部预先算好传进去(见 HistSeries 的 ratios/exactLabel/exactTotal)。
    if (isExact && exactFull) {
      // 柱顶走紧凑写法 —— 13 个柱子上排 11~20 位的完整数字会横向撞成一片;
      // 完整精确值由图下方的数据表承担。
      const label: Record<string, string> = {};
      exactFull.counts.forEach((c, d) => { label[String(d)] = compactExact(c); });
      const theory: HistSeries = {
        name: modeLabel,
        // 柱色是在说这条曲线属于哪个底色档。没有底色维度的格(整解 / 任何固定帧)按六个
        // 面色刷渐变就是拿一个不成立的维度上色 —— 何况那时选择器都藏了,渐变来自一个
        // 用户看不见的旧选择。这两种一律中性单色。
        fillColors: colorInert ? [NEUTRAL_FILL] : fillColorsForSubset(selectedColors),
        counts: activeCounts,
        ratios: exactRatios(exactFull),
        exactLabel: label,
        exactTotal: groupDigits(exactFull.total),
      };
      // 叠加时理论是主角(实心柱 + 柱顶数字 + 分母),真题作虚线轮廓套在外面当对照 ——
      // 这是「精确穷举」数据集,柱顶该报理论的精确状态数,不是真题的采样条数。
      if (overlayCounts) {
        return [
          theory,
          { name: 'WCA', fillColors: [], stroke: 'var(--muted-foreground)', counts: overlayCounts, outline: true },
        ];
      }
      return [theory];
    }
    const empirical: HistSeries = {
      // 整解与条件全空间没有底色选择,用中性单色；其余按所选配色子集渐变。
      name: is333
        ? (optMetric === 'qtm' ? 'QTM' : 'HTM')
        : isFirstLayerSolved ? tr({ zh: '全部状态', en: 'All states' }) : modeLabel,
      fillColors: (is333 || isFirstLayerSolved) ? [NEUTRAL_FILL] : fillColorsForSubset(selectedColors),
      counts: activeCounts,
    };
    // 整解 HTM:把 cube20.org 的 0..20 理论分布套在真题柱外面。WCA 打乱本就是随机态,
    // 这条虚线就是那 132 万条的母体 —— 重合得越好,越说明打乱池没偏。
    if (godOverlayOn) {
      const label: Record<string, string> = {};
      GOD_DIST_333_NORMALIZED.forEach((c, d) => { label[String(d)] = compactExact(c); });
      return [empirical, {
        name: tr({ zh: '理论', en: 'Theory' }),
        fillColors: [],
        stroke: 'var(--muted-foreground)',
        counts: GOD_COUNTS_APPROX,
        ratios: exactRatios(GOD_CELL),
        exactLabel: label,
        exactTotal: groupDigits(CUBE3_STATES),
        outline: true,
      }];
    }
    return [empirical];
  }, [activeCounts, isExact, exactFull, overlayCounts, is333, isFirstLayerSolved, optMetric, selectedColors, modeLabel, godOverlayOn]);

  const extendedStats = useMemo(() => {
    // 精确集的均值必须用 BigInt 直算 Σd·count/total —— computeStats 走 Number 累加,
    // 在 4.3e19 这种量级上会偏掉(单色底 Cross 会算出 5.8120 而非金标的 5.8121)。
    if (isExact) return exactFull ? { mean: exactMean(exactFull), median: NaN } : null;
    // 叠了理论虚线时仍按实心那条(真题)报均值/中位数 —— 描边不是样本。
    const solid = series.filter((s) => !s.outline);
    if (solid.length !== 1) return null;
    return computeStats(solid[0].counts);
  }, [isExact, exactFull, series]);

  // 组平均(难度 tab):从 avgData 取当前 (set,variant,stage,subset) 的 ne/we 直方图。
  // 键为 round(平均 × avg_denom),故摘要统计需 ÷ avgDenom 还原成步数。
  const avgDenom = avgData?.meta.avg_denom ?? 5;
  const avgActiveCounts = useMemo<Record<string, number>>(() => {
    if (!avgOn || tab !== 'difficulty' || !avgData) return {};
    const sh = avgData.sets[scrambleSet]?.variants[sourceVariant]?.data[sourceStage]?.[effectiveSubset];
    if (!sh) return {};
    return (avgExtras ? sh.we : sh.ne).counts;
  }, [avgOn, tab, avgData, scrambleSet, sourceVariant, sourceStage, effectiveSubset, avgExtras]);
  const avgSeries = useMemo<HistSeries[]>(() => {
    if (Object.keys(avgActiveCounts).length === 0) return [];
    return [{ name: modeLabel, fillColors: fillColorsForSubset(selectedColors), counts: avgActiveCounts }];
  }, [avgActiveCounts, modeLabel, selectedColors]);
  const avgStats = useMemo(() => computeStats(avgActiveCounts), [avgActiveCounts]);
  const avgPreviewBins = useMemo<number[]>(
    () => Object.keys(avgActiveCounts).map(Number).sort((a, b) => a - b),
    [avgActiveCounts],
  );

  // 点柱后的「示例组」:遍历当前 (variant,stage) 分片,按当前 (subset,备打) 从成员步数重算平均,
  // 命中所选 bin 且(per-event 时)项目匹配者全收(头尾极端 bin 分片里是完整的,面板再决定展示多少)。
  const avgMatchingGroups = useMemo<AvgGroupCase[] | null>(() => {
    if (!avgOn || tab !== 'difficulty' || selectedBin === null) return null;
    const shard = avgShards[`${sourceVariant}#${sourceStage}`];
    if (!shard) return null; // 尚未加载完成
    const order = shard.meta.color_order;
    const letters = [...effectiveSubset] as ColorLetter[];
    const colorIdxs = letters.map((c) => order.indexOf(c));
    if (colorIdxs.some((i) => i < 0)) return [];
    const denom = shard.meta.avg_denom;
    const wantEvent = isPerEvent ? event : null;
    const out: AvgGroupCase[] = [];
    for (const g of shard.groups) {
      if (wantEvent && g.e !== wantEvent) continue;
      let sum = 0, cnt = 0;
      const members: AvgGroupCase['members'] = [];
      for (const m of g.m) {
        const extra = m[2];
        if (!avgExtras && extra === 1) continue;
        let mn = Infinity;
        let bc: ColorLetter = letters[0];
        for (let k = 0; k < colorIdxs.length; k++) {
          const val = m[3 + colorIdxs[k]] as number; // 索引 3..8 = 6 色步数(number)
          if (val >= 0 && val < mn) { mn = val; bc = letters[k]; }
        }
        if (mn === Infinity) continue;
        sum += mn; cnt++;
        members.push({ scr: m[0], num: m[1], extra: extra === 1, val: mn, bottomColor: bc });
      }
      if (cnt < 2) continue;
      const mean = sum / cnt;
      if (Math.round(mean * denom) !== selectedBin) continue;
      out.push({ comp: g.c, event: g.e, round: g.r, group: g.g, mean, cnt, members });
    }
    // 稳定排序:先按组平均、再按成员数,展示时确定。
    out.sort((a, b) => a.mean - b.mean || b.cnt - a.cnt);
    return out;
  }, [avgOn, tab, selectedBin, avgShards, sourceVariant, sourceStage, effectiveSubset, avgExtras, isPerEvent, event]);

  // 非 3x3 puzzle 项目:难度 tab 显示 puzzle 整解分布,3x3 专属的合并/数据集开关无意义,隐藏。
  const isPuzzleEvent = tab === 'difficulty' && !!PUZZLE_EVENT_MAP[event];
  // 同一个 URL 键跨项目复用；项目切换后把不适用的旧值仅在显示层折回 WCA，避免白屏或菜单悬空。
  const effectiveEssSrc: EssSrc = event === 'skewb'
    ? (essSrc === 'skewb-fl' || (essSrc === 'all' && PRECOMPUTED_EXACT_SPECS.skewb) ? essSrc : 'wca')
    : event === '222'
      ? (essSrc === 'skewb-fl' ? 'wca' : essSrc)
      : event === 'pyram'
        ? (essSrc === 'all' || essSrc === 'ess' ? essSrc : 'wca')
        : 'wca';
  // 2×2 / 金字塔的精确枚举视图，及斜转底层全状态精确视图。
  const isEssential = tab === 'difficulty' && (event === '222' || event === 'pyram') && effectiveEssSrc !== 'wca';
  const isSkewbFirstLayer = tab === 'difficulty' && event === 'skewb' && effectiveEssSrc === 'skewb-fl';
  const isSkewbFullSpace = tab === 'difficulty' && event === 'skewb' && effectiveEssSrc === 'all';
  const isTheoreticalPuzzleView = isEssential || isSkewbFirstLayer || isSkewbFullSpace;

  // 长度 tab 第二计步口径钮(顶栏右侧):仅当所选项目带 counts_qtm 时出现。
  const lenCur = useMemo(() => resolveEventLen(lengthsData, event, merged), [lengthsData, event, merged]);
  const lenHasQtm = tab === 'length' && !!lenCur?.counts_qtm;
  const lenAlt = lengthAltMeta(event);
  // 打乱总数不在顶栏展示 —— DiscreteHistogram 在图内自报(共 N)。

  // lang 走索引(避开 i18n.language 三元 ratchet);isZh 已是 startsWith('zh')。
  const lang: 'zh' | 'en' = (['en', 'zh'] as const)[Number(isZh)];

  // Length and puzzle tables also determine whether to offer the timeline.
  // The large 3×3 datasets are only needed after switching to that view.
  const timelineAllowed = !isExact && !isFirstLayerSolved && !isTheoreticalPuzzleView && !avgOn;
  const wantsTimeline = timelineAllowed && viewMode === 'timeline';
  const timelineFile = () => {
    if (!timelineAllowed) return null;
    if (tab === 'length') return 'event_length_first_appearance';
    if (isPuzzleEvent) return 'puzzle_first_appearance';
    if (!wantsTimeline || !DIFFICULTY_EVENTS.has(event)) return null;
    return isPerEvent ? `difficulty_first_appearance_${scrambleSet}` : 'difficulty_first_appearance';
  };
  const { data: timelineData, retry: retryTimeline } = useFirstAppearance(timelineFile());
  const faLen = timelineData && 'events' in timelineData ? timelineData : null;
  const faPuzzle = timelineData && 'puzzles' in timelineData ? timelineData : null;
  const faDifficulty = timelineData && 'idMeta' in timelineData ? timelineData : null;
  const faDiffSet = faDifficulty && ('set' in faDifficulty ? faDifficulty.set : faDifficulty.sets[dataset]);
  const faDiffComps = faDifficulty?.comps;
  const faDiffIdMeta = faDifficulty?.idMeta;
  const difficultyTimeline = useMemo<TimelineEntry[]>(() => {
    if (tab !== 'difficulty') return [];
    if (is333 && optMetric === 'qtm') return []; // 333 QTM 首现未生成(同图表 counts_qtm 占位)
    if (!faDiffSet || !faDiffComps || !faDiffIdMeta) return [];
    const binMap = faDiffSet.variants[sourceVariant]?.data[sourceStage]?.[effectiveSubset];
    if (!binMap) return [];
    const out: TimelineEntry[] = [];
    for (const [binStr, s] of Object.entries(binMap)) {
      const m = faDiffIdMeta[s[0]];
      if (!m) continue;
      const comp = faDiffComps[m[0]];
      out.push({
        bin: Number(binStr), scramble: s[1], color: s[2],
        previewEvent: '333', usageEvent: m[1],
        compId: m[0], compName: comp?.[0] ?? m[0], date: comp?.[1] ?? '',
        round: m[3], group: m[4], num: m[2], isExtra: !!m[5],
      });
    }
    return out;
  }, [tab, is333, optMetric, faDiffSet, faDiffComps, faDiffIdMeta, sourceVariant, sourceStage, effectiveSubset]);

  // 长度首次出现:合并态跨成员项目取最早;单项目直接取。
  const lengthTimeline = useMemo<TimelineEntry[]>(() => {
    if (tab !== 'length' || !faLen) return [];
    const metric = lenMetric === 'qtm' ? 'qtm' : 'htm';
    const members = merged ? (MERGE_GROUPS.find((g) => g.rep === event)?.members ?? [event]) : [event];
    const best = new Map<number, { ex: FaLenEx; ev: string; dateInt: number }>();
    for (const ev of members) {
      const byLen = faLen.events[ev]?.[metric];
      if (!byLen) continue;
      for (const [lenStr, ex] of Object.entries(byLen)) {
        const len = Number(lenStr);
        const date = faLen.comps[ex[0]]?.[1] ?? '';
        const dateInt = date ? Number(date.replaceAll('-', '')) : Infinity;
        const cur = best.get(len);
        if (!cur || dateInt < cur.dateInt
          || (dateInt === cur.dateInt && (ex[0] < cur.ex[0] || (ex[0] === cur.ex[0] && ex[3] < cur.ex[3])))) {
          best.set(len, { ex, ev, dateInt });
        }
      }
    }
    const out: TimelineEntry[] = [];
    for (const [len, picked] of best) {
      const comp = faLen.comps[picked.ex[0]];
      out.push({
        bin: len, scramble: picked.ex[4], previewEvent: picked.ev, usageEvent: picked.ev,
        compId: picked.ex[0], compName: comp?.[0] ?? picked.ex[0], date: comp?.[1] ?? '',
        round: picked.ex[1], group: picked.ex[2], num: picked.ex[3], isExtra: !!picked.ex[5],
      });
    }
    return out;
  }, [tab, faLen, lenMetric, merged, event]);

  // 非 3x3 puzzle 整解步数首次出现(难度 tab 选中 222/pyram/skewb/sq1):主口径 bins。
  // sq1 双口径暂只展主口径(WCA 12c4);slash 数据已在 binsAlt 备用。
  const puzzleTimeline = useMemo<TimelineEntry[]>(() => {
    if (tab !== 'difficulty' || !isPuzzleEvent || !faPuzzle) return [];
    const p = faPuzzle.puzzles[PUZZLE_EVENT_MAP[event]];
    if (!p) return [];
    const out: TimelineEntry[] = [];
    for (const [lenStr, ex] of Object.entries(p.bins)) {
      const comp = faPuzzle.comps[ex[0]];
      out.push({
        bin: Number(lenStr), scramble: ex[4], previewEvent: p.event, usageEvent: p.event,
        compId: ex[0], compName: comp?.[0] ?? ex[0], date: comp?.[1] ?? '',
        round: ex[1], group: ex[2], num: ex[3], isExtra: !!ex[5],
      });
    }
    return out;
  }, [tab, isPuzzleEvent, faPuzzle, event]);

  // 时间线视图可用性:长度 tab 该项目有数据;难度 tab 三阶族 或 有首现数据的 puzzle。
  // 精确穷举没有「首次出现在哪场比赛」——它不来自任何打乱池,时间线不适用。
  const canTimeline = timelineAllowed && (tab === 'length'
    ? (faLen ? !!faLen.events[event] : wantsTimeline)
    : isPuzzleEvent
      ? (faPuzzle ? !!faPuzzle.puzzles[PUZZLE_EVENT_MAP[event]] : wantsTimeline)
      : DIFFICULTY_EVENTS.has(event));
  const timelineActive = wantsTimeline && canTimeline;
  const timelineEntries = tab === 'length'
    ? lengthTimeline
    : isPuzzleEvent ? puzzleTimeline : difficultyTimeline;
  // 333 整解 QTM:首现数据未生成(同图表 counts_qtm 占位),时间线给「QTM 即将加入」而非「生成中」。
  const timeline333Qtm = tab === 'difficulty' && is333 && optMetric === 'qtm';

  // 图表 / 时间线视图开关(难度 + 长度共用);仅当当前选择支持时间线时出现。组平均模式下时间线不适用,隐藏。
  // 2×2「所有本质状态」是理论全空间统计,无「首次出现」时间线概念,隐藏该开关。
  const viewToggle = canTimeline ? (
    <div className="scramble-stats-view-toggle">
      <select
        ref={viewSelect}
        value={String(viewMode === 'timeline')}
        onChange={event => { const v = event.currentTarget.value === 'true'; setViewMode(v ? 'timeline' : 'chart'); }}
        aria-label={tr({ zh: '图表或首次出现时间线', en: 'Chart or first-appearance timeline' })}
        className="native-select"
      >
        <option value="true">{tr({ zh: '时间线', en: 'Timeline' })}</option>
        <option value="false">{tr({ zh: '图表', en: 'Chart' })}</option>
      </select>
    </div>
  ) : null;

  // 单个 / 组平均 切换(+ 备打子开关):仅当前选择有比赛分组时出现(难度族 / 有分组的长度项目)。
  const avgToggle = avgAvailable ? (
    <div className="scramble-stats-avg-toggle">
      <select
        value={String(avgMode)}
        onChange={event => setAvgMode(event.currentTarget.value === 'true')}
        aria-label={tr({ zh: '单个打乱或按比赛组求平均', en: 'Per single scramble or per competition-group average' })}
        className="native-select"
      >
        <option value="true">{tr({ zh: '平均', en: 'Average' })}</option>
        <option value="false">{tr({ zh: '单次', en: 'Single' })}</option>
      </select>
      {avgMode && (
        <select
          value={String(avgExtras)}
          onChange={event => setAvgExtras(event.currentTarget.value === 'true')}
          aria-label={tr({ zh: '组平均是否含备打', en: 'Include extra scrambles in the group average' })}
          className="native-select"
        >
          <option value="true">{tr({ zh: '含备打', en: 'With extras' })}</option>
          <option value="false">{tr({ zh: '不含备打', en: 'No extras' })}</option>
        </select>
      )}
    </div>
  ) : null;

  // 时间线区块(两 tab 共用):无数据时给「加载中 / 待生成」提示。
  const timelineBlock = (
    <div className="scramble-stats-panel scramble-timeline-panel">
      <div className="scramble-stats-panel-title">{tr({ zh: '首次出现时间线', en: 'First-appearance timeline' })}</div>
      {timelineEntries.length > 0 ? (
        <FirstAppearanceTimeline
          entries={timelineEntries}
          isZh={isZh}
          lang={lang}
          unit={tab === 'length' && lenCur?.unit === 'twists'
            ? { zh: '扭', en: ' twists' }
            : { zh: '步', en: ' moves' }}
        />
      ) : (
        <div className="scramble-stats-examples-hint">
          {timeline333Qtm
            ? tr({ zh: 'QTM 首次出现即将加入', en: 'QTM first-appearance coming soon' })
            : timelineData === null
              ? <button type="button" className="btn-secondary" onClick={retryTimeline}>
                  {tr({ zh: '重新加载时间线', en: 'Retry loading timeline' })}
                </button>
              : timelineData === undefined
                ? <LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…' })}</LoadingIndicator>
                : tr({ zh: '该组合的首次出现数据生成中,稍后再来', en: 'First-appearance data for this selection is being generated, check back soon' })}
        </div>
      )}
    </div>
  );

  const tabsBar = (
    <VariantSelect
      className="native-select"
      value={tab}
      options={['difficulty', 'length']}
      onChange={(v) => setTab(v as 'difficulty' | 'length')}
      isZh={isZh}
      label={(v) => tr(v === 'difficulty' ? { zh: '难度', en: 'Difficulty' } : { zh: '打乱长度', en: 'Scramble length' })}
      ariaLabel={tr({ zh: '难度或打乱长度', en: 'Difficulty or scramble length' })}
    />
  );

  // 数据集下拉(仅难度 tab):顶级数据集三档 —— WCA 真题池 / 双色底 10f xcross 合成池 /
  // 精确穷举(全状态空间理论分布)。三者都是纯三阶概念,只在三阶族项目(DIFFICULTY_EVENTS)出现;
  // 4x4/5x5/魔表/各盲 等非三阶项目难度 tab 只是占位,不给这个切换。
  const topSets = allSets ? Object.entries(allSets).filter(([, s]) => !s.event) : [];
  const datasetToggle = (tab === 'difficulty' && DIFFICULTY_EVENTS.has(event) && topSets.length >= 2) ? (() => {
    const lab = (s: SetData) => (isZh && s.label_zh) ? s.label_zh : s.label;
    const labelByKey = Object.fromEntries(topSets.map(([k, s]) => [k, lab(s)]));
    return (
      <VariantSelect
        className="native-select"
        value={dataset}
        options={topSets.map(([k]) => k)}
        onChange={setDataset}
        isZh={isZh}
        label={(v) => labelByKey[v] ?? v}
        ariaLabel={tr({ zh: '数据集', en: 'Dataset' })}
      />
    );
  })() : null;

  // 合并/分开 钮只在「合并」真正有对象处出现:难度 tab = 三阶族(六个三阶项目共池,且限 wca 数据集);
  // 长度 tab = 属于某 MERGE_GROUP 的项目(333↔单手、三盲↔多盲)。4x4/5x5/魔表/各盲(非 mbf)等无可合并对象,隐藏。
  const showMergeToggle = tab === 'length'
    ? LENGTH_MERGE_EVENTS.has(event)
    : (DIFFICULTY_EVENTS.has(event) && dataset === 'wca');

  // 工具栏三个切换钮(合并/分开、单次/平均、图表/时间线)共用一个说明气泡,而非各自一个「?」;
  // 按当前哪些钮实际渲染,只拼对应那几段说明。
  const toggleInfoBits: string[] = [];
  if (showMergeToggle) {
    toggleInfoBits.push(tab === 'difficulty'
      ? tr({ zh: '合并 / 分开:三阶速拧 / 单手 / 盲拧 / 多盲 / 最少步 / 脚拧打乱相同,合并为一个池', en: 'Merged / Split: all six 3×3 events share scrambles; merged into one pool' })
      : tr({ zh: '合并 / 分开:三阶速拧与单手、三盲与多盲打乱相同', en: 'Merged / Split: 3×3 speed + OH, and 3BLD + MBLD share scrambles' }));
  }
  if (avgAvailable) {
    toggleInfoBits.push(tr({
      zh: '单次 / 平均:组平均把每场比赛每轮每组的一组打乱(三阶 5 条、多盲一组几十条)各项统计取平均(不去尾),再看这些组平均的分布',
      en: 'Single / Average: group average takes each competition round-group (5 scrambles for 3×3, dozens for MBLD) and averages the stat over the group (no trim), then shows the distribution of those group means',
    }));
  }
  if (canTimeline) {
    toggleInfoBits.push(tr({
      zh: '图表 / 时间线:时间线显示每个步数 / 长度第一次出现在哪场比赛(按比赛日期升序)',
      en: 'Chart / Timeline: which competition each step-count / length first appeared at (earliest by date)',
    }));
  }
  const toggleInfoTooltip = toggleInfoBits.length > 0
    ? <InfoTooltip icon={HelpCircle} content={toggleInfoBits.join('\n\n')} variant="modal" />
    : null;

  // 统一「求解」中心:项目行高亮按当前 event 推(3x3 族都算 3×3)。
  const distPuzzle: SolvePuzzle | null =
    DIFFICULTY_EVENTS.has(event) ? '3x3'
      : event === '222' ? '2x2x2'
        : event === 'pyram' ? 'pyraminx'
          : event === 'skewb' ? 'skewb'
            : event === 'sq1' ? 'sq1'
              : event === 'ivy' ? 'ivy'
                : event === '133' ? '133'
                  : event === '223' ? '223'
                    : event === '233' ? '233'
                    : event === '334' ? '334'
                    : event === '335' ? '335'
                    : event === '336' ? '336'
                    : event === '337' ? '337'
                    : event === '8p' ? '8p'
                      : event === '15p' ? '15p'
                        : event === 'sfl' ? 'sfl'
                        : event === 'ufo' ? 'ufo'
                          : event === 'cm2' ? 'cm2'
                          : event === 'cm3' ? 'cm3'
                          : event === 'heli' ? 'heli'
                          : event === 'helicv' ? 'helicv'
                          : event === 'ctico' ? 'ctico'
                            : event === 'dmd' ? 'dmd'
                              : event === 'gear' ? 'gear'
                                : event === 'mpyrso' ? 'mpyrso'
                                  : event === 'dino' ? 'dino'
                                  : event === 'crz3a' ? 'crz3a'
                                  : event === 'sq2' ? 'sq2'
                                  : event === 'ssq1' ? 'ssq1'
                                  : event === 'bsq' ? 'bsq'
                                  : event === 'bic' ? 'bic'
                                  : event === 'sia123' ? 'sia123'
                                  : null;

  // 2×2 / 金字塔 / 斜转:数据源下拉。与「难度/打乱长度」tab 同一行。
  // 页面唯一的数据源选择器:整解 3 档 + (仅 2×2)局部目标 6 档,optgroup 分组。每一档只渲染归属
  // 自己那一档的面板 —— 别再把不同总体的图上下堆在同一屏(用户读不出两张几乎重合的直方图差在哪)。
  const hasEssential = tab === 'difficulty' && (event === '222' || event === 'pyram' || event === 'skewb');
  const has222Stats = event === '222';
  const ESS_SRC_LABEL: Record<string, { zh: string; en: string }> = {
    wca: { zh: 'WCA 真题', en: 'WCA' },
    all: { zh: '所有状态', en: 'All states' },
    ess: { zh: '所有本质状态', en: 'Essential states' },
    'skewb-fl': { zh: '底层最优', en: 'Optimal first layer' },
    ...Object.fromEntries(ESS_STAT_DATASETS.map((d) => [d.slug, d.label])),
  };
  const srcToggle = hasEssential ? (
    <VariantSelect
      className="native-select"
      value={effectiveEssSrc}
      groups={event === 'skewb'
        ? [
          { label: tr({ zh: '整解', en: 'Full solve' }), options: PRECOMPUTED_EXACT_SPECS.skewb ? ['wca', 'all'] : ['wca'] },
          { label: tr({ zh: '子目标', en: 'Sub-goals' }), options: ['skewb-fl'] },
        ]
        : has222Stats
          ? [
            { label: tr({ zh: '完整', en: 'Full solve' }), options: ['wca', 'all', 'ess'] },
            { label: tr({ zh: '子集', en: 'Sub-goals (first face / layer)' }), options: ESS_STAT_SLUGS },
          ]
          : [{ label: tr({ zh: '完整', en: 'Full solve' }), options: ['wca', 'all', 'ess'] }]}
      onChange={(v) => setEssSrc(v as EssSrc)}
      isZh={isZh}
      label={(v) => tr(ESS_SRC_LABEL[v])}
      ariaLabel={tr({ zh: '数据源', en: 'Data source' })}
    />
  ) : null;

  // Shared header:项目选择器与「难度 / 打乱长度」标签同一行,驱动两个 tab。
  //
  // 嵌入求解页时(embedded):求解区上方的 SolveTabs 已是页面唯一的项目选择器并驱动 ?event,
  // 这里就不再渲染本组件自带的项目选择器 + SolveTabs(否则一页两个项目选择器),只露一个
  // 「分布」小标题点明下半区,其余分布内部控件(难度/长度、合并、度量…)全保留。
  const header = (
    <div className="scramble-stats-header">
      {!embedded && <StatsDocTitle />}
      {embedded && (
        <div className="scramble-stats-embed-title">{tr({ zh: '分布', en: 'Distribution' })}</div>
      )}
      <div className="scramble-stats-event-bar">
        <div className="scramble-stats-tabrow">
          {/* 项目选择器与「难度 / 打乱长度」同一行。独立分布页:单个 PuzzlePicker 下拉
              (WCA 组 + 非 WCA 家族组同一菜单)是页面唯一的项目选择器;嵌入求解页时
              顶部 SolveTabs 已是那个选择器,这里不再出第二个。 */}
          {!embedded && (
            <PuzzlePicker
              isZh={isZh}
              wcaEvents={availableEvents}
              availableEvents={CSTIMER_SOLVABLE_IDS}
              additionalGroups={[{
                id: 'precomputed-exact', label: tr({ zh: '更多完整分布', en: 'More full distributions' }),
                items: [...PRECOMPUTED_EXACT_PUZZLES, ...PUBLISHED_EXACT_PUZZLES].filter(puzzle => !PUZZLE_EVENT_MAP[puzzle.id] && !CSTIMER_SOLVABLE_IDS.has(puzzle.id))
                  .map(puzzle => ({ id: puzzle.id, label: tr(puzzle), iconClass: puzzle.icon })),
              }]}
              selectedEvent={event}
              onSelect={setEvent}
            />
          )}
          {tabsBar}
          {datasetToggle}
          {srcToggle}
        {showMergeToggle && (
          <div className="scramble-len-merge">
            <select
              value={String(merged)}
              onChange={event => setMerged(event.currentTarget.value === 'true')}
              aria-label={tr({ zh: '合并打乱相同的项目', en: 'Merge events that share scrambles'
            })}
              className="native-select"
            >
              <option value="true">{tr({ zh: '合并', en: 'Merged'
            })}</option>
              <option value="false">{tr({ zh: '分开', en: 'Split'
            })}</option>
            </select>
          </div>
        )}
        {lenHasQtm && (
          <div className="scramble-stats-puzzle-toggle scramble-len-metric-head">
            <select
              value={String(lenMetric === 'qtm')}
              onChange={event => { const v = event.currentTarget.value === 'true'; setLenMetric(v ? 'qtm' : 'htm'); }}
              aria-label={lenAlt.aria}
              className="native-select"
            >
              <option value="true">{lenAlt.on}</option>
              <option value="false">{lenAlt.off}</option>
            </select>
            <InfoTooltip icon={HelpCircle} content={lenMetric === 'qtm' ? lenAlt.onHint : lenAlt.offHint} />
          </div>
        )}
        {avgToggle}
        {viewToggle}
        {toggleInfoTooltip}
        </div>
      </div>
      {/* SolveTabs 在 dist 模式下只剩 3×3 子标签(最优解 / 分布 / 阶段 / CFOP / DR);项目行由上面那个
          PuzzlePicker 承担,不重复渲染,故非 3×3 时它是空的 —— 直接不挂。 */}
      {!embedded && distPuzzle === '3x3' && <SolveTabs puzzle={distPuzzle} mode="dist" sub="distribution" scramble={carriedScramble} />}
      {dataset === 'wca' && ['222', '333', '333oh', '333bf', '333mbf', '333fm', '333ft'].includes(event) && <NoBarStats event={event} isZh={isZh} />}
      {!embedded && <ExactDistributionCoverage />}
    </div>
  );

  // Non-WCA "enumerated" puzzles: one config-driven view per ENUM_SPECS entry
  // (see _components/enumerated-specs.ts). The length tab has no data for these,
  // so it shows the spec's own note; difficulty renders <EnumeratedDistView>.
  const enumSpec = event === 'skewb' && !isSkewbFullSpace ? undefined : ENUM_SPECS[event];
  if (enumSpec) {
    return (
      <div className="scramble-stats-page">
        {header}
        {tab === 'length' ? (
          <div className="scramble-stats-loading">{tr(enumSpec.lengthNote)}</div>
        ) : (
          <EnumeratedDistView key={event} spec={enumSpec} isZh={isZh} />
        )}
      </div>
    );
  }

  // 数字华容道(非 WCA 项目,TIER C):状态空间 ≈ 1.05×10¹³ 无法整图枚举,难度 = 整解最优步数的**采样**分布
  //(现场 IDA*+Walking-Distance 解 N 条随机态后分桶,非全空间精确曲线);无打乱长度数据,长度 tab 给说明。
  if (event === '15p') {
    return (
      <div className="scramble-stats-page">
        {header}
        {tab === 'length' ? (
          <div className="scramble-stats-loading">
            {tr({
              zh: '数字华容道无打乱长度分布(打乱由 cstimer 定长生成);整解最优步数采样分布见「难度」',
              en: 'No scramble-length distribution for the 15-Puzzle (cstimer generates fixed-form scrambles); see "Difficulty" for the sampled optimal-length distribution',
            })}
          </div>
        ) : (
          <Slide15DistView isZh={isZh} />
        )}
      </div>
    );
  }

  // Super Floppy(非 WCA 项目):难度 = 整解最优步数的理论全空间分布(全 3,041,280 态,精确;示例本地枚举);
  // 无打乱长度数据(cstimer 定长生成),长度 tab 给说明。
  if (event === 'sfl') {
    return (
      <div className="scramble-stats-page">
        {header}
        {tab === 'length' ? (
          <div className="scramble-stats-loading">
            {tr({
              zh: 'Super Floppy 无打乱长度分布(打乱由 cstimer 定长生成);整解最优步数分布见「难度」',
              en: 'No scramble-length distribution for the Super Floppy (cstimer generates fixed-form scrambles); see "Difficulty" for the optimal-length distribution',
            })}
          </div>
        ) : (
          <SuperFloppyDistView isZh={isZh} />
        )}
      </div>
    );
  }

  // Bicube(联体魔方,非 WCA 项目,TIER A):可达状态恰 1,108,800,整图可一次性 BFS(~7s,异步),
  // 难度 = 整解最优步数的理论全空间精确直方图(每条可证最短,God 28,出处 jaapsch.net);无打乱长度数据。
  if (event === 'bic') {
    return (
      <div className="scramble-stats-page">
        {header}
        {tab === 'length' ? (
          <div className="scramble-stats-loading">
            {tr({
              zh: 'Bicube 无打乱长度分布(打乱由 cstimer 定长生成);整解最优步数分布见「难度」',
              en: 'No scramble-length distribution for the Bicube (cstimer generates fixed-form scrambles); see "Difficulty" for the optimal-length distribution',
            })}
          </div>
        ) : (
          <BicDistView isZh={isZh} />
        )}
      </div>
    );
  }

  if (tab === 'length') {
    return (
      <div className="scramble-stats-page">
        {header}
        {lengthsError
          ? <div className="scramble-stats-error">{tr({ zh: '加载失败', en: 'Load failed'
        })}: {lengthsError}</div>
          : timelineActive
            ? timelineBlock
            : <ScrambleLengthView isZh={isZh} data={lengthsData} event={event} merged={merged} metric={lenMetric} avgData={avgLen} avgMode={avgOn} avgExtras={avgExtras} />}
      </div>
    );
  }

  // Difficulty tab — 非 3x3 族:接 native solver 管线的 puzzle 整解最优步数分布。
  if (!DIFFICULTY_EVENTS.has(event)) {
    const puzzleKey = PUZZLE_EVENT_MAP[event];
    if (puzzleKey) {
      return (
        <div className="scramble-stats-page">
          {header}
          {isSkewbFirstLayer
            ? <SkewbFirstLayerDistView isZh={isZh} sel={sel} />
            : isEssential
            ? (event === 'pyram'
              // 局部目标 6 档只有 2×2 有;金字塔若从 URL 拿到这些 slug,退回「所有状态」而不是白屏。
              ? <PyraminxEssentialView isZh={isZh} pop={effectiveEssSrc === 'ess' ? 'ess' : 'all'} />
              : <Essential2x2View isZh={isZh} view={effectiveEssSrc} />)
            : timelineActive
              ? timelineBlock
              : <PuzzleDistView isZh={isZh} puzzleKey={puzzleKey} />}
        </div>
      );
    }
    return (
      <div className="scramble-stats-page">
        {header}
        <div className="scramble-stats-loading">
          {tr({ zh: '该项目暂无难度数据,即将加入', en: 'Difficulty data for this puzzle is coming soon'
        })}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="scramble-stats-page">
        {header}
        <div className="scramble-stats-error">{tr({ zh: '加载失败', en: 'Load failed'
        })}: {error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="scramble-stats-page">
        {header}
        <ClientLoadStatus />
      </div>
    );
  }

  // Per-event set missing from the JSON (e.g. stats not yet regenerated for
  // this deploy) — show a placeholder rather than an empty chart.
  if (!currentSet) {
    return (
      <div className="scramble-stats-page">
        {header}
        <div className="scramble-stats-loading">
          {tr({ zh: '该项目难度数据生成中,稍后再来', en: 'Per-event difficulty data is being generated, check back soon'
        })}
        </div>
      </div>
    );
  }

  const vData = currentSet.variants[sourceVariant];

  // 样本量由图内自报(DiscreteHistogram 对 series 求和 = 打乱条数 / 组数),这里不再另算一份。

  // 方法下拉:数据层块变体(123/123x2/222/223)聚合显示为「砖」,EOLine 变体并入「EO」;
  // 阶段下拉列细分(块形状 / EO·EOLine),选中时经 dataVariantOfStage 落回底层变体,
  // 数据/示例/下载全走原 variant+stage 键。聚合规则用 scramble-variants 那三个共享函数
  // (与 /timer 的 GenDiffConfig / WcaSourceConfig 同一份),这里不另写一遍。
  const methodOptions = uiVariantOptions((dv) => !!currentSet.variants[dv]) as VariantKey[];
  const uiVariant = uiVariantOf(sourceVariant) as VariantKey;
  /** 该 UI 方法在本数据集里真有数据的阶段(聚合方法跨数据变体展开)。 */
  const stagesOfUi = (v: string) => uiStagesOf(v).filter((s) => {
    const ref = variantDataRef(dataVariantOfStage(v, s), s);
    return currentSet.variants[ref.variant]?.stages.includes(ref.stage);
  });
  const isAggregate = uiVariant !== sourceVariant;
  const stageOptions = isAggregate ? stagesOfUi(uiVariant) : currentStages;

  return (
    <div className="scramble-stats-page">
      {header}

      <div className="scramble-stats-controls" id={DIST_ANCHOR}>
        {/* 整解(333):无配色 / 方法维度,隐藏颜色选择器与方法下拉,改露 HTM/QTM 口径钮。
            固定帧同理:帧已经把底面钉死,底色档在这一档下不是一个问题,留着只会是个
            拨了不动的控件(理由由下方 frame-hint 当场说明)。 */}
        {!is333 && !colorInert && (
          <div className="scramble-stats-color-control">
            <SubsetColorPicker sel={sel} isZh={isZh} />
          </div>
        )}
        <MethodStagePicker
          isZh={isZh} method={uiVariant} stage={sourceStage} methods={methodOptions}
          stagesOf={v => v === uiVariant ? stageOptions : stagesOfUi(v)}
          onSelect={(v, s) => {
            setVariant((s ? dataVariantOfStage(v, s) : v) as VariantKey);
            if (s) setStage(s);
          }}
        />
        {/* 固定方式:精确穷举集专属。按阶段动态列出有意义的档 —— 十字单色底只有一种解法(取
            最优就是它本身)、XCross 只解 1 槽(谈不上相邻/对角)、XXCross 要 2 槽(谈不上固定
            单个),不适用的入口直接不给,不留会算出垃圾值的选项。只剩一档时不渲染下拉。
            「固定」到底固定的是槽、轴还是块,每个阶段不同,写进选项里。 */}
        {isExact && SLOT_OK[stage as ExactStage] && SLOT_OK[stage as ExactStage].length > 1 && (
          <label>
            <VariantSelect
              className="native-select"
              value={slot}
              options={SLOT_OK[stage as ExactStage]}
              onChange={(v) => setSlot(v)}
              isZh={isZh}
              label={(v) => {
                const base = tr(SLOT_LABEL[v as ExactSlot]);
                const note = v === 'fixed1' ? FRAME_NOTE[stage as ExactStage] : undefined;
                return note ? `${base}(${tr(note)})` : base;
              }}
              ariaLabel={tr({ zh: '固定方式', en: 'Frame mode' })}
            />
          </label>
        )}
        {/* 底色选择器刚刚消失了 —— 说清为什么,别让它读成「控件坏了」。 */}
        {colorInert && !is333 && (
          <span className="scramble-stats-puzzle-toggle-hint">
            {isFirstLayerSolved
              ? tr({ zh: '条件状态已经固定一个底面,不再取六个底色的最小值', en: 'The conditional states pin one bottom face; no minimum is taken over six colours' })
              : tr({
                zh: '固定之后不分底色 —— 钉死一个具体的槽 / 轴 / 块,底面也就跟着钉死了',
                en: 'A fixed frame has no colour tier — the frame already pins the face',
              })}
          </span>
        )}
        {is333 && (
          <div className="scramble-stats-puzzle-toggle">
            <span className="scramble-stats-puzzle-toggle-label">{tr({ zh: '度量', en: 'Metric' })}</span>
            <select
              value={String(optMetric === 'qtm')}
              onChange={event => { const v = event.currentTarget.value === 'true'; setOptMetric(v ? 'qtm' : 'htm'); }}
              aria-label={tr({ zh: '度量:HTM(半圈计 1)或 QTM(半圈计 2)', en: 'Move metric: HTM (half turn = 1) or QTM (half turn = 2)' })}
              className="native-select"
            >
              <option value="true">{"QTM"}</option>
              <option value="false">{"HTM"}</option>
            </select>
            <span className="scramble-stats-puzzle-toggle-hint">
              {optMetric === 'qtm'
                ? tr({ zh: 'QTM 计步即将加入', en: 'QTM coming soon' })
                : tr({ zh: '整解最优步数(HTM)', en: 'Optimal solution length (HTM)' })}
            </span>
            {godOverlayAvailable && (
              <BoolToggle
                value={godOverlayOn}
                onChange={setOverlayOn}
                ariaLabel={tr({ zh: '叠加 cube20.org 理论分布', en: 'Overlay the cube20.org distribution' })}
                label={(
                  <>
                    {tr({ zh: '叠加', en: 'Overlay' })}
                    <i className="scramble-stats-overlay-swatch" aria-hidden />
                    {tr({ zh: '理论分布', en: 'theory' })}
                  </>
                )}
              />
            )}
          </div>
        )}
        {/* 均值 / 中位数不再在这里另起一行 —— 复用 DiscreteHistogram 的图内标注(竖虚线 + 底部文字),见下方图表调用。 */}
        {/* 样本量不在这里报 —— DiscreteHistogram 在图内自报总数(单次 = 打乱条数,组平均 = 组数)。 */}
        {/* 下载全部:该阶段全量语料(每条打乱 + 比赛信息 + 各底色十字步数)gz CSV;仅 std 变体有。组平均模式无对应下载。 */}
        {!avgOn && dataset === 'wca' && variant === 'std' && bundleStages?.includes(stage) && (
          <a
            className="scramble-stats-download-all"
            href={statsUrl(`/stats/scramble/bundles/wca/std/all_${stage}.csv.gz`)}
            download={`all_${stage}.csv.gz`}
            title={tr({ zh: '下载该阶段全部打乱(含比赛信息与各底色步数,gzip CSV)', en: 'Download every scramble for this stage (with competition info & per-color move counts, gzip CSV)'
            })}
          >
            <DownloadIcon />
          </a>
        )}
      </div>

      {timelineActive ? timelineBlock : avgOn ? (
      <>
      <div className="scramble-stats-chart-wrapper">
        <DiscreteHistogram
          series={avgSeries}
          isZh={isZh}
          yMode={yMode}
          chartMode={chartMode}
          clickableBins={avgPreviewBins}
          selectedBin={selectedBin}
          onBarClick={handleAvgBarClick}
          hideLegendColors
          gapAware
          showBarLabels={false}
          formatBin={(v) => (v / avgDenom).toFixed(1)}
          meanValue={avgStats?.mean}
          medianValue={avgStats?.median}
          meanLabel={avgStats ? `${tr({ zh: '平均', en: 'mean' })} ${(avgStats.mean / avgDenom).toFixed(2)}` : undefined}
          medianLabel={avgStats ? `${tr({ zh: '中位数', en: 'median' })} ${(avgStats.median / avgDenom).toFixed(1)}` : undefined}
          onChartModeToggle={() => setChartMode(chartMode === 'pdf' ? 'cdf' : 'pdf')}
          onYModeToggle={() => setYMode(yMode === 'percent' ? 'count' : 'percent')}
          logY={logY}
          onLogYToggle={setLogY}
        />
      </div>
      <AvgExamplesPanel
        cases={avgMatchingGroups}
        comps={avgShards[`${sourceVariant}#${sourceStage}`]?.comps}
        lang={uiLangOf(i18n.language)}
        isZh={isZh}
        selectedBin={selectedBin}
        fullCount={selectedBin !== null ? (avgActiveCounts[String(selectedBin)] ?? 0) : 0}
        loading={avgExLoading}
        errorText={avgExError}
        eventLabel={eventLabel}
      />
      </>
      ) : (
      <>
      {isFirstLayerSolved && (
        <>
          <p className="scramble-stats-exact-note">
            {tr({
              zh: '输入前提:第一层 4 个角块与 4 个棱块均已归位。这里只枚举 4 条中层棱在其余 8 个棱位中的位置与朝向,共 P(8,4) × 2⁴ = 26,880 个状态；求解过程中允许暂时拆开第一层,终点必须还原完整前两层。分布已离线穷举,客户端不运行搜索。',
              en: 'Input condition: all four first-layer corners and edges are solved. The coordinate enumerates only the four middle-layer edges across the remaining eight edge positions and orientations: P(8,4) × 2⁴ = 26,880 states. A solution may temporarily disturb the first layer, but must finish with the full first two layers solved. The distribution is precomputed offline; the client runs no search.',
            })}
          </p>
          <p className="scramble-stats-exact-note">
            {tr({
              zh: '点任一非空柱查看预生成打乱。0 步与 5–12 步各保留最多 12 个代表；最深 13 步的 18 个状态全部列出。打乱与最优步数均由离线生成器计算并经实体魔方状态回放,客户端只展示结果。',
              en: 'Click any non-empty bar for precomputed scrambles. Up to 12 representatives are kept for the 0- and 5–12-move bins; all 18 states at the maximum depth of 13 are listed. Scrambles and optimal distances are generated offline and replayed against a physical cube model; the client only displays the results.',
            })}
          </p>
        </>
      )}

      {/* 精确穷举的两个显示口径。叠加只在「不固定槽」可用 —— 固定槽与真题分析器
          (恒对 4 个 F2L 槽取 min)不是一回事,没有可比对象。 */}
      {isExact && exactFull && (
        <div className="scramble-stats-exact-toggles">
          <BoolToggle
            value={overlayOn && slot === 'unfixed' && !exactFull.noOverlay}
            onChange={setOverlayOn}
            disabled={slot !== 'unfixed' || !!exactFull.noOverlay}
            ariaLabel={tr({ zh: '叠加 WCA 真题对照', en: 'Overlay WCA scrambles' })}
            label={(
              <>
                {tr({ zh: '叠加', en: 'Overlay' })}
                {/* 虚线示意 = 图里那条轮廓,免得用户去猜哪条是真题 */}
                <i className="scramble-stats-overlay-swatch" aria-hidden />
                {tr({ zh: 'WCA 真题对照', en: 'WCA scrambles' })}
              </>
            )}
          />
          {/* 对数 y 轴的开关不在这行 —— 它已下放到 DiscreteHistogram 自带的图例区,
              全站每张分布图都有一个;这里只把状态接到 URL(?log)。 */}
          <InfoTooltip
            icon={HelpCircle}
            variant="modal"
            content={[
              tr({
                zh: '完整状态空间 = 把整个状态空间跑穷举 BFS 得到的理论分布,与任何打乱池无关;WCA 那档是拿真实打乱跑分析器得到的经验分布。两者叠在一起,可以直接看出 WCA 打乱离均匀随机态有多近。',
                en: 'Full state space = the theoretical distribution from a full BFS over every state, independent of any scramble pool; the WCA dataset is the empirical distribution from running the analyzer on real scrambles. Overlaying them shows how close WCA scrambles are to a uniformly random state.',
              }),
              tr({
                zh: '对数 y 轴:这批分布跨 10 个数量级(最大档 51%,最小档 4.7e-9%),线性轴下两端的极小档柱高不足一个像素。',
                en: 'Log y-axis: these distributions span 10 orders of magnitude (largest bin 51%, smallest 4.7e-9%); on a linear axis the tails are under one pixel tall.',
              }),
              tr({
                zh: '固定方式:「取最优」对该底色的所有解法(四个 F2L 槽 / 两条 EO 轴 / 八个块…)取最小值,与真题分析器同口径,所以只有它能叠加对照;「固定」是把度量钉死在其中一个具体的槽 / 轴 / 块上,是精确集独有的额外内容,与真题不是同一个问题。',
                en: 'Frame mode: “best frame” takes the minimum over every frame a colour admits (four F2L slots / two EO axes / eight blocks …), which is the analyzer’s own metric — so it is the only mode that can be overlaid. A fixed frame pins the metric to one specific frame; it is exclusive to the exhaustive dataset and is not the same question the WCA column answers.',
              }),
            ].join('\n\n')}
          />
        </div>
      )}

      <div className="scramble-stats-chart-wrapper">
        {isExact && !exactFull ? (
          // 该格没有完整分布可画。别显示空图 —— 直接说明有什么、缺什么、卡在哪。
          <div className="scramble-stats-exact-empty">
            {!exactColors ? (
              // 走到这里只剩三色底 / 五色底 —— 四色底自 dist_cross_6col --faces 起就有了
              <p>{tr({
                zh: '三色底与五色底在这批数据里没有对应口径 —— 这批穷举按可选底色数分档,只有单色、双色、四色、六色四档。',
                en: 'Three- and five-color bottoms have no counterpart in this dataset — the exhaustive computation is tiered by the number of allowed bottom colors: one, two, four and six.',
              })}</p>
            ) : exactCell?.kind === 'zero' ? (
              <>
                {/* 中间各档跑不动,但两个端点常常是知道的 —— 有 top 就并排摆出来,
                    「最深一档只剩这么几个态」本身就是这批数据里最有信息量的一条。 */}
                <div className="scramble-stats-exact-ends">
                  <p className="scramble-stats-exact-zero">
                    {tr({ zh: '0 步状态数', en: '0-move states' })}
                    <b>{groupDigits(exactCell.zero)}</b>
                  </p>
                  {exactCell.top && (
                    <p className="scramble-stats-exact-zero">
                      {tr({ zh: `${exactCell.top.depth} 步状态数`, en: `${exactCell.top.depth}-move states` })}
                      {exactCell.top.href ? (
                        <Link href={exactCell.top.href} className="scramble-stats-exact-top-link">
                          <b>{groupDigits(exactCell.top.count)}</b>
                        </Link>
                      ) : (
                        <b>{groupDigits(exactCell.top.count)}</b>
                      )}
                    </p>
                  )}
                </div>
                {exactCell.top && <p>{tr(exactCell.top.label)}</p>}
                <p>{tr(exactCell.blocked)}</p>
                {exactCell.refMean !== undefined && (
                  <p>
                    {tr({
                      zh: `上游表格给这一格的平均步数是 ${exactCell.refMean.toFixed(2)} —— 搬运值,不是本站算的。`,
                      en: `The upstream sheet puts the mean for this cell at ${exactCell.refMean.toFixed(2)} — transcribed, not computed here.`,
                    })}
                    {tr({
                      zh: '同一张表与本站精确集有八格重叠,七格逐位对上(只有固定槽 XCross 那格它少进了一位)。',
                      en: 'That sheet overlaps our exact data in eight cells and seven match to the digits given — only its fixed-slot XCross figure is a rounding short.',
                    })}
                  </p>
                )}
              </>
            ) : exactCell?.kind === 'todo' ? (
              // 还没算的格子。「多大、可不可行、卡在哪」三件事本身就是内容 —— 比一句
              // 「暂无数据」有用得多,也让「没算」与「算不动」不至于被读成同一件事。
              <>
                <p className="scramble-stats-exact-todo-head">
                  {tr({
                    ready: { zh: '还没跑 —— 算法与代码都就位,只差机时。', en: 'Not run yet — the algorithm and the code are in place; only machine time is missing.' },
                    plan: { zh: '还没写 —— 路线清楚,代码还没写。', en: 'Not written yet — the route is clear, the code is not.' },
                    oor: { zh: '够不着 —— 现有硬件跑不动这一格。', en: 'Out of reach — this cell is beyond the hardware at hand.' },
                  }[exactCell.feasible])}
                </p>
                {exactCell.states && (
                  <p className="scramble-stats-exact-zero">
                    {tr({ zh: '坐标空间', en: 'Coordinate space' })}
                    <b>{groupDigits(exactCell.states)}</b>
                  </p>
                )}
                <p>{tr(exactCell.note)}</p>
                {exactCell.unit && (
                  <p>{tr({
                    zh: `进度与跑法见 solver/EXACT_DIST_EXPANSION.md 的单元 ${exactCell.unit}。`,
                    en: `Progress and how to run it: unit ${exactCell.unit} in solver/EXACT_DIST_EXPANSION.md.`,
                  })}</p>
                )}
              </>
            ) : (
              <p>{tr({ zh: '该组合未计算', en: 'This combination has not been computed' })}</p>
            )}
          </div>
        ) : (
          <DiscreteHistogram
            series={series}
            isZh={isZh}
            yMode={yMode}
            chartMode={chartMode}
            // 精确穷举不来自任何打乱池,所以没有「示例真题」可点;但小到能列全的那几档
            // 可以把状态本身摆出来(exactCaseDepths),那些柱子照样可点。
            clickableBins={isExact ? exactCaseDepths : previewBins}
            selectedBin={selectedBin}
            onBarClick={isExact ? setSelectedBin : isFirstLayerSolved ? setSelectedBin : handleBarClick}
            hideLegendColors
            logY={logY}
            onLogYToggle={setLogY}
            meanValue={extendedStats?.mean}
            medianValue={extendedStats?.median}
            onChartModeToggle={() => setChartMode(chartMode === 'pdf' ? 'cdf' : 'pdf')}
            onYModeToggle={isExact ? undefined : () => setYMode(yMode === 'percent' ? 'count' : 'percent')}
          />
        )}
      </div>

      {/* 有真题分布但口径不同的格:说清为什么不叠,别让用户以为是数据缺失。 */}
      {isExact && exactFull?.noOverlay && (
        <p className="scramble-stats-exact-note">{tr(exactFull.noOverlay)}</p>
      )}

      {/* 这一格不是全穷举(目前只有整解):前提写在图正下方,别让人把估计值当穷举值读。 */}
      {isExact && exactFull?.caveat && (
        <p className="scramble-stats-exact-note">{tr(exactFull.caveat)}</p>
      )}

      {/* 完整精确值:图上柱顶是紧凑写法,逐位数字在这张表里看。 */}
      {isExact && exactFull && <ExactDistTable cell={exactFull} overlay={overlayCounts} />}

      {/* A1/B4:整解的理论 × 经验并排。数字列走 cube20.org 原值(带 ≈ / ≥),占比列走归一化值。 */}
      {godOverlayOn && extendedStats && (
        <p className="scramble-stats-exact-note">
          {tr({
            zh: `理论均值 ${GOD_MEAN_HTM.toFixed(2)} HTM(d ≥ 16 那几档继承 cube20.org 的估计精度),`
              + `这批真题的样本均值 ${extendedStats.mean.toFixed(2)}。`,
            en: `Theoretical mean ${GOD_MEAN_HTM.toFixed(2)} HTM (the d ≥ 16 bins inherit cube20.org's precision); `
              + `the sample mean over these scrambles is ${extendedStats.mean.toFixed(2)}.`,
          })}
        </p>
      )}
      {godOverlayOn && (
        <ExactDistTable
          cell={GOD_CELL}
          overlay={activeCounts}
          countText={(d) => `${GOD_KIND_MARK[GOD_DIST_333[d].kind]}${groupDigits(GOD_DIST_333[d].count)}`}
          noteFor={(pct, at) => tr({
            zh: `最大逐档偏差 ${pct.toFixed(3)} 个百分点(深度 ${at})。d ≤ 15 是逐位精确的穷举结果,`
              + `真题与它的差就是采样误差;d = 16..19 cube20.org 只给两位有效数字,那几档的差里`
              + `还混着它自己的取整,别全算到打乱池头上。`,
            en: `Largest per-bin gap is ${pct.toFixed(3)} percentage points (depth ${at}). Through d = 15 the `
              + 'theory is an exact enumeration, so the gap there is sampling error; for d = 16..19 cube20.org '
              + 'publishes only two significant digits, so part of that gap is its own rounding, not the scramble pool.',
          })}
        />
      )}

      {/* 能列全的那几档:说一句哪几档能点,免得别的柱子点不动像是坏了。 */}
      {isExact && exactCaseDepths.length > 0 && selectedBin === null && (
        <p className="scramble-stats-exact-note">
          {tr({
            zh: `${exactCaseDepths.join(' / ')} 步这几档小到能把状态列全,点柱子看;其余各档太大,只有计数。`,
            en: `The ${exactCaseDepths.join(' / ')}-move bins are small enough to list state by state — click one. The rest are too big, so they are counts only.`,
          })}
        </p>
      )}

      {/* 精确计数不等于保存了每个完整状态。没有逐态语料的组合必须直接说明限制，
          不能让不可点的柱子像交互故障，也不能把大规模反推搜索推到客户端。 */}
      {isExact && exactFull && exactCaseDepths.length === 0 && (
        <p className="scramble-stats-exact-note">
          {tr({
            zh: '此组合目前只有精确计数，没有可回放状态语料，因此柱子不可点。生成示例需要额外的大规模状态补全或整层枚举；该计算没有放到客户端现场运行。',
            en: 'This combination currently has exact counts but no replayable state corpus, so its bars are not clickable. Producing examples requires additional large-scale state completion or full-layer enumeration; that computation is not run in the client.',
          })}
        </p>
      )}

      {isExact && selectedBin !== null && exactFull && (
        <ExactCaseList
          stage={stage}
          slot={slot}
          subsetKey={subsetKey}
          depth={selectedBin}
          goldenCount={Number(exactFull.counts[selectedBin])}
          lang={lang}
        />
      )}

      {isExact && (
        <ExactCoverageMatrix
          stage={stage}
          slot={slot}
          colors={exactColors}
          hrefOf={exactHref}
        />
      )}

      {!isExact && <ExamplesPanel
        isZh={isZh}
        lang={(i18n.language.startsWith('zh') ? 'zh' : 'en')}
        scrambleSet={scrambleSet}
        variant={sourceVariant}
        stage={sourceStage}
        subsetKey={effectiveSubset}
        downloadBins={downloadBins}
        selectedBin={selectedBin}
        loading={isFirstLayerSolved ? false : examplesLoading}
        errorText={isFirstLayerSolved ? null : examplesError}
        samples={currentSamples}
        comps={exSet?.comps}
        idMeta={exSet?.idMeta}
        is333={is333}
        exView={exView}
        onExView={setExView}
        wcaEvent={event}
        merged={merged}
        dataset={dataset}
        filterCountry={filterCountry}
        onFilterCountry={setFilterCountry}
      />}

      </>
      )}

      <div className="scramble-stats-meta">
        <span>
          {tr({ zh: '本变体样本', en: 'Variant samples'
        })}: {(vData?.sample_count ?? 0).toLocaleString()}
        </span>
        {isFirstLayerSolved ? (
          <span>{tr({ zh: '离线穷举,上帝之数 13 HTM', en: 'Offline exhaustive enumeration, God\'s number 13 HTM' })}</span>
        ) : (
          <span>
            {tr({ zh: '生成时间', en: 'Generated'
          })}: {new Date(data.meta.generated_at).toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        d="M8 1.5v7.5M4.5 6.5L8 10l3.5-3.5M2.5 12.5h11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExamplesPanel({
  isZh,
  lang,
  scrambleSet,
  variant,
  stage,
  subsetKey,
  downloadBins,
  selectedBin,
  loading,
  errorText,
  samples,
  comps,
  idMeta,
  is333,
  exView,
  onExView,
  wcaEvent,
  merged,
  dataset,
  filterCountry,
  onFilterCountry,
}: {
  isZh: boolean;
  lang: 'zh' | 'en';
  scrambleSet: string;
  variant: string;
  stage: string;
  subsetKey: string;
  downloadBins: number[];
  selectedBin: number | null;
  loading: boolean;
  errorText: string | null;
  samples: ExampleSample[] | null;
  comps?: Record<string, [string, string]>;
  idMeta?: Record<string, ExampleCompMeta>;
  is333: boolean;
  exView: 'orig' | 'opt';
  onExView: (v: 'orig' | 'opt') => void;
  wcaEvent: string;
  merged: boolean;
  dataset: string;
  filterCountry: string | null;            // 选中的 country_id(null=不筛)
  onFilterCountry: (countryId: string | null) => void;
}) {
  // 「查看全部」展开态提到面板这一层:筛选栏(搜索 + 日期)常驻,展开后用全量列表**替换**
  // 示例预览(不再两个列表叠着),全量条数经 onTotal 收上来折进面板标题。
  const [showAll, setShowAll] = useState(false);
  const [fullTotal, setFullTotal] = useState<number | null>(null);
  // 收起时清掉国家筛选(与国家条选中态、chip 同步);展开由点柱/点某国触发。
  const onExpanded = (v: boolean) => { setShowAll(v); if (!v) { setFullTotal(null); onFilterCountry(null); } };
  const canFullList = dataset === 'wca' && !is333 && selectedBin !== null;
  // 点某国 → 预览太薄(每 bin 5 条),自动展开服务端全量列表按该国筛。
  useEffect(() => {
    if (filterCountry && canFullList && !showAll) setShowAll(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCountry]);
  // 各国计数:服务端 facet(与「查看全部」列表同源、永远对得上);仅 std/步骤(canFullList)有全量库。
  const [facetCountries, setFacetCountries] = useState<ByDifficultyCountry[] | null>(null);
  useEffect(() => {
    if (!canFullList || selectedBin === null) { setFacetCountries(null); return; }
    let alive = true;
    void fetchByDifficultyCountries({
      variant, stage, colors: subsetKey, bin: selectedBin, event: merged ? undefined : wcaEvent,
    }).then((cs) => { if (alive) setFacetCountries(cs); });
    return () => { alive = false; };
  }, [canFullList, selectedBin, variant, stage, subsetKey, merged, wcaEvent]);
  // 下拉选项(country_id→计数,按次数降序;label 后带计数 hint)。
  // std/步骤:用 facet(与列表同源);整解(333)只有预览、无全量库 → 从当前样例算,计数=可见条数。
  const countryItems: ListSelectItem[] = (() => {
    const m: Record<string, number> = {};
    if (canFullList && facetCountries && facetCountries.length) {
      for (const { id, n } of facetCountries) m[id] = n;
    } else {
      for (const s of (samples ?? [])) {
        const cid = compCountryId(idMeta?.[s[0]]?.[0] ?? '');
        if (cid) m[cid] = (m[cid] ?? 0) + 1;
      }
    }
    return Object.entries(m)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id, cnt]) => {
        const iso2 = countryToIso2(id);
        const en = iso2 ? countryName(iso2, false) : id;
        const zh = iso2 ? countryName(iso2, true) : id;
        return { value: id, label: isZh ? zh : en, hint: String(cnt), country: iso2 || undefined, searchTerms: `${en} ${zh} ${id}` };
      });
  })();
  const selectedDownloadable = selectedBin !== null && downloadBins.includes(selectedBin);
  // 整解 + 该 bin 示例确有最优打乱数据时才露切换(线上旧 JSON 无第 4 元 → 自动隐藏)。
  const hasOpt = is333 && !!samples?.some((s) => !!s[3]);
  // 示例按比赛时间倒序(最新在前):有 comp 日期串(ISO 前缀)按它,无则退回打乱 id
  //(WCA scramble id ≈ 入库时间序),都取倒序。
  const dateOf = (id: string) => comps?.[idMeta?.[id]?.[0] ?? '']?.[1] ?? '';
  const sortedSamples = samples ? [...samples].sort((a, b) => {
    const d = dateOf(b[0]).localeCompare(dateOf(a[0]));
    return d !== 0 ? d : (Number(b[0]) - Number(a[0]));
  }) : samples;
  // 收起态预览按国筛(客户端;仅 5 条/bin,薄 → 选国会自动展开走服务端全量)。
  const previewSamples = (sortedSamples && filterCountry)
    ? sortedSamples.filter(([id]) => compCountryId(idMeta?.[id]?.[0] ?? '') === filterCountry)
    : sortedSamples;
  return (
    <div className="scramble-stats-panel scramble-stats-examples-panel">
      <div className="scramble-stats-examples-header">
        <div className="scramble-stats-panel-title">
          {selectedBin !== null
            ? (isZh ? `${selectedBin} 步示例` : `${selectedBin}-move examples`)
            : tr({ zh: '示例', en: 'Examples' })}
          {showAll && fullTotal !== null && (
            <span className="scramble-stats-examples-allcount">
              {tr({ zh: '共 {n} 条', en: '{n} total' }).replace('{n}', fullTotal.toLocaleString())}
            </span>
          )}
        </div>
        {countryItems.length > 1 && (
          <ListSelect
            className="pdv-country-select"
            pinCountries
            items={countryItems}
            value={filterCountry ?? ''}
            onChange={(v) => onFilterCountry(v || null)}
            allLabel={tr({ zh: '全部国家', en: 'All countries' })}
            searchable={countryItems.length > 8}
          />
        )}
        {hasOpt && (
          <select
            value={String(exView === 'opt')}
            onChange={event => { const v = event.currentTarget.value === 'true'; onExView(v ? 'opt' : 'orig'); }}
            aria-label={tr({ zh: '原始打乱或最优等价打乱', en: 'Original scramble or optimal equivalent'
            })}
            className="native-select"
          >
            <option value="true">{tr({ zh: '最优', en: 'Optimal'
            })}</option>
            <option value="false">{tr({ zh: '原始', en: 'Original' })}</option>
          </select>
        )}
        {canFullList && (
          <FullScrambleFilterBar
            expanded={showAll}
            onExpandedChange={onExpanded}
          />
        )}
        {selectedDownloadable && (
          <a
            className="btn-secondary solve-action"
            href={`/stats/scramble/downloads/${scrambleSet}/${variant}/${stage}/${subsetKey}_${selectedBin}.txt`}
            download={`${scrambleSet}_${variant}_${stage}_${subsetKey}_${selectedBin}.txt`}
            title={tr({ zh: `下载 ${selectedBin} 步完整 txt`, en: `Download full txt for ${selectedBin} moves` })}
            aria-label={tr({ zh: `下载 ${selectedBin} 步完整 txt`, en: `Download full txt for ${selectedBin} moves` })}
          >
            <DownloadIcon />
          </a>
        )}
      </div>
      {/* 查看全部:筛选栏(搜索 + 日期)在标题行内跟国家/下载并排;展开后用全量列表替换下方的示例预览
          (仅 WCA 数据集、非整解、已选 bin)。合并池 → 不传 event;分开 → 传当前项目。 */}
      {canFullList && (
        <FullScrambleList
          apiEvent={merged ? undefined : wcaEvent}
          variant={variant}
          stage={stage}
          colors={subsetKey}
          bin={selectedBin}
          country={filterCountry ?? undefined}
          lang={lang}
          isZh={isZh}
          exView={exView}
          expanded={showAll}
          onExpandedChange={onExpanded}
          onTotal={setFullTotal}
        />
      )}
      {!showAll && selectedBin !== null && loading && (
        <div className="scramble-stats-examples-hint"><LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…'
        })}</LoadingIndicator></div>
      )}
      {!showAll && selectedBin !== null && errorText && (
        <div className="scramble-stats-examples-hint">{tr({ zh: '加载失败', en: 'Load failed'
        })}: {errorText}</div>
      )}
      {!showAll && selectedBin !== null && !loading && !errorText && previewSamples && previewSamples.length > 0 && (
        <ul className="scramble-stats-examples-list">
          {previewSamples.map(([id, scr, color, opt], i) => {
            const m = idMeta?.[id];
            const comp = m ? comps?.[m[0]] : undefined;
            // 最优视图:用最短等价打乱(同状态),无数据则回退原始。预览与跳转都跟当前视图。
            const disp = (exView === 'opt' && opt ? opt : scr).trim();
            const displayText = disp || tr({ zh: '已还原', en: 'Solved' });
            return (
              <li key={i}>
                {color && (
                  <span
                    className="scramble-stats-examples-chip"
                    style={{ background: COLOR_HEX[color as ColorLetter] ?? '#888' }}
                    title={tr({ zh: '朝下的底色', en: 'Bottom color' })}
                  />
                )}
                <Link
                  className="scramble-stats-examples-cube"
                  href={`/${lang}/scramble/analyzer?${new URLSearchParams({ scramble: disp.replace(/ /g, '_') })}`}
                  prefetch={false}
                  aria-label={tr({ zh: '打乱图', en: 'Scramble image'
                })}
                >
                  <ScramblePreview2D event="333" scramble={disp} size={26} />
                </Link>
                <div className="scramble-stats-examples-body">
                  <Link
                    className="scramble-stats-examples-scramble"
                    href={`/${lang}/scramble/analyzer?${new URLSearchParams({ scramble: disp.replace(/ /g, '_') })}`}
                    prefetch={false}
                  >
                    {displayText}
                  </Link>
                  {comp && m && (() => {
                    const iso2 = compFlagIso2(m[0]);
                    return (
                      <Link
                        className="scramble-stats-examples-comp"
                        href={`/${lang}/scramble/gen?comp=${encodeURIComponent(m[0])}`}
                        prefetch={false}
                        title={comp[0]}
                      >
                        {iso2 && <Flag iso2={iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}
                        <span className="scramble-stats-examples-comp-name">{localizeCompName(m[0], comp[0], isZh)}</span>
                        <span className="scramble-stats-examples-comp-meta">
                          <EventIcon event={m[1]} className="scramble-stats-examples-evt" title={eventLabel(m[1])} />
                          <span>{compSourceLine(m[3], m[4], m[2], isZh, !!m[5])}</span>
                        </span>
                      </Link>
                    );
                  })()}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!showAll && selectedBin === null && (
        <div className="scramble-stats-examples-hint">
          {tr({ zh: '点柱子查看该步数的打乱', en: 'Click a bar to see scrambles at that distance' })}
        </div>
      )}
      {!showAll && selectedBin !== null && !loading && !errorText && samples && previewSamples && previewSamples.length === 0 && (
        <div className="scramble-stats-examples-hint">
          {filterCountry
            ? tr({ zh: '该国此步数预览无示例,点「查看全部」看全量', en: 'No preview examples from this country; click “View all” for the full list' })
            : tr({ zh: '此 bin 无示例', en: 'No examples for this bin' })}
        </div>
      )}
    </div>
  );
}
