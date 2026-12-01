'use client';
import '@cuberoot/timer-ui/compact-select.css';

// 首页展示近期比赛的两条最稀有三阶打乱，打乱页提供完整浏览和筛选。
import { useRetainedState } from '@/hooks/useRetainedState';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/components/AppLink';
import AppLink from '@/components/AppLink';
import { ArrowUpRight } from 'lucide-react';
import { buildReconSubmitQuery } from '@/lib/sim-recon-link';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import PuzzlePicker, { type PuzzlePickerGroup } from '@/components/PuzzlePicker/PuzzlePicker';
import { Flag } from '@/components/Flag';
import { SubsetColorPicker, SubsetSwatch, COLOR_LETTERS, COLOR_NAME, type ColorLetter } from '@/components/SubsetColorPicker/SubsetColorPicker';
import { localizeCompName } from '@/lib/comp-localize';
import { loadFlagData, flagDataVersion, compFlagIso2 } from '@/lib/country-flags';
import { compSourceLine } from '@/lib/comp-schedule';
import { statsUrl } from '@/lib/stats-base';
import { VARIANT_ORDER, stageLabel, variantLabel, BLOCK_DATA_VARIANTS, EO_DATA_VARIANTS, EO_STAGE_VARIANT, LBL_STAGE_VARIANT, VARIANT_STAGES, LENGTH_VARIANT, uiVariantOf, uiVariantOptions, uiStagesOf, variantDataRef } from '@/lib/scramble-variants';
import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';
import { fetchRecentScramblesEvents, type RecentScramblesEventsJson, type RecentScrMeta } from '@/lib/recent-scrambles-events';
import { formatDateRangeIso } from '@/lib/wca-date';
import { eventDisplayName, wcaToReconEvent } from '@/lib/wca-events';
import './recent_scrambles.css';
import { tr } from '@/i18n/tr';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { useUrlSubsetSelection } from '@/components/SubsetColorPicker/SubsetColorPicker';
import LazyVisible from '@/components/LazyVisible';
import { LoadMoreSentinel } from '@/components/LoadMoreSentinel';
import { diversifyRecentScrambles, matchesRecentMoves } from '@/lib/recent-scramble-selection';
import { fetchByDifficulty, type ByDifficultyResult } from '@/lib/scramble-by-difficulty';
import { usePageScrollRestoration } from '@/hooks/usePageScrollRestoration';

interface Props { lang: 'zh' | 'en'; standalone?: boolean }

interface ScrMeta { ci: string; cn: string; cd: string; r: string; g: string; n: number; e: string; x?: 0 | 1 }
interface RecentScramblesJson {
  export_date: string;
  new_count: number;
  scr: Record<string, string>;
  // id -> 最优等态打乱(invert 整解最优解:与原打乱同一魔方态、步数最短)。同态 ⇒ rank 里各阶段步数不变,
  // 故这里强制显示最优那份(同 /timer 真题的「最优打乱」)。缺的(未解 / 盲拧)回退原打乱。
  opt?: Record<string, string>;
  meta: Record<string, ScrMeta>;
  // variant -> metric -> subsetKey -> step(字符串) -> [id, 取最少步的底色字母][]（每桶 ≤12 条）
  // 例外:'333'(整解)与底色无关 -> 只有一个子集键 'ALL', 颜色字母为空串。
  rank: Record<string, Record<string, Record<string, Record<string, [string, ColorLetter | ''][]>>>>;
}

// 整解变体:难度 = 整个 3x3 的最优 HTM, 没有「底色」这一维 -> 固定子集键(同 distribution.json)。
const WHOLE_SOLVE = '333';
const WHOLE_SOLVE_SUBSET = 'ALL';

// 概率提示数据源 = /scramble/stats 的 distribution.json('wca' 合并池:全部 WCA 三阶打乱)。
interface DistHist { counts: Record<string, number> }
interface DistributionJson {
  sets: Record<string, { variants: Record<string, { data: Record<string, Record<string, DistHist>> }> }>;
}

// 打乱长度固定且无难度数据(4/5/6/7 阶、五魔、魔表)→ 整个项目在本栏不展示。
const HIDDEN_FIXED_LENGTH_EVENTS = new Set(['444', '555', '666', '777', 'minx', 'clock']);

// meta.cd 是比赛起讫日的紧凑串(2026-06-20 / 2026-06-20~21 / 2026-06-20~07-05),
// 还原出结束日的完整 ISO,用于跨全批求最晚日期。
function cdEndIso(cd: string): string {
  const start = cd.slice(0, 10);
  const i = cd.indexOf('~');
  if (i < 0) return start;
  const tail = cd.slice(i + 1);
  const [sy, sm] = start.split('-');
  if (/^\d{4}-\d{2}-\d{2}$/.test(tail)) return tail;
  if (/^\d{2}-\d{2}$/.test(tail)) return `${sy}-${tail}`;
  if (/^\d{2}$/.test(tail)) return `${sy}-${sm}-${tail}`;
  return start;
}

// 本批全部打乱来源比赛的日期跨度:最早开始日 ~ 最晚结束日(跨 333 与其它项目两份 meta)。
function batchDateRange(
  data: RecentScramblesJson | null,
  eventsJson: RecentScramblesEventsJson | null,
): string | null {
  let minStart = '';
  let maxEnd = '';
  const consider = (cd?: string) => {
    if (!cd) return;
    const start = cd.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return;
    if (!minStart || start < minStart) minStart = start;
    const end = cdEndIso(cd);
    if (!maxEnd || end > maxEnd) maxEnd = end;
  };
  if (data?.meta) for (const k in data.meta) consider(data.meta[k].cd);
  if (eventsJson?.meta) for (const k in eventsJson.meta) consider(eventsJson.meta[k].cd);
  if (!minStart) return null;
  return formatDateRangeIso(minStart, maxEnd);
}

// 紧凑数字(960000→960k)。
function compactNum(n: number): string {
  if (n >= 1e6) { const m = n / 1e6; return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '')}M`; }
  if (n >= 1e3) { const k = n / 1e3; return `${k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}k`; }
  return n.toLocaleString();
}
function formatProb(p: number): string | null {
  if (!(p > 0)) return null;
  if (p < 0.01) {
    const n = 1 / p;
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
    return `1/${compactNum(Math.round(n / mag) * mag)}`;
  }
  return `${(p * 100).toFixed(1)}%`;
}

interface RareEntry { id: string; uiVariant: string; metric: string; step: number; color: ColorLetter | ''; subsetKey: string; p: number }

// 横扫本批所有底色档的概率，同一打乱保留最低概率，按概率升序返回。
// 精选可以保留同一打乱在不同阶段的表现，再交给精选排序去重。
function collectRareScrambles(
  data: RecentScramblesJson, dist: DistributionJson, deduplicate = true,
): RareEntry[] {
  const wcaVars = dist.sets?.wca?.variants;
  if (!wcaVars || !data.rank) return [];
  const best = new Map<string, RareEntry>();
  for (const dataVariant in data.rank) {
    const distVar = wcaVars[dataVariant];
    if (!distVar) continue;
    const uiVariant = uiVariantOf(dataVariant);
    const byMetric = data.rank[dataVariant];
    for (const metric in byMetric) {
      const target = stageLabel(metric, false);
      const distStageKey = Object.keys(distVar.data).find((s) => stageLabel(s, false) === target);
      if (!distStageKey) continue;
      const stageData = distVar.data[distStageKey];
      const bySubset = byMetric[metric];
      for (const sk in bySubset) {
        const byStep = bySubset[sk];
        if (!byStep) continue;
        const counts = stageData?.[sk]?.counts;
        if (!counts) continue;
        let total = 0;
        for (const k in counts) total += counts[k];
        if (total <= 0) continue;
        for (const stepStr in byStep) {
          const entries = byStep[stepStr];
          if (!entries?.length) continue;
          const c = counts[stepStr] ?? 0;
          if (c <= 0) continue;
          const p = c / total;
          const step = Number(stepStr);
          for (const [id, color] of entries) {
            const key = deduplicate ? id : `${id}:${uiVariant}:${metric}`;
            const prev = best.get(key);
            if (!prev || p < prev.p) best.set(key, { id, uiVariant, metric, step, color, subsetKey: sk, p });
          }
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => a.p - b.p);
}

// 「综合」卡专用:把胜出档 subsetKey('WY'/'BGORWY'/'Y'/'ALL' …)拆成色字母。整解 'ALL' 无底色维度
// → 空数组(不画点)。给卡片左上角画的是**整档色块**(多色档 = 扇形拼色),而非单个胜出色 —— 否则
// 多色档也只显示一个色点,会被误读成单色底。
const COLOR_SET = new Set<ColorLetter>(COLOR_LETTERS);
const subsetColorsOf = (key: string): ColorLetter[] =>
  key.split('').filter((c): c is ColorLetter => COLOR_SET.has(c as ColorLetter));
// 档色块的可读标题(hover / a11y):单/双/四/六色 +(≤四色列具体色名)+ 多色档标出实际胜出的底色。
// 走 tr() 避免内联 isZh 文案三元。
function subsetDotTitle(colors: ColorLetter[], winner?: ColorLetter): string {
  const tier = colors.length >= 6 ? tr({ zh: '六色', en: 'CN' })
    : colors.length === 1 ? tr({ zh: '单色', en: 'Single' })
      : colors.length === 2 ? tr({ zh: '双色', en: 'Dual' })
        : tr({ zh: '四色', en: 'Quad' });
  const base = colors.length <= 4 ? `${tier} ${colors.map((c) => tr(COLOR_NAME[c])).join(' ')}` : tier;
  return (winner && colors.length > 1)
    ? `${base} ${tr({ zh: '底', en: 'base' })} ${tr(COLOR_NAME[winner])}`
    : base;
}

const baseExamples: { colors: ColorLetter[]; highlight?: ColorLetter; zh: string; en: string }[] = [
  { colors: ['W'], zh: '单色底', en: 'Single' },
  { colors: ['W', 'Y'], highlight: 'Y', zh: '双色底 · 黄底最优', en: 'Dual · yellow is best' },
  { colors: ['W', 'Y', 'R', 'O'], highlight: 'O', zh: '四色底 · 橙底最优', en: 'Four colors · orange is best' },
  { colors: [...COLOR_LETTERS], highlight: 'G', zh: '六色底 · 绿底最优', en: 'All six · green is best' },
];

// 稀有卡顶标签:变体 + 类型(相同则合一)+ 步数,与下钻视图两个下拉口径一致。
function rarityTag(uiVariant: string, metric: string, step: number, isZh: boolean): string {
  const vl = variantLabel(uiVariant, isZh);
  const sl = stageLabel(metric, isZh);
  const head = vl === sl ? vl : `${vl} ${sl}`;
  return `${head} ${tr({ zh: `${step}步`, en: `${step} moves` })}`;
}

// 步数下拉选项标签(zh「N 步」/ en「N」)。tr 包住避免内联 isZh 文案三元。
const stepOptionLabel = (n: number) => tr({ zh: `${n} 步`, en: String(n) });

// Pattern B: English is bare; only Chinese is /zh-prefixed.
const langPrefix = (lang: 'zh' | 'en') => (lang === 'zh' ? '/zh' : '');
// 比赛来源 → 该场比赛页的「打乱」视图,深链定位到这条打乱的 项目/轮次/组别/序号。
//  - round 传 WCA round_type_id(m.r);比赛页 ?round= 认字母 id,会自动规范化成第几轮的数字。
//  - attempt 传打乱 label:备打为 E 前缀(与 compSourceLine 同口径),否则就是序号。
const compScrambleHref = (lp: string, m: RecentScrMeta | ScrMeta): string => {
  const p = new URLSearchParams({ view: 'scramble' });
  if (m.e) p.set('event', m.e);
  if (m.r) p.set('round', m.r);
  if (m.g) p.set('group', m.g);
  if (m.n) p.set('attempt', m.x ? `E${m.n}` : String(m.n));
  return `${lp}/wca/comp/${encodeURIComponent(m.ci)}?${p.toString()}`;
};
// (变体, 类型) → analyzer StageSolver 的 method + 阶段索引(深链直达「砖 / F2B」这类视图)。
// 333(整解)无 StageSolver 方法 → null,不附加参数。metric 短键(xc)与阶段全名(xcross)经
// stageLabel 归一后按位匹配。
// EO 是 UI 聚合方法,但 StageSolver 那边 EOLine 仍是独立引擎方法 → EO/EOLine 两个阶段回落到 'eoline'。
function stageSolverTarget(uiVariant: string, metric: string): { method: string; stage: number } | null {
  if (uiVariant === '333') return null;
  const method = uiVariant === 'lbl' ? (LBL_STAGE_VARIANT[metric] ?? 'daisy')
    : uiVariant === 'eo' ? (EO_STAGE_VARIANT[metric] ?? 'eo') : uiVariant;
  const stages = VARIANT_STAGES[method as keyof typeof VARIANT_STAGES];
  if (!stages) return null;
  const target = stageLabel(metric, false);
  const stage = stages.findIndex((s) => stageLabel(s, false) === target);
  return stage >= 0 ? { method, stage } : null;
}
// 底色字母 → StageSolver 6 视角(FACES=[D,U,L,R,F,B])索引。标准配色 U=白 D=黄 F=绿 B=蓝 R=红 L=橙
// (lib/cube-colors),故 Y→0(D) W→1(U) O→2(L) R→3(R) G→4(F) B→5(B)。锁定底色对应的视角用。
const COLOR_FACE_INDEX: Record<ColorLetter, number> = { Y: 0, W: 1, O: 2, R: 3, G: 4, B: 5 };
const analyzerHref = (
  lp: string,
  scramble: string,
  target?: { method: string; stage: number } | null,
  color?: ColorLetter,
  competition?: { ci: string; cn: string },
  optimal?: boolean,
  reconQuery?: string,
) => {
  const p = new URLSearchParams({ scramble: scramble.trim().replace(/ /g, '_') });
  if (reconQuery) {
    const source = new URLSearchParams(reconQuery);
    for (const key of ['event', 'round', 'groupId', 'solveNum', 'sourceEn', 'sourceZh', 'sourceColors']) {
      const value = source.get(key);
      if (value) p.set(key, value);
    }
  }
  if (competition) {
    p.set('compWcaId', competition.ci);
    p.set('comp', competition.cn);
  }
  if (optimal) p.set('optimal', '1');
  if (target) {
    if (target.method !== 'std') p.set('method', target.method); // std 是默认 method,省略
    if (target.stage !== 0) p.set('mstage', String(target.stage)); // 0 是默认阶段,省略
    if (color) p.set('face', String(COLOR_FACE_INDEX[color])); // 锁定该底色对应视角(精确展示这条的稀有步数)
  }
  return `${lp}/scramble/analyzer?${p.toString()}`;
};

// 比赛来源行(hero / list 行尾):国旗 + 比赛名 + 项目图标 + 轮次/组别。
function CompSource({ m, lp, isZh, row }: { m: RecentScrMeta | ScrMeta; lp: string; isZh: boolean; row?: boolean }) {
  const iso2 = compFlagIso2(m.ci);
  return (
    <Link href={compScrambleHref(lp, m)} prefetch={false} className={row ? 'rs-row-comp' : 'rs-hero-src'}>
      {iso2 && <Flag iso2={iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}
      <span className={row ? 'rs-row-name' : 'rs-src-comp'}>{localizeCompName(m.ci, m.cn, isZh)}</span>
      <EventIcon event={m.e} className="rs-evt" />
      <span className={row ? 'rs-row-sub' : 'rs-src-meta'}>{compSourceLine(m.r, m.g, m.n, isZh, !!m.x)}</span>
    </Link>
  );
}

// 统一打乱小卡(2 列网格单元):魔方图 + 打乱记号 + 比赛来源,可选左上角底色点。
// 整卡非单一 <a>(内部「大图 / analyzer / gen」三个并列链接,禁嵌套),与原 hero 同结构。
function ScrambleCard({ event, scramble, m, lp, isZh, ssTarget, color, dotColors, dotTitle, rarity, optimal, analysis, browse, onSimilar }: {
  event: string;
  scramble: string;
  m?: RecentScrMeta | ScrMeta;
  lp: string;
  isZh: boolean;
  ssTarget?: { method: string; stage: number } | null;
  color?: ColorLetter;                 // analyzer 深链锁定的视角(胜出色);缺省不锁
  // 左上角底色点显示的色集。缺省 = [color](单个胜出色)。「综合」视图传整个胜出档的色集
  // (多色档 → 扇形拼色),避免多色档被误读成单色底;dotTitle 为该档可读名(hover / a11y)。
  dotColors?: ColorLetter[];
  dotTitle?: string;
  // 稀有汇总卡专用:顶部「变体 类型 步数」标签 + 概率徽章(下钻视图不传,概率在头部统一显示)。
  rarity?: { tag: string; prob: string };
  // 显示的是最优等态打乱(非该场原打乱的记号)→ 悬停说明,免得被当成比赛原打乱。
  optimal?: boolean;
  analysis?: { variant: string; metric: string; step: number | null; prob?: string };
  browse?: boolean;
  onSimilar?: () => void;
}) {
  const dotList = dotColors ?? (color ? [color] : []);
  const describeSource = (lang: 'zh' | 'en') => {
    const condition = [
      m?.x ? `E${m.n}` : '',
      analysis?.variant && variantLabel(analysis.variant, lang === 'zh'),
      analysis?.metric && stageLabel(analysis.metric, lang === 'zh'),
      analysis?.step != null ? `${analysis.step} ${{ zh: '步', en: 'moves' }[lang]}` : '',
    ].filter(Boolean).join(' ');
    return condition + (analysis?.prob ? ` · ${analysis.prob}` : '');
  };
  const reconParams = buildReconSubmitQuery(wcaToReconEvent(m?.e || event), scramble, '', {
    practice: true, optimal, competition: m, sourceColors: dotList.join(''), sourceEn: describeSource('en'), sourceZh: describeSource('zh'),
  });
  return (
    <div className={browse ? 'rs-scard af-glass-surface' : 'rs-scard rs-scard--home'} data-site-surface={browse ? undefined : 'panel'}>
      {!browse && (
        <AppLink href="/scramble#recent-scrambles" prefetch={false} className="rs-scard-more"
          aria-label={tr({ zh: '查看全部近期打乱', en: 'View all recent scrambles' })}>
          <ArrowUpRight size={16} aria-hidden="true" />
        </AppLink>
      )}
      <div className="rs-scard-cube">
        <div className="rs-scard-actions">
        {dotList.length > 0 && (
          <span className="rs-scard-dot" title={dotTitle} aria-label={dotTitle} aria-hidden={dotTitle ? undefined : true}>
            <SubsetSwatch colors={dotList} highlight={dotList.length > 1 ? color : undefined} />
          </span>
        )}
        {browse && scramble.trim() && (
          <AppLink href={`/recon/submit?${reconParams}`} prefetch={false} className="rs-recon-link">
            {tr({ zh: '复盘', en: 'Reconstruct' })}
          </AppLink>
        )}
        </div>
        <LazyVisible inline initiallyVisible={!browse} minHeight={event === 'sq1' ? 116 : 87} style={{ width: event === 'sq1' ? 58 : 116 }}>
          <ScramblePreview2D event={event} scramble={scramble} size={58} fullSizeLink linkTitle={tr({ zh: '查看大图', en: 'View full size' })} />
        </LazyVisible>
      </div>
      <div className="rs-scard-body">
        {rarity && (
          <div className="rs-scard-rarity">
            <span className="rs-scard-rtag">{rarity.tag}</span>
            {rarity.prob && <span className="rs-scard-rprob">{rarity.prob}</span>}
          </div>
        )}
        <Link
          href={analyzerHref(lp, scramble, ssTarget, color, m, optimal, reconParams)}
          prefetch={false}
          className="rs-scard-scramble"
          title={optimal ? tr({ zh: '最优等态打乱:与该场原打乱同一魔方态,步数最短', en: 'Optimal equivalent scramble — same cube state as the original, fewest moves' }) : undefined}
        >{scramble}</Link>
        {m && <CompSource m={m} lp={lp} isZh={isZh} row />}
        {browse && <div className="rs-card-footer">
          {m?.cd && <span>{formatDateRangeIso(m.cd.slice(0, 10), cdEndIso(m.cd))}</span>}
          {onSimilar && <button type="button" className="rs-card-similar" onClick={onSimilar}>{tr({ zh: '查看同类', en: 'Similar' })}</button>}
        </div>}
      </div>
    </div>
  );
}

export default function RecentScrambles({ lang, standalone = false }: Props) {
  const isZh = lang === 'zh';
  const lp = langPrefix(lang);
  const [data, setData] = useRetainedState<RecentScramblesJson | null | undefined>('home:scrambles', undefined);
  const [dist, setDist] = useRetainedState<DistributionJson | null | undefined>('home:scrambleDistribution', undefined);
  const [eventsJson, setEventsJson] = useRetainedState<RecentScramblesEventsJson | null>('home:scrambleEvents', null);
  const aliveRef = useRef(true);
  const extrasStartedRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  // 异步加载 comp-country 索引,完成后 bump version 触发重渲染拿比赛国旗 + 中文名
  const [flagVer, setFlagVer] = useState(() => flagDataVersion());
  useEffect(() => {
    void loadFlagData({ persons: false }).then((v) => { if (v !== flagVer) setFlagVer(v); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch(statsUrl('/stats/scramble/recent_scrambles.json'), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: RecentScramblesJson | null) => { if (aliveRef.current) setData(previous => j ?? previous ?? null); })
      .catch(() => { if (aliveRef.current) setData(previous => previous ?? null); });
  }, [setData]);

  // The default rarest view needs both the scrambles and their probabilities.
  // Fetch them together and retain the skeleton until both have settled.
  useEffect(() => {
    void fetch(statsUrl('/stats/scramble/distribution.json') + '?v=20260614opt')
      .then((r) => (r.ok ? r.json() : null))
      .then((j: DistributionJson | null) => { if (aliveRef.current) setDist(j); })
      .catch(() => { if (aliveRef.current) setDist(previous => previous ?? null); });
  }, [setDist]);

  // 完整浏览的其他项目在主数据到达后再加载。
  const loadExtras = useCallback(() => {
    if (extrasStartedRef.current) return;
    extrasStartedRef.current = true;

    void fetchRecentScramblesEvents()
      .then((j) => { if (aliveRef.current) setEventsJson(j); });
  }, [setEventsJson]);

  useEffect(() => {
    if (!standalone || !data) return;
    let idleId: number | undefined;
    const timerId = window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(loadExtras, { timeout: 2000 });
      } else {
        loadExtras();
      }
    }, 1200);
    return () => {
      window.clearTimeout(timerId);
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, [data, loadExtras, standalone]);

  // 333 是否有数据(本批含可展示的变体)。
  const has333 = useMemo(() => {
    if (!data || data.new_count === 0) return false;
    return VARIANT_ORDER.some((v) => {
      if (v === '333') return true; // 占位恒列
      const vars: readonly string[] = v === 'block' ? BLOCK_DATA_VARIANTS : v === 'eo' ? EO_DATA_VARIANTS : [v];
      return vars.some((dv) => {
        const r = data.rank?.[dv];
        return r && Object.values(r).some((byColor) => Object.values(byColor).some((byStep) => Object.keys(byStep).length > 0));
      });
    });
  }, [data]);

  // 可选项目 = 有数据的非 333 项目 ∪ (333 有数据则含 333)。
  const availableEvents = useMemo(() => {
    const s = new Set<string>();
    if (!standalone) return s;
    if (has333) s.add('333');
    if (eventsJson) for (const [ev, b] of Object.entries(eventsJson.events)) {
      if (HIDDEN_FIXED_LENGTH_EVENTS.has(ev)) continue;
      if (Object.keys(b.length).length > 0 || (b.difficulty && Object.keys(b.difficulty.byStep).length > 0)) s.add(ev);
    }
    return s;
  }, [has333, eventsJson, standalone]);

  const rarest = useMemo(() => {
    if (standalone || !data || !dist) return [];
    // 和打乱页的三阶稀有度共用同一批数据，保留三阶单手等来源。
    return collectRareScrambles(data, dist)
      .filter(({ id }) => (data.opt?.[id] || data.scr[id])?.trim())
      .slice(0, 2);
  }, [data, dist, standalone]);

  // 主数据到达前保留与成品区块一致的几何尺寸，避免动态 chunk 已到、JSON 未到时先塌陷。
  if (data === undefined || dist === undefined) return standalone
    ? <p className="rs-browser-note" role="status">{tr({ zh: '正在加载近期打乱…', en: 'Loading recent scrambles…' })}</p>
    : <div className="recent-scrambles recent-scrambles--loading" data-tour="recent-scrambles" aria-hidden="true" />;
  const empty = <p className="landing-slot-message">{tr({ zh: '暂无近期打乱', en: 'No recent scrambles available' })}</p>;
  if (!standalone) {
    if (!data || rarest.length === 0) return empty;
    return (
      <div className="recent-scrambles" data-tour="recent-scrambles">
        <div className="rs-cards">
          {rarest.map(entry => {
            const optimal = data.opt?.[entry.id];
            const colors = subsetColorsOf(entry.subsetKey);
            const prob = formatProb(entry.p) ?? '';
            return (
              <ScrambleCard key={entry.id} event="333" lp={lp} isZh={isZh}
                scramble={optimal || data.scr[entry.id]} optimal={!!optimal} m={data.meta[entry.id]}
                ssTarget={stageSolverTarget(entry.uiVariant, entry.metric)} color={entry.color || undefined}
                dotColors={colors} dotTitle={colors.length ? subsetDotTitle(colors, entry.color || undefined) : undefined}
                rarity={{ tag: rarityTag(entry.uiVariant, entry.metric, entry.step, isZh), prob }}
                analysis={{ variant: entry.uiVariant, metric: entry.metric, step: entry.step, prob }} />
            );
          })}
        </div>
      </div>
    );
  }

  if (availableEvents.size === 0) return empty;
  const pickerGroups: readonly PuzzlePickerGroup[] = [{
    id: 'wca',
    label: tr({ zh: 'WCA 项目', en: 'WCA events' }),
    items: [...availableEvents].map((id) => ({
      id,
      label: eventDisplayName(id, isZh),
      iconClass: `event-${id}`,
    })),
  }];

  return <RecentScramblesBrowser data={data} dist={dist} eventsJson={eventsJson} isZh={isZh} lp={lp}
    groups={pickerGroups} dateRange={batchDateRange(data, eventsJson)} />;
}

// Only mounted below the scramble hub cards.
function RecentScramblesBrowser({ data, dist, eventsJson, isZh, lp, groups, dateRange }: {
  data: RecentScramblesJson | null;
  dist: DistributionJson | null;
  eventsJson: RecentScramblesEventsJson | null;
  isZh: boolean;
  lp: string;
  groups: readonly PuzzlePickerGroup[];
  dateRange: string | null;
}) {
  const [query, setQuery] = useQueryStates({
    event: parseAsString.withDefault('333'),
    view: parseAsStringEnum(['featured', 'rare', 'custom']).withDefault('featured'),
    method: parseAsString.withDefault('std'),
    stage: parseAsString.withDefault('cross'),
    colors: parseAsString.withDefault('BGORWY'),
    moves: parseAsInteger,
    match: parseAsStringEnum(['max', 'exact']).withDefault('max'),
    count: parseAsInteger.withDefault(24),
    scope: parseAsStringEnum(['recent', 'archive']).withDefault('recent'),
    page: parseAsInteger.withDefault(1),
  });
  usePageScrollRestoration(true, 'recent-scroll', JSON.stringify(query));
  const update = (patch: Partial<typeof query>) => { void setQuery({ ...patch, count: 24, page: 1 }); };
  const sel = useUrlSubsetSelection('cn', query.colors, colors => update({ colors: colors ?? 'BGORWY' }));
  const event = groups[0].items.some(item => item.id === query.event) ? query.event : '333';
  const view = query.view === 'rare' && (event !== '333' || !dist) ? 'featured' : query.view;
  const custom = view === 'custom';
  const methods = useMemo(() => uiVariantOptions(v => {
    const rank = data?.rank[v];
    return !!rank && Object.values(rank).some(subsets => Object.values(subsets).some(steps => Object.values(steps).some(rows => rows.length)));
  }).filter(v => v !== LENGTH_VARIANT), [data]);
  const method = methods.includes(query.method) ? query.method : (methods[0] ?? 'std');
  const stagesOf = (v: string) => uiStagesOf(v).filter(stage => {
    const ref = variantDataRef(v, stage);
    return !!data?.rank[ref.variant]?.[ref.recentMetric];
  });
  const stages = stagesOf(method);
  const stage = stages.includes(query.stage) ? query.stage : (stages[0] ?? 'cross');
  const subset = method === WHOLE_SOLVE ? WHOLE_SOLVE_SUBSET : sel.subsetKey;
  const ref = variantDataRef(method, stage);
  const buckets = data?.rank[ref.variant]?.[ref.recentMetric]?.[subset];
  const eventBuckets = eventsJson?.events[event];
  const eventDifficulty = !!eventBuckets?.difficulty && Object.keys(eventBuckets.difficulty.byStep).length > 0;
  const otherBuckets = eventDifficulty ? eventBuckets?.difficulty?.byStep : eventBuckets?.length;
  const steps = Object.keys(event === '333' ? buckets ?? {} : otherBuckets ?? {}).map(Number).sort((a, b) => a - b);
  const moves = query.moves !== null && query.moves >= 0 && query.moves <= 100 ? query.moves : null;
  const count = Math.max(24, query.count);
  const archive = custom && event === '333' && moves !== null && query.match === 'exact' && query.scope === 'archive';

  const candidates = useMemo((): RareEntry[] => {
    if (event !== '333') {
      return Object.entries(otherBuckets ?? {}).flatMap(([step, ids]) => ids.map(id => ({
        id, uiVariant: '', metric: eventDifficulty ? 'htm' : 'length', step: Number(step), color: '' as const, subsetKey: '', p: Infinity,
      })));
    }
    if (!data) return [];
    if (!custom) {
      // Retain alternative stage highlights until the editorial selection deduplicates.
      if (dist) return collectRareScrambles(data, dist, view === 'rare');
      // Probability data is optional for browsing. Keep the actual stage/depth
      // examples available and omit probability badges if its fetch failed.
      return Object.entries(data.rank).flatMap(([variant, metrics]) =>
        Object.entries(metrics).flatMap(([metric, subsets]) =>
          Object.entries(subsets).flatMap(([subsetKey, steps]) =>
            Object.entries(steps).flatMap(([step, rows]) => rows.map(([id, color]) => ({
              id, color, uiVariant: uiVariantOf(variant), metric, subsetKey, step: Number(step), p: Infinity,
            }))))));
    }
    const distVariant = dist?.sets?.wca?.variants[ref.variant];
    const distStage = Object.keys(distVariant?.data ?? {}).find(s => stageLabel(s, false) === stageLabel(stage, false));
    const counts = distStage ? distVariant?.data[distStage]?.[subset]?.counts : undefined;
    const total = Object.values(counts ?? {}).reduce((sum, n) => sum + n, 0);
    return Object.entries(buckets ?? {}).flatMap(([step, rows]) => rows.map(([id, color]) => ({
      id, color, uiVariant: method, metric: stage, step: Number(step), subsetKey: subset,
      p: total > 0 && counts?.[step] ? counts[step] / total : Infinity,
    })));
  }, [event, otherBuckets, eventDifficulty, data, dist, custom, view, ref.variant, stage, subset, buckets, method]);

  const entries = useMemo(() => {
    const filtered = candidates.filter(entry => !custom || matchesRecentMoves(entry.step, moves, query.match));
    if (view === 'featured') return diversifyRecentScrambles(filtered, entry => (event === '333' ? data?.meta[entry.id] : eventsJson?.meta[entry.id])?.ci ?? '');
    const sorted = custom ? [...filtered].sort((a, b) => a.step - b.step || a.id.localeCompare(b.id)) : filtered;
    const seen = new Set<string>();
    return sorted.filter(entry => { if (seen.has(entry.id)) return false; seen.add(entry.id); return true; });
  }, [candidates, custom, moves, query.match, view, event, data, eventsJson]);

  const similar = (entry: RareEntry) => {
    update({ view: 'custom', method: entry.uiVariant || 'std', stage: entry.metric,
      colors: entry.subsetKey || 'BGORWY', moves: entry.step, match: 'max' });
    document.querySelector('.rs-browser-toolbar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const loadingEvent = event !== '333' && !eventsJson;
  const shown = entries.slice(0, count);
  const distributionQuery = new URLSearchParams({ variant: ref.variant, stage: ref.stage, colors: subset });

  return <section className="rs-browser">
    <div className="rs-browser-toolbar">
      <div className="rs-browser-primary">
        <PuzzlePicker isZh={isZh} selectedEvent={event} groups={groups} onSelect={event => update({ event, moves: null, scope: 'recent', view: 'featured' })} />
        <select className="rs-browser-select" aria-label={tr({ zh: '浏览方式', en: 'Browse mode' })} value={view} onChange={e => update({ view: e.target.value as typeof query.view })}>
          <option value="featured">{tr({ zh: '精选', en: 'Featured' })}</option>
          {event === '333' && dist && <option value="rare">{tr({ zh: '稀有度', en: 'Rarity' })}</option>}
          <option value="custom">{tr({ zh: '自选', en: 'Custom' })}</option>
        </select>
        <span className="rs-browser-range">{archive ? tr({ zh: 'WCA 历史题库', en: 'WCA archive' }) : dateRange}</span>
        {!custom && <span className="rs-browser-count" aria-live="polite">{tr({
          zh: `${entries.length} 条打乱`, en: `${entries.length} ${entries.length === 1 ? 'scramble' : 'scrambles'}`,
        })}</span>}
      </div>
      {custom && <div className="rs-browser-filters">
        {event === '333' && <>
          <MethodStagePicker isZh={isZh} method={method} stage={stage} methods={methods} stagesOf={stagesOf}
            onSelect={(method, stage) => update({ method, stage: stage || stagesOf(method)[0] || 'cross', moves: null })} />
          {method !== WHOLE_SOLVE && <SubsetColorPicker sel={sel} isZh={isZh} />}
        </>}
        <select className="rs-browser-select" aria-label={tr({ zh: '步数', en: 'Moves' })} value={moves ?? ''} onChange={e => update({ moves: e.target.value === '' ? null : Number(e.target.value) })}>
          <option value="">{tr({ zh: '不限步数', en: 'Any move count' })}</option>
          {[...new Set([...steps, ...(moves !== null ? [moves] : [])])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{stepOptionLabel(n)}</option>)}
        </select>
        {moves !== null && <select className="rs-browser-select" aria-label={tr({ zh: '步数条件', en: 'Move comparison' })} value={query.match} onChange={e => update({ match: e.target.value as typeof query.match })}>
          <option value="max">{tr({ zh: '以内', en: 'or fewer' })}</option>
          <option value="exact">{tr({ zh: '恰好', en: 'exactly' })}</option>
        </select>}
        <button type="button" className="rs-browser-reset" onClick={() => update({ method: 'std', stage: 'cross', colors: 'BGORWY', moves: null, match: 'max', scope: 'recent' })}>{tr({ zh: '重置', en: 'Reset' })}</button>
      </div>}
    </div>
    {event === '333' && !(custom && method === WHOLE_SOLVE) && (
      <div className="rs-browser-note">
        <div className="rs-base-examples">
          {baseExamples.map(example => (
            <span key={example.colors.length}>
              <span className="rs-scard-dot" aria-hidden="true"><SubsetSwatch colors={example.colors} highlight={example.highlight} /></span>
              {tr(example)}
            </span>
          ))}
        </div>
      </div>
    )}
    {custom && event === '333' && <div className="rs-browser-summary" aria-live="polite">
      {archive && <h3>{tr({ zh: '历史打乱', en: 'Archived scrambles' })}</h3>}
      <AppLink href={`/scramble/stats?${distributionQuery}`} prefetch={false}>{tr({ zh: '查看分布', en: 'View distribution' })}</AppLink>
    </div>}
    {custom && event === '333' && moves !== null && <div className="rs-browser-source">
      <button type="button" className="rs-browser-reset" onClick={() => update({ scope: archive ? 'recent' : 'archive', match: 'exact' })}>
        {archive ? tr({ zh: '回到近期样例', en: 'Recent examples' }) : tr({ zh: `查找历史 ${moves} 步题`, en: `Find ${moves}-move scrambles in the archive` })}
      </button>
    </div>}
    {view === 'rare' && <p className="rs-browser-note">{tr({ zh: '按各题标注的阶段与底色计算概率。', en: 'Probabilities use the stage and color selection shown on each scramble.' })}</p>}
    {archive ? <RecentArchiveResults key={`${ref.variant}:${ref.stage}:${subset}:${moves}:${query.page}`} variant={ref.variant} stage={ref.stage} colors={subset} moves={moves} method={method} metric={stage} page={Math.max(1, query.page)} onPage={page => { void setQuery({ page }); document.querySelector('.rs-browser-toolbar')?.scrollIntoView({ block: 'start' }); }} lp={lp} isZh={isZh} />
    : loadingEvent ? <p role="status">{tr({ zh: '加载中…', en: 'Loading…' })}</p> : shown.length ? <div className="rs-cards rs-browser-cards">
      {shown.map(entry => {
        const source = event === '333' ? data : eventsJson;
        const useOptimal = event === '333' || eventDifficulty;
        const optimal = useOptimal ? source?.opt?.[entry.id] : undefined;
        const colors = subsetColorsOf(entry.subsetKey);
        const prob = Number.isFinite(entry.p) ? formatProb(entry.p) ?? '' : '';
        const tag = event === '333' ? rarityTag(entry.uiVariant, entry.metric, entry.step, isZh)
          : tr({ zh: `${eventDifficulty ? '整解' : '打乱'} ${entry.step} 步`, en: `${eventDifficulty ? 'Optimal' : 'Scramble'} · ${entry.step} moves` });
        return <ScrambleCard key={entry.id} browse event={event} lp={lp} isZh={isZh}
          scramble={optimal ?? source?.scr[entry.id] ?? ''} optimal={!!optimal} m={source?.meta[entry.id]}
          color={entry.color || undefined} dotColors={colors} dotTitle={colors.length ? subsetDotTitle(colors, entry.color || undefined) : undefined}
          ssTarget={event === '333' ? stageSolverTarget(entry.uiVariant, entry.metric) : null}
          rarity={{ tag, prob }} analysis={{ variant: entry.uiVariant, metric: event === '333' ? entry.metric : '', step: entry.step, prob }}
          onSimilar={!custom ? () => similar(entry) : undefined} />;
      })}
    </div> : <div className="rs-browser-empty">
      <p>{tr({ zh: '近期样例中没有符合条件的打乱', en: 'No recent examples match these filters' })}</p>
      <button type="button" className="rs-browser-more" onClick={() => update({ moves: null, view: 'featured' })}>{tr({ zh: '浏览近期精选', en: 'Browse recent picks' })}</button>
    </div>}
    {!archive && shown.length > 0 && <div className="rs-browser-pagination">
      <span>{tr({ zh: `已显示 ${shown.length} / ${entries.length}`, en: `Showing ${shown.length} of ${entries.length}` })}</span>
    </div>}
    {!archive && !loadingEvent && count < entries.length && (
      <LoadMoreSentinel onLoadMore={() => { void setQuery({ count: count + 24 }); }} />
    )}
  </section>;
}

function RecentArchiveResults({ variant, stage, colors, moves, method, metric, page, onPage, lp, isZh }: {
  variant: string; stage: string; colors: string; moves: number; method: string; metric: string;
  page: number; onPage: (page: number) => void; lp: string; isZh: boolean;
}) {
  const [result, setResult] = useState<ByDifficultyResult | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setResult(undefined);
    void fetchByDifficulty({ variant, stage, colors, bin: moves, page, pageSize: 24 })
      .then(result => { if (active) setResult(result); });
    return () => { active = false; };
  }, [variant, stage, colors, moves, page, attempt]);
  if (result === undefined) return <p className="rs-browser-note" role="status">{tr({ zh: '正在查询历史题库…', en: 'Searching the archive…' })}</p>;
  if (result === null) return <div className="rs-browser-empty" role="status">
    <p>{tr({ zh: '题库暂时无法加载', en: 'The archive could not be loaded' })}</p>
    <button type="button" className="rs-browser-more" onClick={() => setAttempt(n => n + 1)}>{tr({ zh: '重试', en: 'Retry' })}</button>
  </div>;
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  return <>
    <p className="rs-browser-note" role="status">{tr({ zh: `${result.total} 条打乱 · 第 ${page} / ${pages} 页`, en: `${result.total} scrambles · Page ${page} of ${pages}` })}</p>
    {!result.scrambles.length && <p className="rs-browser-note">{tr({ zh: '这一页没有符合条件的打乱', en: 'No matching scrambles on this page' })}</p>}
    <div className="rs-cards rs-browser-cards">
      {result.scrambles.map(m => {
        const colorOrder = ['B', 'G', 'O', 'R', 'W', 'Y'] as const;
        const selected = colorOrder.filter(color => colors.includes(color));
        const color = selected.reduce<ColorLetter | undefined>((best, current) => {
          const value = m.cols[colorOrder.indexOf(current)];
          if (value == null || value < 0) return best;
          return best === undefined || value < m.cols[colorOrder.indexOf(best)] ? current : best;
        }, undefined);
        return <ScrambleCard key={`${m.ci}:${m.e}:${m.r}:${m.g}:${m.n}:${m.x}`} browse event="333" lp={lp} isZh={isZh}
          scramble={m.o ?? m.scramble} optimal={!!m.o} m={m} color={color} dotColors={selected}
          dotTitle={selected.length ? subsetDotTitle(selected, color) : undefined}
          ssTarget={stageSolverTarget(method, metric)} rarity={{ tag: rarityTag(method, metric, moves, isZh), prob: '' }}
          analysis={{ variant: method, metric, step: moves }} />;
      })}
    </div>
    <div className="rs-browser-pagination">
      {page > 1 && <button type="button" className="rs-browser-more" onClick={() => onPage(page - 1)}>{tr({ zh: '上一页', en: 'Previous' })}</button>}
      {page < pages && <button type="button" className="rs-browser-more" onClick={() => onPage(page + 1)}>{tr({ zh: '下一页', en: 'Next' })}</button>}
    </div>
  </>;
}

// ============================ 333:富控件(变体 × 类型 × 底色 × 步数)============================
