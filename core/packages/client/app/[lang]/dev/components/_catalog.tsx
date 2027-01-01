'use client';

/* ──────────────────────────────────────────────────────────────────────────
 * cuberoot.me 自有组件库目录 —— /dev/components 的唯一数据源。
 *
 *  ★ 新建一个可复用组件后,在这里登记一条 ENTRY(顺手写个实时 Demo)。★
 *    这样下一个人 / 下一个 AI 打开 /dev/components 就能查到它,不必翻 components/。
 *
 *  登记规范:name + import(可照抄的整行)+ category + zh/en 一句话描述,
 *  可选 usage 代码、可选 Demo(只给自包含、能在中性背景上独立渲染的组件写)、
 *  可选 note(关联 skill / 约束)。复杂、需要后端数据或上下文的组件放 'more' 组,
 *  只登记路径 + 描述,不写 Demo。
 * ────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { tr } from '@/i18n/tr';
import OverlayScrollbar from '@/components/OverlayScrollbar';
import ChatBubbleDemo from './_chat-bubble-demo';
import BoolToggle from '@/components/BoolToggle';
import TrainingNavButton from '@/components/TrainingNavButton';
import TrainingSettings from '@/components/TrainingSettings';
import AlgViewModeToggle, { type AlgViewMode } from '@/components/AlgViewModeToggle';
import { SortArrow } from '@/components/SortArrow';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { ClearButton } from '@/components/ClearButton';
import { SearchInput } from '@/components/SearchInput';
import { ListSelect } from '@/components/ListSelect';
import { CompactSelect } from '@/components/CompactSelect';
import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';
import { VariantSelect } from '@/components/VariantSelect';
import { RangeSlider } from '@/components/RangeSlider/RangeSlider';
import ProgressSlider from '@/components/ProgressSlider';
import { ParamSliders, type ParamSliderSpec } from '@/components/ParamSliders';
import { NavigationLoadOverlay, LoadingBrandMark } from '@/components/StartupStatus';
import { Spinner } from '@/components/Spinner/Spinner';
import ResetDefaultsButton from '@/components/ResetDefaultsButton';
import PlaybackBar from '@cuberoot/timer-ui/PlaybackBar';
import StackedBar, { type StackedSeg } from '@/components/StackedBar/StackedBar';
import CountryShareBar from '@/components/CountryShareBar/CountryShareBar';
import { VARIANT_ORDER } from '@/lib/scramble-variants';
import NumberCommitInput from '@/components/NumberCommitInput';
import NxNOrderInput from '@/components/NxNOrderInput';
import AlgNotationStyleSelect from '@/components/AlgNotationStyleSelect';
import type { AlgNotationStyle } from '@/lib/alg-notation-display';
import Sq1NotationSelect from '@/components/Sq1NotationSelect';
import type { Sq1NotationMode } from '@/lib/sq1-pbl-notation';
import CubeOrientationSelect from '@/components/CubeOrientationSelect';
import TimerFontPicker from '@/components/TimerFontPicker';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { ReconCompletionBadge } from '@/components/recon/ReconCompletionBadge';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import MembershipBadge from '@/components/MembershipBadge';
import { Flag } from '@/components/Flag';
import { ContinentIcon } from '@/components/ContinentIcon';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import WcaEventSelector from '@/components/WcaEventSelector';
import WcaEventMultiSelector from '@/components/WcaEventMultiSelector';
import HeaderToggles from '@/components/HeaderToggles';
import CubeShorthand from '@/components/CubeShorthand';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import InteractiveClock, { type ClockBoardMode } from '@/components/InteractiveClock';
import { clockStateFromAlg } from '@cuberoot/puzzle-solvers/clock';
import { VisualCube } from '@/components/VisualCube';
import { AttemptsList } from '@/components/persons/sections/results/AttemptsList';
import { AttemptsGrid } from '@/components/wca-results/AttemptsGrid';
import '@/components/wca-results/attempts-grid.css';
import Link from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { TeX } from '@/components/math/Tex';
import { UnofficialMark } from '@/components/UnofficialMark';
import { UserIdLabel } from '@/components/UserIdLabel';
import CubeRootLogo from '@/components/CubeRootLogo';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import Paginator from '@/components/wca-stats/Paginator';
import { EventSelect } from '@/components/EventSelect/EventSelect';
import { RecordSelect } from '@/components/RecordSelect/RecordSelect';
import { CountryInput } from '@/components/CountryInput/CountryInput';
import { RegionPicker } from '@/components/RegionPicker/RegionPicker';
import { WheelPicker } from '@/components/WheelPicker/WheelPicker';
import MonthGrid from '@/components/MonthGrid';
import { SubsetColorPicker, useSubsetSelection } from '@/components/SubsetColorPicker/SubsetColorPicker';
import { useCallback } from 'react';

export type GalleryCategory = 'toggle' | 'button' | 'input' | 'badge' | 'display' | 'nav' | 'more';

export interface ComponentEntry {
  name: string;
  /** 展示用代码:demoed 组件给整行 import;'more' 组给 components/ 下路径 */
  import: string;
  category: GalleryCategory;
  zh: string;
  en: string;
  usage?: string;
  Demo?: () => ReactNode;
  note?: { zh: string; en: string };
}

export const CATEGORIES: { id: GalleryCategory; zh: string; en: string }[] = [
  { id: 'toggle', zh: '开关与切换', en: 'Toggles & switches' },
  { id: 'button', zh: '按钮', en: 'Buttons' },
  { id: 'input', zh: '输入与选择', en: 'Inputs & selects' },
  { id: 'badge', zh: '徽章与图标', en: 'Badges & icons' },
  { id: 'display', zh: '展示与可视化', en: 'Display & visualization' },
  { id: 'nav', zh: '导航与链接', en: 'Navigation & links' },
  { id: 'more', zh: '业务组件', en: 'Business components' },
];

function useIsZh() {
  const { i18n } = useTranslation();
  return i18n.language.startsWith('zh');
}

/* ── demos (self-contained, render on a neutral stage) ──────────────────── */

function NativeSelectDemo() {
  const [value, setValue] = useState('single');
  return (
    <select className="native-select" value={value} onChange={event => setValue(event.currentTarget.value)}
      aria-label={tr({ zh: '成绩类型', en: 'Result type' })}>
      <option value="single">{tr({ zh: '单次', en: 'Single' })}</option>
      <option value="average">{tr({ zh: '平均', en: 'Average' })}</option>
    </select>
  );
}

function TimerFontPickerDemo() {
  const [font, setFont] = useState<'lcd' | 'mono' | 'liberation' | 'sans'>('lcd');
  return (
    <div className="cg-row">
      <TimerFontPicker value={font} onChange={setFont} />
    </div>
  );
}

function BoolToggleDemo() {
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  return (
    <div className="cg-row">
      <BoolToggle value={on} onChange={setOn} label={tr({ zh: '废止项', en: 'Cancelled' })} />
      <BoolToggle value={off} onChange={setOff} label={tr({ zh: '未登领奖台', en: 'No podium' })} />
    </div>
  );
}

function TrainingSettingsDemo() {
  const [autoAdvance, setAutoAdvance] = useState(false);
  return <TrainingSettings value={autoAdvance} onChange={setAutoAdvance} />;
}

function TrainingNavButtonDemo() {
  return (
    <div className="cg-row">
      <TrainingNavButton direction="previous">{tr({ zh: '上一题', en: 'Previous question' })}</TrainingNavButton>
      <TrainingNavButton direction="next">{tr({ zh: '下一题', en: 'Next question' })}</TrainingNavButton>
    </div>
  );
}

function AlgViewModeToggleDemo() {
  // 演示用本地 state:真页面走 useAlgViewMode()(会落 localStorage),这里不该改用户的全站偏好。
  const [v, setV] = useState<AlgViewMode>('cards');
  return (
    <div className="cg-row">
      <AlgViewModeToggle value={v} onChange={setV} />
    </div>
  );
}

function SortArrowDemo() {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'rank', dir: 'asc' });
  const toggle = (key: string) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  const cols: [string, string][] = [['rank', tr({ zh: '名次', en: 'Rank' })], ['single', tr({ zh: '单次', en: 'Single' })]];
  return (
    <div className="cg-row">
      {cols.map(([k, label]) => (
        <button key={k} type="button" onClick={() => toggle(k)}
          style={{ font: 'inherit', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'inline-flex', alignItems: 'center' }}>
          {label}<SortArrow active={sort.key === k} dir={sort.dir} />
        </button>
      ))}
    </div>
  );
}

function ClearButtonDemo() {
  const isZh = useIsZh();
  const [hits, setHits] = useState(0);
  return (
    <div className="cg-row">
      <ClearButton onClick={() => setHits((h) => h + 1)} variant="standalone" isZh={isZh} />
      <span className="cg-hint">{isZh ? `点了 ${hits} 次` : `clicked ${hits}×`}</span>
    </div>
  );
}

const PARAM_SLIDER_DEMO_SPECS: ParamSliderSpec<'push' | 'double'>[] = [
  { key: 'push', zh: '推转系数', en: 'Push turn ×', min: 1, max: 3, step: 0.05 },
  { key: 'double', zh: '180° 转系数', en: 'Half turn ×', min: 1, max: 2, step: 0.05 },
];

function ParamSlidersDemo() {
  const [vals, setVals] = useState<Record<'push' | 'double', number>>({ push: 1.3, double: 1.65 });
  return (
    <ParamSliders
      specs={PARAM_SLIDER_DEMO_SPECS}
      values={vals}
      defaults={{ push: 1.3, double: 1.65 }}
      onChange={setVals}
    />
  );
}

function NavigationLoadingDemo() {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setPending(false), 2500);
    return () => window.clearTimeout(timer);
  }, [pending]);
  return <div style={{ display: 'grid', justifyItems: 'center', gap: 20 }}>
    <LoadingBrandMark />
    <button className="app-startup-button" onClick={() => setPending(true)} disabled={pending}>
      {tr({ zh: '预览页面过渡', en: 'Preview page transition' })}
    </button>
    <NavigationLoadOverlay pending={pending} />
  </div>;
}

function SpinnerDemo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
      <Spinner size={14} />
      <Spinner size={22} />
      <span style={{ color: 'var(--accent)', display: 'inline-flex' }}><Spinner size={30} /></span>
    </div>
  );
}

function ResetDefaultsButtonDemo() {
  return <ResetDefaultsButton onReset={() => {}} title="全部设置与视角恢复默认" />;
}

/** 0..11 连着能选,12 是个孤岛,13/14 够不着 —— 演示 allowed 的空档与截断两种形态。 */
const ALLOWED_DEMO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function RangeSliderDemo() {
  const [v, setV] = useState<[number, number]>([4, 6]);
  const span = v[0] === v[1] ? `${v[0]}` : `${v[0]}–${v[1]}`;
  return (
    <div style={{ width: 240, maxWidth: '100%' }}>
      <div className="cg-hint" style={{ marginBottom: 4 }}>{span} {tr({ zh: '步', en: 'moves' })}</div>
      <RangeSlider
        min={0}
        max={14}
        allowed={ALLOWED_DEMO}
        value={v}
        onChange={setV}
        marks={[0, 3, 7, 11, 12, 14]}
        ariaLabel={tr({ zh: '步数范围', en: 'Step range' })}
      />
    </div>
  );
}

function ProgressSliderDemo() {
  const [value, setValue] = useState(24.5);
  const [adjusting, setAdjusting] = useState(false);
  const format = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  return <div style={{ width: 340, maxWidth: '100%', display: 'grid', gap: 12 }}>
    <output className="cg-hint">{format(value)} / {format(90)}&ensp;{tr(adjusting
      ? { zh: '调整中', en: 'Adjusting' } : { zh: '时间进度', en: 'Timeline' })}</output>
    <ProgressSlider value={value} max={90} step={0.1} keyboardStep={5} segmentEnds={[30, 60]}
      onChange={setValue} onInteractionStart={() => setAdjusting(true)} onInteractionEnd={() => setAdjusting(false)}
      ariaLabel={tr({ zh: '时间进度', en: 'Timeline' })} formatValue={format} />
    <ProgressSlider value={45} max={100} disabled onChange={() => {}}
      ariaLabel={tr({ zh: '禁用的进度条', en: 'Disabled progress slider' })} />
  </div>;
}

function PlaybackBarDemo() {
  const [step, setStep] = useState(17);
  const [playing, setPlaying] = useState(false);
  const total = 49;
  return (
    <div style={{ width: 340, maxWidth: '100%' }}>
      <PlaybackBar
        step={step}
        total={total}
        playing={playing}
        onScrub={setStep}
        onSkipStart={() => setStep(0)}
        onStepBack={() => setStep((s) => Math.max(0, s - 1))}
        onTogglePlay={() => setPlaying((p) => !p)}
        onStepForward={() => setStep((s) => Math.min(total, s + 1))}
        onSkipEnd={() => setStep(total)}
      />
    </div>
  );
}

function NumberCommitDemo() {
  const [n, setN] = useState(5);
  return <NumberCommitInput value={n} min={1} max={20} onCommit={setN} className="cg-input cg-num" aria-label="count" />;
}

function NxNOrderDemo() {
  const [order, setOrder] = useState(3);
  return <NxNOrderInput value={order} onCommit={setOrder} aria-label="cube order" />;
}

function AlgNotationStyleDemo() {
  const [style, setStyle] = useState<AlgNotationStyle>('standard');
  return <AlgNotationStyleSelect value={style} onChange={setStyle} />;
}

function Sq1NotationSelectDemo() {
  const [mode, setMode] = useState<Sq1NotationMode>('compact');
  return <Sq1NotationSelect value={mode} onChange={setMode} />;
}

function StackedBarDemo() {
  const data: [string, number, string][] = [
    ['A', 42, 'var(--accent)'],
    ['B', 28, 'color-mix(in srgb, var(--accent) 50%, var(--signal-success))'],
    ['C', 18, 'var(--signal-success)'],
    ['D', 12, 'color-mix(in srgb, var(--muted-foreground) 38%, transparent)'],
  ];
  const segs: StackedSeg[] = data.map(([k, w, color]) => ({
    key: k, weight: w, color, label: `${k} ${w}%`, title: `${k} ${w}%`,
  }));
  return (
    <div style={{ width: 320, maxWidth: '100%' }}>
      <StackedBar segments={segs} minLabelFrac={0.08} ariaLabel="demo distribution" />
    </div>
  );
}

function CountryShareBarDemo() {
  const [sel, setSel] = useState<string | null>(null);
  const counts: Record<string, number> = { USA: 128, China: 74, Australia: 41, Japan: 33, Germany: 22, France: 15 };
  return (
    <div style={{ width: 340, maxWidth: '100%' }}>
      <CountryShareBar counts={counts} total={360} selected={sel} onSelect={setSel} isZh={false} />
    </div>
  );
}

function SearchInputDemo() {
  const [q, setQ] = useState('');
  return (
    <div className="cg-row">
      <SearchInput
        value={q}
        onChange={setQ}
        placeholder={tr({ zh: '试试中文输入法', en: 'Try an IME' })}
        withSearchIcon
      />
      <span style={{ fontFamily: 'var(--cg-mono)', color: 'var(--muted-foreground)' }}>{q || '—'}</span>
    </div>
  );
}

function ListSelectDemo() {
  const isZh = useIsZh();
  const [v, setV] = useState('');
  const items = [
    { value: '333', label: '3x3x3' },
    { value: 'us', label: tr({ zh: '美国', en: 'United States'
    }), country: 'us' },
    { value: 'jp', label: tr({ zh: '日本', en: 'Japan' }), country: 'jp' },
    { value: 'tw', label: tr({ zh: '中华台北', en: 'Chinese Taipei'
    }), country: 'tw' },
  ];
  return <ListSelect items={items} value={v} onChange={setV} allLabel={isZh ? '全部' : 'All'} searchable />;
}

function CompactSelectDemo() {
  const [value, setValue] = useState('ao5');
  const items = ['mo3', 'ao5', 'ao12', 'ao100'].map(item => ({ value: item, label: item }));
  return (
    <CompactSelect
      label={value}
      items={items}
      value={value}
      onChange={setValue}
      ariaLabel={tr({ zh: '统计指标', en: 'Statistic metric' })}
    />
  );
}

function VariantSelectDemo() {
  const isZh = useIsZh();
  const [v, setV] = useState('std');
  return <VariantSelect value={v} options={VARIANT_ORDER} onChange={setV} isZh={isZh} />;
}

function CubeOrientationSelectDemo() {
  const [rot, setRot] = useState('');
  return <div className="cg-row"><CubeOrientationSelect value={rot} onChange={setRot} /></div>;
}

function EventSelectorDemo() {
  const isZh = useIsZh();
  const [ev, setEv] = useState('333');
  const avail = new Set(['333', '222', '444', '555', '333oh', 'pyram', 'skewb', 'sq1', 'clock', 'minx', '333bf']);
  return <WcaEventSelector availableEvents={avail} onlyAvailable isZh={isZh} selectedEvent={ev} onSelect={setEv} />;
}

function EventMultiSelectorDemo() {
  const isZh = useIsZh();
  const available = new Set(['333', '222', '444', '555', '666', '777', '333bf', '333fm', '333oh', 'minx', 'pyram', 'clock', 'skewb', 'sq1', '444bf', '555bf', '333mbf', '333ft']);
  const [events, setEvents] = useState(new Set(['333', '222', '444']));
  return <WcaEventMultiSelector availableEvents={available} selectedEvents={events} onChange={setEvents} isZh={isZh} />;
}

function CubeColorChipDemo() {
  return (
    <div className="cg-row">
      <CubeColorChip colors="GR" />
      <CubeColorChip colors="OB" />
      <CubeColorChip colors="W" />
    </div>
  );
}

function RecordBadgeDemo() {
  return (
    <div className="cg-row">
      <RecordBadge record="WR" />
      <RecordBadge record="NR" />
      <RecordBadge record="AsR" />
      <RecordBadge record="PR2" />
    </div>
  );
}

function ReconCompletionBadgeDemo() {
  return <ReconCompletionBadge status="unsolved" />;
}

function MembershipBadgeDemo() {
  return (
    <div className="cg-row">
      <MembershipBadge />
      <MembershipBadge lifetime />
    </div>
  );
}

function FlagDemo() {
  return (
    <div className="cg-row cg-flag-row">
      <Flag iso2="us" className="cg-flag" />
      <Flag iso2="jp" className="cg-flag" />
      <Flag iso2="cn" className="cg-flag" />
      <Flag iso2="de" className="cg-flag" />
      <Flag iso2="tw" className="cg-flag" />
    </div>
  );
}

function ContinentIconDemo() {
  return (
    <div className="cg-row cg-icon-row">
      <ContinentIcon slug="asia" />
      <ContinentIcon slug="europe" />
      <ContinentIcon slug="northAmerica" />
      <ContinentIcon slug="oceania" />
    </div>
  );
}

function EventIconDemo() {
  return (
    <div className="cg-row cg-icon-row">
      <EventIcon event="333" />
      <EventIcon event="444" />
      <EventIcon event="pyram" />
      <EventIcon event="skewb" />
      <EventIcon event="minx" />
      <EventIcon event="clock" />
    </div>
  );
}

function HeaderTogglesDemo() {
  // right-aligned in the stage so the right-anchored lang dropdown has room
  return (
    <div className="cg-demo-end">
      <HeaderToggles />
    </div>
  );
}

function AppLinkDemo() {
  return (
    <div className="cg-row">
      <Link href="/wca" className="cg-link">/wca</Link>
      <Link href="/scramble/stats" className="cg-link">/scramble/stats</Link>
    </div>
  );
}

function BackHomeDemo() {
  return <div className="catalog-demo-header"><BackHome /></div>;
}

/* ── catalog ────────────────────────────────────────────────────────────── */

function CubeShorthandDemo() {
  return <CubeShorthand alg="R U R' U' F R2 x" size={40} showLabels />;
}

function ScramblePreview2DDemo() {
  return (
    <div className="cg-row">
      <ScramblePreview2D event="333" scramble="R U R' U' R' F R2 U' R' U' R U R' F'" size={84} />
      <ScramblePreview2D event="pyram" scramble="U L R' B U' L R U' L' R B'" size={84} />
      <ScramblePreview2D event="skewb" scramble="R U L B R L U R B" size={84} />
    </div>
  );
}

function InteractiveClockDemo() {
  const [state, setState] = useState(() => clockStateFromAlg('UR3+ DL2- U5+ y2 ALL4+'));
  const [mode, setMode] = useState<ClockBoardMode>('edit');
  return <InteractiveClock state={state} onChange={setState} mode={mode} onModeChange={setMode} maxWidth={360} />;
}

// VisualCube fetches its SVG from the backend via apiUrl(), which resolves to a
// relative path on SSR but an absolute prod URL on the client → hydration mismatch.
// Gate the demo to client-only so server and client both render an empty placeholder first.
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

function VisualCubeDemo() {
  const mounted = useMounted();
  if (!mounted) return <div className="cg-row" style={{ minHeight: 84 }} aria-hidden />;
  return (
    <div className="cg-row">
      <VisualCube view="iso" setup="R U R' U R U2 R'" size={84} alt="OLL state" />
      <VisualCube view="pll" algorithm="R U R' U' R' F R2 U' R' U' R U R' F'" size={84} alt="T perm" />
    </div>
  );
}

function AttemptsListDemo() {
  const isZh = useIsZh();
  // 三行不同量级(全 sub-min / 含 1 分多 / 全 1-2 分),展示跨行同列右对齐 + ao5 去括号占位。
  const rows: { attempts: number[]; best: number }[] = [
    { attempts: [5023, 4712, 6636, 5341, 4878], best: 4712 },
    { attempts: [5412, 5382, 9740, 5067, 4423], best: 4423 },
    { attempts: [15389, 11874, 8152, 11587, 8876], best: 8152 },
  ];
  return (
    <div className="cg-attempts-demo">
      {rows.map((r, i) => (
        <AttemptsList
          key={i}
          attempts={r.attempts}
          best={r.best}
          eventId="333"
          compId="DemoOpen2024"
          roundTypeId="f"
          reconLookup={null}
          isZh={isZh}
          personId="2017DEMO01"
          personName="Demo Cuber"
          compName="Demo Open 2024"
        />
      ))}
    </div>
  );
}

function AttemptsGridDemo() {
  // 同 AttemptsList,但只读静态版:跨行同列右对齐 + ao5 去尾括号占位,无点击 / 编辑。
  const rows: { attempts: number[]; eventId: string }[] = [
    { attempts: [5023, 4712, 6636, 5341, 4878], eventId: '333' },
    { attempts: [5412, 5382, 9740, 5067, 4423], eventId: '333' },
    { attempts: [15389, 11874, 8152, 11587, 8876], eventId: '333' },
  ];
  return (
    <div className="cg-attempts-demo">
      {rows.map((r, i) => (
        <AttemptsGrid key={i} attempts={r.attempts} eventId={r.eventId} />
      ))}
    </div>
  );
}

function MoreToggleDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="cg-row">
      <MoreToggle expanded={open} onToggle={() => setOpen((v) => !v)} />
      <MoreTogglePanel expanded={open}><span className="cg-hint">{tr({ zh: '已展开的次要内容', en: 'expanded content' })}</span></MoreTogglePanel>
      <details><MoreToggle as="summary">{tr({ zh: '原生折叠', en: 'Native disclosure' })}</MoreToggle><p>{tr({ zh: '支持键盘展开与收起', en: 'Supports keyboard expansion and collapse' })}</p></details>
    </div>
  );
}

function InfoTooltipDemo() {
  return (
    <div className="cg-row">
      <span className="cg-hint">{tr({ zh: '点 i 看说明', en: 'click the i' })}</span>
      <InfoTooltip content={tr({ zh: '第一行说明\n第二行说明', en: 'First line of help\nSecond line of help' })} />
    </div>
  );
}

function TeXDemo() {
  return (
    <div className="cg-row">
      <TeX src={'D_{\\mathrm{WCA}} \\le 27'} />
    </div>
  );
}

function UnofficialMarkDemo() {
  return (
    <div className="cg-row">
      <span className="cg-hint">Mo3 <UnofficialMark /></span>
    </div>
  );
}

function CubeRootLogoDemo() {
  return (
    <div className="cg-row">
      <CubeRootLogo height={32} />
    </div>
  );
}

function LiquidGlassChipsDemo() {
  const items = ['day', 'week', 'month'] as const;
  const [value, setValue] = useState<(typeof items)[number]>('week');
  const labels: Record<(typeof items)[number], { zh: string; en: string }> = {
    day: { zh: '日', en: 'Day' },
    week: { zh: '周', en: 'Week' },
    month: { zh: '月', en: 'Month' },
  };
  return (
    <div className="cg-row">
      <LiquidGlassChips
        items={items}
        value={value}
        onChange={setValue}
        getLabel={(it) => tr(labels[it])}
        ariaLabel={tr({ zh: '时间范围', en: 'Range' })}
      />
    </div>
  );
}

function PaginatorDemo() {
  const isZh = useIsZh();
  const [page, setPage] = useState(3);
  const [size, setSize] = useState(25);
  return (
    <div className="cg-row">
      <Paginator
        page={page}
        totalPages={12}
        size={size}
        pageSizeOptions={[25, 50, 100]}
        isZh={isZh}
        onPageChange={setPage}
        onSizeChange={setSize}
      />
    </div>
  );
}

function EventSelectDemo() {
  const [value, setValue] = useState('333');
  return (
    <div className="cg-row">
      <EventSelect
        events={['333', '222', '444', '555', 'pyram', 'skewb']}
        value={value}
        onChange={setValue}
        allLabel={tr({ zh: '全项目', en: 'All events' })}
      />
    </div>
  );
}

function RecordSelectDemo() {
  const [value, setValue] = useState('WR');
  return (
    <div className="cg-row">
      <RecordSelect
        value={value}
        onChange={setValue}
        placeholder={tr({ zh: '选纪录', en: 'Pick record' })}
      />
    </div>
  );
}

function CountryInputDemo() {
  const [value, setValue] = useState('cn');
  return (
    <div className="cg-row">
      <CountryInput
        value={value}
        onChange={setValue}
        placeholder={tr({ zh: '搜国家名', en: 'Search country' })}
      />
    </div>
  );
}

function RegionPickerDemo() {
  const isZh = useIsZh();
  const [value, setValue] = useState('world');
  return (
    <div className="cg-row">
      <RegionPicker
        isZh={isZh}
        value={value}
        onChange={setValue}
        restrictTo={['cn', 'us', 'jp', 'de', 'fr']}
        allLabel={tr({ zh: '全部区域', en: 'All regions' })}
      />
    </div>
  );
}

function WheelPickerDemo() {
  const [value, setValue] = useState(3);
  const renderSlot = useCallback((v: number) => (v >= 2 && v <= 7 ? String(v) : ''), []);
  return (
    <div className="cg-row">
      <WheelPicker
        value={value}
        minValue={2}
        maxValue={7}
        renderSlot={renderSlot}
        onChange={setValue}
        tick={false}
        ariaLabel={tr({ zh: '阶数', en: 'Size' })}
      />
    </div>
  );
}

function MonthGridDemo() {
  const weekdays = [
    tr({ zh: '一', en: 'Mo' }), tr({ zh: '二', en: 'Tu' }), tr({ zh: '三', en: 'We' }),
    tr({ zh: '四', en: 'Th' }), tr({ zh: '五', en: 'Fr' }), tr({ zh: '六', en: 'Sa' }),
    tr({ zh: '日', en: 'Su' }),
  ];
  return (
    <div className="cg-row" style={{ width: '100%', maxWidth: 320 }}>
      <MonthGrid
        year={2026}
        month={6}
        weekdays={weekdays}
        renderDay={(date, ctx) => (
          <span style={{ opacity: ctx.inView ? 1 : 0.35, fontWeight: ctx.isToday ? 700 : 400 }}>
            {date.getDate()}
          </span>
        )}
      />
    </div>
  );
}

function SubsetColorPickerDemo() {
  const isZh = useIsZh();
  const sel = useSubsetSelection('dual');
  return (
    <div className="cg-row">
      <SubsetColorPicker sel={sel} isZh={isZh} />
    </div>
  );
}

export const EXTRA_DEMOS: Partial<Record<string, () => ReactNode>> = {
  CubeRootLogo: CubeRootLogoDemo,
  LiquidGlassChips: LiquidGlassChipsDemo,
  Paginator: PaginatorDemo,
  EventSelect: EventSelectDemo,
  RecordSelect: RecordSelectDemo,
  CountryInput: CountryInputDemo,
  RegionPicker: RegionPickerDemo,
  WheelPicker: WheelPickerDemo,
  MonthGrid: MonthGridDemo,
  SubsetColorPicker: SubsetColorPickerDemo,
};

export const CATALOG: ComponentEntry[] = [
  {
    name: 'useTeachingFollow',
    import: "import useTeachingFollow from '@/app/[lang]/tutorial/components/useTeachingFollow';",
    category: 'more',
    zh: 'LBL 与 F2L 共用的移动端教学步骤滚动跟随；手动阅读时暂停，操作播放控件或步骤后恢复。',
    en: 'Shared mobile teaching-step scroll following for LBL and F2L; yields to manual reading and resumes on playback or step actions.',
  },
  {
    name: 'WorkspaceNavigationShell',
    import: "import WorkspaceNavigationShell from '@/components/WorkspaceNavigationShell';",
    category: 'nav',
    zh: '管理后台与讲师工作台共用的顶栏、可折叠侧栏和窄屏导航。',
    en: 'Shared header, collapsible sidebar, and mobile navigation for the admin and instructor workspaces.',
  },
  {
    name: 'TutorialNavigationShell',
    import: "import TutorialNavigationShell from '@/app/[lang]/tutorial/components/TutorialNavigationShell';",
    category: 'nav',
    zh: 'LBL 与 F2L 共用的小节导航外壳，复用 NavigationShell 的桌面折叠，移动端保留底部菜单。',
    en: 'Shared LBL and F2L section layout using NavigationShell desktop collapse and footer menus on mobile.',
  },
  { name: 'DisplayTimeZoneSelect', import: "import { DisplayTimeZoneSelect } from '@/components/DisplayTimeZoneSelect'", category: 'more', zh: '选择全站显示时区，支持跟随设备和城市搜索。', en: 'Select the site display time zone or follow the device.' },
  { name: 'useDisplayTimeZone', import: "import { useDisplayTimeZone } from '@/lib/display-time-zone'", category: 'more', zh: '订阅当前显示时区和设备跟随状态。', en: 'Subscribe to the display time zone and device-following preference.' },
  { name: 'CalendarGrid', import: "import CalendarGrid from '@/components/calendar/CalendarGrid'", category: 'more', zh: '个人日历和工作日历共用网格，支持时区、周视图和可配置时间粒度。', en: 'Shared personal/work calendar grid with time zones, week views and configurable time slots.' },
  {
    name: 'ChatBubble',
    import: "import ChatBubble from '@/components/ChatBubble';",
    category: 'display',
    zh: '通用聊天气泡：四向尖角或隐藏、自定义配色，尺寸随内容适应，字号默认继承。',
    en: 'Reusable speech bubble with four tail directions or no tail, custom colors, content-sized layout and inherited font size.',
    usage: '<ChatBubble tail="right">Hello</ChatBubble>\n<ChatBubble tail="top" color="#BAE6FD" textColor="#000000" fontSize="1.25rem">Hello</ChatBubble>',
    note: {
      zh: 'tail：left / right / top / bottom / none。color 和 textColor 支持 CSS 颜色及变量；默认使用柔和的主题强调色底色和主题正文色，自定义底色时请搭配可读的文字色。fontSize 可选，位置和显示时机由调用方控制。',
      en: 'tail: left / right / top / bottom / none. color and textColor accept CSS colors or variables; defaults use a soft accent tint and the theme text color. Supply a readable textColor for custom backgrounds. fontSize is optional; callers control placement and visibility.',
    },
    Demo: ChatBubbleDemo,
  },
  {
    name: 'VideoControls',
    import: "import VideoControls from '@/app/[lang]/tutorial/components/VideoControls';",
    category: 'more',
    zh: '教程编排演示共用的播放、暂停和重播按钮。',
    en: 'Shared play, pause, and replay buttons for staged tutorial videos.',
  },
  {
    name: 'ReadingFit',
    import: "import ReadingFit from '@/app/[lang]/tutorial/components/ReadingFit';",
    category: 'more',
    zh: '教程图文适配；pane 模式独立缩放 A/B 说明区，手机 B 类保留滚动。',
    en: 'Tutorial content fitting; pane mode fits A/B copy independently and keeps mobile B copy scrollable.',
  },
  {
    name: 'WalkthroughPane',
    import: "import WalkthroughPane from '@/app/[lang]/tutorial/components/WalkthroughPane';",
    category: 'more',
    zh: '二阶、三阶层先法共用的完整示范布局，包含固定打乱栏、逐转高亮和分组步骤弹窗。',
    en: 'Shared 2×2 and 3×3 LBL walkthrough layout with a fixed scramble row, move highlighting, and a grouped steps dialog.',
  },
  {
    name: 'VideoProgress',
    import: "import VideoProgress from '@/app/[lang]/tutorial/components/VideoProgress';",
    category: 'more',
    zh: '编排演示的时间进度条，左侧带播放与重播按钮，拖动后保留暂停状态。',
    en: 'Teaching video timeline with play and replay controls on the left and pause-preserving seeking.',
  },
  {
    name: 'InteractiveTutorial',
    import: "import InteractiveTutorial from '@/app/[lang]/tutorial/components/InteractiveTutorial';",
    category: 'more',
    zh: '以课程数据驱动连续动画、贴纸标注和练习，按教学区尺寸适配桌面与触屏。',
    en: 'Data-driven teaching timelines, sticker pointers and exercises with container-based layouts.',
  },
  {
    name: 'SectionMenu',
    import: "import SectionMenu from '@/app/[lang]/tutorial/components/SectionMenu';",
    category: 'more',
    zh: '层先法与 F2L 翻页区共用的移动端小节菜单。',
    en: 'Shared mobile section menu for LBL and F2L tutorial footers.',
  },
  {
    name: 'CourseHeader',
    import: "import CourseHeader from '@/app/[lang]/tutorial/components/CourseHeader';",
    category: 'more',
    zh: '教程页头，统一返回按钮、课程标题和可选的右侧操作入口。',
    en: 'Shared tutorial header with a back button, course title, and optional right-side action.',
  },
  {
    name: 'ChapterNavigation',
    import: "import ChapterNavigation from '@/app/[lang]/tutorial/components/ChapterNavigation';",
    category: 'more',
    zh: '层先法与 F2L 共用的横向章节导航，带选中指示条和窄屏自动滚动。',
    en: 'Shared LBL and F2L chapter navigation with an active indicator and automatic scrolling on narrow screens.',
  },
  {
    name: 'ReferenceCatalog',
    import: "import ReferenceCatalog from '@/app/[lang]/dev/_shared/ReferenceCatalog';",
    category: 'more',
    zh: '开发参考共用的单屏目录与详情界面，支持搜索、分类、分页和可分享的网址状态；仅挂载当前条目的示例。全部分类保留登记顺序，单个分类按名称排序。',
    en: 'Shared single-screen directory and details for developer references, with search, categories, pagination and shareable URL state. Only the selected demo mounts. All categories retain registry order; individual categories sort by name.',
  },
  {
    name: 'AlgCaseOrderGrid',
    import: "import { AlgCaseOrderGrid } from '@/components/AlgCaseOrderGrid';",
    category: 'more',
    zh: '情况顺序与 PLL 连拧共用的拖动、触摸和键盘排序网格，支持情况图或紧凑名称。',
    en: 'Shared pointer, touch and keyboard case ordering, with diagrams or compact case names.',
  },
  {
    name: 'TrainingDailyBoard',
    import: "import TrainingDailyBoard from '@/components/teaching/TrainingDailyBoard';",
    category: 'more',
    zh: '教师与学员共用的每日训练完成情况、次数与分项目成绩排名和固定入口。',
    en: 'Shared teacher and learner daily training board with completion, attempt and per-event result rankings, and a persistent room link.',
  },
  {
    name: 'ScrambleImageDownload',
    import: "import ScrambleImageDownload from '@/components/ScrambleImageDownload';",
    category: 'more',
    zh: '把现有打乱批次导出为每张最多五把的 PNG，多张打包下载，复用统一打乱图渲染。',
    en: 'Exports existing scramble batches as PNG sheets of up to five attempts, zipped for multiple sheets using the canonical preview renderer.',
  },
  {
    name: 'InstalledContentBoundary',
    import: "import InstalledContentBoundary from '@/components/InstalledContentBoundary';",
    category: 'more',
    zh: '安装端在线页面的首版内容限制，复用 shared 路由规则并在水合前隐藏未核对页面；普通网站不受影响。',
    en: 'First-release content boundary for installed website surfaces, sharing route rules and hiding unchecked prerendered content before hydration; normal browsing is unchanged.',
  },
  {
    name: 'useAppleMembershipAvailable',
    import: "import { useAppleMembershipAvailable } from '@/lib/apple-membership-bridge';",
    category: 'more',
    zh: '读取可信安装端初始化的 Apple 内购能力；购买结果使用请求标识配对，不跨窗口传递凭据或购买凭证。',
    en: 'Observes the Apple purchase capability from trusted host initialization; purchase results correlate by request ID without passing credentials or receipts across frames.',
  },
  {
    name: 'ChatPanel',
    import: "import { ChatPanel, useChat } from '@cuberoot/app-ui/chat';",
    category: 'more',
    zh: '好友聊天共享面板与 useChat 生命周期 hook；共享会话、文字与系统 emoji、图片表情包上传收藏、失败重试和可见性已读，宿主注入鉴权传输、语言、身份组件和内置表情清单（微信及已解锁的捉虫素材）。提供紧凑输入栏、最近使用、表情搜索和宿主功能面板插槽；Web 接视频邀请、音乐分享和语音输入。样式从 @cuberoot/app-ui/chat.css 引入。',
    en: 'Shared friend chat panel and useChat lifecycle hook: conversations, text and native emoji, uploaded sticker favorites, retry and visible-message read receipts. Hosts inject transport, language, identity rendering and built-in expression catalogs (WeChat and unlocked pets); Compact composer, recent expressions, search and host action slots support Web meeting invites, music sharing and dictation; import @cuberoot/app-ui/chat.css for styles.',
  },
  {
    name: 'UURemotePanel',
    import: "import { UURemotePanel, UURemoteClient } from '@cuberoot/app-ui';",
    category: 'more',
    zh: '安装端 UU 远程入口：绑定电脑、全屏远控与画中画；宿主注入安全存储与 URL 唤起，共享请求校验和回调状态。',
    en: 'Installed-app UU Remote panel: computer binding, full-screen control and PiP; host-injected secure storage and URL launching with shared request validation and callback state.',
  },
  {
    name: 'RecordSectionsView',
    import: "import { RecordSectionsView } from '@/components/wca-stats/WcaStatView.views';",
    category: 'more',
    zh: 'WCA 纪录统计共用视图，按地区、纪录级别及适用的项目和类型选择预计算榜单，自动排除无数据组合。URL 状态由页级调用方管理。',
    en: 'Shared WCA record-statistics view selecting precomputed regional, record-tier and applicable event/type rankings. Excludes empty combinations; the page owns URL state.',
  },
  {
    name: 'SiteBackground',
    import: "import SiteBackground, { SiteBackgroundControl, previewBackground, endBackgroundPreview } from '@/components/SiteBackground';",
    category: 'more',
    zh: '全站唯一风景层与共享外观选择器，跟随页面实际明暗。外观页与菜单复用 previewBackground / endBackgroundPreview 临时预览，不改已保存的背景。',
    en: 'One site landscape and shared appearance picker following the rendered page scheme. The appearance page and menu share previewBackground / endBackgroundPreview without changing the saved background.',
  },

  {
    name: 'Glisse continuous corners',
    import: 'corner-shape: var(--lg-corner-shape)',
    category: 'more',
    zh: '网站表面与玻璃控件共用 CSS 超椭圆圆角，各组件自行设置半径。头像和状态圆点保持圆形。',
    en: 'Site surfaces and glass controls share a continuous CSS corner shape. Components set their own radii. Avatars and status dots stay circular.',
  },
  {
    name: 'PrimaryNavigationOptics',
    import: "import { PrimaryNavigationOptics } from '@cuberoot/app-ui/appearance';",
    category: 'more',
    zh: '网站与安装端共用的玻璃折射。网站在根布局统一启用，安装端可将效果关联到导航元素。',
    en: 'Shared glass refraction for web and installed apps. The web root layout enables it site-wide; installed apps can attach it to a navigation element.',
    usage: '<PrimaryNavigationOptics siteWide displacementScale={28} />',
  },
  {
    name: 'CompetitionStageReplay',
    import: "import { CompetitionStageReplay } from '@/components/competitions/CompetitionStageReplay';",
    category: 'display',
    zh: '赛场局间用任意面正反转手势打开计时器完整复盘，顶部显示下一把倒计时。',
    en: 'Opens the full timer reconstruction between attempts with an inverse pair on any face and shows the next-start countdown in the header.',
  },
  {
    name: 'CompetitionVideoRoom',
    import: "import { CompetitionVideoRoom } from '@/components/competitions/CompetitionVideoRoom';",
    category: 'more',
    zh: '按报名授权的双方监督视频，复用站内 LiveKit 参数与视频控件。',
    en: 'Registration-scoped supervision video using the shared LiveKit settings and video controls.',
    usage: '<CompetitionVideoRoom registrationId={registration.id} />',
  },
  {
    name: 'MemberProfileEditor',
    import: "import MemberProfileEditor from '@/components/MemberProfileEditor';",
    category: 'more',
    zh: '会员公开资料编辑器，复用站内图片压缩与上传链路，最多保存 8 张图片。',
    en: 'Public member-profile editor using the shared image compression and upload flow, with up to 8 saved images.',
    note: { zh: '需要有效会员数据与保存回调，无法独立演示。', en: 'Requires an active membership object and a save callback, so it has no standalone demo.' },
  },
  {
    name: 'UserContactLink',
    import: "import { UserContactLink } from '@/components/UserIdLabel';",
    category: 'more',
    zh: '站内用户的统一联系入口：按用户 ID 进入现有好友搜索，复用加好友与发消息操作；本人进入账号页，无有效 ID 时显示普通内容。',
    en: 'Shared site-user contact link: opens existing friend search by user ID, reusing friend and chat actions; self links open the account page and missing IDs remain plain content.',
  },
  {
    name: 'UserIdLabel',
    import: "import { UserIdLabel } from '@/components/UserIdLabel';",
    category: 'badge',
    zh: '统一展示公开 CubeRoot 账号 ID；账号页可复制，作者署名处使用紧凑形式。无有效 ID 时不渲染。',
    en: 'Canonical public CubeRoot account ID label, copyable on the account page and compact beside authors. Renders nothing without a valid ID.',
    usage: '<UserIdLabel userId={66} />\n<UserIdLabel userId={66} full copyable />',
    Demo: () => <UserIdLabel userId={66} />,
  },
  {
    name: 'LoadingIndicator',
    import: "import { LoadingIndicator } from '@/components/LoadingIndicator';",
    category: 'more',
    zh: '内容请求的行内加载提示：复用 Spinner，保留页面原有尺寸与文案，支持减少动态效果。',
    en: 'Inline content-loading feedback using Spinner; preserves page geometry and copy, with reduced-motion support.',
    usage: '<LoadingIndicator />',
  },
  {
    name: 'ProgressiveImage',
    import: "import { ProgressiveImage } from '@/components/ProgressiveImage';",
    category: 'more',
    zh: '固定尺寸内先显示模糊小图，清晰图完整加载并解码后淡入；保留原生懒加载，失败时保留预览，并支持减少动态效果。',
    en: 'Shows a blurred small preview in reserved dimensions, then fades in the fully decoded image; preserves native lazy loading, preview on failure and reduced-motion support.',
    usage: '<ProgressiveImage src={fullUrl} previewSrc={smallUrl} alt="" className="cover" />',
  },
  {
    name: 'ClientLoadStatus',
    Demo: NavigationLoadingDemo,
    import: "import { AppFailure, ClientLoadStatus, LinkPendingIndicator } from '@/components/StartupStatus';",
    category: 'more',
    zh: '原品牌 SVG 色块流光；导航等待 250ms 后显示主题遮罩，完成后淡出。支持减少动态效果和客户端加载超时重试。',
    en: 'Original SVG animation with delayed navigation feedback, fade-out, reduced-motion support and chunk timeout/retry.',
  },
  {
    name: 'VideoContextMenu',
    import: "import { VideoContextMenu } from '@/components/video/VideoContextMenu';",
    category: 'more',
    zh: '在视频内的右键位置打开菜单，支持方向键导航、Esc 和点外部关闭。',
    en: 'Positions a context menu inside the player with keyboard navigation, Escape and outside dismissal.',
  },
  {
    name: 'VideoPlaybackControls',
    import: "import { VideoPlaybackControls, useVideoControlsVisibility } from '@/components/video/VideoPlaybackControls';",
    category: 'more',
    zh: '课程与视频复盘共用的画面内播放条。调用方提供时间或帧索引、播放操作和附加按钮。',
    en: 'Overlay controls shared by lessons and reconstructions. The player supplies time or frame indices, playback actions and extra buttons.',
  },
  {
    name: 'VideoFrameStepButtons',
    import: "import { VideoFrameStepButtons } from '@/components/video/VideoFrameStepButtons';",
    category: 'more',
    zh: '数帧与视频复盘共用的逐帧按钮，支持前进或后退 1 帧、10 帧及长按连跳。',
    en: 'Frame navigation shared by frame counting and video reconstruction, with one- and ten-frame steps and press-to-repeat.',
  },
  {
    name: 'LessonVideoPlayer',
    import: "import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer'",
    category: 'more',
    zh: '课程视频播放，支持水平镜像、倍速与音量偏好、连播及签名续期时保留画面。',
    en: 'Lesson video playback with horizontal mirroring, saved speed and volume, autoplay and a held frame during URL renewal.',
  },
  { name: 'PlatformFavoriteButton', import: "import { PlatformFavoriteButton } from '@/components/platform/PlatformFavoriteButton';", category: 'more', zh: '课程、商品、活动与资讯共用收藏状态、添加和取消按钮。', en: 'Shared saved-state, save and remove control for courses, products, events and news.', note: { zh: '需已解析的资源 ID；复用主站登录与收藏接口。', en: 'Requires a resolved resource ID; reuses site login and favorites APIs.' } },
  { name: 'PlatformReferenceField', import: "import { PlatformReferenceField } from '@/components/platform/PlatformReferenceField';", category: 'more', zh: '运营表单的课程、商品、票种与讲师名称选择器。', en: 'Named course, product, ticket and instructor selectors for operational forms.', note: { zh: '需业务数据及管理权限。', en: 'Requires business data and management access.' } },
  { name: 'PlatformStructuredField', import: "import { PlatformStructuredField } from '@/components/platform/PlatformStructuredField';", category: 'more', zh: '运营表单共用的规格、场地、测验和路径可视化编辑器。', en: 'Structured editor for variants, venues, quizzes and learning paths.', note: { zh: '需具体业务字段和编辑数据。', en: 'Requires a business field and editable data.' } },
  { name: 'PlatformQrAdmin', import: "import { PlatformQrAdmin } from '@/components/platform/PlatformQrAdmin';", category: 'more', zh: '二维码管理、逐日统计和提示模板编辑。', en: 'QR management, daily statistics and prompt library.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformHomepageAdmin', import: "import { PlatformHomepageAdmin } from '@/components/platform/PlatformHomepageAdmin';", category: 'more', zh: '首页精选内容、展示时间和自动推荐顺序管理。', en: 'Homepage featured content, display schedules and automatic recommendation ordering.', note: { zh: '需管理员权限和公开内容数据。', en: 'Requires administrator access and public content data.' } },
  { name: 'HomeNavigation', import: "import HomeNavigation from '@/components/HomeNavigation';", category: 'more', zh: '首页与 Platform 共用的悬浮导航，支持桌面展开面板和窄屏抽屉。', en: 'Floating navigation shared by the home page and Platform, with desktop flyouts and a compact drawer.' },
  { name: 'PlatformScopedSearch', import: "import { PlatformScopedSearch } from '@/components/platform/PlatformScopedSearch';", category: 'input', zh: '课程、路径、活动、资讯和论坛共用的栏目搜索框。', en: 'Shared section search for courses, paths, events, news and forum content.' },
  { name: 'PlatformSearchFilter', import: "import { PlatformSearchFilter } from '@/components/platform/PlatformSearchFilter';", category: 'input', zh: '搜索筛选草稿面板，应用时更新页面 URL，关闭时取消草稿。', en: 'Draft search filter panel that updates page URL state on Apply and discards drafts on dismissal.' },
  { name: 'PlatformClassroom', import: "import { PlatformClassroom } from '@/components/platform/PlatformClassroom';", category: 'more', zh: '两个课堂入口共用章节目录、视频进度、图文完课、笔记和测验。', en: 'Shared classroom with a chapter directory, video progress, text completion, notes and quizzes.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformLearningWorkspace', import: "import { PlatformLearningWorkspace } from '@/components/platform/PlatformLearningWorkspace';", category: 'more', zh: '个人学习和讲师工作台。', en: 'Personal learning and instructor workspace.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformInstructorApplication', import: "import { PlatformInstructorApplication } from '@/components/platform/PlatformInstructorApplication';", category: 'more', zh: '讲师申请、撤回及公开资料关联，沿用当前账号权限。', en: 'Instructor applications, withdrawal and public-profile linking under the current account permissions.' },
  { name: 'PlatformInstructorProfile', import: "import { PlatformInstructorProfile } from '@/components/platform/PlatformInstructorProfile';", category: 'more', zh: '讲师工作台复用主站公开资料编辑器。', en: 'Instructor workspace adapter for the canonical public-profile editor.' },
  { name: 'PlatformInstructorLessonCreate', import: "import { PlatformInstructorLessonCreate } from '@/components/platform/PlatformInstructorLessonCreate';", category: 'more', zh: '课时创建、账号隔离草稿与课程范围内的视频断点上传。', en: 'Lesson creation with account-scoped drafts and resumable video uploads restricted to the course.' },
  { name: 'InstructorOverview', import: "import { InstructorOverview } from '@/components/platform/PlatformInstructorStudio';", category: 'more', zh: '讲师概览，展示真实课程、有效学员与分币种收入。', en: 'Instructor overview with actual courses, active learners and per-currency earnings.' },
  { name: 'InstructorEarnings', import: "import { InstructorEarnings } from '@/components/platform/PlatformInstructorStudio';", category: 'more', zh: '讲师收入、交易和收款结算共用的工作台视图。', en: 'Instructor workspace views for earnings, transactions and payouts.' },
  { name: 'InstructorPledge', import: "import { InstructorPledge } from '@/components/platform/PlatformInstructorAdmission';", category: 'more', zh: '申请讲师前可展开查看的内容合规与原创承诺书。', en: 'Expandable content compliance and originality pledge for instructor applicants.' },
  { name: 'InstructorAdmissionIntro', import: "import { InstructorAdmissionIntro } from '@/components/platform/PlatformInstructorAdmission';", category: 'more', zh: '讲师入驻介绍和独立申请向导入口。', en: 'Instructor admission introduction and dedicated application wizard entry.' },
  { name: 'PlatformInstructorCard', import: "import { PlatformInstructorCard } from '@/components/platform/PlatformInstructorCard';", category: 'more', zh: '学习空间复用公开名录资料的讲师卡片。', en: 'Learning-space instructor card using canonical public directory profiles.' },
  { name: 'PlatformCatalogCard', import: "import { PlatformCatalogCard } from '@/components/platform/PlatformCatalogCard';", category: 'more', zh: '课程与讲师目录共用的卡片，统一封面、标题、标签和底栏布局。', en: 'Shared course and instructor catalog card with a consistent cover, title, tags and footer layout.' },
  { name: 'PlatformLessonVideoUpload', import: "import { PlatformLessonVideoUpload } from '@/components/platform/PlatformInstructorLessonCreate';", category: 'input', zh: '新建和替换课时共用的分片上传、视频预览与兼容性提示。', en: 'Resumable video upload, playback preview and compatibility feedback for new and existing lessons.' },
  { name: 'PlatformLessonChapterEditor', import: "import { PlatformLessonChapterEditor } from '@/components/platform/PlatformLessonChapterEditor';", category: 'input', zh: '课时创建和编辑共用的可选视频章节编辑器。', en: 'Optional video chapter editor shared by lesson creation and editing.' },
  { name: 'PlatformLessonBodyEditor', import: "import { PlatformLessonBodyEditor } from '@/components/platform/PlatformLessonBodyEditor';", category: 'input', zh: '创建和编辑图文课时用的正文、图片上传与预览。', en: 'Lesson body editing, inline image uploads, and preview.' },
  { name: 'PlatformLessonMarkdown', import: "import { PlatformLessonMarkdown } from '@/components/platform/PlatformLessonMarkdown';", category: 'more', zh: '讲师、审核员和学员共用的课时正文与插图展示。', en: 'Lesson content and image rendering for instructors, reviewers, and learners.' },
  { name: 'PlatformCourseContentManager', import: "import { PlatformCourseContentManager } from '@/components/platform/PlatformCourseManager';", category: 'more', zh: '讲师工作台的课时排序、编辑和测验管理。', en: 'Lesson ordering, editing, and quiz management in the instructor workspace.' },
  { name: 'PlatformAdminCourseManager', import: "import { PlatformAdminCourseManager } from '@/components/platform/PlatformCourseManager';", category: 'more', zh: '管理课程展示、课时内容和学员评价。', en: 'Manage course visibility, lesson content and learner reviews.' },
  { name: 'PlatformPaymentMethods', import: "import { PlatformPaymentMethods } from '@/components/platform/PlatformPaymentMethods';", category: 'input', zh: '课程结算与订单续付共用的可用支付方式选择。', en: 'Available payment methods for course checkout and unpaid orders.' },
  { name: 'PlatformPaymentHelp', import: "import { PlatformPaymentHelp } from '@/components/platform/PlatformPaymentMethods';", category: 'more', zh: '支付方式不可用时的重试、跨设备打开和联系入口。', en: 'Retry, switch devices or contact support when payment is unavailable.' },
  { name: 'PlatformPurchaseForm', import: "import { PlatformPurchaseForm } from '@/components/platform/PlatformPurchaseForm';", category: 'input', zh: '课程、商品和票务共用下单表单，单门课程自动报价。', en: 'Shared course, product and ticket checkout form with automatic single-course quotes.' },
  { name: 'SpecialAssessment', import: "import { SpecialAssessment } from '@/components/platform/home/SpecialAssessment';", category: 'input', zh: '录入最少步或多盲的单次成绩。', en: 'Record a Fewest Moves or Multi-Blind single.' },
  { name: 'PlatformCourseSkillPicker', import: "import { PlatformCourseSkillPicker } from '@/components/platform/PlatformCourseSkillPicker';", category: 'input', zh: '按项目和技术选择一个课程教学标签。', en: 'Select a single teaching tag by puzzle and skill.' },
  { name: 'PlatformCourseToolbar', import: "import { PlatformCourseToolbar } from '@/components/platform/PlatformCourseCatalog';", category: 'input', zh: '公开目录的服务端搜索、项目、方向与排序入口。', en: 'Search, puzzle, topic and sort controls for the server-paginated public catalog.' },
  { name: 'PlatformCourseDetail', import: "import { PlatformCourseDetail } from '@/components/platform/PlatformCourseDetail';", category: 'more', zh: '课程目录、学习入口、目标水平、讲义与讲师端只读课程页预览。', en: 'Course outline, lesson entry, audience and goals, with read-only instructor preview.' },
  { name: 'PlatformLessonPreview', import: "import { PlatformLessonPreview } from '@/components/platform/PlatformLessonPreview';", category: 'more', zh: '预览课时视频、讲义和作业。', en: 'Preview lesson videos, notes and assignments.' },
  { name: 'TeacherDirectory', import: "import { TeacherDirectory } from '@/components/teacher-directory/TeacherDirectory';", category: 'more', zh: '主站与学习空间共用的讲师、机构名录。', en: 'Canonical teacher and organization directory shared by the main site and learning space.' },
  { name: 'TeacherDirectoryEditor', import: "import TeacherDirectoryEditor from '@/components/teacher-directory/TeacherDirectoryEditor';", category: 'more', zh: '公开主页编辑器，复用于名录、讲师工作台和入驻向导。', en: 'Public-profile editor reused by the directory, instructor workspace and admission wizard.' },
  { name: 'TeacherBentoGrid', import: "import { TeacherBentoGrid } from '@/components/teacher-directory/TeacherBentoGrid';", category: 'more', zh: '讲师主页编辑器与公开页共用的卡片网格，支持拖动、缩放和手机排版。', en: 'Shared card grid for editing and viewing instructor profiles, with drag, resize and mobile layouts.' },
  { name: 'TeacherProfilePage', import: "import { TeacherProfilePage } from '@/components/teacher-directory/TeacherProfilePage';", category: 'more', zh: '讲师公开主页，展示介绍、课程、相册和联系方式。', en: 'Public instructor profile with biography, courses, photos, and contact information.' },
  { name: 'PlatformCoursePresentation', import: "import { PlatformCoursePresentation } from '@/components/platform/PlatformLearningWorkspace';", category: 'more', zh: '课程介绍与大纲。', en: 'Course presentation and syllabus.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformLearningPath', import: "import { PlatformLearningPath } from '@/components/platform/PlatformLearningWorkspace';", category: 'more', zh: '学习路径与真实进度。', en: 'Learning path with actual progress.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformCertificate', import: "import { PlatformCertificate } from '@/components/platform/PlatformLearningWorkspace';", category: 'more', zh: '证书验证与下载。', en: 'Certificate verification and download.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformCommerceContent', import: "import { PlatformCommerceContent } from '@/components/platform/PlatformCommerceContent';", category: 'more', zh: '商品、活动、资讯和业务分析详情。', en: 'Product, event, news and business analytics detail.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformPurchaseForm', import: "import { PlatformPurchaseForm } from '@/components/platform/PlatformPurchaseForm';", category: 'more', zh: '共享服务端报价与订单表单。', en: 'Shared server quote and purchase form.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  { name: 'PlatformTeacherCourses', import: "import { PlatformTeacherCourses } from '@/components/platform/PlatformTeacherCourses';", category: 'more', zh: '主站讲师名录关联的真实课程。', en: 'Published courses associated with the main teacher directory.', note: { zh: '需业务数据或相应账号角色。', en: 'Requires business data or the appropriate account role.' } },
  {
    name: 'PlatformLessonCoverEditor',
    import: "import { PlatformLessonCoverEditor } from '@/components/platform/PlatformLessonCoverEditor';",
    category: 'more',
    zh: '课程管理与视频页共用的课时封面编辑器，支持上传图片或截取当前视频画面。',
    en: 'Shared lesson cover editor for management and classroom pages, supporting image uploads and current-frame capture.',
    note: { zh: '需要课程管理权限和课时媒体，无法独立演示。', en: 'Requires course-management permission and lesson media, so it has no standalone demo.' },
  },
  {
    name: 'ForumVideoPlayer',
    import: "import { ForumVideoPlayer } from '@/components/forum/ForumVideoPlayer';",
    category: 'more',
    zh: '论坛动态、主题页与编辑器共用的响应式短视频播放器，支持移动端原地播放和时长标记。',
    en: 'Responsive short-video player shared by forum feeds, threads, and editors, with inline mobile playback and a duration label.',
  },
  {
    name: 'ForumFeedList',
    import: "import { ForumFeedList } from '@/components/forum/ForumFeedList';",
    category: 'more',
    zh: '论坛与首页共用的社区动态流，展示主题首帖文字、图片、视频、作者、版块、反应和活跃度。',
    en: 'Shared community feed for the forum and landing page, with first-post text, images, videos, authors, boards, reactions, and activity.',
  },
  {
    name: 'ForumPostBody',
    import: "import { ForumPostBody } from '@/components/forum/ForumPostBody';",
    category: 'more',
    zh: '主题页与动态内回复共用的帖子正文，保留 Markdown、视频与审核占位。',
    en: 'Post body shared by thread pages and inline feed replies, preserving Markdown, videos and moderation placeholders.',
  },
  {
    name: 'ForumFeedReplies',
    import: "import ForumFeedReplies from '@/components/forum/ForumFeedReplies';",
    category: 'more',
    zh: '按需加载、分页展开的动态回复，支持收起、重试与查看完整讨论。',
    en: 'On-demand paginated feed replies with collapse, retry and a link to the full discussion.',
  },
  {
    name: 'LoadMoreSentinel',
    import: "import { LoadMoreSentinel } from '@/components/LoadMoreSentinel';",
    category: 'more',
    usage: '<LoadMoreSentinel onLoadMore={loadMore} />',
    zh: '放在列表底部，接近视口时自动加载下一批内容。',
    en: 'Place at the end of a list to load the next batch as it approaches the viewport.',
  },
  {
    name: 'ContentSkeleton',
    import: "import { ContentSkeleton } from '@/components/ContentSkeleton';",
    category: 'more',
    zh: '内容加载扫光骨架：列表、帖子、表格、卡片、资料、正文与赛程，共用主题和减少动态效果设置。',
    en: 'Shared shimmer layouts for lists, feeds, tables, cards, profiles, articles and schedules, with theme and reduced-motion support.',
  },
  {
    name: 'SkeletonBlock',
    import: "import { SkeletonBlock } from '@/components/ContentSkeleton';",
    category: 'more',
    zh: '统一扫光占位块，供已有图片与卡片布局复用。',
    en: 'Shared shimmer block for existing image and card layouts.',
  },
  {
    name: 'ForumReplySkeleton',
    import: "import { ForumReplySkeleton } from '@/components/forum/ForumReplySkeleton';",
    category: 'more',
    zh: '动态回复加载时的扫光骨架，适配明暗主题与减少动态效果设置。',
    en: 'Shimmer skeleton for inline replies, supporting light and dark themes and reduced motion.',
  },
  {
    name: 'ForumIconButton',
    import: "import { ForumIconButton } from '@/components/forum/ForumIconButton';",
    category: 'more',
    zh: '论坛图标操作按钮，统一悬停提示、键盘名称与点击区域。',
    en: 'Compact forum action with a shared tooltip, accessible label and consistent hit area.',
  },
  {
    name: 'ForumFeedPreview',
    import: "import ForumFeedPreview from '@/components/forum/ForumFeedPreview';",
    category: 'more',
    zh: '首页的轻量社区动态预览,读取活跃主题并链接到完整动态流与版块目录。',
    en: 'Lightweight landing-page community preview linking to the full feed and board directory.',
  },
  {
    name: 'TeachingAccountBindingPage',
    import: "import TeachingAccountBindingPage from '@/components/teaching/TeachingAccountBindingPage';",
    category: 'more',
    zh: '学员与监护人共用的一次性账号绑定页，负责登录回跳、邀请预览、消费和片段密钥清理。',
    en: 'Shared one-time account-binding page for learners and guardians, including sign-in return, preview, consume, and fragment-secret cleanup.',
  },
  {
    name: 'LearnerWorkspace',
    import: "import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';",
    category: 'more',
    zh: '学习中心的鉴权、档案关系与导航壳；仅学员本人显示训练入口。',
    en: 'Authentication, relationship, and navigation shell for the learning center; training is shown only to the learner.',
  },
  {
    name: 'WeeklyReportSections',
    import: "import WeeklyReportSections from '@/components/teaching/WeeklyReportSections';",
    category: 'more',
    zh: '教职员工和学员端共用的周报聚合与总结展示。',
    en: 'Shared weekly aggregate and summary renderer for staff and learner views.',
  },
  {
    name: 'LessonFeedbackList',
    import: "import LessonFeedbackList from '@/components/teaching/LessonFeedbackList';",
    category: 'more',
    zh: '学习中心的已发布课后反馈列表，只接受学员侧窄契约。',
    en: 'Published lesson-feedback list for the learning center, accepting only the narrow learner contract.',
  },
  {
    name: 'TeachingConversationList',
    import: "import TeachingConversationList from '@/components/teaching/TeachingConversationList';",
    category: 'more',
    zh: '教职员工、学员和监护人共用的教学消息主题列表与发起表单。',
    en: 'Shared teaching conversation list and compose form for staff, learners, and guardians.',
  },
  {
    name: 'TeachingConversationThread',
    import: "import TeachingConversationThread from '@/components/teaching/TeachingConversationThread';",
    category: 'more',
    zh: '按服务端消息序号展示、分页、回复并同步已读状态的共用沟通正文。',
    en: 'Shared conversation thread ordered by server sequence, with pagination, replies, and read-state sync.',
  },
  {
    name: 'TeachingUi',
    import: "import { MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '@/components/teaching/TeachingUi';",
    category: 'more',
    zh: '教学工作区与学习入口共用的请求状态、错误文案、幂等键和分页工具。',
    en: 'Shared request state, error copy, idempotency keys, and pagination helpers for teaching and learner workspaces.',
  },
  {
    name: 'Sq1ToolsClient',
    import: "import Sq1ToolsClient from '@/components/Sq1ToolsClient';",
    category: 'more',
    zh: 'Square-1 检查、过程、导入、数位、奇偶游戏、组合练习与 PBL 高级查找的共享页面壳。',
    en: 'Shared page shell for Square-1 inspection, visualization, importing, count positions, parity game, shape training, and the PBL advanced finder.',
  },
  {
    name: 'Sq1ToolNav',
    import: "import Sq1ToolNav from '@/components/Sq1ToolNav';",
    category: 'more',
    zh: 'Square-1 公式、训练、分析、数位和现有绘图工具的共用真链接导航。',
    en: 'Shared link navigation for Square-1 algorithms, training, analysis, count positions, and the existing drawing tool.',
  },
  {
    name: 'Sq1PblFinder',
    import: "import Sq1PblFinder from '@/components/Sq1PblFinder';",
    category: 'more',
    zh: 'Square-1 PBL 高级查找器工作区。',
    en: 'Workspace for the Square-1 PBL advanced finder.',
  },
  {
    name: 'LazyVisible',
    import: "import LazyVisible from '@/components/LazyVisible';",
    category: 'more',
    zh: '视口懒挂载容器：内容接近可见区域后才挂载并保持；可用 initiallyVisible 与 onVisible 在返回页面时恢复已显示的区域。',
    en: 'Viewport-deferred mount container that stays mounted once nearby; initiallyVisible and onVisible can restore visited sections on route return.',
    note: { zh: '用 minHeight 或固定宽高比防止滚动跳动；行内小图用 inline + style 预留准确宽高；依赖原顶层布局时传 unwrapWhenVisible；动画可传 unmountWhenHidden 离屏卸载，此时保留容器。', en: 'Use minHeight or a fixed aspect ratio to avoid scroll jumps; inline plus style reserves exact diagram dimensions; unwrapWhenVisible preserves the original top-level layout; unmountWhenHidden releases offscreen animations and keeps the wrapper.' },
  },
  {
    name: 'ResultMedia',
    import: "import { ResultMedia, ResultMediaProvider } from '@/components/wca-results/ResultMedia';",
    category: 'more',
    zh: 'WCA 成绩链接，优先显示复盘，支持同一成绩的多个视频。',
    en: 'Links WCA results to reconstructions and multiple videos.',
  },
  {
    name: 'WcaTeacherCell',
    import: "import { WcaTeacherCell, WcaTeacherColumnHeader, useWcaTeachers } from '@/components/WcaTeacherCell';",
    category: 'more',
    zh: 'WCA 榜单与选手页按项目显示老师：批量读取关系与老师链接，并按有效会员 / 管理员权限提供登记、编辑和撤销入口。',
    en: 'Shows per-event teachers in WCA tables and person pages, with batched relations, profile links, and membership/admin-controlled actions.',
    note: { zh: '页面按选手与项目各调用一次 useWcaTeachers，再把 directory 传给各行，避免逐行请求。', en: 'Call useWcaTeachers once per page with cubers and events, then pass its directory to rows to avoid per-row requests.' },
  },
  {
    name: 'TimerFontPicker',
    import: "import TimerFontPicker from '@/components/TimerFontPicker';",
    category: 'input',
    zh: '计时数字字体下拉:trigger 与每个菜单项都用对应字体渲染 0123456789 数字预览,所见即所得(原生 <select> 的 option 无法跨浏览器按字体渲染)。四档(LCD 七段 / Roboto Mono / Liberation Mono / SF Pro)与 /timer 设置、/alg 训练器的持久化字段一致;两处均用它。',
    en: 'Timer-digit font dropdown: the trigger and every menu item render a 0123456789 preview in their own face — WYSIWYG (native <select> options cannot be font-styled cross-browser). The four ids (LCD 7-seg / Roboto Mono / Liberation Mono / SF Pro) match the persisted fields of /timer settings and the /alg trainer, both of which use it.',
    usage: '<TimerFontPicker value={font} onChange={setFont} />',
    Demo: TimerFontPickerDemo,
  },
  {
    name: 'BoolToggle',
    import: "import BoolToggle from '@/components/BoolToggle';",
    category: 'toggle',
    zh: '布尔开关:左边文字标签 + 右边 iOS 风滑钮(文字也可点)。用于「开/关单个东西」(显示废止项 / 只看未登领奖台 / 开启动画…)。随表单提交的选择（记住设备、同意协议等）和列表多选用勾选框。二选一(A/B 各有含义)使用浏览器原生 select 菜单。',
    en: 'Boolean switch: a label on the left + an iOS-style switch on the right (the label is clickable too). For toggling a single thing on/off (show cancelled events / only un-podiumed / enable animation…). Use checkboxes for choices submitted with a form (remembering a device or accepting terms) and for multi-select lists. For a genuine two-choice (A/B each meaningful), use a native select menu.',
    usage: '<BoolToggle value={on} onChange={setOn} label="废止项" />',
    Demo: BoolToggleDemo,
  },
  {
    name: 'TrainingStatsPanel',
    import: "import TrainingStatsPanel, { TrainingSelfCheck, TrainingSelfPractice, TrainingManualPractice } from '@/components/TrainingStatsPanel';",
    category: 'more',
    zh: '训练累计次数、正确率、用时和最近记录；共用十字原有存储，按分组保留。实体魔方训练可使用 TrainingSelfCheck 自评。',
    en: 'Persistent grouped training counts, accuracy, times and recent attempts, using the existing Cross storage. TrainingSelfCheck supports physical-cube self-rating.',
    usage: '<TrainingStatsPanel group="color:relations" />',
  },
  {
    name: 'TrainingSettings',
    import: "import TrainingSettings, { SettingsPopover, useTrainingAutoAdvance } from '@/components/TrainingSettings';",
    category: 'toggle',
    zh: 'TrainingSettings 保存「答对后自动进入下一题」偏好。公式训练在 SettingsPopover 中共用 TrainerTimingControls，开启「计时」或「三条」会关闭另一项。',
    en: 'TrainingSettings saves the auto-next preference. Algorithm trainers share TrainerTimingControls inside SettingsPopover. Turning on Timing or Three at once turns off the other option.',
    usage: 'const autoAdvance = useTrainingAutoAdvance();\n<TrainingSettings value={autoAdvance.enabled} onChange={autoAdvance.setEnabled} />',
    Demo: TrainingSettingsDemo,
  },
  {
    name: 'TrainingNavButton',
    import: "import TrainingNavButton from '@/components/TrainingNavButton';",
    category: 'button',
    zh: '答题训练页共用的上一题 / 下一题按钮，下一题使用白色圆角样式。',
    en: 'Shared previous / next buttons for training pages, with the pill-shaped primary next action.',
    usage: '<TrainingNavButton direction="next">下一题</TrainingNavButton>',
    Demo: TrainingNavButtonDemo,
  },
  {
    name: 'AlgViewModeToggle',
    import: "import AlgViewModeToggle, { useAlgViewMode } from '@/components/AlgViewModeToggle';",
    category: 'toggle',
    zh: '/alg 下所有 case 列表页的「图 / 公式」视图下拉菜单(浏览器原生 select)。图 = 只看缩略图的密排画廊(默认,点卡进详情看公式),公式 = 公式内联。配套 useAlgViewMode() 读写唯一的 localStorage key `alg-list-view` —— 跨页显示偏好、不进 URL,用户切一次全站的 case 列表都生效。新做 case 列表页直接用这一对,别再各写各的开关和 key。',
    en: 'The images / algs native select shared by every case-list page under /alg. Images = a dense thumbnail gallery (the default — click a card for the algs), Algs = algorithms inlined. The paired useAlgViewMode() hook reads and writes the single localStorage key `alg-list-view`: a cross-page display preference, deliberately not in the URL, so flipping it once applies to every case list site-wide. Use this pair on any new case-list page instead of rolling another toggle and key.',
    usage: 'const [view, changeView] = useAlgViewMode();\n<AlgViewModeToggle value={view} onChange={changeView} className="alg-view-toggle" />',
    Demo: AlgViewModeToggleDemo,
    note: { zh: '演示用的是本地 state;真页面必须走 useAlgViewMode(),否则偏好不跨页。className 由页面给(定位用),组件自身不带页面样式。', en: 'The demo uses local state; real pages must go through useAlgViewMode() or the preference won’t carry across pages. className is supplied by the page (for positioning) — the component ships no page-level styling.' },
  },
  {
    name: 'AlgGroupSection',
    import: "import AlgGroupSection from '@/components/AlgGroupSection';",
    category: 'more',
    zh: '公式分类统一布局：关闭分类展开时显示标题与列表，开启后左侧封面控制右侧情况面板，复用 MoreTogglePanel 过渡。',
    en: 'Shared algorithm group layout: heading and list by default, or a left cover controlling the right case panel with MoreTogglePanel transitions.',
  },
  {
    name: 'AlgListSettings',
    import: "import AlgListSettings, { useAlgCaseNumberVisibility } from '@/components/AlgListSettings';",
    category: 'toggle',
    zh: '/alg case 列表页共用的齿轮设置浮层，与训练页复用同一个 SettingsPopover，统一承载图 / 公式视图和数字编号偏好；数字编号默认隐藏。',
    en: 'The shared gear settings popover for /alg case lists. It shares one SettingsPopover with the trainer and contains the images / algorithms view and numeric-ID preference; numeric IDs are hidden by default.',
    usage: 'const [showCaseNumbers, setShowCaseNumbers] = useAlgCaseNumberVisibility();\n<AlgListSettings view={view} onViewChange={changeView} showCaseNumbers={showCaseNumbers} onShowCaseNumbersChange={setShowCaseNumbers} />',
    note: { zh: '页面仍用 useAlgViewMode() 取得视图状态；数字编号只包住 c.number，不隐藏有语义的别名。', en: 'Pages still obtain the view state with useAlgViewMode(); numeric visibility wraps c.number only and must not hide semantic aliases.' },
  },
  {
    name: 'HeaderToggles',
    import: "import HeaderToggles from '@/components/HeaderToggles';",
    category: 'toggle',
    zh: '右上角语言 + 主题切换二连组件。新页面别手写一对 <LangToggle/> <ThemeToggle/>,直接用它。',
    en: 'The top-right language + theme toggle pair. Don’t hand-write a <LangToggle/> <ThemeToggle/> couple on new pages — use this.',
    usage: '<HeaderToggles />',
    Demo: HeaderTogglesDemo,
    note: { zh: '这是真实控件,点击会切换全站语言 / 主题。', en: 'Live control — clicking actually flips the whole site’s language / theme.' },
  },
  {
    name: 'ClearButton',
    import: "import { ClearButton } from '@/components/ClearButton';",
    category: 'button',
    zh: '统一的 × 清除按钮。选择 / 搜索框非空时显示;variant="inline" 浮在 input 内,"standalone" 是独立圆钮。',
    en: 'The canonical × clear button. Show it when a select / search box is non-empty; variant="inline" floats inside the input, "standalone" is a free round button.',
    usage: "{value && <ClearButton onClick={() => setValue('')} variant=\"inline\" />}",
    Demo: ClearButtonDemo,
    note: { zh: '别再写一份局部 .xxx-clear CSS,全站统一走这个。', en: 'Don’t write another local .xxx-clear CSS — everything routes through this.' },
  },
  {
    name: 'PasswordInput',
    import: "import { PasswordInput } from '@/components/PasswordInput';",
    category: 'input',
    zh: '全站密码输入框，内置显示或隐藏密码的眼睛按钮。',
    en: 'Canonical password input with a built-in show or hide password button.',
    usage: '<PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />',
    note: { zh: '所有密码输入必须复用它，禁止页面内手写 type="password"。', en: 'Use this for every password field; do not add page-local type="password" inputs.' },
  },
  {
    name: 'DateInput',
    import: "import { DateInput } from '@/components/DateInput';",
    category: 'input',
    zh: '日期单值输入。空值不显示格式占位,非空值显示为 yyyy-mm-dd。使用站内双语日历并复用 ClearButton 清除。值始终是无时区的日历日期字符串。',
    en: 'Canonical date-only input. Empty values have no format placeholder; populated values display as yyyy-mm-dd. It uses the site-localized calendar and reuses ClearButton. Values remain timezone-free calendar-date strings.',
    usage: '<DateInput value={date} onChange={setDate} max={toLocalIsoDate()} />',
    note: { zh: '不要再写裸 type="date" 或用 text + yyyy-mm-dd 冒充日期控件。', en: 'Do not add another raw type="date" or imitate one with a text input and yyyy-mm-dd placeholder.' },
  },
  {
    name: 'DateRangeInput',
    import: "import { DateRangeInput } from '@/components/DateRangeInput';",
    category: 'input',
    zh: '由两个 DateInput 组成的日期范围。自动互锁开始 / 结束上下限,统一范围清除,可选紧凑模式和可见标签。',
    en: 'A date range composed from two DateInput controls, with coupled start/end bounds, one range clear action, compact sizing, and optional visible labels.',
    usage: '<DateRangeInput from={from} to={to} onChange={(nextFrom, nextTo) => setRange([nextFrom, nextTo])} />',
  },
  {
    name: 'DailyActivityChart',
    import: "import { DailyActivityChart } from '@/components/DailyActivityChart';",
    category: 'display',
    zh: '时序活动柱形图。支持多数据序列、键盘、鼠标与触摸选点、窄屏横向滚动和区间合计；dateLabel="year" 展示年度标签，showTotals={false} 隐藏不可相加的人数合计。',
    en: 'Time-series bar chart with multiple series, keyboard, pointer and touch selection, mobile scrolling, and totals. dateLabel="year" displays years; showTotals={false} hides totals for non-additive people counts.',
    usage: '<DailyActivityChart data={points} series={series} ariaLabel="Daily registrations" emptyLabel="No data" />',
  },
  {
    name: 'CalendarColorSelect',
    import: "import CalendarColorSelect from '@/components/CalendarColorSelect';",
    category: 'more',
    zh: '日历与日程共用的 24 色菜单，展示双语名称、主题色块与日程默认颜色。',
    en: 'Shared 24-color calendar and event menu with bilingual labels, theme swatches, and an event default.',
  },
  {
    name: 'ListSelect',
    import: "import { ListSelect } from '@/components/ListSelect';",
    category: 'input',
    zh: '通用筛选下拉:button + 浮层,支持国旗、搜索、× 清除、(空)桶。caller 预格式化 label,组件不做本地化。',
    en: 'Generic filter dropdown: button + popup with flags, search, × clear and an (empty) bucket. The caller pre-formats labels; the component does no i18n.',
    usage: '<ListSelect items={items} value={v} onChange={setV} allLabel="All" searchable />',
    Demo: ListSelectDemo,
  },
  {
    name: 'Native select',
    import: "import '@cuberoot/timer-ui/compact-select.css';",
    category: 'input',
    zh: '二选一使用浏览器原生 select 菜单，展开与键盘交互由浏览器和系统提供。普通布尔开关继续使用 BoolToggle。',
    en: 'Use native select menus for two-choice controls. The browser and operating system provide the menu and keyboard behavior. Keep BoolToggle for boolean switches.',
    usage: '<select className="native-select" value={type} onChange={event => setType(event.currentTarget.value)} aria-label="Result type"><option value="single">Single</option><option value="average">Average</option></select>',
    Demo: NativeSelectDemo,
  },
  {
    name: 'CompactSelect',
    import: "import { CompactSelect } from '@/components/CompactSelect';",
    category: 'input',
    zh: '紧凑单选菜单，支持药丸或无框触发器、禁用项、自定义页脚、菜单内编辑面板，并通过 body portal 自动避让视口。',
    en: 'Compact single-choice menu with pill or plain triggers, disabled items, a custom footer, an inline editor panel, and viewport-aware body portal positioning.',
    usage: '<CompactSelect label={label} items={items} value={value} onChange={setValue} ariaLabel="Metric" />',
    Demo: CompactSelectDemo,
  },
  {
    name: 'MethodStagePicker',
    import: "import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';",
    category: 'input',
    zh: '魔方方法与阶段共用级联菜单。无框、无下拉箭头，标准方法省略前缀；调用方提供支持的阶段和选择回调。',
    en: 'Shared method/stage cascade with a plain trigger, no arrow, and no Standard prefix. Callers supply supported stages and selection callbacks.',
    usage: '<MethodStagePicker method={method} stage={stage} methods={methods} stagesOf={stagesOf} isZh={isZh} onSelect={onSelect} />',
    Demo: () => { const [value, setValue] = useState(['std', 'cross']); return <MethodStagePicker method={value[0]} stage={value[1]} methods={['std', 'pseudo']} stagesOf={() => ['cross', 'xcross']} isZh={useIsZh()} onSelect={(m, s) => setValue([m, s])} />; },
  },
  {
    name: 'VariantSelect',
    import: "import { VariantSelect } from '@/components/VariantSelect';",
    category: 'input',
    zh: '通用原生单选控件，保留给统计维度与数据集等平铺选项。魔方方法与阶段使用 MethodStagePicker。',
    en: 'Native select for flat choices such as statistical dimensions and datasets. Use MethodStagePicker for cube methods and stages.',
    usage: '<VariantSelect value={v} options={opts} onChange={setV} isZh={isZh} label={stageLabel} />',
    Demo: VariantSelectDemo,
  },
  {
    name: 'CubeOrientationSelect',
    import: "import CubeOrientationSelect from '@/components/CubeOrientationSelect';",
    category: 'input',
    zh: '拿方朝向下拉:24 档整体转(csTimer 顺序,标签「(上前) 转体」)。/timer 预打乱朝向、/predict 出题朝向、/sim 阶段遮罩朝向共用一张表。',
    en: 'Holding-orientation dropdown: the 24 whole-cube rotations in csTimer order, labelled "(up front) rotation". Shared by /timer pre-scramble, /predict and /sim stage stickering.',
    usage: '<CubeOrientationSelect value={rot} onChange={setRot} />',
    Demo: CubeOrientationSelectDemo,
    note: { zh: '选项表单一源 lib/cube-orientation.ts,别再各页 map 一遍。', en: 'The table lives in lib/cube-orientation.ts — don’t map it again per page.' },
  },
  {
    name: 'NumberCommitInput',
    import: "import NumberCommitInput from '@/components/NumberCommitInput';",
    category: 'input',
    zh: '数字输入框，允许清空自由输入，只在失焦或回车时提交范围内的值，Esc 撤销编辑；默认整数，allowDecimal 可启用小数。',
    en: 'A number input that commits a clamped value on blur or Enter and cancels edits on Escape. Integer by default; allowDecimal enables decimals.',
    usage: '<NumberCommitInput value={n} min={1} max={20} onCommit={setN} />',
    Demo: NumberCommitDemo,
  },
  {
    name: 'NxNOrderInput',
    import: "import NxNOrderInput from '@/components/NxNOrderInput';",
    category: 'input',
    zh: 'NxN 阶数输入:复用数字提交输入，并统一模拟器与记号页的 1–400 边界、尺寸和键盘行为。',
    en: 'NxN order input: reuses the committed number field and unifies the 1–400 bounds, sizing and keyboard behavior across the simulator and notation guide.',
    usage: '<NxNOrderInput value={order} onCommit={setOrder} aria-label="cube order" />',
    Demo: NxNOrderDemo,
  },
  {
    name: 'AlgNotationStyleSelect',
    import: "import AlgNotationStyleSelect from '@/components/AlgNotationStyleSelect';",
    category: 'input',
    zh: '公式页与记号页共用的英文、紧凑、傻瓜记号选择器。',
    en: 'Shared English, compact and foolproof notation selector for algorithm and notation pages.',
    usage: '<AlgNotationStyleSelect value={style} onChange={setStyle} />',
    Demo: AlgNotationStyleDemo,
  },
  {
    name: 'AlgSetupModeSelect',
    import: "import AlgSetupModeSelect from '@/components/AlgSetupModeSelect';",
    category: 'input',
    zh: '公式列表与详情共用的打乱方式选择器。',
    en: 'Shared scramble source selector for algorithm lists and details.',
    usage: '<AlgSetupModeSelect value={setupMode} onChange={setSetupMode} />',
  },
  {
    name: 'Sq1NotationSelect',
    import: "import Sq1NotationSelect from '@/components/Sq1NotationSelect';",
    category: 'input',
    zh: 'SQ1 公式页共用的数字简写、卡脑壳、数字完整记号下拉菜单。',
    en: 'Shared compact numeric, Karnaukh and full numeric notation menu for SQ1 algorithm pages.',
    usage: '<Sq1NotationSelect value={mode} onChange={setMode} />',
    Demo: Sq1NotationSelectDemo,
  },
  {
    name: 'SearchInput',
    import: "import { SearchInput } from '@/components/SearchInput'; // @cuberoot/timer-ui/search-input",
    category: 'input',
    zh: 'IME 安全的受控文本搜索框:中文 / 日文输入法合成途中不写回外部 store,合成结束才提交,避免 nuqs / 节流 store 的重渲染打断拼音(把 bei 拼成乱码)。内置行内清除 ×。',
    en: 'IME-safe controlled text search box: during CJK composition it holds value locally and only commits on compositionend, so a nuqs / throttled-store re-render can’t corrupt the in-progress pinyin. Built-in inline clear ×.',
    usage: '<SearchInput withSearchIcon value={q} onChange={setQ} debounceMs={300} placeholder="搜索" />',
    Demo: SearchInputDemo,
    note: { zh: '任何写 nuqs / 节流 store 的自由文本输入都走它,别裸写 <input value onChange=setQuery>。CI 守卫 tests/ime-safe-search-input。', en: 'Use it for any free-text input that writes to nuqs / a throttled store — never hand-roll <input value onChange=setQuery>. Guarded by tests/ime-safe-search-input.' },
  },
  {
    name: 'Spinner',
    import: "import { Spinner } from '@/components/Spinner/Spinner';",
    category: 'display',
    zh: '加载转圈,全站唯一实现。iOS 风格的 12 根辐条依次渐隐,不是转一圈的圆弧。颜色走 currentColor(放哪继承哪),尺寸给 size(px)。旁边没有说明文字时传 label 供读屏播报;prefers-reduced-motion 下自动停动画。',
    en: 'Loading spinner — the single implementation site-wide. iOS-style: twelve spokes fading in sequence, not a rotating arc. Color comes from currentColor (inherits wherever it sits), size in px. Pass label when no adjacent text explains the wait; animation is dropped under prefers-reduced-motion.',
    usage: '<Spinner size={16} />',
    Demo: SpinnerDemo,
    note: { zh: '别再给 lucide 的 Loader2 手写 @keyframes 转 —— 那份重复过 22 遍。动作图标(如刷新时转的 RefreshCw)不算加载转圈,不要换成它。', en: 'Don’t hand-roll another @keyframes rotation on lucide’s Loader2 — that was duplicated 22 times. Action icons (a RefreshCw spinning while refreshing) are not loading spinners; leave those alone.' },
  },
  {
    name: 'ResetDefaultsButton / TimerResetSettings',
    import: "import { ResetDefaultsButton, TimerResetSettings } from '@cuberoot/timer-ui/reset-defaults-button';",
    category: 'input',
    zh: '「恢复默认」按钮:把一页的设置(+视角)一键推回出厂值。/sim 播放器控制行与 /predict 共用,恢复什么由 onReset 决定,title 写清这一页的「默认」含哪些。',
    en: 'The “Reset defaults” button — puts a page’s settings (and view) back to factory values in one click. Shared by /sim’s player control row and /predict; onReset decides what gets restored, title spells out what this page’s defaults cover.',
    usage: '<ResetDefaultsButton onReset={restoreDefaults} title="全部设置与视角恢复默认" />',
    Demo: ResetDefaultsButtonDemo,
    note: { zh: '文案固定「恢复默认」,别再各页写「恢复默认设置 / 重置」等变体。', en: 'The label is fixed — don’t re-word it per page.' },
  },
  {
    name: 'ProgressSlider',
    import: "import ProgressSlider from '@/components/ProgressSlider';",
    category: 'input',
    zh: '独立的单值进度拖动条，支持时间或数值、分段、键盘步幅、调整开始与结束事件、结束提交和无障碍值描述。播放状态由调用方管理。',
    en: 'Standalone progress slider for time or numeric values, with segments, keyboard increments, interaction callbacks, commit events and accessible value formatting. Playback state belongs to the caller.',
    usage: '<ProgressSlider value={time} max={duration} step={0.1} keyboardStep={5} onChange={seek} onInteractionStart={pause} onInteractionEnd={resume} ariaLabel={label} />',
    Demo: ProgressSliderDemo,
  },
  {
    name: 'RangeSlider',
    import: "import { RangeSlider } from '@/components/RangeSlider/RangeSlider';",
    category: 'input',
    zh: '双圆点 min–max 区间滑块:两个原生 range 输入叠在一条轨道上(输入透传指针、只有圆点可拖),区间填充走 --accent。键盘 / 触摸可用,coarse 指针自动放大圆点;颜色经 --rs-* 变量可在非 token 上下文覆写。`allowed` 给「刻度轴还要往前画、但不是每一格都能选」的场合:不在表里的刻度变淡、圆点自动跳过,末尾够不着的那段轨道打斜线(aria-valuemax 也跟着收)。空档可以在中间,不必只在末尾。',
    en: 'Dual-thumb min–max range slider: two native range inputs stacked on one rail (inputs are pointer-transparent, only the thumbs drag), fill painted with --accent. Keyboard- and touch-accessible, thumbs enlarge on coarse pointers; colors overridable via --rs-* vars for non-token contexts. `allowed` covers "the axis must keep going but not every tick is selectable": ticks outside it dim, thumbs snap past them, the unreachable tail hatches (aria-valuemax follows). Gaps may sit in the middle, not just at the end.',
    usage: '<RangeSlider min={0} max={14} allowed={[0, 1, 2, 3, 4, 5, 6, 7, 8, 10]} value={[lo, hi]} onChange={setRange} marks={[0, 7, 14]} />',
    Demo: RangeSliderDemo,
    note: { zh: '需要 min–max 双端选择就用它,别再叠两个 <input type=range> 手撸。刻度存在但当前取不到,用 allowed 置灰,别直接把 max 调小 —— 那会让人以为再往上不存在。', en: 'Use it for any min–max dual selection — don’t hand-stack two <input type=range> again. When a tick exists but is currently unreachable, dim it with allowed rather than lowering max — a lower max reads as “nothing exists up there”.' },
  },
  {
    name: 'ParamSliders',
    import: "import { ParamSliders, MCC_SLIDERS, ESQ_SLIDERS } from '@/components/ParamSliders';",
    category: 'input',
    zh: '一组「标签 + 单值滑杆 + 当前值」参数行,非默认时自动出「恢复默认」。MCC / 增强 SQTM 的滑杆规格常量随组件导出,/scramble/mcc 与 batch-solver / sub-solver 共用。',
    en: 'A block of “label + single-value slider + current value” parameter rows with an automatic “Reset to defaults” button. Ships the MCC / Enhanced-SQTM slider spec constants; shared by /scramble/mcc, batch-solver and sub-solver.',
    usage: '<ParamSliders specs={MCC_SLIDERS} values={params} defaults={MCC_DEFAULTS} onChange={setParams} />',
    Demo: ParamSlidersDemo,
    note: { zh: '单值参数板用它;min–max 区间选择用 RangeSlider,别混。', en: 'For single-value parameter panels; use RangeSlider for min–max ranges — don’t mix them.' },
  },
  {
    name: 'PlaybackAnchorSelect',
    import: "import { PlaybackAnchorSelect } from '@cuberoot/timer-ui/PlaybackBar';",
    category: 'input',
    zh: '模拟器与复盘共用的播放锚点选择器，切换起点或终点锚定。',
    en: 'Shared simulator and reconstruction selector for start or end anchoring.',
  },
  {
    name: 'PlaybackSpeedSelect',
    import: "import { PlaybackSpeedSelect } from '@cuberoot/timer-ui/PlaybackBar';",
    category: 'input',
    zh: '视频工具和复盘共用的无边框倍速菜单，页面传入可选倍速。',
    en: 'Borderless playback speed menu shared by video tools and replay. Each page supplies its available rates.',
    usage: '<PlaybackSpeedSelect label="Playback speed" options={[0.5, 1, 2]} value={speed} onChange={setSpeed} />',
  },
  {
    name: 'PlaybackBackViewButton',
    import: "import { PlaybackBackViewButton } from '@cuberoot/timer-ui/PlaybackBar';",
    category: 'input',
    zh: '模拟器与复盘共用的背面小窗按钮，支持显示入口或常驻开关。',
    en: 'Shared simulator and reconstruction back-view button, supporting an open action or a persistent toggle.',
    note: {
      zh: '通过同模块的 useBackViewMotion 让小窗在按钮位置与展开位置之间过渡。',
      en: 'Use useBackViewMotion from the same module to animate the preview to and from the button.',
    },
  },
  {
    name: 'VideoImageTools',
    import: "import { VideoImageTools } from '@/components/VideoImageTools';",
    category: 'input',
    zh: '数帧和视频复盘共用的画面工具栏，提供水平翻转、垂直翻转、旋转和裁剪入口。',
    en: 'Shared frame-count and video reconstruction toolbar for mirroring, rotating, and cropping video.',
  },
  {
    name: 'VideoCropSelection',
    import: "import { VideoCropSelection } from '@/components/VideoCropSelection';",
    category: 'input',
    zh: '在画面上拖选裁切区域，松开后返回归一化边界。',
    en: 'Drag a region in the video frame and return its normalized bounds on release.',
  },
  {
    name: 'VideoTrimTimeline',
    import: "import { VideoTrimTimeline } from '@/components/VideoTrimTimeline';",
    category: 'input',
    zh: '数帧和视频复盘共用的缩略图时间轴，可跳转播放位置和拖动裁剪范围。',
    en: 'Shared thumbnail timeline for seeking and adjusting the trim range in frame count and video reconstruction.',
  },
  {
    name: 'SimAnimationPanel',
    import: "import { SimAnimationPanel, SimPlaybackControls } from '@/app/[lang]/sim/SimAnimationPanel';",
    category: 'input',
    zh: '模拟器和指法搜索共用的动画面板。主画布和背面小窗同步显示，播放栏可调 TPS、切换视角和全屏。',
    en: 'Shared animation panel for the simulator and finger trick search. The main and rear views stay in sync, with controls for TPS, view and fullscreen.',
  },
  {
    name: 'PlaybackBar',
    import: "import PlaybackBar from '@cuberoot/timer-ui/PlaybackBar';",
    category: 'input',
    zh: '魔方解法播放控制条(twizzle alpha.twizzle.net/edit 两排式:进度条 + 计数在上,传输按钮在下)。recon 的 ReconPlayerBase 与 /sim 引擎播放条共用同一份,像素一致 —— 不要各页手写一排按钮/滑条。leading / trailing 接入共用的阶段、锚点与背面小窗控件；layout="wide" 统一模拟器和复盘的整栏布局。内部滑条用 PlaybackScrubber。',
    en: 'Cube alg-playback transport (twizzle alpha.twizzle.net/edit two-row layout: scrubber + counter on top, transport buttons below). Shared pixel-for-pixel by recon’s ReconPlayerBase and /sim’s engine playback bar — don’t hand-roll a per-page control row. leading / trailing host the shared stage, anchor and back-view controls; layout="wide" unifies full-width simulator and reconstruction panes. Wraps PlaybackScrubber internally.',
    usage: '<PlaybackBar step={step} total={total} playing={playing} onScrub={jumpToStep} onSkipStart={…} onStepBack={…} onTogglePlay={…} onStepForward={…} onSkipEnd={…} />',
    Demo: PlaybackBarDemo,
    note: { zh: '任何“播放一段魔方解法/打乱”的界面都走它,别再各写一排 <button> + <input range>。', en: 'Any “play back a cube alg / scramble” surface routes through it — don’t hand-roll another <button> row + <input range>.' },
  },
  {
    name: 'WcaEventSelector',
    import: "import WcaEventSelector from '@/components/WcaEventSelector';",
    category: 'input',
    zh: 'WCA 项目菜单，底层复用 PuzzlePicker。支持单选、多选、轮次标记、废止项和非 WCA 分组。',
    en: 'WCA event menu built on PuzzlePicker, with single or multiple selection, round details, former events and non-WCA groups.',
    usage: '<WcaEventSelector availableEvents={set} isZh={isZh} selectedEvent={ev} onSelect={setEv} />',
    Demo: EventSelectorDemo,
    note: { zh: '默认收成菜单；师生编辑与双人计时浮层用 presentation="inline" 保留展开形式。', en: 'Menus by default; teacher/student editors and the local battle overlay retain presentation="inline".' },
  },
  {
    name: 'WcaEventMultiSelector',
    import: "import WcaEventMultiSelector from '@/components/WcaEventMultiSelector';",
    category: 'input',
    zh: 'WCA 项目多选菜单，菜单内统一提供清空、全选、项目分类和废止项开关。',
    en: 'WCA multi-event menu with clear, select-all, category, and cancelled-event controls inside the menu.',
    usage: '<WcaEventMultiSelector availableEvents={set} selectedEvents={events} onChange={setEvents} isZh={isZh} />',
    Demo: EventMultiSelectorDemo,
    note: { zh: '需要项目多选和分类快选时直接用它，不要在页面里重写工具栏。', en: 'Use this whenever event multi-selection needs category shortcuts; do not rebuild the toolbar in a page.' },
  },
  {
    name: 'CubeColorChip',
    import: "import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';",
    category: 'badge',
    zh: '一两片贴纸的颜色画成小色块。站里用色字母说 F2L 的槽和十字的面(GR / OB / W cross),色块摆在字母旁边,不认得那套写法的人也看得懂。',
    en: 'One or two stickers as a small colour chip. The site names F2L slots and cross faces by colour letters (GR / OB / W cross) — the chip sits beside them so the notation is not a table you have to memorise.',
    usage: '<CubeColorChip colors="GR" />',
    Demo: CubeColorChipDemo,
  },
  {
    name: 'RecordBadge',
    import: "import { RecordBadge } from '@/components/RecordBadge/RecordBadge';",
    category: 'badge',
    zh: 'WCA 纪录标志(WR / CR / NR / AsR / ER / PR 名次 等)的唯一入口。传 iso2 可把大洲纪录展开成具体洲。',
    en: 'The single entry point for WCA record badges (WR / CR / NR / AsR / ER / PR-rank …). Pass iso2 to expand a continental record to the right continent.',
    usage: '<RecordBadge record="WR" />',
    Demo: RecordBadgeDemo,
  },
  {
    name: 'ReconIntakeAction / ReconIntakeEditor',
    import: "import ReconIntakeAction, { ReconIntakeEditor } from '@/components/recon/ReconIntakeAction';",
    category: 'more',
    zh: '管理员收录和步骤批注，复用共享复盘播放器，批注绑定原始动作范围。',
    en: 'Administrator intake and step annotations using the shared reconstruction player and original move ranges.',
  },
  {
    name: 'ReconCompletionBadge',
    import: "import { ReconCompletionBadge } from '@/components/recon/ReconCompletionBadge';",
    category: 'badge',
    zh: '复盘终态未还原标记，只在 completionStatus 为 unsolved 时显示。',
    en: 'Reconstruction end-state marker, shown only when completionStatus is unsolved.',
    usage: '<ReconCompletionBadge status={solve.completionStatus} />',
    Demo: ReconCompletionBadgeDemo,
  },
  {
    name: 'AchievementMedal',
    import: "import { AchievementMedal } from '@/components/persons/sections/AchievementMedal';",
    category: 'badge',
    zh: '选手主页与荣誉徽章目录共用的奖章图案。',
    en: 'Shared medal artwork for person profiles and the achievement directory.',
    usage: '<AchievementMedal kind="wr" />',
  },
  {
    name: 'AchievementBadge',
    import: "import { AchievementBadge } from '@/components/persons/sections/AchievementBadge';",
    category: 'badge',
    zh: '彩色荣誉徽章，悬停或点击展开详情，支持键盘与窄屏。',
    en: 'Colorful achievement badge with hover, tap and keyboard details, clamped to the viewport.',
    usage: '<AchievementBadge kind="wr" description="World record" />',
  },
  {
    name: 'PersonAchievements',
    import: "import PersonAchievements, { GrandSlamBadges } from '@/components/persons/sections/PersonAchievements';",
    category: 'badge',
    zh: '选手大满贯成就奖章，复用大满贯榜数据，按项目展示并区分金牌大满贯。',
    en: 'Per-event person achievement medals from the Grand Slam leaderboard, with an all-gold variant.',
    usage: '<PersonAchievements wcaId="2018KHAN28" isZh />',
  },
  {
    name: 'MembershipBadge',
    import: "import MembershipBadge from '@/components/MembershipBadge';",
    category: 'badge',
    zh: 'CubeRoot 会员标记(小药丸,Crown 图标)。lifetime 显示「永久会员」并用实心强调色。',
    en: 'CubeRoot membership pill (Crown icon). With lifetime it reads “Lifetime” in solid accent.',
    usage: '<MembershipBadge lifetime />',
    Demo: MembershipBadgeDemo,
  },
  {
    name: 'Flag',
    import: "import { Flag } from '@/components/Flag';",
    category: 'badge',
    zh: '国旗渲染(flag-icons + 中华台北特判 SVG)。多地 / 超国家代码渲染成空描边占位。必须带 className 控制尺寸。',
    en: 'Country flag (flag-icons + a Chinese-Taipei special-case SVG). Multi-region codes render as an outlined placeholder. Always pass className to size it.',
    usage: '<Flag iso2="jp" className="my-flag" />',
    Demo: FlagDemo,
    note: { zh: 'TW 用 WCA 的 Chinese Taipei SVG,已在组件内处理,别手写。', en: 'TW uses WCA’s Chinese Taipei SVG, handled inside — don’t hand-roll it.' },
  },
  {
    name: 'CubeShorthand',
    import: "import CubeShorthand from '@/components/CubeShorthand';",
    category: 'badge',
    zh: '把一条公式画成一行「一个转动一个符号」的可视化速记:三竖条=三列(箭头那条=R/L/M)、三横条=三行(U/D/E)、叠放方块=面转动 F/B/S、双箭头=180°。移动解析复用 lib/pll-fingertricks。',
    en: 'Renders an alg as a row of discrete shorthand glyphs, one per move: three vertical bars = the 3 columns (the arrowed one = R/L/M), three horizontal bars = the rows (U/D/E), stacked squares = a face turn F/B/S, double-head = 180°. Move parsing reuses lib/pll-fingertricks.',
    usage: "<CubeShorthand alg=\"R U R' U'\" size={44} showLabels />",
    Demo: CubeShorthandDemo,
    note: { zh: '在「绘制」编辑器(/paint)的「魔方速记」面板可把整条公式插成可编辑的矢量符号;箭头=该层从正面看的可见移动方向(自动消歧顺/逆)。', en: 'The Cube Shorthand panel in the Paint editor (/paint) inserts a whole alg as editable vector glyphs; the arrow shows that layer’s visible motion from the front (auto-resolves CW/CCW).' },
  },
  {
    name: 'EventIcon / CubingIcon',
    import: "import { EventIcon } from '@/components/EventIcon/EventIcon';",
    category: 'badge',
    zh: 'WCA / cubing 项目图标(内联 SVG)。传 event id 即可,高阶 NxN 统一退回 7x7。需要原始 cubing-icons key 用 <CubingIcon icon=...>。',
    en: 'WCA / cubing event icon (inline SVG). Pass an event id; high-order NxN falls back to 7×7. For a raw cubing-icons key use <CubingIcon icon=...>.',
    usage: '<EventIcon event="333" />',
    Demo: EventIconDemo,
    note: { zh: '禁用空 <span className="cubing-icon">,那是空白。', en: 'Don’t use an empty <span className="cubing-icon"> — it renders blank.' },
  },
  {
    name: 'ContinentIcon',
    import: "import { ContinentIcon } from '@/components/ContinentIcon';",
    category: 'badge',
    zh: '大洲地球图标(正射投影小图,栅格化 webp)。RegionPicker 筛选、洲纪录标记在用。',
    en: 'Continent globe icon (orthographic mini render, rasterized webp). Used by the RegionPicker filter and continental-record markers.',
    usage: '<ContinentIcon slug="asia" />',
    Demo: ContinentIconDemo,
  },
  {
    name: 'AppLink',
    import: "import Link from '@/components/AppLink';",
    category: 'nav',
    zh: '语言感知内部链接，统一记录入口来源。英文出裸地址、中文补 /zh；站内跳转复用它。',
    en: 'Language-aware internal link with shared entry tracking. English uses bare paths and Chinese uses /zh.',
    usage: '<Link href="/wca/comp">…</Link>',
    Demo: AppLinkDemo,
  },
  {
    name: 'HomeLink',
    import: "import HomeLink from '@/components/HomeLink';",
    category: 'nav',
    zh: '明确的主页和品牌链接，支持小程序原生返回。按来源返回使用 PageBackLink。',
    en: 'Explicit Home and brand links with mini-program support. Use PageBackLink for entry-aware returns.',
    usage: '<HomeLink>← Home</HomeLink>',
  },
  {
    name: 'ContactDetails',
    import: "import ContactDetails from '@/components/ContactDetails';",
    category: 'more',
    zh: '首页与联系页共用的应用平台、社交平台及联系方式三列，包含二维码弹层、链接及复制交互。',
    en: 'Shared app platforms, social platforms and contact details for the homepage and contact page, including QR popovers, links and copy actions.',
    usage: '<ContactDetails />',
  },
  {
    name: 'PageTransition',
    import: "import PageTransition from '@/components/PageTransition';",
    usage: '<PageTransition>{children}</PageTransition>',
    category: 'nav',
    zh: '跨模块导航短淡化；同模块更新不触发，保留现有详情过渡和减少动态效果设置。',
    en: 'Short cross-section navigation crossfade; preserves same-section updates, detail transitions and reduced motion.',
  },
  {
    name: 'BackHome',
    import: "import BackHome from '@/components/BackHome';",
    category: 'nav',
    zh: '统一返回箭头：优先返回实际入口，无来源时回主页。必须放进与正文同宽的 header/topbar/wrap。',
    en: 'Shared back arrow: returns to the recorded entry, falling back to Home. Place it in a header or wrapper aligned with the content.',
    usage: '<div className="page-header"><BackHome /></div>',
    Demo: BackHomeDemo,
  },
  {
    name: 'WeeklyArenaLobbyCard',
    import: "import { WeeklyArenaLobbyCard } from '@/components/competitions/WeeklyArenaLobbyCard';",
    category: 'more',
    zh: '周擂台赛入口，显示 UTC 周次、榜单人数和个人参赛进度。',
    en: 'Weekly Arena entry with the UTC week, qualified count, and personal progress.',
  },
  {
    name: 'PageBackLink',
    import: "import PageBackLink from '@/components/PageBackLink';",
    category: 'nav',
    zh: '逐层消费共享来源记录的返回箭头，直接访问时使用 fallback；contextOnly 仅在有来源时显示。',
    en: 'Unwinds the shared entry trail, using fallback for direct visits. contextOnly displays it only when provenance exists.',
    usage: '<PageBackLink fallback="/platform" />',
  },
  {
    name: 'AlgImageDownloadButton',
    import: "import AlgImageDownloadButton from '@/components/AlgImageDownloadButton';",
    category: 'more',
    zh: '公式库单张图片与批量 ZIP 下载。传入 children 时通过右键、触摸长按或菜单键打开单张下载；批量保留按钮。打开时快照当前筛选与显示设置，支持 PNG/SVG、背景、朝向、自选 case 和取消；共享现有 case 绘图与栅格化工具。',
    en: 'Single case images via right-click, touch hold or the context-menu key on children; batch ZIP downloads retain a button. Supports PNG/SVG, backgrounds, orientations, case selection and cancellation. Snapshots display settings on click and reuses the canonical case renderer.',
  },
  {
    name: 'AlgPdfButton',
    import: "import AlgPdfButton from '@/components/AlgPdfButton';\nimport { algSheetFromCases } from '@/lib/alg_pdf/from_cases';",
    category: 'more',
    zh: '「下载 PDF」按钮 —— 把一批 case(图 + 名字 + 公式)排成可打印的 A4。`/alg` 下任何列 case 的页面都该挂:公式集页、子组页、case 详情页、3BLD 换位子字典。`build` 是点击那刻才跑的回调(拼一份 ZBLL 表要遍历几百个 case,渲染期算纯属浪费);表怎么拼交给 algSheetFromCases(视角 / 标签筛选 / 剥不剥收尾 AUF / 出不出图都是它的开关)。生成器 jsPDF + svg2pdf 动态 import,不进首屏。魔方图在 PDF 里仍是矢量,本地渲染不发请求;网页与 PDF 先共用 alg_thumb_plan 选同款图(SQ1/斜转共用平面 SVG,NxN 走 visualcube,金字塔走 /sim 引擎,五魔走 sr)。纸色(浅色纸打印 / 深色纸屏幕上看)是点开按钮才出现的两项,选哪个就按哪个生成 —— 不给它常驻一个控件;上次选的记在 localStorage 并在菜单里标出来,整个公式库通用。首页右上角印二维码,指向点击那刻的页面地址(带语言前缀和筛选参数),扫码即在线版。传 groupPerPage 则每个子组独占一页(ZBLL 一页一类),首页退成扉页,图会放大到吃满整页。',
    en: 'A "Download PDF" button that lays a batch of cases (image + name + algs) out as a printable A4 sheet. Belongs on every page under /alg that lists cases: set pages, subgroup pages, the case detail page, the 3BLD commutator dictionary. `build` is a callback run at click time (assembling a ZBLL sheet walks hundreds of cases — pointless on every render); algSheetFromCases does the assembling, with switches for orientation, tag filter, whether to strip the trailing AUF, and whether to draw thumbnails. jsPDF + svg2pdf are dynamically imported, so nothing lands in the initial bundle. Cube images stay vector and require no requests; the page and PDF first share alg_thumb_plan to select the same image (SQ1/skewb share their flat SVG, NxN uses visualcube, pyraminx uses the /sim engine, and megaminx uses sr). Paper (light for print, dark for reading on screen) lives inside the button rather than beside it: clicking opens two items and picking one starts that download. The last pick is kept in localStorage, marked in the menu, and applies across the whole library. Page 1 carries a QR in the top-right corner pointing at the page address as it stood at click time (language prefix and filters included), so scanning lands on the live version. Pass groupPerPage to give every subgroup a page of its own (one ZBLL class per sheet); page 1 becomes a title page and the thumbnails grow to fill each sheet.',
    usage: "<AlgPdfButton build={() => algSheetFromCases({\n  puzzle, set, cases: visibleCases,\n  title: `${puzzle} ${setName}`, sourcePath: `/alg/${puzzle}/${set}`,\n  filename: `${puzzle}-${set}`,\n})} />",
    note: {
      zh: '换位子那两套(comm-corner / comm-edge)必须传 rawAlg:818 条里有 229 条真的以 U/U\' /U2 收尾,剥了就是条错公式。',
      en: "The two commutator sets (comm-corner / comm-edge) must pass rawAlg: 229 of the 818 genuinely end in U/U'/U2, and stripping that yields a wrong alg.",
    },
  },
  {
    name: 'AlgCaseRows',
    import: "import { AlgCaseReadRow, AlgCaseSetupRow } from '@/components/AlgCaseRows';",
    category: 'more',
    zh: '所有公式详情页和情况弹窗共用的阅读行、打乱行。与 AlgEditor 共用 AlgFormulaRow 的图标及尺寸，统一选中加粗、富文本记号、SQ1 显示和镜像展开；传无损 entry，播放和编辑仍使用原值。禁止为富元数据公式集单独维护行或复制/置顶工具栏。',
    en: 'Shared algorithm and setup rows for all case details and case dialogs. Shares AlgFormulaRow geometry and icons with AlgEditor, including selection weight, rich marks, SQ1 notation and mirror disclosure. Pass lossless entries; playback and editing keep raw values. Do not maintain separate rows or copy/pin toolbars for metadata-rich sets.',
  },
  {
    name: 'AlgMirrorPanel',
    import: "import AlgMirrorPanel, { hasMirror, supportsAlgMirrorPreview } from '@/components/AlgMirrorPanel';",
    category: 'more',
    zh: 'NxN 公式共用的行内镜像预览，点击公式展开 LR / FB 镜像，y2 旋转仅限 F2L。所有套系统一通过 mirrorGensFor 隐藏含 B/b/Bw 的整条结果。supportsAlgMirrorPreview 控制可预览项目；hasMirror 只标识 F2L / ZBLS / CLS 单槽关联与槽位链接，不扩展数据库同步范围。复用 shared/alg-mirror 的变换与 LR 富文本标记映射，传无损 alg 和 algHtml，展示格式由面板处理。',
    en: 'Shared inline NxN preview for LR / FB mirrors; y2 rotation is F2L-only. Every set uses mirrorGensFor to hide entire variants containing B/b/Bw. supportsAlgMirrorPreview gates puzzle support; hasMirror only identifies F2L / ZBLS / CLS slot relations and links, without extending database sync. Reuses shared/alg-mirror transformations and LR rich-text marks. Pass lossless alg and algHtml; the panel handles display formatting.',
  },
  {
    name: 'CompPicker',
    import: 'components/CompPicker.tsx',
    category: 'more',
    zh: 'WCA 比赛搜索 / 选择输入框。任何输入或搜索比赛的 UI 必须用它。',
    en: 'WCA competition search / picker input. Required for any comp-input or comp-search UI.',
  },
  {
    name: 'CompCard',
    import: "import { CompCard } from '@/components/CompCard';",
    category: 'more',
    zh: '比赛卡片(旗 + 比赛名 + 日期/城市 + 报名状态 pill + 项目图标)。首页「报名」tab 与 /wca/comp 卡片视图共用同一份视觉。纯展示:报名 pill 由调用方按各自里程碑口径算好传入,卡片本身不碰时间逻辑。',
    en: 'Competition card (flag + name + date/city + registration-status pill + event icons). Shared by the landing "Registration" tab and the /wca/comp card view. Presentational only — the caller computes the reg pill (milestone semantics differ per page) and passes it in.',
  },
  {
    name: 'CompetitionSearchFilters',
    import: "import { CompetitionSearchFilters } from '@/components/competitions/CompetitionSearchFilters';",
    category: 'more',
    zh: '首页和 WCA 比赛页共用的比赛与选手搜索、国家筛选。',
    en: 'Competition and cuber search and country filters shared by the homepage and WCA competitions page.',
  },
  {
    name: 'CompetitionViewToggle',
    import: "import { CompetitionViewToggle } from '@/components/competitions/CompetitionViewToggle';",
    category: 'more',
    zh: '首页与比赛页共用的日历、卡片、列表和地球视图切换。',
    en: 'Shared Calendar, Cards, List, and Globe view switcher for competition navigation.',
  },
  {
    name: 'usePersonCompetitionIds',
    import: "import { usePersonCompetitionIds } from '@/hooks/usePersonCompetitionIds';",
    category: 'more',
    zh: '合并选手历史参赛和近期报名数据，供比赛页按选手筛选。',
    en: 'Combines official competition history and upcoming registrations for competition filtering by cuber.',
  },
  {
    name: 'CompetitionList',
    import: "import { CompetitionList } from '@/components/competitions/CompetitionList';",
    category: 'more',
    zh: '首页与 WCA 比赛页共用的虚拟列表，支持报名节点排序、项目轮次和比赛详情入口。',
    en: 'Virtualized competition list shared by the homepage and WCA competitions page, with registration sorting, event rounds, and competition details.',
  },
  {
    name: 'CompCardWithRounds',
    import: "import { CompCardWithRounds } from '@/components/CompCardWithRounds';",
    category: 'more',
    zh: 'CompCard + 每个项目图标下的轮次数。轮次走 WCIF public 懒拉(24h localStorage 缓存 + inflight 去重),映射成 eventRounds(WCA-id keyed)。首页「报名」/「公示」tab、/wca/comp 卡片视图与当日弹窗共用,免每处各写一遍 fetch。已有静态轮次时传 roundsSeed(WCA-id keyed)即时显示并跳过拉取。',
    en: 'CompCard plus per-event round counts under each event icon. Rounds are lazy-fetched from WCIF public (24h localStorage cache + inflight dedup) and mapped to eventRounds (WCA-id keyed). Shared by the landing Registration/Announced tabs, the /wca/comp card view and the day popup so the fetch isn’t re-written per call site. Pass roundsSeed (WCA-id keyed) for comps with static rounds to display instantly and skip the fetch.',
  },
  {
    name: 'WcaPersonPicker',
    import: '@cuberoot/timer-ui/wca-person-picker (Web adapter: components/WcaPersonPicker.tsx)',
    category: 'more',
    zh: '选手搜索选择器。默认本地索引最快,别传 searchFn(后端代理对中文 / 单字符返空)。',
    en: 'Cuber search / picker. The default local index is fastest — don’t pass searchFn (the backend proxy returns empty for Chinese / single chars).',
  },
  {
    name: 'PuzzlePicker',
    import: "import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';",
    category: 'more',
    zh: '网站通用魔方项目下拉：首页近期打乱、预判、模拟器、求解与打乱统计共用同一套图标 + 名称菜单。传 wcaEvents 使用数据驱动的 WCA + csTimer 家族目录;页面有自己的可用集时传 groups。单选回调的项目可传 children，复用 TimerPuzzlePicker 的系列 → 项目两级菜单；WCA 仍可置顶直达。linkFor 保留中键新开,onSelect 用于页内状态。计时器必须改用跨端 TimerPuzzlePicker，禁止页面内自写项目菜单。',
    en: 'General website puzzle dropdown shared by Recent Scrambles, Predict, Sim, Solver, and Scramble Stats. Pass wcaEvents for the data-driven WCA + csTimer family catalog, or groups for a page-specific available set. Single-select callback items may supply children to reuse TimerPuzzlePicker for family → puzzle submenus while keeping WCA entries directly accessible. linkFor preserves middle-click navigation; onSelect updates in-page state. Timer surfaces must use the cross-platform TimerPuzzlePicker. Do not hand-roll page-local puzzle menus.',
  },
  {
    name: 'PuzzleTypeSelect',
    import: "import { PuzzleTypeSelect } from '@/app/[lang]/sim/PuzzleTypeSelect';",
    category: 'input',
    zh: '动画与作图共用的项目选择器，复用 PuzzlePicker 与模拟器项目目录，保留 WCA 顺序和系列子菜单。',
    en: 'Puzzle selector shared by animation and drawing, using PuzzlePicker and the simulator catalog with stable WCA ordering and family submenus.',
    usage: '<PuzzleTypeSelect value={3} minOrder={1} maxOrder={400} onChange={setPuzzle} isZh={false} />',
  },
  {
    name: 'AlgPuzzlePicker',
    import: "import AlgPuzzlePicker from '@/components/AlgPuzzlePicker';",
    category: 'more',
    zh: '公式库与教程共用的项目目录下拉,底层复用 PuzzlePicker,选项保持真链接。',
    en: 'Shared algorithm and tutorial puzzle catalog built on PuzzlePicker, with real links for every option.',
  },
  {
    name: 'TimerPuzzlePicker',
    import: "import { TimerPuzzlePicker } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与 App 共用的项目选择器。传 scrambleTypeLabel 后将三阶专项移入独立打乱类型下拉，默认 WCA；目录与旧成绩标识映射来自 shared，类型菜单复用 CompactSelect。省略此属性时保留全部存储模式，供数据导入使用。项目菜单支持 open/onOpenChange、焦点恢复、Escape、点外关闭和视口钳制；传 children 可复用项目 → 公式二级菜单，triggerLabel 支持文字触发器。',
    en: 'The shared Web/App puzzle picker. Passing scrambleTypeLabel moves 3×3 training modes into a separate scramble-type dropdown, defaulting to WCA. Shared owns the catalog and legacy solve identities; CompactSelect renders the type menu. Omitting the prop retains all storage modes for data import. The puzzle menu supports open/onOpenChange, focus restoration, Escape, outside dismissal, and viewport clamping. Pass children for puzzle → algorithm submenus and triggerLabel for a text trigger.',
  },
  {
    name: 'TimerTrainingMenu',
    import: "import TimerTrainingMenu from '@/app/[lang]/timer/_shell/TimerTrainingMenu';",
    category: 'more',
    zh: '计时器与训练工作区共用的模式菜单。左侧唯一项目选择器决定训练范围，右侧仅显示计时、该项目公式及专项；按钮显示当前模式，选中项带勾。复用 TimerPuzzlePicker 与完整训练目录。',
    en: 'Mode menu shared by timing and training. One puzzle picker determines the available algorithms and drills; the mode menu shows Timer or the active training with a selected checkmark. Reuses TimerPuzzlePicker and the full training directory.',
    note: { zh: '需计时器 URL 状态。', en: 'Requires timer URL state.' },
  },
  {
    name: 'TimerDrillPicker',
    import: "import { TimerDrillPicker } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用的 OLL/PLL 专项选择器；78 个 case、搜索、分组、选中态、退出、焦点圈定、背景滚动锁定、短屏滚动与安全区只维护这一份。宿主只保存 target，并用 @cuberoot/shared/timer 的严格生成器出题。',
    en: 'The OLL/PLL drill picker shared by Web and all five installed clients. Its 78 cases, search, grouping, active state, exit action, focus trap, body-scroll lock, short-viewport scrolling, and safe areas live in one implementation. Hosts only keep the target and generate with the strict @cuberoot/shared/timer generator.',
  },
  {
    name: 'TimerScrambleSourceSelect',
    import: "import { TimerScrambleSourceSelect } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 共用的打乱来源菜单，一级选项与展开的二级内容分两列显示，统一焦点、返回、点外关闭和视口钳制。realMenuContent 可接真题设置，Web 单人计时器已接入。所有端传 realValue="wca"，open/onOpenChange 可接系统返回。',
    en: 'Shared scramble-source menu with primary choices and expanded settings in two columns, plus focus, back navigation, outside dismissal and viewport clamping. Optional realMenuContent supplies WCA settings, used by the Web solo timer. Hosts pass realValue="wca"; open/onOpenChange supports system Back.',
  },
  {
    name: 'TimerDifficultyHelp',
    import: "import { TimerDifficultyHelp } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '计时器难度说明浮层，支持点击、可选鼠标悬停，以及外部点击和 Esc 关闭。',
    en: 'Timer difficulty help with click, optional mouse hover, outside dismissal and Escape.',
  },
  {
    name: 'TimerWcaSourceConfig',
    import: "import { TimerWcaSourceConfig } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 共用的真题比赛/日期、比赛搜索建议、轮次和组别配置。比赛建议弹层默认非受控，也可用统一 open/onOpenChange 合同让系统返回关闭；网络、缓存、本地化和日期控件仍由宿主 adapter 注入。',
    en: 'Shared Web, Android, and iOS real-scramble competition/date, competition suggestion, round, and group configuration. The competition overlay stays uncontrolled by default and accepts the common open/onOpenChange contract for system Back; hosts still inject transport, cache, localization, and date controls.',
  },
  {
    name: 'TimerSessionSwitcher',
    import: "import { TimerSessionSwitcher } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 共用的 session 切换、新建、改名、清空和删除弹层。默认非受控，也可用统一 open/onOpenChange 合同接系统返回；宿主只注入持久化操作和确认适配。',
    en: 'Shared Web, Android, and iOS session switch/create/rename/clear/delete popover. It remains uncontrolled by default and accepts the common open/onOpenChange contract for system Back; hosts inject only persistence operations and confirmation adaptation.',
  },
  {
    name: 'TimerSmartCubeDeviceModal',
    import: "import { TimerSmartCubeDeviceModal } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用的智能魔方状态和恢复弹层；设备名、电量、协议、连接/还原状态、重置/状态回读、陀螺仪校准、断开、焦点圈定与统一关闭只维护这一份。宿主只注入 BLE transport 动作，Web 可额外插入浏览器环境、失败详情和 MAC 输入。',
    en: 'The smart-cube status and recovery modal shared by Web and all five installed clients. Device name, battery, protocol, connected/solved state, reset/state refresh, gyro calibration, disconnect, focus trapping, and dismissal live in one implementation. Hosts inject only BLE transport actions; Web may add browser environment advice, failure detail, and MAC entry.',
  },
  {
    name: 'BluetoothModal',
    import: "import BluetoothModal from '@/components/BluetoothModal';",
    category: 'more',
    zh: 'Web 计时器和线上赛场共用的智能魔方连接弹窗。提供浏览器指引、连接错误和 MAC 地址查询。赛场仅在打乱确认、观察和还原阶段禁用设备状态重置。',
    en: 'Smart-cube connection dialog shared by the Web timer and competition arenas. It provides browser guidance, connection errors and MAC lookup instructions. Competition seats disable device state reset only during scramble confirmation, inspection and solving.',
  },
  {
    name: 'BluetoothTimerModal / StackmatModal',
    import: "import { BluetoothTimerModal, StackmatModal } from '@cuberoot/timer-ui/external';",
    category: 'more',
    zh: 'Web 与安装端共用的外部计时器面板。蓝牙计时器显示状态、最近成绩和断开；Stackmat 显示音频输入、信号电平、解码状态和精度。统一 MAC 输入、取消、遮罩关闭和焦点管理，宿主注入设备能力。',
    en: 'External timer panels shared by Web and installed clients. Bluetooth timers expose state, last result and disconnect; Stackmat exposes audio inputs, signal level, decoder status and resolution. MAC entry, cancellation, dismissal and focus are shared; hosts inject device capabilities.',
  },
  {
    name: 'WebTimerDevices',
    import: "import { WebTimerDevices, WebTimerDeviceCenter, useTimerDeviceInput } from '@/app/[lang]/timer/_shared/WebTimerDevices';",
    category: 'more',
    zh: '计时器与公式训练器共用的智能魔方、智能计时器和 Stackmat 连接入口与计时事件。',
    en: 'Shared device menu, connections and timing events for the web timer and algorithm trainer.',
  },
  {
    name: 'TimerDeviceCenter',
    import: "import { TimerDeviceCenter } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用的设备中心；宿主注入真实设备及可选辅助入口。Web 开发环境的假魔方排在麦克风下方，面板锚定同一入口。无辅助入口且智能魔方已连接时直接打开设备操作；否则显示菜单。统一活动态、设备详情、Escape、点外关闭和焦点恢复。',
    en: 'Shared device center for Web and installed clients, with host-provided devices and optional utility actions. The Web development fake cube follows the microphone and anchors its panel to the same trigger. Connected cubes open directly when no utility needs menu access; otherwise the menu remains available. Active state, details, Escape/outside dismissal and focus return are shared.',
  },
  {
    name: 'TimerDifficultyDialog',
    import: "import { TimerDifficultyDialog } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '计时器随机生成与真题筛选共用的难度弹窗；复用 TimerRoomDialog，应用草稿或取消难度限制，关闭时丢弃草稿。',
    en: 'Shared difficulty dialog for generated and competition scrambles. Reuses TimerRoomDialog, applies drafts or clears the filter; dismissal discards edits.',
  },
  {
    name: 'TimerScramble222Config',
    import: "import { TimerScramble222Config } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 计时器共用的二阶打乱类型/口径受控 UI；类型下拉、WCA 11 步/最优胶囊、触摸拖动、键盘语义和窄屏布局只维护这一份。11 项随机类型与 10 项真题类型来自 @cuberoot/shared/timer；宿主只接持久化和双语标签。',
    en: 'The controlled 2x2 scramble type/style UI shared by the Web, Android, and iOS timers. Its type select, WCA 11-move/Optimal pill, pointer drag, keyboard semantics, and narrow layout live in one implementation. The 11 random and 10 real-WCA types come from @cuberoot/shared/timer; hosts only wire persistence and translated labels.',
  },
  {
    name: 'VideoStrip / VideoToggle / VideoTiles / useTimerBattleVideo',
    import: "import VideoStrip, { VideoToggle, useTimerBattleVideo } from '@cuberoot/timer-ui/video/TimerBattleVideo';",
    category: 'more',
    zh: 'Web 与安装端共用联机视频授权、房间代际隔离、前后台关闭和画面控制；宿主仅提供 API 地址与系统媒体权限。',
    en: 'Shared battle video authorization, generation isolation, background cleanup, and media controls. Hosts provide the API origin and native media permissions.',
  },
  {
    name: 'TimerSoloPage / TimerTools / TimerBulkScrambleModal / TimerBldHelperModal / TimerGeneralSolverModal',
    import: "import { TimerSoloPage } from '@cuberoot/timer-ui/TimerSoloPage'; import { TimerTools } from '@cuberoot/timer-ui/TimerTools';",
    category: 'more',
    zh: 'Web 与安装端共用单人顶栏、来源、计时主体、解法响应式落点、历史插槽及工具窗口；批量打乱、盲拧助手、通用求解器留在计时器内，宿主注入状态、存储、复制与文件输出。',
    en: 'Shared Solo topbar, source, timing, responsive solver placement, history slots and in-timer tools. Hosts inject state, persistence, clipboard and file output.',
  },
  {
    name: 'TimerSolverPanel / TimerSolverBody / TimerStepSolve / TimerSolverCompareModal / TimerSolverHints',
    import: "import TimerSolverPanel from '@cuberoot/timer-ui/TimerSolverPanel'; import TimerSolverBody from '@cuberoot/timer-ui/TimerSolverBody'; import TimerStepSolve from '@cuberoot/timer-ui/TimerStepSolve'; import TimerSolverCompareModal from '@cuberoot/timer-ui/TimerSolverCompareModal'; import TimerSolverHints from '@cuberoot/timer-ui/TimerSolverHints';",
    category: 'more',
    zh: 'Web 与安装端共用响应式侧栏/全屏、折叠偏好、换题手势与嵌套关闭，以及解法内容：阶段最优、六方法分步与对比、阶段/整套播放、小魔方提示、SQ1 近最优解及五魔状态统计；原生宿主打包同一份 SQ1 Worker。',
    en: 'Shared responsive rail/fullscreen, collapse preferences, scramble gestures, nested dismissal, and solution content: optimal stages, six step methods and comparisons, stage/full playback, small puzzle hints, near-optimal SQ1 solutions, and Megaminx state statistics. Installed hosts bundle the same SQ1 worker.',
  },
  {
    name: 'TimerLocalBattlePage / TimerLocalBattlePlayer / TimerNetBattlePage / TimerNetBattleStage / TimerNetBattleEvent',
    import: "import { TimerLocalBattlePage, TimerLocalBattlePlayer, TimerNetBattlePage, TimerNetBattleStage, TimerNetBattleEvent } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用完整本地多人和联机页面，集中维护大厅、房间、视频、计时区、玩家布局以及设置、历史、邀请和改名弹窗；宿主保留状态、存储、输入和系统能力适配。',
    en: 'Complete local and online battle pages shared by Web and installed apps: lobby, room, video, timing, player layouts, settings, history, invitations, and rename dialogs. Hosts retain state, storage, input, and system adapters.',
  },
  {
    name: 'TimerRoomPlayers / TimerNetBattleSettings / useNetRecentRooms',
    import: "import { TimerRoomPlayers, TimerRoomLayout, TimerRoomToolbar, TimerRoomAdmin, TimerRoomHistory, TimerRoomDialog, TimerRoomLobby, TimerRoomIdentity, TimerRoomRoundStatus, TimerNetBattleSettings, useNetRecentRooms } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用的联机玩家列表及房间内容布局，统一房主、自己、在线状态、成绩、得分和姓名；包含历史战报、房间内计时设置和设备本地最近房间。',
    en: 'Shared online roster and room layout with host/self markers, presence, results, scores, and names. Includes standings, in-room timer settings, and device-local recent rooms.',
  },
  {
    name: 'TimerBattlePlayer',
    import: "import { TimerBattlePlayer, TimerBattleHistory, TimerBattleSettings, TimerBattleSourceSettings, TimerBattleAppearanceSettings, TimerBattleKeyBindings, TimerBattleCubeControls, TimerBattleToolbar } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 的玩家卡片，共用玩家名称、得分、胜者、项目操作区、中央计时内容和底部成绩操作。',
    en: 'Shared player card with player name, score, winner state, event controls, timing content, and result actions for Web and installed apps.',
  },
  {
    name: 'TimerBattleLayout',
    import: "import { TimerBattleLayout, TimerBattleLayoutControls, useTimerBattleOrientation } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端 App 共用的 2～4 人排布、并排/面对面切换、上排旋转和成对共用打乱；宿主注入玩家内容与设置回调。',
    en: 'Shared 2–4 player arrangement, side-by-side/face-to-face controls, top-row rotation, and paired scramble rows for Web and installed apps. Hosts supply player content and settings callbacks.',
  },
  {
    name: 'TimerPenaltyActions',
    import: "import { TimerPenaltyActions } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 联机与五端 App 对战共用的 OK、+2、DNF 操作栏，统一选中态、44px 触控区域、键盘焦点和禁用状态；宿主负责更新成绩。',
    en: 'Shared OK, +2, and DNF actions for Web online rooms and installed battles, with common selection, 44px touch targets, keyboard focus, and disabled states. Hosts update the result.',
  },
  {
    name: 'TimerSettingsPanel / TimerSettingRow',
    import: "import { TimerSettingsPanel, TimerSettingRow } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '网页与安装端共用计时设置窗口。宽屏显示左侧分类导航，720px 及以下使用分类下拉菜单。宿主提供分类和设置内容，组件负责窗口尺寸、滚动、焦点恢复和关闭交互。普通计时和训练设置通过 TimerSettingsHeaderActions 共用右上角的「调整布局」和关闭按钮。',
    en: 'Web and installed apps share a timer settings dialog with a category rail on wide screens and a dropdown at 720px or below. Hosts supply categories and fields. The dialog handles sizing, scrolling, focus restoration and dismissal. Timer and trainer settings share the layout and close buttons through TimerSettingsHeaderActions.',
  },
  {
    name: 'TimerGoalSettings / TimerRoundSettings / TimerGoalProgress / TimerRoundPanel / TimerTargetTime / useTimerTargetFeedback / useTimerRound',
    import: "import { TimerGoalSettings, TimerRoundSettings, TimerGoalProgress, TimerRoundPanel, TimerTargetTime, useTimerTargetFeedback, useTimerRound } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共享目标、每日练习进度、轮次设置和展示；目标输入、过关线、累计时限与起停反馈使用同一实现，宿主只提供成绩和持久化。',
    en: 'Shared goal and round settings, daily progress, round projections and target feedback. Hosts supply solve history and persistence.',
  },
  {
    name: 'TimerSoundSettings / TimerMetronomeSettings / useTimerSoundFeedback / useNetBattleCountdown',
    import: "import { TimerSoundSettings, TimerMetronomeSettings, useTimerSoundFeedback, useNetBattleCountdown, createTimerSound } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共享声音、语音、节拍器、敲击定速和自定义观察提示设置；音频时钟调度、起停警告和失败回退同源。',
    en: 'Shared sound, voice, metronome, tap-tempo and custom inspection cues, backed by one audio-clock scheduler and warning/fallback implementation.',
  },
  {
    name: 'TimerSyncSeedSettings / TimerTrainerSubsetModal',
    import: "import { TimerSyncSeedSettings, TimerTrainerSubsetModal } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共用同步种子的应用、清除、重置计数与 OLL/PLL 子集选择；宿主持久化设置，共享 Worker 绑定历史槽生成，成功显示后消费编号。',
    en: 'Shared seed apply, clear and reset controls plus OLL/PLL subset selection. Hosts persist settings; a shared worker generates each history slot, which is published after its index is persisted.',
  },
  {
    name: 'TimerRankSettings / TimerRankBadge / TimerExportSettings / TimerImportSettings / TimerBackupSettings / TimerReanalyzeSettings / TimerReplayImportModal',
    import: "import { TimerRankSettings, TimerExportSettings, TimerImportSettings, TimerBackupSettings, TimerReanalyzeSettings, TimerReplayImportModal } from '@cuberoot/timer-ui'; import { TimerRankBadge } from '@cuberoot/timer-ui/rank-badge';",
    category: 'more',
    zh: 'Web 与安装端共用四种导出入口：CubeRoot 整库备份、当前分组的 csTimer/CSV、当前项目的 Speedstacks；编码规则由 shared 提供，宿主负责保存文件。',
    en: 'Shared export controls for whole-store CubeRoot backups, current-session csTimer/CSV and current-event Speedstacks. Shared encoders produce files; hosts save them.',
  },
  {
    name: 'TimerKeymapSettings',
    import: "import { TimerKeymapSettings } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共享快捷键录入、保留键提示、解除和恢复默认；取消录入不关闭设置，宿主在最新设置上应用修改。',
    en: 'Shared shortcut capture, reserved-key feedback, unbinding and reset. Escape cancels capture; hosts apply changes to their latest preferences.',
  },
  {
    name: 'CubeOrientationSelect / TimerPreScrambleSettings / TimerColorNeutralSetting',
    import: "import { CubeOrientationSelect, TimerPreScrambleSettings, TimerColorNeutralSetting } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共用 24 档朝向及双色预览；预朝向只作用于打乱图，颜色中立设置复用共享生成规则和适用项目表。',
    en: 'Shared 24-orientation picker with color chips. Preview orientation is separate from color-neutral generation, whose setting and event policy are shared.',
  },
  {
    name: 'TimerDisplaySettings / TimerTypographySettings',
    import: "import { TimerDisplaySettings, TimerTypographySettings } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共用计时、打乱字体预览和字号，以及紧凑打乱、运行隐藏 UI 设置；字体资产由 timer-ui 打包，宿主保存偏好并消费共享显示规则。',
    en: 'Shared timer and scramble typography, compact scramble and hide-while-running controls. Font assets ship with timer-ui; hosts persist preferences and consume shared display rules.',
  },
  {
    name: 'TimerWorkspace / useTimerWideLayout',
    import: "import { TimerWorkspace, useTimerWideLayout } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共享 1024px 宽屏断点、全宽计时区、可拖动调宽的左右侧栏及独立滚动；宿主只提供导航高度。',
    en: 'Shared 1024px breakpoint, full-width timer workspace, resizable side docks and independent scrolling. Hosts provide navigation offsets.',
  },
  {
    name: 'TimerStageLayout',
    import: "import { TimerStageLayout } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五端单人计时页的共享布局：来源配置在上、计时内容居中、统计和设备入口分列底栏两侧；统一全屏隐藏和设备菜单定位。',
    en: 'Shared solo timer composition for Web and installed apps: source controls above the timing content, statistics and devices on opposite sides of the footer, with common fullscreen visibility and menu anchoring.',
  },
  {
    name: 'TimerStatsPanel',
    import: "import { TimerStatsPanel, TimerStatsModal, TimerStatisticsWorkspace, TimerDailyStatsPanel, TimerCfopCaseStatsPanel, TimerCaseStatsPanel, TimerCrossSessionStats, TimerRecordsOverlay, TimerScatterChart, TimerHistogramChart, TimerHourChart, TimerTrendChart, TimerPracticeHeatmap } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 计时器共用的紧凑统计面板；当前/最佳、PR 插槽、rolling 列、展开统计与 Sub-X 只维护这一份。统计算法来自 @cuberoot/shared/timer，宿主只注入成绩、双语文案、设置持久化和平台徽章。完整 StatsModal 与五类图表不属于这个紧凑面板。',
    en: 'The compact statistics panel shared by the Web, Android, and iOS timers. Current/best rows, the PR slot, rolling columns, expanded statistics, and Sub-X live in one implementation. Algorithms come from @cuberoot/shared/timer; hosts inject solves, translated copy, settings persistence, and their badge. The full StatsModal and five chart types remain separate product surfaces.',
  },
  {
    name: 'TimerAttemptMoveMetrics',
    import: "import { TimerAttemptMoveMetrics } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: '网页和 App 单人计时共用。订阅本次智能魔方的转动，显示步数和最近 12 步的 TPS。',
    en: 'Shows the move count and rolling TPS over the last 12 turns of a smart cube solve on the web and in the app.',
  },
  {
    name: 'TimerLiveMoveMetrics',
    import: "import { TimerLiveMoveMetrics } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: '计时器和线上赛场共用步数与 TPS 显示。传入步数和已计算的 TPS。',
    en: 'Shows move count and TPS in both the timer and competition arenas. Pass the move count and the calculated TPS.',
  },
  {
    name: 'TimerReconstructMetrics',
    import: "import { TimerReconstructMetrics } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: 'Web 与五个安装端共用的基础复盘指标卡。QTM/QTPS、首动延迟、最长停顿和停顿次数只从 @cuberoot/shared/timer/reconstruct/solve-metrics 计算；组件只接已计算结果，避免 Web 完整报告重复遍历动作流。完整动作谱、时间线、回放和反馈不属于此组件。',
    en: 'Basic reconstruction metric cards shared by Web and all five installed clients. QTM/QTPS, first-move delay, longest pause, and pause count are computed only by @cuberoot/shared/timer/reconstruct/solve-metrics; the component receives the computed result so the full Web report does not traverse moves twice. The full move stream, timeline, replay, and feedback remain separate surfaces.',
  },
  {
    name: 'ReconstructModal / ReconstructReport / SolveRecap / PlaybackPanel / SolveTimeline / StepAnalysis / StepMoveList / ReportContent',
    import: "import ReconstructReport from '@cuberoot/timer-ui/reconstruct-report'; import ReconstructModal from '@cuberoot/timer-ui/reconstruct-modal';",
    category: 'display',
    zh: 'Web 与安装端共用的完整智能魔方复盘：还原步骤、可定位时间线、三维/陀螺仪回放、方法自动识别、参考解法和反馈只维护一份。report-content、report-notation 和 report-player 定义公共内容、显示条件及交互；React ReportContent 与 Watch 原生绘制消费同一份定义，重构后共享修改自动进入手表。live 模式以同一阶段识别、记号和 StepMoveList 展示进行中的 Cross、F2L 分组、OLL、PLL，Worker 合并连续更新且不做参考解搜索。纯分析来自 shared/recon 与 shared/timer/reconstruct；宿主只注入双语解析、剪贴板、分享 URL 和录姿态设置。按需加载，不能以基础指标卡或网站外跳代替。',
    en: 'The full smart-cube reconstruction shared by Web and installed clients: solution steps, seekable timeline, 3D/gyro replay, automatic method detection, reference lines and feedback have one implementation. report-content, report-notation and report-player own the content, visibility and transitions consumed by React ReportContent and the native Watch renderer. Live mode uses the same recognition, notation and StepMoveList for Cross, F2L pairs, OLL and PLL; the worker coalesces updates without reference searches. Analysis comes from shared/recon and shared/timer/reconstruct; hosts inject localization, clipboard, public share URLs and gyro settings. Load on demand; metric cards and external website links are not substitutes.',
  },
  {
    name: 'TimerPrintController / TimerPrintDocument',
    import: "import { TimerPrintController, TimerPrintDocument } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 计时器共用的打印生命周期和唯一报告 DOM。点击后才冻结当前读数、打乱/来源、分组、完整统计与全部成绩，等待布局和字体后交给宿主薄 transport；全局 print 隔离、分页表头、长打乱/备注换行及中英文字体 fallback 只维护这一份。Android/iOS 只能接系统打印桥，不得另写 HTML/PDF 模板。',
    en: 'The single print lifecycle and report DOM shared by the Web, Android, and iOS timers. It freezes the current result, scramble/source, session, full summary, and every solve only after a request, waits for layout/fonts, then delegates to a thin host transport. Global print isolation, repeated page headers, long scramble/comment wrapping, and bilingual font fallbacks live in one implementation. Android/iOS may only add system-print bridges, never a second HTML/PDF template.',
  },
  {
    name: 'TimerTimingSettingsSections / TimerLiveShareSettings / TimerLiveWatch / useTimerLiveShare / useTimerLiveConnection / RoomQrCode',
    import: "import { TimerTimingSettingsSections } from '@cuberoot/timer-ui'; import { TimerLiveShareSettings, useTimerLiveShare } from '@cuberoot/timer-ui/live-share'; import { TimerLiveWatch } from '@cuberoot/timer-ui/live-watch';",
    category: 'more',
    zh: 'Web、Android 与 iOS 计时器共用的“计时”设置 8 字段 UI；字段顺序、双语标签、按住阈值、观察开关和两类精度选项都来自 @cuberoot/shared/timer 的 settings-contract。实时分享共用连接 hook、权限协议和只读观看页，复用成绩行、计时显示、智能魔方与复盘组件。宿主只注入持久化和平台已有的布尔开关视觉原语，不得另写字段列表或归一化。',
    en: 'The eight-field Timing settings UI shared by the Web, Android, and iOS timers. Field order, bilingual copy, hold threshold, inspection toggle, and both precision selectors come from @cuberoot/shared/timer settings-contract. Live sharing reuses one connection hook, capability protocol, and read-only viewer with the existing timer, history, cube and reconstruction components. Hosts only inject persistence and their existing switch visual primitive; they must not duplicate the field list or normalization.',
  },
  {
    name: 'BatteryLevelIcon',
    import: "import { BatteryLevelIcon } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '按电量百分比填充的电池图标，供智能魔方连接列表与设备详情共用。',
    en: 'Battery icon filled by percentage, shared by smart-cube connection lists and device details.',
  },
  {
    name: 'TimerSmartCubeSettingsFields / useAutoReady',
    import: "import { TimerSmartCubeSettingsFields, useAutoReady } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '网站与安装端共用的智能魔方四项设置：自动预备、实况视图、录姿态、自动复盘。字段与默认值来自 shared；静止和双反扭预备使用同一个转动订阅 hook，宿主只注入转动流与设置持久化。',
    en: 'The shared smart-cube controls for auto-ready, live view, orientation recording, and automatic recap. Fields and defaults come from shared; still/double-flick readiness uses the same move-subscription hook. Hosts inject only move streams and settings persistence.',
  },
  {
    name: 'TimerScramblePreviewSettings',
    import: "import { TimerScramblePreviewSettings } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五个安装端共用的打乱图显示和 2D/3D 设置。字段、默认值、禁用关系和说明只维护一份；宿主只注入持久化及已有开关样式，实际预览继续复用 TimerCubePreview。',
    en: 'Shared scramble-preview visibility and 2D/3D settings for Web and all five installed clients. Field identity, defaults, disabled behavior, and help copy live in one implementation; hosts inject persistence and their existing switch style while TimerCubePreview remains the sole renderer.',
  },
  {
    name: 'TimerHistoryRow / TimerHistoryColumns / TimerHistoryTags',
    import: "import { TimerHistoryWorkspace, TimerHistoryRow, TimerHistoryColumnsHeader, TimerHistoryDayDivider, TimerHistoryRollingCells, TimerHistoryTagBadges } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与五个安装端计时器共用的完整成绩行、rolling 列头/逐行值/PB、日期分组、快捷菜单、派生标签和筛选器。算法来自 shared；FMC、MBLD、窄屏换行、触控高度和读屏顺序只维护一份。宿主只注入设置持久化与真实副作用。',
    en: 'The complete solve row, rolling header/values/PBs, day groups, quick menu, derived tags, and filters shared by Web and all five installed clients. Algorithms come from shared; FMC, MBLD, narrow-screen wrapping, touch height, and reading order live in one implementation. Hosts only inject setting persistence and real effects.',
  },
  {
    name: 'TimerNetOutboxNotice',
    import: "import { TimerNetOutboxNotice } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web 与安装端共用的联机待处理成绩恢复和状态提示。挂在模式宿主，统一重启恢复、联网重试、存储失败提示及保留本机成绩的确认操作。',
    en: 'Online result recovery and status shared by Web and installed clients. The mode host owns one recovery loop for restart, reconnect, storage failure, and acknowledging locally retained results.',
  },
  {
    name: 'TimerInfoToast',
    import: "import { TimerInfoToast } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'Web、Android 与 iOS 计时器共用的状态/撤销提示。默认 5 秒生命周期、可选 Undo、无障碍播报、窄屏换行、安全区和原生底栏避让只维护这一份；宿主只传消息、撤销/关闭副作用与底栏高度。',
    en: 'The status/undo toast shared by the Web, Android, and iOS timers. Its default five-second lifecycle, optional Undo, accessible announcement, narrow-screen wrapping, safe-area handling, and native-tab-bar offset live in one implementation; hosts only pass the message, undo/dismiss effects, and chrome inset.',
  },
  {
    name: 'TimerRollingStatsPicker',
    import: "import { TimerRollingStatsPicker } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: '紧凑统计面板与成绩表头共用的 rolling 列选择器；预设替换、自定义 aoN、清除、Enter、Escape、点外关闭和 visualViewport clamp 只维护这一份，宿主只写回共享列设置。',
    en: 'The rolling-column picker shared by the compact statistics panel and history headers. Preset replacement, custom aoN, clear, Enter, Escape, outside dismiss, and visualViewport clamping live in one implementation; the host only persists the shared column setting.',
  },
  {
    name: 'TimerScrambleStrip',
    import: "import { TimerScrambleStrip } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: 'Web、Android 与 iOS 计时器共用的打乱展示条；公式字体档位、长文本折行、空态、最后一步复制绿勾、智能魔方当前转动提示、校验/修正反馈与点击/键盘动作只维护这一份。宿主只注入打乱生成、剪贴板、来源附加行和双语文案。',
    en: 'The scramble display strip shared by the Web, Android, and iOS timers. Notation font tiers, long-text wrapping, empty state, the final-move copied check, smart-cube current-move hints, match/correction feedback, and click/keyboard activation live in one implementation. Hosts only inject scramble generation, clipboard effects, source rows, and translated copy.',
  },
  {
    name: 'TimerWcaScrambleSource',
    import: "import { TimerWcaScrambleSource } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: 'Web 与五个安装端共用的 WCA 真题出处行；国旗、比赛名、项目图标、轮次/组别/题号/备打、长名称折行和比赛深链只维护这一份。宿主只注入本地化比赛名与导航 adapter。',
    en: 'The WCA real-scramble provenance row shared by Web and all five installed clients. Flag, competition name, event icon, round/group/number/extra notation, long-name wrapping, and competition deep link live in one implementation. Hosts only inject a localized name and navigation adapter.',
  },
  {
    name: 'TimerWcaScrambleProgress',
    import: "import { TimerWcaScrambleProgress } from '@cuberoot/timer-ui';",
    category: 'display',
    zh: 'Web 与五个安装端共用的 WCA 稀有题池进度和公开打卡名单；双语文案公式、练习进度、全练过状态、选手姓名/国旗、足迹深链、44px 触控、受控弹层关闭/焦点和视口钳制只维护这一份。宿主只注入数据、导航 adapter，并可接管 overlay open。',
    en: 'The WCA rare-pool progress and public mark list shared by Web and all five installed clients. Bilingual copy formulas, progress and completion states, cuber names and flags, marks deep links, 44px targets, controlled overlay dismissal/focus, and viewport clamping live in one implementation. Hosts only inject data and navigation adapters, and may control overlay open state.',
  },
  {
    name: 'GestureWheel',
    import: "import { GestureWheel } from '@cuberoot/timer-ui';",
    category: 'more',
    zh: 'cstimer 式按住拖动径向轮盘(8 方向,ref 命令式驱动)。配 useGestureWheel hook 用,/timer 与 /alg 训练计时面板共用;labels 可定制,空字符串隐藏槽位。',
    en: 'cstimer-style press-and-drag radial dial (8 directions, ref-driven). Pairs with the useGestureWheel hook; shared by /timer and the /alg trainer timing surfaces. Labels are customizable; an empty string hides a slot.',
  },
  {
    name: 'Cube (Three.js model)',
    import: "import Cube from '@/components/puzzle-models/nxn/cube';",
    category: 'more',
    zh: '/sim 与 /space 共用的 NxN 和镜面魔方模型。每个物件单独实例化，独立配色用 setFaceColorOverride，移除时调用 dispose。',
    en: 'NxN and mirror cube model shared by /sim and /space. Create one instance per object, use setFaceColorOverride for independent colors, and dispose when removed.',
  },
  {
    name: 'VisualCube',
    import: "import { VisualCube } from '@/components/VisualCube';",
    category: 'display',
    zh: 'NxN 魔方状态图(facelets → SVG),唯一入口。应用内少量图用 local，长列表用 local + loading="lazy"，接近视口才绘制。setup= 正向打乱，algorithm= 解法(渲染其逆)。',
    en: 'Single NxN state-image renderer. Use local for a few diagrams and local + loading="lazy" for viewport-deferred lists. setup is a forward scramble; algorithm is a solution (renders its inverse).',
    usage: '<VisualCube local view="pll" algorithm="R U R\' U\' …" size={88} />',
    Demo: VisualCubeDemo,
    note: { zh: '默认从后端获取；local 或 interactive 使用同一引擎本地渲染。interactive 支持拖动和方向键旋转，移开复位，保留实际配色和遮罩；enlargeable 支持单击放大，复用共享弹窗。', en: 'Fetched from the backend by default; local or interactive uses the same renderer locally. Interactive supports drag and arrow-key orbit, resets on leave, and preserves colors and masks; enlargeable adds a click-to-enlarge shared dialog.' },
  },
  {
    name: 'FaceletsCube',
    import: "import { FaceletsCube } from '@cuberoot/timer-ui/FaceletsCube';",
    category: 'display',
    zh: '54 位 fd 贴纸串 → 3x3 状态图,纯前端本地渲染(visualcube 引擎,无后端)。状态没有对应 alg 时用它(如 LSLL 的 58 万 case 缩略图);有 alg/setup 时仍走 <VisualCube>。`view="plan"` 出顶视 + 四周顶排(通行的 OLL/PLL/ZBLL 图)。',
    en: 'A 54-char fd sticker string → 3x3 state image, rendered locally (visualcube engine, no backend). Use when a state has no generating alg (e.g. the 583k LSLL case thumbs); with an alg/setup prefer <VisualCube>. Pass view="plan" for the top-down OLL/PLL/ZBLL diagram.',
    usage: "<FaceletsCube fd={caseFacelets(state)} size={88} />",
  },
  {
    name: 'LiveCubeState / SimCubeView / TwizzleCubeView',
    import: "import LiveCubeState from '@cuberoot/timer-ui/LiveCubeState';",
    category: 'more',
    zh: '网站与已安装 App 共用的智能魔方实况图。以设备贴纸与验算后的动作锚点为准；mode="3d" 使用现有 SimCubeView，mode="twizzle" 使用 cubing.js 的实时转动与陀螺仪视图。只挂载所选引擎，切换保留设备状态；姿态回放仍用 SimCubeView。',
    en: 'Smart-cube mirror shared by Web and installed apps. Uses device facelets and a verified move anchor. mode="3d" selects SimCubeView; mode="twizzle" selects cubing.js live turns and gyro. Only the selected engine mounts; switching preserves device state. Replay retains SimCubeView.',
    usage: '<LiveCubeState facelets={facelets} moves={moves} algAnchored={anchored} mode="3d" language="en" />',
  },
  {
    name: 'ScramblePreview2D',
    import: "import { ScramblePreview2D } from '@/components/ScramblePreview2D';",
    category: 'display',
    zh: '打乱的 2D 平面展开图(WCA net),纯前端 SVG 渲染(无后端)。"打乱图"统一用它,不是 3D iso。覆盖 2-7 阶 / 金字塔 / 斜转 / SQ1 / 五魔 / 时钟 / 镜面。',
    en: 'The 2D unfolded scramble net (WCA net), pure client-side SVG (no backend). "Scramble image" means this, not a 3D iso view. Covers 2–7×7 / pyraminx / skewb / SQ1 / megaminx / clock / mirror.',
    usage: '<ScramblePreview2D event="333" scramble={scr} size={60} />',
    Demo: ScramblePreview2DDemo,
  },
  {
    name: 'InteractiveClock',
    import: "import InteractiveClock from '@/components/InteractiveClock';",
    category: 'display',
    zh: '交互式 2D 魔表(可编辑 / 可拧),/scramble/solver?event=clock 的平面视图与 /sim 的魔表模拟器共用。编辑模式拖指针改状态,角盘正反自动联动所以画不出非法态;拧模式点针脚切上下、在半区里拖 = 一次 WCA 招式。几何常量取自 tnoodle 的 clock_svg,与打乱图逐像素同格。',
    en: 'The interactive 2D Rubik\'s Clock (paint or turn) — shared by the /scramble/solver?event=clock 2D view and the /sim clock simulator. Edit mode drags hands directly and keeps each corner\'s front/back pair negated, so an illegal state cannot be drawn; turn mode taps pins up/down and a drag over either half is one WCA move. Geometry comes from the tnoodle clock_svg constants, so it lines up pixel-for-pixel with the scramble image.',
    usage: '<InteractiveClock state={s} onChange={setS} mode={mode} onModeChange={setMode} />',
    note: {
      zh: 'cubing.js / twizzle 的魔表只有 2D 且只能播放(拖不动指针),所以这份交互必须自有。',
      en: "cubing.js / twizzle only ships a play-only 2D clock (its hands are not draggable), so this interaction has to be ours.",
    },
    Demo: InteractiveClockDemo,
  },
  {
    name: 'PuzzleImage',
    import: "import PuzzleImage from '@/components/puzzle-image/PuzzleImage';",
    category: 'more',
    zh: '任意魔方状态图的统一预览件(/sim 图像面板的画面部分)。按 (魔方, 视图) 查一张注册表分派渲染器:visualcube 立体 / 平面、tnoodle 展开图、sr-puzzlegen 立体 / 顶视、3x3 涂色板、cubing.js 斜转展开;可选贴纸点选(mask 编写)。图是被动的:视角归宿主(/sim 的滑杆),这里不接拖拽。渲染器抛错渲染成红字块,不炸整页。',
    en: 'The single preview surface for any puzzle-state image (the picture half of the /sim image panel). A registry keyed on (puzzle, view) dispatches the renderer: visualcube iso/plan, the tnoodle nets, sr-puzzlegen iso/top, the 3x3 paint editor and the cubing.js skewb net — plus optional sticker picking (mask authoring). The picture is passive: the camera belongs to the host (the /sim sliders), so there is no drag here. A renderer throw becomes a red block, never a page crash.',
    usage: '<PuzzleImage spec={spec} engineSvg={svg} />',
    note: {
      zh: 'root class 必须保持 vc-preview:/sim 的浮层 CSS 与 studio 的 DOM 序列化兜底都按它选。渲染字节锁在 tests/puzzle-image-render.test.ts(28 条 fixture)。',
      en: 'The root must keep the class vc-preview — the /sim overlay CSS and the studio DOM-serialize fallback both select on it. The byte lock lives in tests/puzzle-image-render.test.ts (28 fixtures).',
    },
  },
  {
    name: 'PuzzleImageStudio',
    import: "import PuzzleImageStudio from '@/components/puzzle-image/PuzzleImageStudio';",
    category: 'more',
    zh: '魔方图片生成控制台:预览 + 导出行(API 链接 / 复制图片 / SVG / PNG / <img> / Markdown)+ 属于「图」而不属于模拟器的控件(视图、图片尺寸、俯视简化、箭头、贴纸遮罩、背景色)。完全受控(spec + onSpecChange),内部不碰 URL —— URL 归页面宿主(useImageSpec)。',
    en: 'The puzzle-image console: preview + export row (API URL / copy image / SVG / PNG / <img> / Markdown) + the controls that belong to the IMAGE rather than the simulator (view, image size, plan simplification, arrows, sticker mask, background). Fully controlled (spec + onSpecChange) and owns no URL state — the page host does (useImageSpec).',
    usage: '<PuzzleImageStudio spec={spec} onSpecChange={patch} staticFallbackExact={true} />',
    note: {
      zh: 'nuqs 只能在页级宿主里跑,所以本组件必须受控。唯一宿主 = /sim 图像面板(/visualcube 页已退役);sim 自己有入口的概念不在这里重复出控件。',
      en: 'nuqs only runs in a page-level host, hence the controlled contract. Its only host is the /sim image panel (the standalone /visualcube page is retired); anything the sim already owns is not duplicated here.',
    },
  },
  {
    name: 'DrawCanvas',
    import: "import DrawCanvas, { renderDrawSvg } from '@/components/puzzle-draw/DrawCanvas';",
    category: 'more',
    zh: '自由魔方绘图的共享内核：同一份纯 SVG 输出同时驱动可点选预览与下载文档，支持 PathSvg 几何、线宽、预设色、透明色、自定义色、最近颜色和重置。只记录格子到颜色，不混入求解器合法性。',
    en: 'Shared free-form puzzle drawing kernel: one pure SVG emitter drives both the paintable preview and the downloadable document, with PathSvg geometry, line width, presets, transparency, custom/recent colors and reset. It only stores cell-to-color paint, never solver legality.',
    usage: '<DrawCanvas elements={elements} viewBox="0 0 400 400" onDocumentChange={setExport} />',
  },
  {
    name: 'SimCaptureGroup',
    import: "import SimCaptureGroup, { type SimBridge } from '@/components/puzzle-image/SimCaptureGroup';",
    category: 'more',
    zh: '/sim 的「实时」捕获按钮组:PNG 截图 / SVG 截图(场景投影矢量导出 sim_svg_export)/ 录制 MP4(离线渲染 sim_export),附导出进度浮层。挂在图像面板内(PuzzleImageStudio)与不支持 spec 渲染的拼图侧栏两处 —— 截图能力覆盖 /sim 菜单全部拼图。引擎模块全部动态 import,不拖大 bundle。',
    en: "The /sim 'Live' capture row: PNG snapshot / SVG snapshot (scene-projection vector export, sim_svg_export) / MP4 recording (offline render, sim_export), plus the export-progress overlay. Mounted both inside the image panel (PuzzleImageStudio) and standalone for puzzles the spec renderer doesn't cover — capture works for every puzzle in the /sim menu. All engine modules are dynamically imported.",
    usage: '<SimCaptureGroup simBridge={simBridge} />',
  },
  {
    name: 'StackedBar',
    import: "import StackedBar, { type StackedSeg } from '@/components/StackedBar/StackedBar';",
    category: 'display',
    zh: '单行堆叠比例条:每段 flexGrow ∝ weight,自定义底色 + 居中标签(段太窄自动隐藏,仅留 tooltip),可选 onClick/dim/selected。/scramble/gen 十字分布 + /wca 姓名分布国家占比共用。',
    en: 'Single-row stacked proportion bar: each segment flexGrow ∝ weight, custom color + centered label (hidden when too narrow, tooltip kept), optional onClick/dim/selected. Shared by /scramble/gen cross distribution and /wca name-distribution country breakdown.',
    usage: '<StackedBar segments={[{key,weight,color,label}]} minLabelFrac={0.08} />',
    Demo: StackedBarDemo,
  },
  {
    name: 'CountryShareBar',
    import: "import CountryShareBar from '@/components/CountryShareBar/CountryShareBar';",
    category: 'display',
    zh: '「各国占比」条:在 StackedBar 上包一层,把 country_id→计数 画成国旗段(暖→冷渐变 + top12 折「其他」),点某国段选中/取消供上层按国筛选。分母优先用直方图总数(百分比准)。/scramble/stats 难度页各步数的国家分解在用。',
    en: 'Country-share bar: wraps StackedBar to render country_id→count as flag segments (warm→cool gradient, top-12 with an "Others" tail), click a country to select/clear for filtering. Denominator prefers the histogram total (accurate %). Used by the per-step country breakdown on /scramble/stats.',
    usage: '<CountryShareBar counts={{USA:128,China:74}} total={360} selected={sel} onSelect={setSel} isZh={isZh} />',
    Demo: CountryShareBarDemo,
  },
  {
    name: 'ChainExplorer',
    import: 'components/ChainExplorer.tsx',
    category: 'more',
    zh: 'mallard 式 FMC 分步还原链浏览器(EO→DR→HTR→FR→收尾)。Rust→WASM 链式求解,逐阶段轴 / 步数窗口 / 排除控制 + 单个共享 3D 播放器。需 WASM 求解器池,/scramble/analyzer 底部在用。',
    en: 'Mallard-style FMC step-chain explorer (EO→DR→HTR→FR→Finish). Rust→WASM chained solving with per-stage axis / length-window / exclude controls and one shared 3D player. Needs the WASM solver pool; mounted at the bottom of /scramble/analyzer.',
  },
  {
    name: 'AttemptsList',
    import: "import { AttemptsList } from '@/components/persons/sections/results/AttemptsList';",
    category: 'display',
    zh: 'WCA 成绩的「详细成绩」单元(选手页 ByCompList / ByEventView 与复盘页同构)。每把右对齐 + ao5 去括号占位 + 跨行同列对齐(布局走共享 wca-results/attempts-grid.css)。已复盘的把点击跳复盘,管理员编辑模式行内改值,没复盘的把跳 /recon/submit 预填。',
    en: 'The WCA "Attempts" cell (shared by the person page ByCompList / ByEventView and the recon page). Right-aligned solves + ao5 bracket placeholders + cross-row column alignment (layout from the shared wca-results/attempts-grid.css). A reconstructed solve links to its recon, admin edit-mode edits inline, a no-recon solve links to /recon/submit prefilled.',
    Demo: AttemptsListDemo,
    note: { zh: '点击行为需 reconLookup + 选手 / 比赛上下文;Demo 用 mock 数据,只展示对齐 + 括号占位。', en: 'Click behavior needs reconLookup + person / comp context; the demo uses mock data to show alignment + bracket placeholders only.' },
  },
  {
    name: 'AttemptsGrid',
    import: "import { AttemptsGrid } from '@/components/wca-results/AttemptsGrid';",
    category: 'display',
    zh: 'AttemptsList 的只读静态版 —— 同一份 wca-results/attempts-grid.css 网格(每把右对齐 + ao5 去尾括号占位 + 跨行同列小数点对齐),只传 attempts + eventId,无点击 / 编辑。不需要复盘跳转 / 行内编辑的地方(如 /wca/records 详细成绩列)用它,别再拼空格字符串。',
    en: 'Read-only static counterpart of AttemptsList — same wca-results/attempts-grid.css grid (right-aligned solves + ao5 bracket placeholders + cross-row decimal alignment), takes just attempts + eventId, no click / edit. Use it where recon links / inline edit are not needed (e.g. the /wca/records attempts column) instead of joining a space-separated string.',
    Demo: AttemptsGridDemo,
  },

  // ── 展开 / 切换 ─────────────────────────────────────────────────────────
  {
    name: 'MoreToggle',
    import: "import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';",
    category: 'toggle',
    zh: `通用「更多 / 收起」展开开关(文字 + 旋转 chevron),支持自定义 children、expanded / onToggle 或 onClick；as="summary" 保留原生 details 交互并默认过渡；按钮内容配合 MoreTogglePanel，axis="horizontal" 横向显露且不压缩内容，animate={false} 关闭过渡。`,
    en: `Generic More / Show-less expand toggle (label + rotating chevron) with custom children and expanded / onToggle or onClick; as="summary" animates native details; pair buttons with MoreTogglePanel. Use axis="horizontal" to reveal content without reflow, or animate={false} to disable motion.`,
    Demo: MoreToggleDemo,
    note: { zh: `折叠展开统一复用；不要使用原生三角形、字符箭头或重复实现。`, en: `Reuse for disclosures; do not use native triangles, character arrows, or separate implementations.` },
  },
  {
    name: 'AppearanceSettings',
    import: "import { AppearanceSettings, AppAppearanceSettings } from '@cuberoot/app-ui/appearance';",
    category: 'toggle',
    zh: `Web 与 App 共用的受控外观控件：跟随系统/浅色/深色、配色、强调色与 HEX、对比度及背景缩略图。AppAppearanceSettings 提供独立页面与返回入口；持久化与导航由宿主注入。`,
    en: `Controlled Web/App appearance controls: system/light/dark, palettes, accent and HEX, contrast, and background thumbnails. AppAppearanceSettings adds a page and back action; hosts inject persistence and navigation.`,
  },
  {
    name: 'AppearanceToggle',
    import: "import AppearanceToggle from '@/components/AppearanceToggle';",
    category: 'toggle',
    zh: `右上角统一的「外观」菜单,把明暗(系统 / 浅 / 深)和中国色配色合并成一份互斥单选下拉,外加一档正交的柔和度(降对比护眼),切换走 lib/theme 并持久化。`,
    en: `Unified top-bar Appearance menu merging system/light/dark and color palettes into one mutually-exclusive radio dropdown, plus an orthogonal softness (lower-contrast) switch; persists via lib/theme.`,
    note: { zh: `全站外观入口,合并了旧的 ThemeToggle 和 PaletteToggle,新代码用它而非那两个。`, en: `Site-wide appearance entry; replaces the separate ThemeToggle + PaletteToggle — prefer this.` },
  },
  {
    name: 'LangToggle',
    import: "import LangToggle from '@/components/LangToggle';",
    category: 'toggle',
    zh: `中英双语一键互换按钮(英文裸 URL、中文 /zh),单击翻到另一语言并按 Pattern B 改写路径;soft 模式只换语言不导航。`,
    en: `One-click EN/ZH locale flip (English bare URL, Chinese /zh) with Pattern B path rewrite; soft mode swaps language in place without navigating.`,
  },
  {
    name: 'LiquidGlassChips',
    import: "import LiquidGlassChips from '@/components/LiquidGlassChips';",
    category: 'toggle',
    zh: `全站分段选择器。并排切换同一内容区的视图、模式或筛选条件，按住或拖动时显示 Glisse 的玻璃透镜。`,
    en: `Site-wide segmented control for mutually exclusive views, modes, or filters. Hold or drag to lift Glisse’s glass lens.`,
  },
  {
    name: 'Scramble222ModePicker',
    import: "import Scramble222ModePicker from '@/components/Scramble222ModePicker';",
    category: 'toggle',
    zh: `网站端二阶持久化薄适配:localStorage 与跨标签同步留在 client，可视 UI 统一委托 TimerScramble222Config，类型/口径契约来自 @cuberoot/shared/timer。`,
    en: `Thin Web persistence adapter for 2x2: localStorage and cross-tab synchronization stay in the client, while all visible UI delegates to TimerScramble222Config and the type/style contract comes from @cuberoot/shared/timer.`,
  },
  {
    name: 'ScrambleIvyModePicker',
    import: "import ScrambleIvyModePicker from '@/components/ScrambleIvyModePicker';",
    category: 'toggle',
    zh: '枫叶 R L D B / R L U B 打乱类型，U 绕 UBL 角转动。',
    en: 'Ivy R L D B / R L U B scramble type; U turns about UBL.',
  },
  {
    name: 'ScrambleRediModePicker',
    import: "import ScrambleRediModePicker from '@/components/ScrambleRediModePicker';",
    category: 'toggle',
    zh: 'Redi「转体」BoolToggle，默认关闭并使用计时器同款打乱；开启生成有转体打乱，持久化选择并同步比赛模式缓存。',
    en: 'Redi Rotations BoolToggle, off by default for timer-style scrambles; persists the rotation preference and invalidates the competition cache.',
  },

  // ── 按钮 ────────────────────────────────────────────────────────────────
  {
    name: 'FollowStar',
    import: "import { FollowStar } from '@/components/CompFollow';",
    category: 'button',
    zh: `比赛关注「盯一下」星标按钮,三种形态(corner 卡片角标 / chip 行内小星 / inline 中号随文星),点击 onToggle 切换,未登录走 onRequireLogin。`,
    en: `Competition follow star button in three variants (corner overlay, inline chip, mid-size inline); clicking calls onToggle, and when logged out it routes to onRequireLogin.`,
    note: { zh: `比赛关注 UI 统一用此按钮 + 同文件 useCompFollows hook(server PG comp_follows 跨设备同步),别另写星标逻辑。`, en: `Use this button plus the same file's useCompFollows hook (server PG comp_follows, cross-device sync) for all comp-follow UI; don't reinvent star/follow logic.` },
  },

  // ── 输入与选择 ──────────────────────────────────────────────────────────
  {
    name: 'CountryPinButton',
    import: "import { CountryPinButton } from '@/components/CountryPinButton';",
    category: 'input',
    zh: '国家菜单的置顶与取消置顶按钮；登录后保持菜单展开，游客通过链接进入登录页并保留回跳网址。',
    en: 'Pin/unpin action that keeps country menus open for signed-in users; guests get a login link preserving the return URL.',
  },
  {
    name: 'CountryInput',
    import: "import { CountryInput } from '@cuberoot/timer-ui/country-input';",
    category: 'input',
    zh: `国家搜索 / 选择输入框,单选或多选(multi),带国旗、IME 安全、可限定范围、洲分组与计数,选中显示旗帜或 chip。`,
    en: `Country search/select input, single or multi-select, with flags, IME-safe typing, optional restrictTo, continent grouping and counts.`,
    note: { zh: `受控 value / onChange,multi 与 single 的 value 类型不同(string[] 对 string)。`, en: `Controlled value/onChange; value type differs between multi (string[]) and single (string).` },
  },
  {
    name: 'RegionPicker',
    import: "import { RegionPicker } from '@/components/RegionPicker/RegionPicker';",
    category: 'input',
    zh: `区域(全球 / 大洲 / 国家)选择器,单选或多选,带搜索框、洲图标和国旗;触发按钮显示当前选择。`,
    en: `Region picker (world / continent / country), single or multi-select, with search box, continent icons and flags; trigger shows current selection.`,
    note: { zh: `需传 isZh;restrictTo 给定可选国家列表,multi 与 single 的 value 类型不同。`, en: `Needs isZh; restrictTo supplies the selectable country list; value type differs between multi and single.` },
  },
  {
    name: 'EventSelect',
    import: "import { EventSelect } from '@/components/EventSelect/EventSelect';",
    category: 'input',
    zh: `WCA 项目下拉选择器,带项目图标和本地化名,可选「全部」项;从给定 events 列表里选单个项目。`,
    en: `WCA event dropdown selector with event icon and localized name, optional 'all' item; picks one event from a given events list.`,
    note: { zh: `旧调用的兼容入口，底层复用 PuzzlePicker；新的 WCA 筛选用 WcaEventSelector。`, en: `Compatibility entry built on PuzzlePicker; use WcaEventSelector for new WCA filters.` },
  },
  {
    name: 'RecordSelect',
    import: "import { RecordSelect } from '@/components/RecordSelect/RecordSelect';",
    category: 'input',
    zh: `WCA 纪录类型可编辑 combobox:格内键入过滤、静止显彩色 RecordBadge,提交值强制限定在选项列表内。`,
    en: `Editable combobox for WCA record types: type-to-filter, shows a colored RecordBadge at rest, commits only values from the option list.`,
  },
  {
    name: 'WheelPicker',
    import: "import { WheelPicker } from '@/components/WheelPicker/WheelPicker';",
    category: 'input',
    zh: `iOS 风格滚筒数字选择器,拖拽 / 惯性 / 滚轮选值,带 tick 音效震动、边界 clamp 与 onSettle 静止回调,业务无关。`,
    en: `iOS-style wheel/drum number picker with drag/inertia/scroll, tick sound + vibrate, boundary clamp and onSettle callback; business-agnostic.`,
    note: { zh: `renderSlot 要用 useCallback 稳定引用,否则每次 render 触发重填。`, en: `Wrap renderSlot in useCallback or every render refills the slots.` },
  },
  {
    name: 'SubsetColorPicker',
    import: "import { SubsetColorPicker } from '@/components/SubsetColorPicker/SubsetColorPicker';",
    category: 'input',
    zh: `打乱底色子集选择器:单个下拉,菜单里四档模式(六 / 四 / 双 / 单色)各摊一行切扇形色块,点色块 = 一次定模式和子集;配套 useSubsetSelection hook 推导子集 key。`,
    en: `Scramble bottom-color subset picker: one dropdown whose menu lays out all four modes (six/quad/dual/single) as rows of pie-segment swatches — a click sets both mode and subset; pairs with the useSubsetSelection hook that derives the subset key.`,
    note: { zh: `需配 useSubsetSelection 提供 sel 状态(两者同文件导出),选色逻辑别另写。`, en: `Requires useSubsetSelection (same file) for its sel state; don't reimplement the color logic.` },
  },
  {
    name: 'HighOrderNxNInput',
    import: "import HighOrderNxNInput from '@/components/HighOrderNxNInput';",
    category: 'input',
    zh: `高阶 NxN(8-300)数字输入框,合法值回调一次把 nxn<N> 加进事件列表,供打乱生成器两个模式共用。`,
    en: `High-order NxN (8-300) number input that fires onAdd(n) once a valid order is entered; shared by the scramble generator's two modes.`,
  },
  {
    name: 'F2lSolutionGroups',
    import: "import F2lSolutionGroups from '@/components/F2lSolutionGroups';",
    category: 'more',
    zh: '按实际 F2L 状态分组展示前段与入槽方法；播放完整公式，编辑时保留原始记录。',
    en: 'Groups F2L prefixes and insertions, plays full algorithms and preserves original records while editing.',
  },
  {
    name: 'AlgEditorProjectedInput',
    import: "import AlgEditorProjectedInput, { AlgEditorPrefix } from '@/components/AlgEditorProjectedInput';",
    category: 'input',
    zh: '只编辑公共前缀之后的部分，读取、保存与光标播放仍使用完整公式。',
    en: 'Edits the suffix after a shared prefix while exposing the complete algorithm and caret to the editor.',
  },
  {
    name: 'AlgEditor',
    import: "import AlgEditor from '@/components/AlgEditor';",
    category: 'input',
    zh: `多条公式行编辑器,二维(朝向 x 条数)结构,每行 AlgInput + 共享虚拟键盘,支持增删行、聚焦行驱动外部预览,ref 的 getValue() 取回 AlgEntry[][]。`,
    en: `Multi-row algorithm editor over a 2D (orientation x lines) structure; each row is an AlgInput with a shared on-screen keyboard, supports add/remove rows, focused-row preview hooks, and ref getValue() returns AlgEntry[][].`,
    note: { zh: `forwardRef 暴露 AlgEditorHandle.getValue(),配合 AlgInput / CubeKeyboardSection,主要给 admin 公式编辑。`, en: `Exposes AlgEditorHandle.getValue() via forwardRef; pairs with AlgInput / CubeKeyboardSection, mainly for admin alg editing.` },
  },
  {
    name: 'AlgInformation',
    import: "import AlgInformation from '@/components/AlgInformation';",
    category: 'input',
    zh: '当前完整公式的流信息和步数，复用统一公式分析与计步。',
    en: 'Generators and move count for the complete selected algorithm, using shared notation metrics.',
  },
  {
    name: 'AlgFormulaRow',
    import: "import AlgFormulaRow, { AlgFormulaReadRow } from '@/components/AlgFormulaRow';",
    category: 'input',
    zh: '公式展示、编辑和入槽分组共用的行布局；统一标签、文字和工具区尺寸。',
    en: 'Shared row layout for reading, editing and grouped insertions, with consistent tag, notation and action geometry.',
  },
  {
    name: 'AlgTagLabel',
    import: "import AlgTagLabel from '@/components/AlgTagLabel';",
    category: 'input',
    zh: '公式标签图标:复用单手、脚拧、最少步、五阶项目图标和键盘图标,单手显示左右标记,自定义标签保留名称。',
    en: 'Algorithm tag icons reuse event artwork and the keyboard icon, with explicit left/right hand markers and text for custom tags.',
  },
  {
    name: 'AlgInput',
    import: "import AlgInput from '@/components/AlgInput';",
    category: 'input',
    zh: `单个公式输入框,markable=false 时是 textarea 纯文本、true 时是 contenteditable 支持手法标签,内置自动空格 / 标点规整,移动端屏蔽系统键盘改走站内键盘。`,
    en: `Single algorithm input: a plain textarea when markable=false, a contenteditable div with finger-trick marks when true; built-in auto-spacing/punctuation normalization, suppresses the system keyboard on mobile in favor of the in-site keyboard.`,
    note: { zh: `公式输入统一走它,别另写 textarea;forwardRef 暴露 AlgInputHandle(getText / getHtml / getCaretIndex 等)。`, en: `Single entry for alg input fields; don't roll your own textarea. Exposes AlgInputHandle (getText/getHtml/getCaretIndex...) via forwardRef.` },
  },
  {
    name: 'CubeVirtualKeyboard',
    import: "import CubeVirtualKeyboard from '@/components/CubeVirtualKeyboard';",
    category: 'input',
    zh: `魔方公式专用虚拟键盘:双页(符号 + QWERTY)、长按变体、滑动 / 双击手势、公式联想、可选记号弹层,通过 ref 写入外部编辑器。`,
    en: `Cube-notation virtual keyboard: two pages (symbols + QWERTY), long-press variants, swipe/double-tap gestures, alg suggestions, optional marks popup; writes to an external editor via ref.`,
    note: { zh: `必须传 target ref(textarea 或 contenteditable),否则键入无落点。`, en: `Requires a target ref (textarea/contenteditable) to receive input.` },
  },
  {
    name: 'CubeKeyboardSection',
    import: "import CubeKeyboardSection from '@/components/CubeKeyboardSection';",
    category: 'input',
    zh: `魔方虚拟键盘的包装层:桌面默认收起并给展开按钮,移动端强制打开,内部渲染 CubeVirtualKeyboard。`,
    en: `Wrapper for the cube virtual keyboard: collapsed with a toggle button on desktop, force-open on mobile; renders CubeVirtualKeyboard inside.`,
    note: { zh: `需传目标 textarea / contenteditable 的 ref 才能输入。`, en: `Needs a target textarea/contenteditable ref to type into.` },
  },
  {
    name: 'OnScreenKeyboard',
    import: "import OnScreenKeyboard from '@cuberoot/timer-ui/practice/OnScreenKeyboard';",
    category: 'input',
    zh: `识别训练的答题键盘:按钮列表由调用方给(PLL 21 个名字 / OLL 57 个编号),点击提交并给绿 / 红正误反馈,列数随宽度自适应。`,
    en: `Recognition answer keyboard: the caller supplies the buttons (21 PLL names / 57 OLL numbers); tapping submits and flashes green/red, column count adapts to width.`,
    note: { zh: `按钮取自 lib/recognize-sets;显隐由调用方决定,组件本身不读 store。`, en: `Buttons come from lib/recognize-sets; the caller decides visibility — the component reads no store.` },
  },
  {
    name: 'ReconAutofill',
    import: "import ReconAutofill from '@/components/ReconAutofill/ReconAutofill';",
    category: 'input',
    zh: `复盘解法 textarea 的 cubedb 式自动补全,Tab 弹出阶段注释 / 公式候选并基于打乱后魔方状态推断,挂在复盘提交表单上。`,
    en: `cubedb-style autofill for the recon solution textarea: Tab opens step-comment/alg suggestions derived from the cube state; attaches to the recon submit form.`,
    note: { zh: `需调用方传 textareaRef、value / setValue 与 scramble;依赖 alg 库与状态识别工具。`, en: `Caller must pass textareaRef, value/setValue and scramble; relies on the alg library and state-detection utils.` },
  },

  // ── 徽章与图标 ──────────────────────────────────────────────────────────
  {
    name: 'CopySuccessIcon',
    import: "import { CopySuccessIcon } from '@/components/CopySuccessIcon';",
    category: 'display',
    zh: '复制成功后显示的绿色对勾，可与 useCopy 搭配。',
    en: 'Green checkmark shown after copying succeeds. Pairs with useCopy.',
    usage: '{copied && <CopySuccessIcon />}',
    Demo: () => <CopySuccessIcon />,
  },
  {
    name: 'SortArrow',
    import: "import { SortArrow } from '@/components/SortArrow';",
    category: 'display',
    zh: `全站统一的表头排序箭头(↑/↓):仅当前排序列显示、方向跟随 dir、放表头文字右侧。新表格表头排序一律用它,禁再用 ChevronUp/ChevronDown(^ 形)或 ChevronsUpDown 自造。`,
    en: `The site-wide table-header sort arrow (↑/↓): shown only on the active column, direction follows dir, placed to the right of the header text. Use it for all sortable headers — never hand-roll with ChevronUp/ChevronDown or ChevronsUpDown.`,
    usage: "<th><button onClick={() => toggle('rank')}>名次 <SortArrow active={sort.key === 'rank'} dir={sort.dir} /></button></th>",
    Demo: SortArrowDemo,
  },
  {
    name: 'UnofficialMark',
    import: "import { UnofficialMark } from '@/components/UnofficialMark';",
    category: 'badge',
    zh: `跟在指标标签后的小上标「非官方」,带 tooltip,用于多盲平均(Mo3)等 WCA 不追踪的统计。`,
    en: `A small superscript 'unofficial' badge with tooltip, placed after a metric label for WCA-untracked stats like Multi-Blind average (Mo3).`,
    Demo: UnofficialMarkDemo,
  },

  // ── 展示与可视化 ────────────────────────────────────────────────────────
  {
    name: 'TeX',
    import: "import { TeX } from '@/components/math/Tex';",
    category: 'display',
    zh: `KaTeX 行内公式渲染,传 LaTeX 源字符串(src)即出;同文件还有块级 TeXBlock 和自动识别数学片段的 MathText。`,
    en: `Inline KaTeX renderer that takes a LaTeX source string (src); the file also exports block-level TeXBlock and the auto-detecting MathText.`,
    Demo: TeXDemo,
  },
  {
    name: 'Tooltip',
    import: "import { Tooltip } from '@/components/Tooltip';",
    category: 'display',
    zh: '按钮或链接的短提示。悬停半秒或聚焦时显示，按 Esc 关闭。',
    en: 'Short labels for buttons and links. Hover for half a second or focus to show. Press Esc to dismiss.',
    Demo: () => <Tooltip content={tr({ zh: '听写', en: 'Dictate' })}>{(tip) => <button type="button" {...tip}>{tr({ zh: '悬停或聚焦', en: 'Hover or focus' })}</button>}</Tooltip>,
  },
  {
    name: 'InfoTooltip',
    import: "import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';",
    category: 'display',
    zh: `点击展开的小说明 popover:Info(或自定义)图标触发,content 按 \\n 逐行渲染,点外面 / Esc 关,兼桌面 + 移动。`,
    en: `Click-toggle info popover: Info (or custom) icon trigger, content rendered line-by-line on \\n, closes on outside-click/Esc; works on desktop and mobile.`,
    Demo: InfoTooltipDemo,
  },
  {
    name: 'PuzzleSVG',
    import: "import { PuzzleSVG } from '@/components/PuzzleSVG';",
    category: 'display',
    zh: `渲染 SQ1 / megaminx / pyraminx / skewb 的静态 2D 平面图或顶视图,可传 alg / case 打乱,用来展示某个状态。`,
    en: `Renders static 2D net / top-view SVGs for SQ1/megaminx/pyraminx/skewb from an alg or case; use to show a puzzle state.`,
    note: { zh: `依赖 sr-puzzlegen,运行时动态 import。iso 用法请改用 EnginePuzzleSVG(sr 退役中,只剩 top/net 形态留守)。`, en: `Lazy-imports sr-puzzlegen at runtime. For iso use EnginePuzzleSVG instead (sr is being retired; only top/net forms remain here).` },
  },
  {
    name: 'EnginePuzzleSVG',
    import: "import { EnginePuzzleSVG } from '@/components/EnginePuzzleSVG';",
    category: 'display',
    zh: `SQ1 / megaminx / pyraminx / skewb 的 iso 静态图,/sim 引擎 headless 渲染(与 live sim 同观感),传 alg / case;替代 PuzzleSVG 的 iso 用法。`,
    en: `Static iso SVGs for SQ1/megaminx/pyraminx/skewb rendered headlessly by the /sim engine (same look as the live sim) from an alg or case; replaces PuzzleSVG's iso use.`,
    note: { zh: `引擎懒 import + 模块级 SVG 缓存;top / net 形态仍走 PuzzleSVG / 服务端。`, en: `Lazy-imports the engine + module-level SVG cache; top/net forms stay on PuzzleSVG / the server.` },
  },
  {
    name: 'CubingPreview',
    import: "import CubingPreview from '@/components/CubingPreview';",
    category: 'display',
    zh: `按事件 id 渲染打乱预览图,NxN / pyra / skewb / clock 走 cubing.js TwistyPlayer,SQ1 / megaminx 走自有 SVG,用在计时器 / 对战展示当前打乱。`,
    en: `Renders a scramble preview by event id (TwistyPlayer for NxN/pyra/skewb/clock, in-house SVG for SQ1/megaminx); use in /timer to show the current scramble.`,
    note: { zh: `未知事件渲染为空;cubing.js 按需懒加载。`, en: `Unknown events render nothing; cubing.js is lazy-loaded.` },
  },
  {
    name: 'WcaPersonTeamBadge',
    import: "import { WcaPersonTeamBadge } from '@/components/WcaPersonTeamBadge';",
    category: 'display',
    zh: '按 WCA ID 显示当前战队的彩色 logo，自定义战队显示名称；批量请求、缓存及编辑后同步由共享目录处理。PersonLink 默认附带此标志。',
    en: 'Shows the recorded current team by WCA ID with a color logo or custom team name. Shared directory batches requests, caches results and synchronizes edits. Included in PersonLink by default.',
    usage: '<WcaPersonTeamBadge wcaId="2023GENG02" />',
  },
  {
    name: 'WcaInstitutionSelect',
    import: "import { WcaInstitutionSelect } from '@/components/WcaInstitutionSelect';",
    category: 'input',
    zh: '学生培训机构选择器，独立于老师与战队；批量目录来自 useWcaInstitutions。',
    en: 'Select a student’s training institution independently of teacher and team, using useWcaInstitutions.',
  },
  {
    name: 'CubingBrandLabel',
    import: "import { CubingBrandLabel } from '@/components/CubingBrandLabel';",
    category: 'display',
    zh: '魔方厂商品牌图标与名称。GAN、魔域、奇艺共用公共素材，自定义名称保持纯文字，图标保留品牌原色。',
    en: 'Cubing manufacturer logo and name. GAN, MoYu and QiYi use shared public assets; custom names remain text-only. Logos retain their original brand colors.',
    usage: '<CubingBrandLabel name="GAN" />',
  },
  {
    name: 'CubeRootLogo',
    import: "import CubeRootLogo from '@/components/CubeRootLogo';",
    category: 'display',
    zh: `品牌 logo + 主页链接,随明暗主题切换深浅版本,用在 timer / battle 等顶栏。`,
    en: `Brand logo wrapped in a home link that swaps light/dark variants with the theme; use in top bars like /timer.`,
  },
  {
    name: 'NotationLine',
    import: "import NotationLine, { useNotationCases } from '@cuberoot/timer-ui/recon/NotationLine';",
    category: 'display',
    zh: '计时器与复盘共用的整行展示：状态图、缩进、色块、公式链接、观察朝向和无损光标偏移。调用方仅提供动作交互和数据。',
    en: 'Shared notation row for timer and recon: diagrams, indentation, color chips, case links, inspection orientation and lossless cursor offsets. Hosts supply data and move interactions.',
  },
  {
    name: 'SolutionView',
    import: "import SolutionView from '@/components/SolutionView';",
    category: 'display',
    zh: `只读展示复盘解法文本,高亮阶段注释,点击或方向键移动虚拟光标并同步外部播放器进度,用在复盘详情 / 编辑页。`,
    en: `Read-only solution text view with highlighted step comments and a virtual caret that scrubs a linked player on click/arrow keys; use on recon detail/edit pages.`,
    note: { zh: `需调用方通过 playerRef 传入一个播放器实例。`, en: `Caller must pass a player instance via playerRef.` },
  },
  {
    name: 'ReconLineDiagrams',
    import: "import { useReconLineDiagrams, ReconLineDiagramProvider } from '@/components/ReconLineDiagrams';",
    category: 'display',
    zh: '复盘详情和计时器共用的行首状态图：累计执行前状态、F2L 遮罩、顶层平面图及公式链接。',
    en: 'Shared pre-line cube diagrams for recon and timer: accumulated setup, F2L masks, last-layer plans and case links.',
  },
  {
    name: 'ReconCaseLink',
    import: "import ReconCaseLink from '@/components/ReconCaseLink';",
    category: 'display',
    zh: '复盘和计时器共用的公式链接，点击原地打开 AlgCaseView 详情弹窗，保留完整页面入口。',
    en: 'Shared recon and timer case link opening AlgCaseView in a dialog with a full-page link.',
  },
  {
    name: 'TwistySection',
    import: "import TwistySection from '@/components/TwistySection';",
    category: 'display',
    zh: `cubing.js TwistyPlayer 封装,接 puzzle / scramble / alg 播放动画,支持点击转面、拖拽整体转、字母面提示,主力 3D 播放器。`,
    en: `cubing.js TwistyPlayer wrapper taking puzzle/scramble/alg with tap-to-twist, drag-to-rotate, and face-letter hints; the primary 3D player.`,
    note: { zh: `动态加载 cubing.js;依赖同目录 FaceOverlay 与 css。`, en: `Lazy-loads cubing.js; depends on sibling FaceOverlay + css.` },
  },
  {
    name: 'CuberReconPlayer',
    import: "import CuberReconPlayer from '@cuberoot/timer-ui/CuberReconPlayer';",
    category: 'display',
    zh: `用 /sim 的 cuber WebGL 引擎做的只读 NxN 复盘播放器,常驻背视图 + 播放 / 步进 / 拖条,作为 TwistySection 的 NxN 替代。`,
    en: `Read-only NxN recon player on /sim's cuber WebGL engine with an always-on back view and play/step/scrub controls; an NxN alternative to TwistySection.`,
    note: { zh: `懒加载 three + /sim cuber World;可选 playerRef 暴露光标同步句柄。`, en: `Lazy-loads three + the /sim cuber World; optional playerRef exposes a caret-sync handle.` },
  },
  {
    name: 'Sq1ReconPlayer',
    import: "import Sq1ReconPlayer from '@/components/Sq1ReconPlayer';",
    category: 'display',
    zh: `用 cuber WebGL 引擎做的只读 Square-1 复盘播放器,带播放 / 步进 / 拖条和可选背视图,SQ1 专用(cubing.js 画 SQ1 不行)。`,
    en: `Read-only Square-1 recon player on the cuber WebGL engine with play/step/scrub and optional back view; for SQ1 (cubing.js renders SQ1 poorly).`,
    note: { zh: `懒加载 three + /sim cuber World;可选 playerRef 暴露光标同步句柄。`, en: `Lazy-loads three + the /sim cuber World; optional playerRef exposes a caret-sync handle.` },
  },
  {
    name: 'FtoReconPlayer',
    import: "import FtoReconPlayer from '@/components/recon/FtoReconPlayer';",
    category: 'display',
    zh: `复用 /sim FTO WebGL 引擎和 EIF 分组记号桥的只读复盘播放器,宽转、层转、整体转、顶点转和宏都保持一个记号一步。`,
    en: `Read-only reconstruction player reusing the /sim FTO WebGL engine and grouped EIF notation bridge; wide, slice, whole-puzzle, vertex and macro turns each remain one notation step.`,
    note: { zh: `共用 ReconPlayerBase 和 PlaybackBar;可选 playerRef 暴露光标同步句柄。`, en: `Shares ReconPlayerBase and PlaybackBar; optional playerRef exposes a caret-sync handle.` },
  },
  {
    name: 'Sq1StateSvg',
    import: "import { Sq1StateSvg } from '@/components/Sq1StateSvg';",
    category: 'display',
    zh: `Square-1 状态静态图，复用站内 SQ1 SVG，可显示整颗或只裁上层。`,
    en: `Static Square-1 state diagram using the shared SQ1 SVG renderer, with full-puzzle and top-layer modes.`,
  },
  {
    name: 'AlgorithmReplyCard',
    import: "import { AlgorithmReplyCard } from '@/components/AlgorithmReplyCard';",
    category: 'display', zh: 'Agent 与拍照识别共用的状态图、名称和可复制公式。', en: 'Shared diagram, name and copyable algorithm for assistant and photo replies.',
  },
  {
    name: 'AssistantAlgorithmCards',
    import: "import AssistantAlgorithmCards from '@/components/AssistantAlgorithmCards';",
    category: 'display', zh: 'Agent 的公式卡片列表、显示模式与后续查询。', en: 'Assistant algorithm cards, display modes and follow-up queries.',
  },
  {
    name: 'CaseThumb',
    import: "import { CaseThumb } from '@/components/CaseThumb';",
    category: 'display',
    zh: `任意 (puzzle, set, case) 的统一缩略图入口,按 puzzle 自动选渲染器(SQ1 走服务端 svg、金字塔 / 斜转 / 五魔走 PuzzleSVG、其余走 VisualCube)并按 set 选视图与遮罩。`,
    en: `Single entry for any (puzzle, set, case) thumbnail: auto-picks the renderer per puzzle (server SVG for SQ1, PuzzleSVG for pyraminx/skewb/megaminx, VisualCube otherwise) and chooses view/mask per set.`,
    note: { zh: `画公式案例缩略图统一用它,别手拼 VisualCube / PuzzleSVG 选择逻辑。`, en: `Use this for alg-case thumbnails; don't hand-wire the VisualCube/PuzzleSVG selection logic yourself.` },
  },
  {
    name: 'DoubleZbllThumb',
    import: "import { DoubleZbllThumb } from '@/app/[lang]/alg/_trainer/trainer-components';",
    category: 'display',
    zh: '双底训练主屏与历史卡片共用的顶底识别图，从同一条完整打乱本地渲染，底层按 x2 翻转。',
    en: 'Top and bottom recognition views shared by Double ZBLL exercises and history, rendered locally from one full scramble with x2 for the bottom.',
  },
  {
    name: 'AlgCaseRelationCards',
    import: "import { AlgCaseRelationCards } from '@/components/AlgCaseRelationCards';",
    category: 'more',
    zh: `公式详情页共用的原始、镜像、逆关系缩略图行，统一 CaseThumb、当前态与链接或切换交互。`,
    en: `Shared origin, mirror, and inverse thumbnail row for algorithm details, with canonical CaseThumb rendering and navigation states.`,
    note: { zh: `F2L 精简详情与 PLL 等富元数据详情共用同一结构。`, en: `Shared by lean F2L and metadata-rich PLL detail layouts.` },
  },
  {
    name: 'RecognizeTrainer',
    import: "import RecognizeTrainer from '@/components/RecognizeTrainer';",
    category: 'more',
    zh: `通用观察命名训练流程,由 algSetId 选择题库,可传 guideHref 接回对应介绍页。`,
    en: `Shared recognition and naming drill flow selected by algSetId, with an optional guideHref back to its guide page.`,
  },
  {
    name: 'WcaRecordRowsTable',
    import: "import { WcaRecordRowsTable } from '@/components/wca-records/WcaRecordRowsTable';",
    category: 'more',
    zh: 'WCA 纪录明细标准表，统一类型、项目、成绩、选手、老师、比赛、日期和每把成绩列。',
    en: 'Canonical WCA record-detail table for type, event, result, person, teacher, competition, date, and attempts.',
  },
  {
    name: 'CompCell',
    import: "import { CompCell } from '@/components/CompCell/CompCell';",
    category: 'display',
    zh: `行内小单元:国旗 + 本地化比赛名,从 compId 推导国旗与中文名,适合在表格 / 列表里紧凑显示一场比赛(noFlag 可去旗)。`,
    en: `Inline cell showing a country flag plus localized competition name, deriving flag and Chinese name from compId; good for compactly showing one comp in tables/lists (noFlag drops the flag).`,
    note: { zh: `比赛名一律走 localizeCompName,别直接渲染原始 c.name。date 必填:同行/同卡已显示日期就传进去(名字里重复的年号会被剥掉),没显示年份的地方传 null。`, en: `Always localize via localizeCompName; don't render the raw c.name. The date prop is required: pass the date already shown in the same row/card (the duplicate year is stripped from the name), or null where no year is shown.` },
  },
  {
    name: 'MonthGrid',
    import: "import MonthGrid from '@/components/MonthGrid';",
    category: 'display',
    zh: `通用月历网格:给定年 / 月生成周行(可设周一 / 周日起始,前后跨月补满整周),通过 renderDay 等 render-prop 自定义每格内容,calendar / globe 等日历视图复用。`,
    en: `Generic month-grid calendar: builds week rows for a given year/month (Mon/Sun start, padding cross-month days to full weeks) and customizes each cell via renderDay render-props; reused by calendar/globe views.`,
    note: { zh: `纯展示骨架,需要日历布局时复用它(同文件还导出 getMonthWeeks 纯函数),别另写排周逻辑。`, en: `Pure layout skeleton; reuse it (and the exported getMonthWeeks helper) for calendar layouts instead of rewriting week-laying logic.` },
  },
  {
    name: 'ChangedResultValue',
    import: "import { ChangedResultValue } from '@/components/persons/sections/results/ChangedResultValue';",
    category: 'display',
    zh: `把一个被变更的旧成绩值渲染成划线 <s>(带提示),用在成绩表当前值之前;同文件 ResultChangeChain 依次划掉整条变更链的历次旧值。`,
    en: `Renders a single changed old result value as a struck-through <s> (with tooltip) before the current value in result tables; the sibling ResultChangeChain strikes through a whole chain of historical old values.`,
  },
  {
    name: 'SolveValue',
    import: "import { SolveValue } from '@/components/persons/sections/results/SolveValue';",
    category: 'display',
    zh: `渲染单次成绩值,有罚时则拆成 base + 上标小角标(如 1.00⁺²),否则原样输出;format 由调用方传入。`,
    en: `Renders a single solve value, splitting into base plus a superscript penalty badge (e.g. 1.00 plus 2) when a penalty is present, otherwise verbatim; the format function is passed by the caller.`,
  },
  {
    name: 'FeedbackConversation',
    import: "import FeedbackConversation from '@/components/FeedbackConversation';",
    category: 'display',
    zh: `反馈对话面板,按 GitHub issue 式来回渲染往来气泡并提供回复框,挂载即拉线程并标记已读;用在 /feedback 与 /feedback/admin。`,
    en: `Feedback conversation panel rendering a GitHub-issue-style back-and-forth thread with a reply box, fetching the thread and marking it read on mount; used on /feedback and /feedback/admin.`,
    note: { zh: `需传 feedbackId,可选 onActivity 回调。`, en: `Takes feedbackId, with an optional onActivity callback.` },
  },

  // ── 导航与链接 ──────────────────────────────────────────────────────────
  {
    name: 'WorkspaceProvider',
    import: "import { WorkspaceProvider, WorkspaceShell, Reports } from '@app-foundation/workspace-ui';",
    category: 'nav',
    zh: '工作台共享布局与工作记录；宿主注入自己的 API、路由、品牌和控件，账号与数据保持独立。',
    en: 'Shared workspace shell and reports; hosts inject their own API, routing, brand and controls, with independent identities and data.',
  },
  {
    name: 'SettingsPanel',
    import: "import SettingsPanel from '@/components/account/SettingsPanel';",
    category: 'nav',
    zh: '账号页与聊天设置共用的分类面板，保留通用设置切换前的账号表单。',
    en: 'Shared account-page and chat settings panel retaining account forms while browsing General.',
  },
  {
    name: 'AccountSettings',
    import: "import AccountSettings from '@/components/account/AccountSettings';",
    category: 'nav',
    zh: '唯一账户内容实现，包含资料、登录绑定、注销及个人入口。',
    en: 'Single account implementation for profile, sign-in, linking, deletion and personal resources.',
  },
  {
    name: 'AccountCardGrid',
    import: "import AccountCardGrid from '@/components/account/AccountCardGrid';",
    category: 'nav',
    zh: '账户资源列表，沿用管理员排序与各账号可见权限。',
    en: 'Account resource list preserving administrator ordering and per-account entry permissions.',
  },
  {
    name: 'ChatAccountMenu',
    import: "import ChatAccountMenu from '@/components/ChatAccountMenu';",
    category: 'nav',
    zh: '聊天侧栏底部头像菜单，复用 CompactSelect，提供设置和退出登录。',
    en: 'Bottom avatar menu in the chat sidebar, using CompactSelect for settings and sign-out.',
  },
  {
    name: 'WcaAuth',
    import: "import WcaAuth from '@/components/WcaAuth';",
    category: 'nav',
    zh: `全站 WCA 登录 / 账号控件:未登录显示钥匙图标登录按钮,已登录显示头像链到个人主页。`,
    en: `Global WCA login/account control: key-icon login button when logged out, avatar linking to the user hub when logged in.`,
    note: { zh: `依赖 auth-store(登录态)+ WCA OAuth,需页面 / 全局上下文。`, en: `Depends on auth-store + WCA OAuth, needs app context.` },
  },
  {
    name: 'IframePage',
    import: "import IframePage from '@/components/IframePage';",
    category: 'nav',
    zh: `通用 iframe 包装页,带标题栏全屏嵌入未迁移的上游模块或独立应用;同源模块会把跨树 / 链接交给顶层路由,独立应用可显示新标签页入口。`,
    en: `Generic full-screen iframe wrapper for un-ported modules or standalone apps; same-origin links can be retargeted to the top frame, while standalone apps can expose a new-tab entry.`,
  },
  {
    name: 'Paginator',
    import: "import Paginator from '@/components/wca-stats/Paginator';",
    category: 'nav',
    zh: `通用分页控件:上一页 / 下一页箭头、可输入跳转的页码框(带钳制)和每页条数下拉;长列表分页时用。`,
    en: `Generic pagination control with prev/next arrows, a typeable clamped page-number input, and a page-size dropdown; used to page through long lists.`,
    note: { zh: `受控组件,page / size 由父级持有,通过 onPageChange / onSizeChange 回报。`, en: `Controlled component; the parent owns page/size and receives onPageChange/onSizeChange callbacks.` },
  },

  // ── 更多:数据驱动 / 需上下文 ───────────────────────────────────────────
  {
    name: 'SortableCard',
    import: "import SortableCard from '@/components/SortableCard';",
    category: 'more',
    zh: `dnd-kit 卡片排序包装，管理员模式显示统一拖动手柄，普通模式保留原卡片。`,
    en: `Shared dnd-kit card wrapper with the standard admin drag handle and a passive non-admin mode.`,
    note: { zh: `需放在 DndContext 与 SortableContext 中。`, en: `Must be nested inside DndContext and SortableContext.` },
  },
  {
    name: 'AlgCategoryView',
    import: "import AlgCategoryView from '@/components/AlgCategoryView';",
    category: 'more',
    zh: `公式库分类页主体,按 (puzzle, set, subgroup) 加载公式渲染分组案例卡片网格、朝向切换、点击展开 3D 动画、社区另解,管理员另有新增 / 编辑 / 校验 / 拖拽排序。`,
    en: `Algorithm-set category page body: loads alg data for a (puzzle, set, subgroup), renders grouped case cards with orientation tabs, click-to-expand 3D playback, community algs, plus admin add/edit/validate/drag-reorder.`,
    note: { zh: `页面级组件,需要后端公式数据和路由参数,无法独立渲染。`, en: `Page-level component; needs backend alg data and route params, not standalone.` },
  },
  {
    name: 'CommunityAlgs',
    import: "import CommunityAlgs from '@/components/CommunityAlgs';",
    category: 'more',
    zh: `单个案例下的社区投稿公式列表,登录用户可添加公式与标签(保存前 cubing.js 校验),作者和管理员可编辑 / 删除,管理员还能改 caseName 把公式转到别的案例;allowAdd 可隐藏新增入口。`,
    en: `Community-submitted algs for one case: logged-in users can add algs and tags (cubing.js-validated on save), authors and admins edit/delete, admins can re-target the caseName, and allowAdd can hide the add control.`,
    note: { zh: `需登录态、submissions 数据和 onPatch 回写,由 AlgCategoryView 按 case 切分喂入,无法独立渲染。`, en: `Needs auth login, submissions data and an onPatch writer; fed per-case by AlgCategoryView, not standalone.` },
  },
  {
    name: 'TrainingFeedbackOverlay',
    import: "import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';",
    category: 'display',
    zh: '魔方训练舞台共用的答题反馈层：答对显示绿色对勾，答错显示错号，不拦截指针交互。',
    en: 'Shared answer overlay for puzzle-training stages: a green check for correct answers and an X for wrong answers, without intercepting pointer input.',
    usage: '<TrainingFeedbackOverlay kind={result} correctLabel="Correct" wrongLabel="Wrong" />',
  },
  {
    name: 'AlgPlayer',
    import: "import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';",
    category: 'more',
    zh: `内联 3D 魔方动画预览,播放给定 (alg, puzzle, set, setup)。默认按魔方分流:NxN 和 SQ1 走站内 /sim 引擎,其余走懒加载的 cubing.js;教学场景可指定从复原态自动循环。支持固定尺寸或 fillPane 撑满父容器。`,
    en: `Inline animated 3D cube preview for a given (alg, puzzle, set, setup). By default NxN and SQ1 use the in-house /sim engine while other puzzles lazy-load cubing.js; teaching views can start solved and auto-loop. Fixed size or fillPane.`,
    note: { zh: `engine="twisty" 可钉死走 cubing.js;FTO 因 EIF 宏文法始终走自有播放器。各引擎都通过 forwardRef 的 getPlayer() 提供 admin 光标同步。`, en: `Pass engine="twisty" to force cubing.js; FTO always uses its EIF-native player because its macros are a different grammar. Every engine exposes the admin caret-sync handle through getPlayer().` },
  },
  {
    name: 'AlgSimPlayer',
    import: "import AlgSimPlayer from '@/components/AlgPlayer/AlgSimPlayer';",
    category: 'more',
    zh: `公式动画的 /sim 引擎版:NxN、SQ1、金字塔和斜转可用;setup 瞬时落位、逐步播放、进度条可拖,NxN 和 SQ1 复用 /sim 的阶段遮罩。一般不直接用 —— 走 AlgPlayer 的分流。`,
    en: `The /sim-engine alg animation for NxN, SQ1, Pyraminx, and Skewb: setup lands instantly, moves play one at a time, the scrubber seeks, and NxN/SQ1 stage masks reuse /sim stickering. Usually reached through AlgPlayer rather than directly.`,
    note: { zh: `拖拽只转视角(paintMode + orbitSceneFree),不会转层改状态;转速改的是引擎模块级全局 timing.frames,卸载时还回去。`, en: `Dragging only orbits the view (paintMode + orbitSceneFree) — it can never twist a layer; the turn speed writes the engine-global timing.frames and restores it on unmount.` },
  },
  {
    name: 'AlgPlaybackControls',
    import: "import AlgPlaybackControls from '@/components/AlgPlayer/AlgPlaybackControls';",
    category: 'more',
    zh: `公式播放器共用的逐步控制条:起点、前后一步、播放暂停、终点、进度拖动与步数。由父级持有播放状态,FTO 与 /sim 引擎播放器共用。`,
    en: `Shared step controls for algorithm players: start, previous/next, play/pause, end, scrubber, and step count. The parent owns playback state; shared by the FTO and /sim-engine players.`,
  },
  {
    name: 'MoveNotationDemo',
    import: "import MoveNotationDemo from '@/components/MoveNotationDemo/MoveNotationDemo';",
    category: 'more',
    zh: `转动记号教学组件:一个常驻 AlgPlayer 配一组记号按钮,点选后从复原态自动循环对应转动,并提供进入完整 /sim 的真链接。列表和紧凑网格两种布局。`,
    en: `Move-notation teaching component: one persistent AlgPlayer plus a symbol selector. Selection auto-loops from solved and includes a real link into the full /sim. Supports list and compact-grid layouts.`,
  },
  {
    name: 'ArticleAlgEmbed',
    import: "import ArticleAlgEmbed from '@/components/article/ArticleAlgEmbed';",
    category: 'more',
    zh: `文章正文里的内联公式动画嵌入,对不可信作者输入做保守记号白名单校验,通过后懒加载 TwistySection 播放,校验失败渲染 null。`,
    en: `Inline alg-animation embed for article bodies: validates untrusted author input against a conservative cube-notation whitelist, then lazy-loads TwistySection; renders null if validation fails.`,
    note: { zh: `供文章 markdown 的 :alg[] directive 用;不要把未校验字符串传进 player。`, en: `Used by the article markdown :alg[] directive; never pass an unvalidated string into the player.` },
  },
  {
    name: 'ArticleCubeEmbed',
    import: "import ArticleCubeEmbed from '@/components/article/ArticleCubeEmbed';",
    category: 'more',
    zh: `文章正文里的静态魔方状态图嵌入,对作者传的 alg / setup / view / mask / size 做白名单校验和尺寸 clamp(32-512),非法记号退化成已解魔方。`,
    en: `Static cube-state image embed for article bodies: whitelist-validates author-supplied alg/setup/view/mask/size and clamps size (32-512), degrading bad notation to the solved cube.`,
    note: { zh: `供文章 markdown 的 :cube[] directive 用,底层是 VisualCube。`, en: `Used by the article markdown :cube[] directive; backed by VisualCube.` },
  },
  {
    name: 'DiscussionComposer',
    import: "import { DiscussionComposer } from '@/components/Discussion';",
    category: 'more',
    zh: `评论 / 另解共用的 UI 原子集,导出 YouTube 风格提交框 DiscussionComposer、编辑框 DiscussionEditBox、作者名 AuthorName、作者元信息条 UserHeadline、三点菜单 ItemMenu、头像 fallback UserAvatarFallback。AuthorName 优先以站内用户 ID 打开好友入口，只有缺少站内 ID 的真实 WCA 选手才使用 WCA 外链；头像复用 UserContactLink。`,
    en: `Shared comment/alt-solution UI atoms: exports the YouTube-style composer DiscussionComposer, edit box DiscussionEditBox, author name AuthorName, author meta line UserHeadline, kebab menu ItemMenu, and avatar fallback UserAvatarFallback. AuthorName opens the shared contact entry for site users and keeps WCA links only when no site user ID is known. Avatars reuse UserContactLink.`,
    note: { zh: `多组件原子集(无默认导出),按需具名引入;Composer / UserHeadline 依赖 auth store。`, en: `A multi-component atom set (no default export); import members by name. Composer/UserHeadline depend on the auth store.` },
  },
  {
    name: 'AnnouncedCard',
    import: "import { AnnouncedCard } from '@/components/AnnouncedComps';",
    category: 'more',
    zh: `渲染单场「公示」WCA 比赛卡片(国旗 / 名字 / 日期 / 城市 / 人数 / 报名状态 / 项目图标 / 轮次),配套 useAnnouncedComps hook 拉近 48 小时公示数据,用于首页比赛区的公示标签。`,
    en: `Renders one announced-competition card (flag, name, date, city, limit, registration status, event icons with round counts); pairs with the useAnnouncedComps hook fetching last-48h announced comps.`,
    note: { zh: `依赖后端 /v1/comp/announced 与 WCIF 懒拉,需真实 comp 数据,不能独立展示。`, en: `Depends on the /v1/comp/announced backend plus lazy WCIF fetch; needs real comp data.` },
  },
  {
    name: 'OngoingComps',
    import: "import OngoingComps from '@/components/OngoingComps';",
    category: 'more',
    zh: `首页比赛聚合面板:标签切换 当前 / 公示 / 报名 / 未来 / 往期 / 纪录 六类视图(进行中按国家分组,未来往期按日期分组),空类自动隐藏,登录用户每个比赛带关注星。`,
    en: `Landing-page competition hub with tabs for now/announced/register/upcoming/past/records (ongoing grouped by country, upcoming/past by date); empty tabs auto-hide and logged-in users get a follow star.`,
    note: { zh: `首页专用聚合器,内部拉 loadComps + 多个子 hook,需要真实数据。`, en: `Landing-only aggregator that loads comps plus several sub-hooks; needs live data.` },
  },
  {
    name: 'RegistrationView',
    import: "import { RegistrationView } from '@/components/RegistrationComps';",
    category: 'more',
    zh: `首页「报名」标签内容:把全球 upcoming 比赛按下一个报名里程碑(开放 / 截止)的本地日分组(今天 / 明天 / 后天 / 本周内 / 更晚),登录用户的关注比赛置顶,卡片显示报名状态彩色 pill。`,
    en: `Content of the landing Register tab: groups worldwide upcoming comps by their next registration milestone (open/close) into today/tomorrow/in-2-days/this-week/later, pins followed comps on top, with status pills.`,
    note: { zh: `需传入完整 comps 列表 + 关注状态(loggedIn / follows / toggle),由 OngoingComps 父级喂数据。`, en: `Requires the full comps list plus follow state (loggedIn/follows/toggle) fed by the OngoingComps parent.` },
  },
  {
    name: 'FollowedComps',
    import: "import FollowedComps from '@/components/FollowedComps';",
    category: 'more',
    zh: `/chat?settings=account上展示当前登录用户星标关注的比赛(分即将 / 进行中 / 已结束 / 其他),数据由关注集合 join loadComps + 实时 announced 得到。`,
    en: `On /chat?settings=account, lists the comps the logged-in user has starred (grouped into upcoming/ongoing, finished, and other), joining the follow set against loadComps plus live announced data.`,
    note: { zh: `只认当前会话,不接受「看谁的」参数 —— 关注是私有数据。未登录返回 null。`, en: `Reads the current session only and takes no "whose" parameter — follows are private data. Returns null when logged out.` },
  },
  {
    name: 'CompCuberPicker',
    import: "import { CompCuberPicker } from '@/components/CompCuberPicker';",
    category: 'more',
    zh: `/wca/comp 的统一搜索框:一个输入框里两段下拉,既能按比赛名实时过滤并选比赛(或粘贴 WCA / cubing.com 链接直达),又能选一名选手把日历过滤到他的比赛。`,
    en: `Unified search box for /wca/comp: one input with a two-section dropdown that both live-filters/picks competitions (or pastes a WCA/cubing.com URL) and picks a cuber to filter the calendar.`,
    note: { zh: `受控组件,需父级提供 query / onPickComp / cuber / onCuberChange 等回调,依赖 comp-search 与 persons-index 数据层。`, en: `Controlled component needing many parent callbacks and the comp-search + persons-index data layers.` },
  },
  {
    name: 'RecentRecordsList',
    import: "import { RecentRecordsList } from '@/components/RecentRecords';",
    category: 'more',
    zh: `首页与比赛详情共用的纪录快讯列表，渲染统一格式的文案、国旗、纪录徽标和洲图标，支持逐条复制。首页配套 useRecentRecords，比赛页传入文案及轮次链接。`,
    en: `Shared record news list for the homepage and competition details, rendering canonical text, flags, record badges and continent icons with per-row copy. Competition reports supply formatted text and round links.`,
    note: { zh: `靠 useRecentRecords 拉 /v1/wca/recent-records(60s 轮询),需真实数据。`, en: `Driven by useRecentRecords fetching /v1/wca/recent-records (60s poll); needs live data.` },
  },
  {
    name: 'LandingSearch',
    import: "import LandingSearch from '@/components/LandingSearch';",
    category: 'more',
    zh: `首页全站搜索框:一个下拉聚合 11 类结果(页面 / 工具 / 查询 / 统计 / 选手 / 比赛 / 复盘 / 术语 / 算法说明 / 技术栈 / 公式库),支持智能粘贴 WCA 链接 / 打乱、语音输入、回车跳首个结果、轮换占位提示。`,
    en: `Landing site-wide search box: one dropdown aggregating 11 result categories with smart-paste of WCA URLs/scrambles, voice input, Enter-to-first-result, and rotating placeholders.`,
    note: { zh: `需传 cards 数组,搜索逻辑全在 lib/site-search.ts 的 useSiteSearch,本组件只是下拉 UI 外壳。`, en: `Requires a cards array; all search logic lives in lib/site-search.ts (useSiteSearch) and this is just the dropdown shell.` },
  },
  {
    name: 'YearMonthPickerPopover',
    import: "import { YearMonthPickerPopover } from '@/components/YearMonthPickerPopover';",
    category: 'more',
    zh: `年 / 月双滚筒选择浮层:按 yearMonthsMap 跳过没有数据的空年 / 空月,锚定到按钮下方,关闭浮层时一次性 onCommit 提交所选年月,calendar / globe 复用。`,
    en: `Year/month dual wheel-picker popover: skips empty years/months via yearMonthsMap, positions anchored below a button, and commits the chosen year/month once on close via onCommit; reused by calendar/globe.`,
    note: { zh: `需传 anchor 矩形 + yearMonthsMap + onCommit,内部用 WheelPicker,是页面绑定浮层。`, en: `Needs an anchor rect, yearMonthsMap, and onCommit, and uses WheelPicker internally; a page-bound popover.` },
  },
  {
    name: 'RecentScrambles',
    import: "import RecentScrambles from '@/components/RecentScrambles';",
    category: 'more',
    zh: `首页固定展示近期比赛中最稀有的两条三阶打乱。打乱页复用卡片，并提供项目、阶段、底色与步数筛选。`,
    en: `Shows the two rarest recent 3×3 scrambles on the homepage. The Scramble page reuses the cards and adds event, stage, color, and move-count filters.`,
  },
  {
    name: 'CuratedReconCard',
    import: "import { CuratedReconCard } from '@/components/ReconCard/CuratedReconCard';",
    category: 'more',
    zh: `复用 ReconCard，管理员图钉控制首页置顶、星标控制复盘页精选；按钮与卡片链接为同级元素。`,
    en: `ReconCard with optional admin pin and featured controls, rendered as siblings of the card link.`,
  },
  {
    name: 'TodayRecon',
    import: "import TodayRecon from '@/components/TodayRecon';",
    category: 'more',
    zh: `首页「今日复盘」面板:展示 /recon 最新录入那天的复盘,复用 ReconCard 排成宽屏四卡网格(成绩 / 选手 / 比赛,不出打乱图,有视频才带封面),超高走滚动面板,点卡进 /recon/[id] 回放。`,
    en: `Landing Recon of the Day panel: shows recons from the latest day entered in /recon as a four-up ReconCard grid (no scramble thumbnail — only video covers), scrolling once it overflows, each card linking into /recon/[id].`,
    note: { zh: `同时复用为首页计时器入口上方的多条置顶复盘区；仅管理员显示置顶/取消按钮，状态由首页统一管理并保存到后端。无数据返回 null。`, en: `Also renders multiple pinned recons above the homepage timer entry. Admin-only pin controls share homepage state persisted to the backend. Returns null when empty.` },
  },
  {
    name: 'BarRaceChart',
    import: "import BarRaceChart from '@/components/wca-stats/BarRaceChart';",
    category: 'more',
    zh: `共享的横条竞速图渲染件,画 X 轴刻度 / 网格 / 0 锚定的横条(条长 = 值 / 轴上限),由上层算好 rows 和坐标轴喂进来;wr_metric Top10 和 SOR 演化共用。`,
    en: `Shared bar-chart-race renderer drawing X-axis ticks, grid and 0-anchored bars (length = value / axisMax); the caller supplies pre-sorted rows and the axis. Used by the Top10 wr_metric and SOR races.`,
    note: { zh: `纯展示件,不取数不播放;需配套 top10_history.css。`, en: `Pure display only, no fetching or playback; depends on top10_history.css.` },
  },
  {
    name: 'BestComboBody',
    import: "import { BestComboBody } from '@/components/wca-stats/BestComboBody';",
    category: 'more',
    zh: `渲染某选手名次和(SOR)的「最优项目组合」内容体:名次行 + 支柱 / 自由项 / 毒药剖析 + 组合列表 + 懒分页展开,排名页与选手页共用。`,
    en: `Renders one cuber's Sum-of-Ranks best event combos: rank line, pillar/flexible/poison anatomy, combo list, and lazy paginated expansion; shared by the rankings page and the person page.`,
    note: { zh: `只渲染内容,不含外框和头像;自带 player-combos 端点的加载更多状态。`, en: `Content only (no outer frame or avatar); has its own load-more state hitting the player-combos endpoint.` },
  },
  {
    name: 'DistributionChart',
    import: "import DistributionChart from '@/components/wca-stats/DistributionChart';",
    category: 'more',
    zh: `成绩时间分布的 SVG 图,直方图 / KDE / 箱线图三模式切换,支持最多 10 名选手对比并标均值线、图例和均值 / 标准差;比较选手成绩离散度时用。`,
    en: `SVG distribution chart of result times with histogram/KDE/box-plot modes, comparing up to 10 cubers with mean lines, legend and mean/sigma; used to compare spread of results.`,
    note: { zh: `每个数据集需至少 5 个点才渲染,times 为秒数数组。`, en: `Each dataset needs at least 5 points to render; times are arrays of seconds.` },
  },
  {
    name: 'NameStatsView',
    import: "import NameStatsView from '@/components/wca-stats/NameStatsView';",
    category: 'more',
    zh: `选手姓名统计的专属可视化:词数 / 字符长度双 tab + 姓名口径四态切换,每行显示键值、平方根占比条、国旗占比 chips 和带国旗的选手名(多人折叠)。`,
    en: `Bespoke visualization for cuber name stats: word-count/char-length tabs plus a four-way name-form switch, each row showing the key, a sqrt-scaled share bar, per-country flag chips and flagged cuber names.`,
    note: { zh: `tab 与口径走 nuqs URL 状态(queryKey 可定制);依赖 nameMode.tsx 的口径辅助件。`, en: `Tabs and name-form go into nuqs URL state (customizable queryKey); depends on the name-form helpers in nameMode.tsx.` },
  },
  {
    name: 'SorRace',
    import: "import SorRace from '@/components/wca-stats/SorRace';",
    category: 'more',
    zh: `名次和(SOR)排名逐年演化的 bar chart race 整页体:RegionPicker 选世界 / 大洲 / 国家 + 单次 / 平均切换 + 播放 / 拖拽 / 速度控制,复用 BarRaceChart。`,
    en: `Full bar-chart-race body for year-by-year Sum-of-Ranks rankings: RegionPicker scope (world/continent/country), single/average toggle, and play/scrub/speed controls, reusing BarRaceChart.`,
    note: { zh: `自取数,数据源 stats/sor_over_time.json + per-scope 分片懒加载。`, en: `Self-fetching from stats/sor_over_time.json plus lazily loaded per-scope shards.` },
  },
  {
    name: 'Top10HistoryPage',
    import: "import Top10HistoryPage from '@/components/wca-stats/Top10HistoryPage';",
    category: 'more',
    zh: `全历史 TOP 10 演化的 bar chart race 整页体:项目 / 单次平均选择、按天或按 PB 两种播放模式、时间轴拖拽、速度切换和 mp4 导出,复用 BarRaceChart。`,
    en: `Full bar-chart-race body for all-time top-10 evolution: event/metric selection, time-based or PB-based playback, timeline scrubbing, speed control and mp4 export, reusing BarRaceChart.`,
    note: { zh: `自取数(top10_history.json + per-event 分片);可受控嵌入(controlledEventId / Metric)。`, en: `Self-fetching (top10_history.json + per-event shards); can be embedded in controlled mode via controlledEventId/Metric.` },
  },
  {
    name: 'WrHistoryChart',
    import: "import WrHistoryChart from '@/components/wca-stats/WrHistoryChart';",
    category: 'more',
    zh: `世界纪录历史折线图(Canvas),从 stats 表的 rows + header 自动提列(成绩 / 日期 / 选手 / 提升)、强制单调并带悬停 tooltip;展示某纪录随时间下降时用。`,
    en: `World-record history line chart (Canvas) that auto-extracts result/date/person/improvement columns from stats rows + header, enforces monotonicity, and shows a hover tooltip.`,
    note: { zh: `点少于 2 个返回 null;触摸支持点按看 tooltip。`, en: `Returns null with fewer than 2 points; supports touch tap for the tooltip.` },
  },
  {
    name: 'nameMode / FormerNames',
    import: "import { NameMode, NAME_MODES, nameByMode, nameModeOptions, localPart, FormerNames } from '@/components/wca-stats/nameMode';",
    category: 'more',
    zh: `姓名口径(英文名 / 全名 / 本地名 / 含曾用名)工具集:类型 NameMode、取现名 nameByMode、切换选项 nameModeOptions、提取括号本地名 localPart,加一个渲染曾用名标签的小组件 FormerNames;姓名分布和排名名录共用。`,
    en: `Name-form toolkit (Latin/full/local/with-former-names): the NameMode type, nameByMode to pick the display name, nameModeOptions for the switcher, localPart to extract the parenthesized local name, plus the small FormerNames component; shared by name distribution and ranking rosters.`,
    note: { zh: `主要是工具 / 类型 + 一个组件 FormerNames,没有默认导出。`, en: `Mostly utils/types plus the one FormerNames component; no default export.` },
  },
  {
    name: 'StageSolver',
    import: "import StageSolver from '@cuberoot/timer-ui/StageSolver';",
    category: 'more',
    zh: `逐阶段最优解浏览器,6 视角对比步数 + 可执行多解列表 + 共享 3D 播放,覆盖 cross / EO / DR / HTR 等方法,用在 analyzer 与 gen 行内。`,
    en: `Per-stage optimal-solve explorer: 6-view move counts + executable solution list + shared 3D player across cross/EO/DR/HTR methods; used in analyzer and gen.`,
    note: { zh: `需站内共享 Rust / WASM 求解器池,首次拉数 MB 级表。3D 播放直接用 /recon 那个播放器(CuberReconPlayer),连方位字母、背面小窗、PlaybackBar 一起。`, en: `Requires the shared Rust/WASM solver pool and downloads MB-scale tables on first use. The 3D playback is the /recon player itself (CuberReconPlayer) — orientation letters, back-view window and PlaybackBar included.` },
  },
  {
    name: 'DeskPet',
    import: "import DeskPet from '@/components/DeskPet';",
    category: 'more',
    zh: `全站桌宠组件,渲染会跟随光标的螃蟹 / 猫 / 云宝形象,点击打开搜索浮层、可拖动贴边、显示反馈未读角标,挂在 root layout。`,
    en: `Site-wide desk-pet widget rendering a cursor-tracking crab/cat/cloud character; click to open the search overlay, draggable with edge-cling, shows the unread-feedback badge, mounted in the root layout.`,
    note: { zh: `通过 window.dispatchEvent('clawd:state') 或 window.clawdPet 驱动姿势;唯一的桌宠入口。`, en: `Drive poses via window.dispatchEvent('clawd:state') or window.clawdPet; the single desk-pet entry point.` },
  },
  {
    name: 'PetLevelBadge',
    import: "import PetLevelBadge from '@/components/PetLevelBadge';",
    category: 'more',
    zh: '小窝与账号卡片共用的星星、月亮、太阳等级徽章。',
    en: 'Shared star, moon and sun level badge for pet homes and account cards.',
  },
  {
    name: 'PetAccountCard',
    import: "import PetAccountCard from '@/components/PetAccountCard';",
    category: 'more',
    zh: '账号页的宠物入口，展示已领养角色与等级，空态引导领养。',
    en: 'Account entry showing an adopted companion and level, or an invitation to adopt.',
  },
  {
    name: 'DeskPetHome',
    import: "import DeskPetHome from '@/components/DeskPetHome';",
    category: 'more',
    zh: `账号宠物小窝：登录领养、服务端成长存档、星月太阳等级与四种互动。`,
    en: `Account pet home with authenticated adoption, server-owned care, star/moon/sun levels and four interactions.`,
    note: { zh: `用于 /pets；养成规则统一在 shared/deskpet-care，客户端兼容入口为 lib/deskpet-care.ts。`, en: `Used on /pets; care rules live in shared/deskpet-care with a client compatibility re-export.` },
  },
  {
    name: 'DeskPetGallery',
    import: "import DeskPetGallery from '@/components/DeskPetGallery';",
    category: 'more',
    zh: `公开宠物图鉴页面内容，复用角色动画与播放器；宠物、合集及片段由页级 URL 状态控制。`,
    en: `Public pet gallery with the existing animations and player, controlled through page-level URL state.`,
    note: { zh: `需传 lang 与 onClose。`, en: `Takes lang and onClose props.` },
  },
  {
    name: 'DeskPetSearch',
    import: "import DeskPetSearch from '@/components/DeskPetSearch';",
    category: 'more',
    zh: `桌宠搜索浮层,居中复用首页站内搜索框,下方横排工具栏放形象 / 大小 / 语言 / 主题 / 赞助 / 反馈 / 休息 / 隐藏等控制;由桌宠懒加载。`,
    en: `Desk-pet search overlay reusing the homepage site search in a centered modal, with a toolbar row of character/size/lang/theme/donate/feedback/rest/hide controls; lazy-loaded by DeskPet.`,
    note: { zh: `受控浮层,靠一组回调驱动桌宠状态;处理移动端键盘视口贴合。`, en: `Controlled overlay driven by callbacks into the pet; handles mobile keyboard viewport fitting.` },
  },
  {
    name: 'RoomCodeInput',
    import: "import { RoomCodeInput } from '@/components/RoomCodeInput'; // @cuberoot/timer-ui/room-code-input",
    category: 'more',
    zh: `统一的 4 位数字房间码输入框:过滤非数字并唤起数字键盘,填满即触发加入,同一码不会因重渲染重复提交。`,
    en: `Shared four-digit numeric room-code input: filters non-digits, opens a numeric keypad, joins when complete, and prevents duplicate submissions across rerenders.`,
    note: { zh: `/alg 训练器协同房与 /timer 联机对战共用;传 value / onValueChange / onComplete,连接中用 disabled 锁定。`, en: `Shared by /alg trainer rooms and /timer online battle; pass value / onValueChange / onComplete, and disable it while connecting.` },
  },
  {
    name: 'RoomQrModal',
    import: "import { RoomQrModal } from '@/components/RoomQrModal';",
    category: 'more',
    zh: `房间邀请二维码弹窗:把邀请链接用 uqr 本地编成 SVG 二维码,配大字房间码和一键复制链接;队友扫码即进房。`,
    en: `Room invite QR modal: encodes the invite link into an SVG QR locally via uqr, with the room code in large type and one-tap link copy; teammates scan to join.`,
    note: { zh: `需传 url / code / onClose。/alg 训练器房间与 /timer 联机对战共用;二维码固定深码白底(不随主题反色),保证扫得出。`, en: `Takes url / code / onClose. Shared by /alg trainer rooms and /timer online battle; the QR stays dark-on-white regardless of theme so it always scans.` },
  },
  {
    name: 'DonateModal',
    import: "import DonateModal from '@/components/DonateModal';",
    category: 'more',
    zh: `赞助弹窗,展示支付宝 / 微信收款码、会员入口、作者联系方式(可一键复制)和社媒外链;用户想支持站点时打开。`,
    en: `Donate modal showing Alipay/WeChat QR codes, a membership link, copyable author contacts, and social links; open it when a user wants to support the site.`,
    note: { zh: `需传 lang 与 onClose。`, en: `Takes lang and onClose props.` },
  },
  {
    name: 'FeedbackModal',
    import: "import FeedbackModal from '@/components/FeedbackModal';",
    category: 'more',
    zh: `反馈提交弹窗,登录后可写需求 / Bug 并粘贴 / 拖拽 / 选择截图(客户端转 webp)加一段短视频,自动捕获页面环境供复现;收集用户反馈时用。`,
    en: `Feedback submission modal where signed-in users write ideas/bugs and attach pasted/dragged screenshots (client-side webp) plus a short video, auto-capturing page context for repro.`,
    note: { zh: `需传 lang 与 onClose;未登录显示 WCA 登录引导。`, en: `Takes lang and onClose props; shows a WCA sign-in prompt when logged out.` },
  },
  {
    name: 'IdentityChoicePanel',
    import: "import { IdentityChoicePanel } from '@/components/AuthPanel';",
    category: 'more',
    zh: `首次第三方身份的页内选择：登录已有账号或创建新账号。已有账号验证复用 LoginForm 的凭据表单，再显示账号并明确确认绑定；网站与 App 登录交接共用，不提前建号、不按邮箱自动关联。`,
    en: `In-page choice for a first-time provider identity: sign in to an existing account or create an account. Reuses LoginForm credentials, then shows the account for explicit linking confirmation. Shared by website and App handoffs; no premature creation or email-based auto-linking.`,
    note: { zh: `pending 来自短期 identity-choice store；完成后 onDone(info, returnPath) 延续原路径，取消不创建或绑定账号。`, en: `pending comes from the short-lived identity-choice store; onDone(info, returnPath) resumes the original destination. Cancellation does not create or link an account.` },
  },
  {
    name: 'OnboardingGuideModal',
    import: "import OnboardingGuideModal from '@/components/OnboardingGuideModal';",
    category: 'more',
    zh: '首页功能导览，直接从第一步开始；账号页可手动重看。',
    en: 'Homepage feature tour starting at step one, replayable from My account.',
  },
  {
    name: 'AuthPanel',
    import: "import { LoginForm, AccountPanel } from '@/components/AuthPanel';",
    category: 'more',
    zh: `全站认证 UI,两块认证面板:LoginForm = 登录 / 注册(邮箱 / 手机 / WCA / Google / 三方),AccountPanel = 已绑定身份、绑定新方式、解绑、设/改密码。两者都只渲染于 /chat 的账户设置 —— 认证与账号管理全站独此一个地址,入口只有头像一处。`,
    en: `Site-wide auth UI as two authentication panels: LoginForm for sign-in/up (Email / Phone / WCA / Google / social) and AccountPanel for linked identities, linking, unlinking and password. Both render only in /chat account settings — the site's single auth/account address, reached only via the avatar.`,
    note: { zh: `LoginForm 的 onDone 在拿到会话后触发(页面据此回跳 ?next=);各处「登录」入口调 authActions.login() 导航过去,不再开弹层。AccountPanel 无 props,只管凭据本身 —— 姓名与登出归宿主页头部(那是页面级信息)。`, en: `LoginForm's onDone fires once a session exists (the page uses it to honour ?next=). Every "sign in" entry point calls authActions.login(), which navigates there instead of opening a modal. AccountPanel takes no props and owns credentials only — the name row and sign-out belong to the host page header.` },
  },
  {
    name: 'AlgCaseMetaModal',
    import: "import AlgCaseMetaModal from '@/components/AlgCaseMetaModal';",
    category: 'more',
    zh: `公式 case 的富元数据弹窗:缩略图 + 公式、编号 / 子集 / OLL / 角换 / 叠加类型 / 生成元 / 对称性 / 打乱 / 四套最优解 / COEP,外加镜像、逆、镜像逆的可点 case 图(点了直接换 case;两个关系指向同一个 case 时合成一张,标签并列)。只有从站长 1LLL 表导入的 case(1lll / zbll / pll / ell)有 meta。`,
    en: `Rich metadata modal for an alg case: thumbnail plus algs, number, subset, OLL, CP, composite type, generators, symmetry, scramble, four optimal-length metrics, COEP, and clickable thumbnails of the mirror / inverse / inverse-mirror case (two relations pointing at the same case share one thumbnail). Only cases imported from the 1LLL sheet carry meta.`,
    note: { zh: `需传 caseObj / puzzle / set / byNo(meta.no → case,用于关联跳转)/ onClose / onJump。「在列表中打开」跳 \`#case-<id>\` 锚点,由 AlgCategoryView 滚过去并高亮。`, en: `Takes caseObj, puzzle, set, byNo (meta.no → case, for the related-case links), onClose and onJump. "Open in list" targets a #case-<id> anchor that AlgCategoryView scrolls to and flashes.` },
  },
  {
    name: 'ValidationReportModal',
    import: "import ValidationReportModal from '@/components/ValidationReportModal';",
    category: 'more',
    zh: `公式库校验报告弹窗,按 case / set / 魔方 / 全库四种粒度逐条验证 setup + alg 是否还原,列出失败项可点击跳到对应 case 修改;管理员维护 alg 库时用。`,
    en: `Alg-library validation report modal that scans one case, one set, one puzzle or every set, checks each setup+alg solves, and lists clickable failures jumping to the offending case; used by admins.`,
    note: { zh: `需传 scope / onClose / onPickCase,可选 refreshKey 触发重校验。页面上一般不直接用它,走 AlgAdminValidate。`, en: `Takes scope/onClose/onPickCase, with an optional refreshKey to re-validate. Pages normally mount AlgAdminValidate instead of this directly.` },
  },
  {
    name: 'AlgAdminValidate',
    import: "import AlgAdminValidate from '@/components/AlgAdminValidate';",
    category: 'more',
    zh: `admin 才可见的「校验」按钮,点开 ValidationReportModal 并在报告里点失败项时开 case 编辑器;/alg 各层页面(全库 / 单个魔方 / 单张 case)共用这一个入口。`,
    en: `Admin-only "Validate" button that opens the ValidationReportModal and pops the case editor when a failure row is clicked; the shared entry point across /alg levels (all sets, one puzzle, one case).`,
    note: { zh: `需传 scope,可选 label / className / onPickCase(宿主页自带编辑器时接管)/ onSaved。非 admin 渲染 null(用 hydration-safe 的 useIsAdmin)。`, en: `Takes scope, plus optional label/className/onPickCase (when the host page owns the editor) and onSaved. Renders null for non-admins via the hydration-safe useIsAdmin.` },
  },
  {
    name: 'SortableAlgRow',
    import: "import SortableAlgRow from '@/components/SortableAlgRow';",
    category: 'more',
    zh: `一条公式的 dnd-kit 拖动外壳:admin 模式下在行左侧挂半隐的拖动 handle,顺序即主推解法;case 列表页和 case 详情页共用。`,
    en: `dnd-kit drag wrapper for a single alg row, rendering a half-hidden grip on the left for admins (row order = recommended alg); shared by the case list and case detail pages.`,
    note: { zh: `需传 id / draggable / children,外面自备 DndContext + SortableContext,落库调 reorderCaseAlgs。`, en: `Takes id/draggable/children; the caller supplies DndContext + SortableContext and persists via reorderCaseAlgs.` },
  },
  {
    name: 'AdminCaseEditor',
    import: "import AdminCaseEditor from '@/components/AdminCaseEditor';",
    category: 'more',
    zh: `管理员编辑 / 新增 / 删除单个公式 case 的全屏弹窗,含实时动画预览、公式编辑器、虚拟键盘和高级 JSON 区,保存前校验公式。`,
    en: `Full-screen admin modal to edit/add/delete a single alg case, with live animation preview, alg editor, virtual keyboard and an advanced JSON section, validating algs before save.`,
    note: { zh: `需传 puzzle / setSlug / state / onClose / onSaved。删除走 AlgDeleteConfirm 二次确认;吃镜像同步的 set(f2l / zbls)开弹层时会拉一次伙伴 case,用来算连带。`, en: `Takes puzzle/setSlug/state/onClose/onSaved. Deletion goes through AlgDeleteConfirm; for mirror-synced sets (f2l / zbls) it loads the partner case on open to compute the cascade.` },
  },
  {
    name: 'AlgDeleteConfirm',
    import: "import AlgDeleteConfirm from '@/components/AlgDeleteConfirm';",
    category: 'more',
    zh: `删公式 / 删 case 的二次确认弹层。重点不是「再问一遍」,是**摊开连带**:镜像系统里一条人写的公式会自动生成落在**伙伴 case** 上的复制品(左右镜落它的 FL、前后镜落它的 BR、y² 落自己的 BL),源一删就跟着没,而站在眼前这张 case 上一条都看不见 —— 不列出来,删就是静默的。`,
    en: `Second-confirmation layer for deleting an alg or a whole case. The point is not asking twice but showing the collateral: in the mirror system a hand-written alg spawns copies on the partner case (left-right lands on its FL, front-back on its BR, y² on this case's own BL) which vanish with the source and are invisible from the case you are looking at.`,
    note: { zh: `本组件只负责摆:target 是直接删的,cascade 是连带,两者都是 {where, algs} 分组。清单由 \`@cuberoot/shared/alg-mirror\` 的 mirrorCascadeOnEdit / mirrorCascadeOnDelete 算 —— 内部跑的就是 server 入库同步那份 regenerateMirrorAlgs,显示的即保存后真会消失的那些。伙伴还没拉回来传 cascadePending(期间禁用删除按钮),拉失败传 cascadeError(明说算不出来,别假装没有连带)。`, en: `The component only lays things out: target = deleted directly, cascade = collateral, both as {where, algs} groups. The lists come from mirrorCascadeOnEdit / mirrorCascadeOnDelete in \`@cuberoot/shared/alg-mirror\`, which run the same regenerateMirrorAlgs the server syncs with. Pass cascadePending while the partner case is still loading (the delete button stays disabled) and cascadeError when it failed — never silently show an empty cascade.` },
  },
  {
    name: 'AdminSubmissionsPanel',
    import: "import AdminSubmissionsPanel from '@/components/AdminSubmissionsPanel';",
    category: 'more',
    zh: `管理员「新公式投稿」下拉面板,从桌宠角标点开,列出最近投稿并标记已读、每条链到对应 case 的 alg 页;admin 专用。`,
    en: `Admin new-alg-submission dropdown panel opened from the desk-pet badge, listing recent submissions, marking them read and linking each to its alg-set page; admin-only.`,
    note: { zh: `需传 lang 与 onClose;DeskPet 在 I18nProvider 外故靠 lang prop。`, en: `Takes lang and onClose props; uses lang prop since DeskPet lives outside I18nProvider.` },
  },
  {
    name: 'AdminTools',
    import: "import { AdminTools } from '@/components/AdminTools';",
    category: 'more',
    zh: `桌宠内的管理工具，含通知、首页焦点与角色测试，拖动时整组移动。`,
    en: `Admin controls inside the desk pet for notices, homepage features and role testing; the whole group moves together.`,
  },
  {
    name: 'AuthTokenRefresher',
    import: "import AuthTokenRefresher from '@/components/AuthTokenRefresher';",
    category: 'more',
    zh: `无 UI:挂载时静默续签临近过期的登录 JWT(滑动过期),挂在 root layout 让任意页面加载都跑一次。`,
    en: `No UI: silently renews a near-expiry login JWT (sliding expiry) on mount, mounted in the root layout so it runs on any page load.`,
    note: { zh: `纯副作用组件,return null,无任何视觉输出。`, en: `Side-effect-only component that returns null with no visual output.` },
  },
  {
    name: 'ThemeColorSync',
    import: "import ThemeColorSync from '@/components/ThemeColorSync';",
    category: 'more',
    zh: `无 UI:把 <meta name="theme-color"> 同步成页面实际背景色,让 iOS Safari 顶 / 底栏配色匹配,路由或主题变化时更新。`,
    en: `No UI: keeps the theme-color meta tag in sync with the page's real background so iOS Safari's chrome matches, updating on route or theme changes.`,
    note: { zh: `纯副作用组件,return null,无任何视觉输出。`, en: `Side-effect-only component that returns null with no visual output.` },
  },
  {
    name: 'OverlayScrollbar',
    import: "import OverlayScrollbar from '@/components/OverlayScrollbar';",
    category: 'display',
    zh: '苹果风格悬浮滚动指示条:隐藏原生滚动条轨道与占位竖线,仅在上下滚动时于圆角内侧浮现细胶囊,静止后平滑淡出;支持拖拽滑块,作为兄弟节点挂载不破坏子元素布局。',
    en: 'Apple-style transient overlay scrollbar: hides the native track and gutter so rounded surfaces stay clean, fades in a slim pill only while scrolling, supports thumb dragging, and mounts as a sibling without altering child selectors.',
    usage: `<div style={{ position: 'relative' }}>
  <div ref={scrollRef} className="overlay-scroll-target" style={{ maxHeight: 240, overflowY: 'auto' }}>
    {content}
  </div>
  <OverlayScrollbar targetRef={scrollRef} />
</div>`,
    Demo: function OverlayScrollbarDemo() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div style={{ position: 'relative', width: '100%', maxWidth: 320 }}>
          <div
            ref={ref}
            className="overlay-scroll-target"
            style={{
              maxHeight: 160,
              overflowY: 'auto',
              padding: 12,
              borderRadius: 12,
              border: '1px solid var(--border-default)',
              background: 'var(--card)',
              display: 'grid',
              gap: 8,
            }}
          >
            {Array.from({ length: 10 }, (_, idx) => (
              <div
                key={idx}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--muted)',
                  fontSize: 13,
                }}
              >
                {tr({ zh: `示例条目 ${idx + 1}`, en: `Sample item ${idx + 1}` })}
              </div>
            ))}
          </div>
          <OverlayScrollbar targetRef={ref} />
        </div>
      );
    },
    note: {
      zh: '实现位于 @cuberoot/timer-ui/overlay-scrollbar,已接入共享 SettingsDialog;forced-colors 下保留原生滚动条,prefers-reduced-motion 下关闭淡入淡出过渡。',
      en: 'Implemented in @cuberoot/timer-ui/overlay-scrollbar and wired into shared SettingsDialog; preserves native scrollbars under forced-colors and disables fade transitions under prefers-reduced-motion.',
    },
  },
  {
    name: 'StickyScrollGuard',
    import: "import StickyScrollGuard from '@/components/StickyScrollGuard';",
    category: 'more',
    zh: `无 UI:全局观察所有 .sticky-scroll 统计表容器,内容超宽时打 .stk-overflow 让容器自滚动(表格不再穿出卡片),放得下时摘除恢复列头吸顶;挂在 root layout,新表零接入成本。`,
    en: `No UI: globally watches every .sticky-scroll stats-table container and toggles .stk-overflow so overly wide tables scroll inside their card instead of spilling out, restoring sticky headers when content fits; mounted in the root layout so new tables need no wiring.`,
    note: { zh: `纯副作用组件,return null;配套 CSS 在 components/sticky-table.css。`, en: `Side-effect-only component that returns null; companion CSS lives in components/sticky-table.css.` },
  },
  {
    name: 'ScreenWakeLock',
    import: "import ScreenWakeLock from '@/components/ScreenWakeLock';",
    category: 'more',
    zh: `无 UI:在站内页面可见时申请屏幕常亮,切到后台时释放,返回前台时重新申请。`,
    en: `No UI: requests a screen wake lock while a site page is visible, releases it in the background, and reacquires it on return.`,
    note: { zh: `挂在 root layout;浏览器或系统拒绝时静默降级,Safari 在首次交互时重试。`, en: `Mounted in the root layout; silently degrades when denied and retries on the first interaction for Safari.` },
  },
  {
    name: 'MobileEmbedBridge',
    import: "import MobileEmbedBridge from '@/components/MobileEmbedBridge';",
    category: 'more',
    zh: `无 UI:网站作为 Capacitor 工具 / 我的页面复用时,把当前网页导航深度报告给原生壳,并接收系统返回键。`,
    en: `No UI: when the website is reused as the Capacitor Tools/Account surface, reports web navigation depth to the native shell and handles system back.`,
    note: { zh: `挂在 root layout;消息契约来自 @cuberoot/shared/mobile-embed,普通浏览器页面静默 no-op。`, en: `Mounted in the root layout; uses the @cuberoot/shared/mobile-embed contract and silently no-ops in ordinary browser pages.` },
  },
  {
    name: 'ColFilter',
    import: "import { ColFilter } from '@/components/ColFilter/ColFilter';",
    category: 'more',
    zh: `表头列筛选 popover:漏斗按钮触发,portal 弹层装任意 children,可选升降序排序条与清除按钮,支持受控开关。`,
    en: `Column-header filter popover: funnel button opens a portaled popup hosting arbitrary children, optional asc/desc sort row and clear button, supports controlled open state.`,
    note: { zh: `为表格列设计,需 children + active / onClear,放在 th 里才有意义。`, en: `Designed for table columns; needs children + active/onClear, meant inside a th.` },
  },
  {
    name: 'CompsTab',
    import: "import CompsTab from '@/components/persons/sections/CompsTab';",
    category: 'more',
    zh: `选手页「赛事」tab,把全部参赛比赛列成可排序表格(序号 / 日期 / 比赛名 / 项目图标条,参加过实色、未参灰色)。`,
    en: `The person page's Competitions tab: a sortable table of every competition entered (#/date/name/event-icon strip, colored for events entered, grey otherwise).`,
  },
  {
    name: 'EventStatsTab',
    import: "import EventStatsTab from '@/components/persons/sections/EventStatsTab';",
    category: 'more',
    zh: `选手页「项目统计」tab,每个项目一行汇总首次 / 最后参赛、比赛数、轮次、尝试、成功、失败,可按列排序。`,
    en: `The person page's Event Stats tab: one row per event aggregating first/last comp, comps, rounds, attempts, solves and fails, sortable by column.`,
  },
  {
    name: 'LitCitiesTab',
    import: "import LitCitiesTab from '@/components/persons/sections/LitCitiesTab';",
    category: 'more',
    zh: `选手页「点亮城市」tab,列出选手比赛足迹的国家 / 城市表并附跳转 /wca/comp 地球视图的入口。`,
    en: `The person page's Cities tab: lists the cuber's competition footprint by country/city and links out to the /wca/comp globe view.`,
  },
  {
    name: 'MilestonesTab',
    import: "import MilestonesTab from '@/components/persons/sections/MilestonesTab';",
    category: 'more',
    zh: `选手页「里程碑」tab,时间轴展示首次参赛、显著进步、首领奖台、破纪录等成就,带类型多选过滤、进步阈值滑杆和升降序。`,
    en: `The person page's Milestones tab: a timeline of achievements (first comp, big improvement, first podium, record breaker, etc.) with type filters, an improvement-threshold slider and sort order.`,
    note: { zh: `里程碑检测规则改写自 cubing.pro player_milestone.ts (GPL-3.0)。`, en: `Milestone detection rules are reimplemented from cubing.pro's player_milestone.ts (GPL-3.0).` },
  },
  {
    name: 'PersonBestCombos',
    import: "import PersonBestCombos from '@/components/persons/sections/PersonBestCombos';",
    category: 'more',
    zh: `选手页卡片,展示该选手名次和最低(世界排名最高)的最优项目组合(单次 + 平均两块),数据走 /v1/wca/sum-of-ranks/player-best。`,
    en: `Person-page card showing the cuber's best event combination (the subset minimizing their sum of ranks) for single and average, fed by /v1/wca/sum-of-ranks/player-best.`,
    note: { zh: `无数据时整块不渲染;「废止项」口径由 PR 表的开关受控,本卡只跟随。`, en: `Renders nothing when the cuber has no data; the cancelled-events toggle is owned by the PR table, this card only follows it.` },
  },
  {
    name: 'PersonHero',
    import: "import PersonHero from '@/components/persons/sections/PersonHero';",
    category: 'more',
    zh: `选手页顶部 hero,展示头像、国旗、完整 WCA 名(链 WCA 官网)、性别图标、WCA ID 和比赛 / 复原 / 尝试次数信息条。`,
    en: `The person page's top hero: avatar, flag, full WCA name (linking to worldcubeassociation.org), gender icon, WCA ID, and a comps/solves/attempts info bar.`,
  },
  {
    name: 'PersonPRTable',
    import: "import PersonPRTable from '@/components/persons/sections/PersonPRTable';",
    category: 'more',
    zh: `选手页 PR 大表,每项目单次 / 平均 x 世界 / 洲际 / 地区名次 + 领奖台计数,可切当前 / 历史最佳排名、按行多选项目算自选组合的名次和(SoWR / SoCR / SoNR)。`,
    en: `The person page's PR table: per-event single/average x world/continent/country ranks plus podium counts, with current vs historical-best toggle and row multi-select to compute a custom combo's sum of ranks (SoWR/SoCR/SoNR).`,
  },
  {
    name: 'PersonResultChanges',
    import: "import PersonResultChanges from '@/components/persons/sections/PersonResultChanges';",
    category: 'more',
    zh: `选手页「成绩变更」卡,列出该选手往期成绩被取消 / 修正(旧值划线、新值并存),数据走 /v1/wca/result-watch/changes,只收已批准的变更。`,
    en: `The person page's Result Changes card listing past results that were cancelled or corrected (old value struck through, new alongside), from /v1/wca/result-watch/changes, approved changes only.`,
    note: { zh: `无变更时整块隐藏;待审核提议不在此显示,只收 approved。`, en: `Hidden entirely when there are no changes; pending proposals are not shown here, only approved ones.` },
  },
  {
    name: 'PersonTabs',
    import: "import PersonTabs from '@/components/persons/sections/PersonTabs';",
    category: 'more',
    zh: `选手页 5-tab 容器(成绩 / 赛事 / 项目统计 / 里程碑 / 点亮城市),用 nuqs ?tab= 持久化并 lazy 加载各 tab。`,
    en: `The person page's 5-tab container (Results/Competitions/Event Stats/Milestones/Cities), persisted via nuqs ?tab= with each tab lazy-loaded.`,
  },
  {
    name: 'AttemptPopover',
    import: "import { AttemptPopover } from '@/components/persons/sections/results/AttemptPopover';",
    category: 'more',
    zh: `点单次成绩的全站统一弹窗(选手页 + comp 直播页共用):有复盘→直接内嵌 3D 播放器(ReconPlayerCanvas)+ 解法文本(SolutionView,点字 scrub),顶部跳完整复盘;无复盘→预填 submit 去复盘。再下:判罚原因只读、比赛视频封面(自带 + 已批准 + 待审核 + 登录用户可粘链接)、登录用户内嵌编辑/提议(原始 / 改判 / 罚时,管理员或本人 +2 即时,其余待审核)、管理员整条变更记录编辑器。触发件真 button,浮层 portal + fixed 逃出表格裁切,结构样式内联抗 dev CSS HMR 滞后。`,
    en: `Site-wide unified click popup for a single solve (shared by person page + comp live page): with a reconstruction it embeds the 3D player (ReconPlayerCanvas) + solution text (SolutionView, click-to-scrub) inline with a link to the full page; without one it prefills the submit page. Then: read-only penalty reason, competition-video covers (own + approved + pending + paste-to-add for logged-in users), inline edit/propose (original / corrected / penalty — instant for admins or own +2, else pending review), and an admin change-record editor. Trigger is a real button; popover is portal+fixed to escape table clipping with inline structural styles against dev CSS HMR lag.`,
    note: { zh: `触发件命中复盘的提示类可换(选手页 wp-att-recon/tonew,comp 页 att-trig-recon/plain,token 同 --accent);format 由调用方传(选手页 formatWcaResult / comp 页 formatLive)。`, en: `The recon-affordance classes are swappable (person page wp-att-recon/tonew, comp page att-trig-recon/plain, same --accent token); the format function is passed by the caller (person formatWcaResult / comp formatLive).` },
  },
  {
    name: 'VideoCoverThumb',
    import: "import { VideoCoverThumb } from '@/components/VideoCoverThumb';",
    category: 'more',
    zh: `单条视频链接 → 小封面缩略图(可点开外链)。YouTube 直链取图,B 站 / 抖音走后端代理(lib/recon-video-cover,与复盘卡片同一份),无封面(b23 短链 / 其他平台)回退播放图标;可叠「待审核」角标。成绩弹窗「比赛视频」区用。`,
    en: `A single video link → small cover thumbnail (opens the external link). YouTube uses a direct image, Bilibili/Douyin go through a backend proxy (lib/recon-video-cover, shared with the recon card); no-cover links (b23 short links / other platforms) fall back to a play icon, with an optional "pending review" badge. Used in the solve popup's video section.`,
  },
  {
    name: 'ReconNotationToolbar',
    import: "import { ReconNotationToolbar } from '@/components/recon/ReconNotationToolbar';",
    category: 'more',
    zh: '复盘详情和视频复盘共用的工具栏，支持切换复盘、原始和求解视图，以及复制文本、下载复盘 PNG。',
    en: 'Shared toolbar for reconstruction details and video review, with view switching, text copying, and reconstruction PNG downloads.',
  },
  {
    name: 'ReconPlayerCanvas',
    import: "import ReconPlayerCanvas from '@/components/recon/ReconPlayerCanvas';",
    category: 'more',
    zh: `复盘 3D 播放器(动画演示)的详情页渲染层:委托 ReconEnginePlayer 按项目选引擎(sq1 / FTO / NxN → 自有 cuber 引擎,其余 → cubing.js TwistySection),传 event/scramble/displayText/playerRef 即播。/recon/[id] 详情页与成绩弹窗 AttemptPopover 共用,避免重复;hideControls 时改用画面内播放/暂停浮层。`,
    en: `Detail-page render layer for the reconstruction 3D player (animation demo): delegates the engine choice to ReconEnginePlayer (sq1 / FTO / NxN → in-house cuber engine, else → cubing.js TwistySection); pass event/scramble/displayText/playerRef to play. Shared by the /recon/[id] detail page and the AttemptPopover solve popup to avoid duplication; hideControls switches to an in-frame play/pause overlay.`,
  },
  {
    name: 'ByCompList',
    import: "import ByCompList from '@/components/persons/sections/results/ByCompList';",
    category: 'more',
    zh: `成绩 tab「按比赛」视图,按比赛分组列出每轮的项目 / 轮次 / 排名 / 单次 / 平均 / 各次尝试,带 PB 染色、纪录标志、行锚点 hash 与成绩变更编辑入口。`,
    en: `The Results tab's By-Competition view: rows grouped per competition showing event/round/place/single/average/attempts, with PB coloring, record badges, hash anchors and result-change editing.`,
  },
  {
    name: 'ByEventView',
    import: "import ByEventView from '@/components/persons/sections/results/ByEventView';",
    category: 'more',
    zh: `成绩 tab「按项目」视图,单项目四块:最佳成绩折线、单次分布直方图、历史排名曲线(echarts)和按比赛倒序的全部成绩表。`,
    en: `The Results tab's By-Event view for a single event: best-times line chart, single-distribution histogram, rank-history curve (echarts) and a full results table in reverse-comp order.`,
    note: { zh: `排名折线图直接 fork 自 cubing.pro ResultWIthEventRankingTimers.tsx (GPL-3.0)。`, en: `The rank-history line chart is forked from cubing.pro's ResultWIthEventRankingTimers.tsx (GPL-3.0).` },
  },
  {
    name: 'PendingProposals',
    import: "import { PendingProposals } from '@/components/persons/sections/results/PendingProposals';",
    category: 'more',
    zh: `成绩行内「待审核」标记,点开浮层列出登录用户提议的未批准改动(旧到新),管理员可就地批准 / 驳回,数据走 result-watch-api。`,
    en: `A row-level Pending chip whose popover lists not-yet-approved proposed changes (old to new) submitted by logged-in users, with inline admin approve/reject via result-watch-api.`,
    note: { zh: `pending 为空时不渲染;浮层 portal 到 body + fixed,结构样式内联。`, en: `Renders nothing when there are no pending changes; popover is portaled to body with fixed positioning and inline structural styles.` },
  },
  {
    name: 'ResultChangeEditor',
    import: "import { ResultChangeEditor } from '@/components/persons/sections/results/ResultChangeEditor';",
    category: 'more',
    zh: `管理员成绩变更编辑器模态(选手页与 comp 直播页共用),管理一条成绩的整条变更链:增 / 删 / 改单次、平均、纪录标记、原始各次成绩(可自动重算)、日期与原因。`,
    en: `An admin result-change editor modal (shared by person and comp live pages) managing a result's whole change chain: add/edit/delete single, average, record markers, original attempts (with auto-recompute), effective date and reason.`,
    note: { zh: `仅管理员渲染(内部再防御一次 isAdminWcaId);写接口走 requireAdminOrApiKey。`, en: `Only renders for admins (re-guarded internally via isAdminWcaId); writes go through requireAdminOrApiKey.` },
  },
  {
    name: 'ResultsTab',
    import: "import ResultsTab from '@/components/persons/sections/results/ResultsTab';",
    category: 'more',
    zh: `选手页「成绩」tab 容器,按项目 / 按比赛子切换 + 项目图标条,合并官方与直播(非官方)成绩并 lazy 加载 ByEventView / ByCompList,子状态走 nuqs。`,
    en: `The person page's Results tab container: By-Event/By-Competition sub-toggle plus an event-icon strip, merging official and live (unofficial) results and lazy-loading ByEventView/ByCompList, sub-state via nuqs.`,
  },
  {
    name: 'mountSimWorld',
    import: "import { mountSimWorld } from '@/components/sim-embed/mountSimWorld';",
    category: 'more',
    zh: `把 /sim 引擎嵌进任意 DOM 容器的唯一生命周期封装(不是 React 组件,是普通函数):建 WebGLRenderer + World、挂 canvas、ResizeObserver 同步 world.width/height + resize()、跑只在 dirty 时渲染的 rAF、dispose 收 GL 上下文。onFrame(world, dt) 是引擎本身没有的逐帧钩子(返回 true = 标脏),陀螺仪朝向 / 自定义缓动都挂这里;interactive 默认 false(只读嵌入禁挂指针 Controller,否则与调用方抢同一个 transform)。`,
    en: `The single lifecycle wrapper for embedding the /sim engine in any DOM host (a plain function, not a React component): builds the WebGLRenderer + World, appends the canvas, mirrors the host box into world.width/height + resize() via ResizeObserver, runs a rAF that renders only while dirty, and disposes the GL context. onFrame(world, dt) is the per-frame hook the engine itself lacks (return true to mark dirty) — gyro orientation, custom easing, anything frame-driven; interactive defaults to false since a read-only embed must not attach the pointer Controller or it fights the caller for the same transform.`,
    note: {
      zh: `刻意不放 hooks/:这是可供命令式嵌入调用的普通函数。调用方一律 await import() 本模块,three 才不会进首包。measure(host) 覆盖画布尺寸(PLL 浮层的立方体只占舞台一小块),onRendered(world) 给跟着主视图一起画的第二个渲染器(recon 的 backView 小窗)。交互式 WebGL 嵌入已统一复用本生命周期;EnginePuzzleSVG 不属于嵌入器,只调用 puzzle-render-core 的无头 SVG API。`,
      en: `Deliberately not in hooks/: this is a plain function for imperative embedders. Callers should await import() so three stays out of the initial bundle. measure(host) overrides the canvas size when the cube occupies only part of the stage, while onRendered(world) drives a second renderer such as recon's back-view inset. Interactive WebGL embedders now share this lifecycle; EnginePuzzleSVG is not an embedder and only calls the headless SVG API from puzzle-render-core.`,
    },
  },
  {
    name: 'CompetitionTripCard',
    import: "import { CompetitionTripCard } from '@/components/CompetitionTripCard';",
    category: 'more',
    zh: '参赛出行卡片，展示比赛时间、去返程车次、接驳余量和来源。网页助手和安装端共用。',
    en: 'Competition trip cards with the event schedule, trains, transfer margins and sources for chat and installed apps.',
  },
  {
    name: 'CompetitionTripDialog',
    import: "import CompetitionTripDialog from '@/components/CompetitionTripDialog';",
    category: 'more',
    zh: '安装端比赛地址菜单的出行弹窗，按出发城市和比赛查询公开行程，不调用大模型。',
    en: 'Trip planner for installed apps. Reads public schedules for the selected competition and city without a model call.',
  },
  {
    name: 'SiteAssistantDialog',
    import: "import SiteAssistantDialog from '@/components/SiteAssistantDialog';",
    category: 'more',
    zh: '站内流式对话：正文引用、数据表、PR 曲线、复制、重新生成、编辑上一问、草稿、全屏和停止请求。',
    en: 'Streaming site conversation with inline citations, tables, PR charts, copy, regenerate, last-question editing, drafts, full screen and cancellation.',
  },
  {
    name: 'SiteAssistantAnswerText',
    import: "import { SiteAssistantAnswerText } from '@/components/SiteAssistantDialog';",
    category: 'more',
    zh: '问答窗口与搜索预览共用的 Markdown 正文，只将实际来源渲染为链接，过滤 HTML、图片与未验证链接。',
    en: 'Shared Markdown answer rendering for conversations and search previews; only verified sources become links, with HTML, images and unverified links excluded.',
  },
  {
    name: 'SimStage',
    import: "import SimStage from '@/components/sim-embed/SimStage';",
    category: 'more',
    zh: `嵌入式 3D 画布的「壳」:等第一帧画完再跑 mount(three 的解析不撞首屏)、方形 host、只有慢过 250ms 才出现的转圈、右上角「重置视角」按钮。mount(host) 里 await import 引擎、返回卸载函数;只跑一次(要读最新 props 走 ref)。`,
    en: `The shell around an embedded 3D canvas: defers mount until after the first paint (so parsing three never lands mid-first-paint), a square host, a spinner that only appears if loading takes over 250ms, and a "reset view" button in the corner. Its mount(host) awaits the engine import and returns a teardown; it runs exactly once (read fresh props through refs).`,
    note: {
      zh: `二阶/三阶涂色板、金字塔/斜转涂色板、SQ1 转盘共用;视角复位走 engine/viewControls 的 HOME_SCENE_ROT(别再各抄一份 π/6)。`,
      en: `Shared by the 2×2/3×3 painter, the Pyraminx/Skewb painter and the Square-1 board; reset goes through HOME_SCENE_ROT in engine/viewControls instead of re-typing π/6 per file.`,
    },
  },
  {
    name: 'VideoTiles',
    import: "import VideoTiles from '@/components/video/VideoTiles';",
    category: 'more',
    zh: `LiveKit 视频通话「连上之后」的画面宫格 + 本地控制条(/timer 联机对战房)。必须当 LiveKitRoom 的子组件用 —— 换 token / 授权 / 带宽全归调用方。点开某一格放大不是装饰:publish 走 simulcast 三层,adaptiveStream 按 <video> 元素在屏上的**实际尺寸**挑订阅哪一层,250px 宽的小窗永远只收 180p,没有放大入口 = 手上的 1080p 一辈子看不到。前后置切换只在真报得出 facingMode 的设备上出现(桌面那一堆虚拟摄像头不是摄像头)。`,
    en: `The tile grid and local control bar for a LiveKit call once connected (the /timer battle room). Must be rendered inside LiveKitRoom — tokens, authorization and bandwidth all belong to the caller. Clicking a tile to enlarge it is not decoration: publishing uses three simulcast layers and adaptiveStream picks the layer from the <video> element's *rendered* size, so a 250px tile only ever receives 180p and without an enlarge affordance the 1080p you are sending is never seen. The front/back camera flip only appears where facingMode is actually reported (the pile of virtual cameras on a desktop are not cameras).`,
    note: {
      zh: `/meet 会议室不用它(那边要的是会议软件整套界面,见 app/[lang]/meet/MeetStage.tsx);两处共用的只有 components/video/video-call.ts 的连接参数与失败文案。码率常量有跨包守卫 tests/video-bitrate-sync.test.ts。`,
      en: `/meet does not use it (that route needs a full conferencing UI — see app/[lang]/meet/MeetStage.tsx); the two share only the connection options and failure copy in components/video/video-call.ts. The bitrate constants have a cross-package guard in tests/video-bitrate-sync.test.ts.`,
    },
  },
  {
    name: 'attachOrbitTap',
    import: "import { attachOrbitTap } from '@/components/sim-embed/orbitTapGesture';",
    category: 'more',
    zh: `嵌入式 3D 画布的指针手势:超过阈值(默认 6px)算拖 → 转视角,否则算点一下 → onTap(x, y, button)。给 autoRotate({ y: { quantum, commit } })就升级成 /sim 的「自动转体」:偏航每积累一个量子折成拼图真正的整体转体(金字塔 120°、斜转 90°),灯不跟着转、手感像实物;不给就是纯 orbitScene。拼图要自己吃掉这次拖动(SQ1 层转)就用 onDragBegin 返回 true 接管,再走 onDragMove / onDragEnd。返回卸载函数。`,
    en: `Handles taps and drags on an embedded 3D canvas. Drag past the threshold (6 px by default) to orbit the camera. A tap calls onTap(x, y, button). Pass autoRotate ({ y: { quantum, commit } }) to enable the simulator's "Auto rotate" mode. Each full step of horizontal rotation turns the puzzle itself (120° for Pyraminx, 90° for Skewb) while the lights stay fixed. Omit autoRotate to use orbitScene. To handle a drag directly, as for a Square-1 layer turn, return true from onDragBegin. The puzzle then receives onDragMove and onDragEnd. Returns a cleanup function.`,
    note: {
      zh: `NxN 不走这里:它的「自动转体」在 controller 的 onOrbit → 同一个 orbitSceneAutoRotate。俯仰一律钳 ±90°:折俯仰只有在偏航正好落象限时才连续,否则会跳一帧(/sim 那档要把上下拖记成一步 x,才带 x 折叠)。`,
      en: `For NxN cubes, the controller handles "Auto rotate" in onOrbit by calling orbitSceneAutoRotate directly. Pitch is limited to ±90°. Converting a vertical drag into a puzzle rotation can cause a one-frame jump unless the yaw is a multiple of 90°. The simulator still does this to record the drag as an x move.`,
    },
  },
  {
    name: 'CollaborativeComments',
    import: "import { CollaborativeComments } from '@/components/collaboration/CollaborativeComments';",
    category: 'more',
    zh: '文档与表格共用的 Yjs 批注、回复及解决操作，正文锚点由宿主提供。',
    en: 'Shared Yjs comments, replies and resolution for documents and sheets, with host-provided content anchors.',
  },
  {
    name: 'CollaborativeSharePanel',
    import: "import { CollaborativeSharePanel } from '@/components/collaboration/CollaborativeSharePanel';",
    category: 'more',
    zh: `协作资源共用的成员权限面板：搜索 WCA 用户、邀请为编辑者、评论者或查看者、修改权限和移除成员。文档与在线表格共用同一实现。`,
    en: `Shared member-permissions panel for collaborative resources: search WCA users, invite editors, commenters or viewers, change roles, and remove members. Used by both documents and online spreadsheets.`,
  },
  {
    name: 'ScheduleTimeline',
    import: "import ScheduleTimeline from '@/app/[lang]/workspace/ScheduleTimeline';",
    category: 'more',
    zh: '工作台排期共用的甘特图：分组任务、里程碑、日周月尺度与键盘编辑入口，沿用工作台主题。',
    en: 'Workspace Gantt timeline with grouped tasks, milestones, day/week/month scales and keyboard editing, using workspace theme tokens.',
  },
  {
    name: 'ChecklistPanel / ChecklistMenu',
    import: "import ChecklistPanel from '@/components/workspace/ChecklistPanel'; import { ChecklistMenu } from '@/components/workspace/ChecklistTasks';",
    category: 'more',
    zh: '清单独立分类、行内编辑、分类内新增和批量移动；操作菜单复用 CompactSelect，安装软件视图沿用同一清单数据。',
    en: 'Explicit checklist categories, inline editing, contextual creation and bulk moves; action menus reuse CompactSelect, with a software view over the same checklist data.',
  },
  {
    name: 'WorkspaceButton / WorkspaceDialog',
    import: "import { WorkspaceButton, WorkspaceDialog } from '@/app/[lang]/workspace/WorkspaceControls';",
    category: 'more',
    zh: '工作台共用的图标操作与编辑弹窗：无障碍名称、悬停提示、保存锁定、未保存确认与焦点恢复。报告、清单、排期和成员共用。',
    en: 'Workspace actions and editor dialogs with accessible names, tooltips, save locking, unsaved-change confirmation and focus restoration. Shared by reports, checklists, schedules and members.',
  },
];
