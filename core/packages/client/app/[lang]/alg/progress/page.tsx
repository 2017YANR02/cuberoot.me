'use client';
import { ClientLoadStatus } from '@/components/StartupStatus';
import ProgressHeading from './ProgressHeading';

import { sessionFetch } from '@/lib/session-fetch';
/**
 * /alg/progress — 公式学习进度总览。
 *
 * 两套数据合在一起讲同一件事:
 *   ① 手动标记(alg_case_marks):不熟 / 已掌握 —— 用户自己的判断。
 *   ② 记忆调度(alg_case_srs):到期时刻 / 间隔 / 遗忘次数 —— 系统算出来的记忆强度。
 * 标记回答「我认不认」,调度回答「还记不记得住」。分开采集,合起来展示。
 *
 * 登录用户走云端(先冲防抖队列再拉),未登录扫本地 localStorage;云端不可用一律静默回落本地。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from '@/components/AppLink';
import { pairName, pairHref, targetOf } from '@cuberoot/timer-ui/practice/lsll/chain';
import { CalendarCheck, CircleHelp, Clock3, Flame, Loader2, RotateCcw, Target } from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { ALG_PUZZLES, loadAlg as loadSourceAlg, type AlgPuzzle, type AlgCase } from '@cuberoot/shared/alg';
import { virtualAlgSet, VIRTUAL_ALG_SET_PARAMS } from '@/lib/alg-virtual-sets';
import { flushSweep, readSweep } from '@/lib/alg-sweep-store';
import { sweptScopes } from '@/lib/alg-sweep';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { CaseThumb } from '@/components/CaseThumb';
import { commonCaseSetup, loadAlg } from '@/lib/alg_case_alignment';
import { eventDisplayName } from '@/lib/wca-events';
import { useTranslation } from 'react-i18next';
import { useTimerConfirmController } from '@cuberoot/timer-ui/confirm-dialog';
import { getSessionToken, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { API_ORIGIN } from '@/lib/api-base';
import { countSetProgress } from '@cuberoot/timer-ui/practice/SetProgressStrip';
import { loadMarkOverview, readProgressMarks, resetSetMarks, MARK_STATUS_LABEL, type MarkOverview } from '@/lib/trainer-marks';
import { loadSrsDashboard, resetSetSrs, resetSrsDaily, type SrsDashboardData, type SrsOverview } from '@/lib/alg-srs-store';
import {
  dueForecast, heatmapGrid, streakDays, dayKey, retention, summarizeSrs, weakness,
  MASTER_DAYS,
  type SrsDaily, type SrsRecs,
} from '@/lib/alg-srs';
import { primaryCaseName } from '@/lib/alg_case_display';
import { caseKey } from '@/lib/trainer-case-key';
import { buildRows, progressTotals, validSetSize, type SetRow } from '@/lib/alg-progress-summary';
import { tr } from '@/i18n/tr';
import '../alg.css';
import './progress.css';

/** 每套 set 的总 case 数(进度条分母)。 */
async function fetchSetCounts(): Promise<Record<string, number>> {
  const res = await sessionFetch(`${API_ORIGIN}/v1/alg/sets`);
  if (!res.ok) return {};
  const rows = (await res.json()) as Array<{ puzzle: string; setSlug: string; count?: number }>;
  const out: Record<string, number> = {};
  for (const r of rows) if (typeof r.count === 'number') out[`${r.puzzle}/${r.setSlug}`] = r.count;
  return out;
}

/** 只核对计数冲突的实体集，避免总览下载全部公式。仅修正本次展示的快照。 */
async function reconcileProgress(marks: MarkOverview, srs: SrsDashboardData, counts: Record<string, number>, now: number) {
  const active = new Set([...Object.keys(marks), ...Object.keys(srs.overview)]);
  await Promise.all([...active].map(async key => {
    const size = counts[key];
    if (!size || validSetSize(size, marks[key] ?? { mastered: 0, learning: 0 }, srs.overview[key]?.tracked ?? 0)) return;
    const [puzzle, set] = key.split('/');
    const p = ALG_PUZZLES.find(value => value === puzzle);
    if (!p || virtualAlgSet(p, set)) return;
    try {
      const [file, details] = await Promise.all([
        loadSourceAlg(p, set),
        marks[key] ? readProgressMarks(p, set) : null,
      ]);
      if (!file.cases.length || (marks[key] && !details)) return;
      const keys = new Set(file.cases.map(caseKey));
      if (details) {
        const { mastered, learning } = countSetProgress([...keys], k => details[k]?.s);
        marks[key] = { mastered, learning };
      }
      counts[key] = keys.size;
      if (srs.recs[key]) {
        srs.recs[key] = Object.fromEntries(Object.entries(srs.recs[key]).filter(([k]) => keys.has(k)));
        srs.overview[key] = summarizeSrs(srs.recs[key], now);
      }
    } catch { /* 明细不可用时，buildRows 保留历史计数并隐藏占比。 */ }
  }));
}

function masteryPercent(n: number, total: number) {
  const percent = 100 * n / total;
  if (n > 0 && percent < 0.1) return '<0.1%';
  if (n < total && percent > 99.9) return '>99.9%';
  return `${Number(percent.toFixed(percent < 10 || percent > 99 ? 1 : 0))}%`;
}

/** 环弧和文字使用同一个分母。未学由底轨表示，不用最小弧长放大小比例。 */
function MasteryRing({ mastered, learning, total, large = false }: {
  mastered: number; learning: number; total: number | null; large?: boolean;
}) {
  const pct = total ? masteryPercent(mastered, total) : null;
  return (
    <div className={`alg-prog-ring${large ? ' is-large' : ''}${mastered === total ? ' is-complete' : ''}`}
      role="img" aria-label={pct
        ? tr({ zh: `掌握率 ${pct}`, en: `${pct} mastered` })
        : tr({ zh: '总数未知', en: 'Total unavailable' })}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" />
        {total && learning > 0 && <circle className="is-learning" cx="50" cy="50" r="44"
          pathLength="100" strokeDasharray={`${100 * (mastered + learning) / total} 100`} />}
        {total && mastered > 0 && <circle className="is-mastered" cx="50" cy="50" r="44"
          pathLength="100" strokeDasharray={`${100 * mastered / total} 100`} />}
      </svg>
      <div>
        <strong>{pct ?? '—'}</strong>
        {large && <span>{pct ? tr({ zh: '掌握率', en: 'Mastery' }) : tr({ zh: '总数未知', en: 'No total' })}</span>}
      </div>
    </div>
  );
}

function SummaryCount({ mark, n, label, total }: {
  mark: 'mastered' | 'learning' | 'none'; n: number; label: string; total?: number | null;
}) {
  const cls = `alg-prog-count is-${mark}`;
  const content = <>
    <span>{label}</span>
    <b>{n.toLocaleString()}{total ? <small> / {total.toLocaleString()}</small> : null}</b>
  </>;
  return n > 0
    ? <Link className={cls} href={`/alg/progress/cases?mark=${mark}${mark === 'none' ? '&sort=set' : ''}`} prefetch={false}>{content}</Link>
    : <div className={cls}>{content}</div>;
}

function ReviewStat({ icon, label, value, sub }: {
  icon: ReactNode; label: string; value: ReactNode; sub?: string;
}) {
  return <div className="alg-prog-tile">
    <span>{icon}{label}</span>
    <b>{value}</b>
    {sub && <small>{sub}</small>}
  </div>;
}

/**
 * 复习热力图(一年)。单色顺序标度:同一个 hue 由浅到深五档,数值越大越深 —— 不用彩虹。
 * 每格带 title,数字本身在 tooltip 里,不在格子上(格子只有 11px)。
 */
function Heatmap({ daily }: { daily: SrsDaily }) {
  const todayKey = dayKey(Date.now());
  const now = useMemo(() => Date.now(), [todayKey]);
  const weeks = 53;
  const grid = useMemo(() => heatmapGrid(daily, now, weeks), [daily, now]);
  // 窄屏放不下一年 → 横向滚动。默认停在最右(本周),而不是让人先划半天才看到今天。
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [grid]);
  const max = useMemo(() => {
    let m = 0;
    for (const col of grid) for (const cell of col) if (cell && cell.n > m) m = cell.n;
    return m;
  }, [grid]);
  const level = (n: number) => {
    if (n === 0) return 0;
    if (max <= 4) return Math.min(4, n);
    return Math.min(4, Math.ceil((n / max) * 4));
  };
  // 月份标签:每列取该列首日的月份,与上一列不同才标
  const monthLabels = grid.map((col, i) => {
    const first = col.find(Boolean);
    if (!first) return null;
    const d = new Date(first.ts);
    const prev = i > 0 ? grid[i - 1].find(Boolean) : null;
    if (prev && new Date(prev.ts).getMonth() === d.getMonth()) return null;
    // 月初距首尾太近时，给相邻月份留足文字宽度。
    if (i === 0 && new Date(grid[2][0]!.ts).getMonth() !== d.getMonth()) return null;
    return { i, label: tr({ zh: `${d.getMonth() + 1}月`, en: d.toLocaleString('en', { month: 'short' }) }) };
  }).filter(Boolean) as Array<{ i: number; label: string }>;

  return (
    <div className="alg-prog-heat-wrap">
      <div className="alg-prog-heat" ref={scrollRef} style={{ gridTemplateColumns: `repeat(${weeks}, minmax(13px, 1fr))` }}>
        {monthLabels.map(m => (
          <span key={m.i} className="alg-prog-heat-month" style={{ gridColumn: `${Math.min(m.i, weeks - 2) + 1} / span 2`, gridRow: 1 }}>
            {m.label}
          </span>
        ))}
        {grid.map((col, w) => col.map((cell, d) => (
          <span
            key={`${w}-${d}`}
            className={`alg-prog-heat-cell${cell ? ` lv${level(cell.n)}` : ' is-future'}`}
            style={{ gridColumn: w + 1, gridRow: d + 2 }}
            title={cell ? `${cell.day} ${cell.n} ${tr({ zh: '次复习', en: 'reviews' })}` : ''}
          />
        )))}
      </div>
      <div className="alg-prog-heat-legend">
        <span>{tr({ zh: '少', en: 'Less' })}</span>
        {[0, 1, 2, 3, 4].map(l => <span key={l} className={`alg-prog-heat-cell lv${l}`} />)}
        <span>{tr({ zh: '多', en: 'More' })}</span>
      </div>
    </div>
  );
}

/** 未来 14 天到期量。单系列柱状,一个轴,数值直接标在柱顶(只标非零)。 */
function DueForecast({ recs }: { recs: Record<string, SrsRecs> }) {
  const days = 14;
  const todayKey = dayKey(Date.now());
  const now = useMemo(() => Date.now(), [todayKey]);
  const buckets = useMemo(() => {
    const out = new Array<number>(days).fill(0);
    for (const ps in recs) {
      const f = dueForecast(recs[ps], now, days);
      for (let i = 0; i < days; i++) out[i] += f[i];
    }
    return out;
  }, [recs, now]);
  const max = Math.max(1, ...buckets);
  if (buckets.every(b => b === 0)) return null;
  const dayLabel = (i: number) => {
    if (i === 0) return tr({ zh: '今天', en: 'Today' });
    const d = new Date(now + i * 86_400_000);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };
  return (
    <section className="alg-prog-section">
      <h2 className="alg-prog-h2">{tr({ zh: '未来两周', en: 'Next two weeks' })}</h2>
      <div className="alg-prog-forecast">
        {buckets.map((n, i) => (
          <div key={i} className="alg-prog-fc-col" title={`${dayLabel(i)} ${n}`}>
            <span className="alg-prog-fc-num">{n > 0 ? n : ''}</span>
            <span
              className={`alg-prog-fc-bar${i === 0 ? ' is-today' : ''}`}
              style={{ height: `${Math.max(n > 0 ? 3 : 0, (n / max) * 62)}px` }}
            />
            <span className="alg-prog-fc-day">{i === 0 || i % 2 === 1 ? dayLabel(i) : ''}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 记忆强度分布:没练过 / 重学中 / 短期(<21天) / 长期(≥21天)。每段都有文字标签,不靠颜色单独表意。 */
function MaturityBar({ neverStudied, relearn, young, mature }: {
  neverStudied: number; relearn: number; young: number; mature: number;
}) {
  const total = neverStudied + relearn + young + mature;
  if (total === 0) return null;
  const segs = [
    { n: mature, cls: 'mature', zh: `长期记住(≥${MASTER_DAYS} 天)`, en: `Long-term (≥${MASTER_DAYS}d)` },
    { n: young, cls: 'young', zh: '短期记住', en: 'Short-term' },
    { n: relearn, cls: 'relearn', zh: '重学中', en: 'Relearning' },
    { n: neverStudied, cls: 'never', zh: '没练过', en: 'Never studied' },
  ].filter(s => s.n > 0);
  return (
    <div className="alg-prog-maturity">
      <div className="alg-prog-mat-bar">
        {segs.map(s => (
          <span key={s.cls} className={`is-${s.cls}`} style={{ width: `${(s.n / total) * 100}%` }} />
        ))}
      </div>
      <div className="alg-prog-mat-legend">
        {segs.map(s => (
          <span key={s.cls} className="alg-prog-mat-key">
            <i className={`is-${s.cls}`} aria-hidden />
            {tr({ zh: s.zh, en: s.en })} <b>{s.n}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function SetProgressRow({ row, onReset, busy }: {
  row: SetRow;
  onReset: (row: SetRow) => void;
  busy: boolean;
}) {
  // 虚拟集(LSLL)没有 select 页 —— 「挑 case」回它自己的浏览页
  const base = virtualAlgSet(row.puzzle, row.slug)?.selectHref(null)
    ?? `/alg/${row.puzzle}/${row.slug}/select`;
  /** 数字点下去进公式清单(带图和公式),范围钉死在这一套。 */
  const listHref = (mark: string) =>
    `/alg/progress/cases?mark=${mark}&set=${encodeURIComponent(row.key)}`;
  const { marks, srs } = row;
  const untouched = row.total ? row.total - marks.mastered - marks.learning : 0;
  const reset = busy ? tr({ zh: '重置中…', en: 'Resetting…' }) : tr({ zh: '重置', en: 'Reset' });
  const fraction = <>
    <b>{marks.mastered.toLocaleString()}</b>
    {row.total != null ? ` / ${row.total.toLocaleString()}` : ''}
    <span>{MARK_STATUS_LABEL.mastered()}</span>
  </>;
  return (
    <div className="alg-prog-row">
      <MasteryRing {...marks} total={row.total} />
      <div className="alg-prog-row-info">
        <div className="alg-prog-row-head">
          <Link href={base} className="alg-prog-set-name" prefetch={false}>{row.name}</Link>
          {srs.due > 0 && (
            <Link
              href={`/alg/${row.puzzle}/${row.slug}/run?mode=memo`}
              className="alg-prog-due-btn touch-target"
              prefetch={false}
            >
              {tr({ zh: '复习', en: 'Review' })} {srs.due}
            </Link>
          )}
          <Tooltip content={reset}>
            {tip => (
              <button {...tip} type="button" className="alg-prog-set-reset touch-target"
                aria-label={`${reset} ${row.name}`} onClick={() => onReset(row)} disabled={busy}>
                <RotateCcw size={15} aria-hidden />
              </button>
            )}
          </Tooltip>
        </div>
        {marks.mastered > 0
          ? <Link className="alg-prog-frac" href={listHref('mastered')} prefetch={false}>{fraction}</Link>
          : <span className="alg-prog-frac">{fraction}</span>}
        <div className="alg-prog-stats">
          {row.rounds && (
            <span className="alg-prog-stat">
              {tr({
                zh: `过完 ${row.rounds.done} / ${row.rounds.total} 轮`,
                en: `${row.rounds.done}/${row.rounds.total} rounds done`,
              })}
            </span>
          )}
          {marks.learning > 0 && (
            <Link href={listHref('learning')} className="alg-prog-stat is-learning" prefetch={false}>
              {MARK_STATUS_LABEL.learning()} {marks.learning}
            </Link>
          )}
          {/* 虚拟集(LSLL)的未学列不出来:57 万个 case 没有一张固定全表可以拿来相减 */}
          {untouched > 0 && (row.virtual ? (
            <span className="alg-prog-stat">
              {tr({ zh: '未学', en: 'New' })} {untouched.toLocaleString()}
            </span>
          ) : (
            <Link href={`${listHref('none')}&sort=set`} className="alg-prog-stat" prefetch={false}>
              {tr({ zh: '未学', en: 'New' })} {untouched}
            </Link>
          ))}
          {srs.mature > 0 && (
            <span className="alg-prog-stat is-mature">
              {tr({ zh: '长期记住', en: 'Long-term' })} {srs.mature}
            </span>
          )}
          {srs.lapses > 0 && (
            <span className="alg-prog-stat is-lapse">
              {tr({ zh: '忘过', en: 'Lapses' })} {srs.lapses}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface WeakEntry { ps: string; puzzle: AlgPuzzle; set: string; key: string; lapses: number; ivl: number; score: number }

/**
 * 最该回头看的公式:按「忘过几次 + 难度因子 + 间隔短」排。缩略图要 case 数据,
 * 而 case 数据是每套几百 KB 的 JSON —— 所以按钮触发再拉,不在进入页面时默默下载。
 */
function WeakCards({ recs }: { recs: Record<string, SrsRecs> }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<{ entries: WeakEntry[]; byPs: Record<string, AlgCase[]> } | null>(null);

  const top = useMemo<WeakEntry[]>(() => {
    const out: WeakEntry[] = [];
    for (const ps in recs) {
      const [puzzle, ...rest] = ps.split('/');
      if (!(ALG_PUZZLES as readonly string[]).includes(puzzle)) continue;
      for (const k in recs[ps]) {
        const r = recs[ps][k];
        if (r.n === 0 || r.l === 0) continue;   // 从没忘过的不算薄弱
        out.push({
          ps, puzzle: puzzle as AlgPuzzle, set: rest.join('/'), key: k,
          lapses: r.l, ivl: r.iv, score: weakness(r),
        });
      }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 18);
  }, [recs]);

  useEffect(() => {
    if (!open || !top.length) return;
    let cancelled = false;
    const sets = [...new Set(top.map(t => t.ps))];
    void Promise.all(sets.map(ps => {
      const [p, ...rest] = ps.split('/');
      const slug = rest.join('/');
      const virtual = virtualAlgSet(p as AlgPuzzle, slug);
      if (virtual?.loadCasesByKeys) {
        return virtual.loadCasesByKeys(top.filter(t => t.ps === ps).map(t => t.key))
          .then(cases => [ps, cases] as const)
          .catch(() => [ps, [] as AlgCase[]] as const);
      }
      // 没有按 key 加载能力的虚拟集不能去拉一个注定 404 的库表。
      if (virtual) return Promise.resolve([ps, [] as AlgCase[]] as const);
      return loadAlg(p as AlgPuzzle, slug)
        .then(f => [ps, f.cases] as const)
        .catch(() => [ps, [] as AlgCase[]] as const);
    })).then(pairs => {
      if (!cancelled) setLoaded({ entries: top, byPs: Object.fromEntries(pairs) });
    });
    return () => { cancelled = true; };
  }, [open, top]);

  if (top.length === 0) return null;

  return (
    <section className="alg-prog-section">
      <h2 className="alg-prog-h2">{tr({ zh: '最该回头看的', en: 'Worth another look' })}</h2>
      {!open ? (
        <button type="button" className="alg-prog-reveal" onClick={() => setOpen(true)}>
          {tr({ zh: `显示 ${top.length} 个薄弱公式`, en: `Show ${top.length} shaky algorithms` })}
        </button>
      ) : loaded?.entries !== top ? (
        <div className="alg-prog-loading"><Loader2 size={15} className="alg-prog-spin" /> {tr({ zh: '加载中…', en: 'Loading…' })}</div>
      ) : (
        <div className="alg-prog-weak-grid">
          {top.map(w => {
            const cs = loaded.byPs[w.ps] ?? [];
            const c = cs.find(x => caseKey(x) === w.key);
            const pair = targetOf(c);
            const label = w.set === 'lsll' ? pairName(pair) ?? 'ZBLS → ZBLL' : c ? primaryCaseName(w.puzzle, w.set, c) : w.key.split('|').pop() ?? w.key;
            return (
              <Link
                key={`${w.ps}|${w.key}`}
                href={pair ? pairHref(pair, true) : `/alg/${w.puzzle}/${w.set}/run?mode=memo`}
                className="alg-prog-weak"
                prefetch={false}
                title={tr({
                  zh: `${w.set.toUpperCase()} ${label} 忘过 ${w.lapses} 次`,
                  en: `${w.set.toUpperCase()} ${label} ${w.lapses} lapses`,
                })}
              >
                {c ? (
                  <CaseThumb local
                    puzzle={w.puzzle}
                    set={w.set}
                    sticker={c.sticker}
                    alg={c.algs.flat()[0]?.alg ?? c.standard ?? ''}
                    setup={commonCaseSetup(w.puzzle, w.set, c)}
                    size={62}
                  />
                ) : <span className="alg-prog-weak-blank" aria-hidden />}
                <span className="alg-prog-weak-name">{label}</span>
                <span className="alg-prog-weak-lapse">
                  {tr({ zh: `忘过 ${w.lapses}`, en: `${w.lapses}×` })}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ── 页面 ───────────────────────────────────────────────────────

export default function AlgProgressPage() {
  return <Progress key={useOwnerKey()} />;
}

function Progress() {
  const { confirm, dialog } = useTimerConfirmController(tr({ zh: 'zh', en: 'en' }));
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [marks, setMarks] = useState<MarkOverview | null>(null);
  const [srsOv, setSrsOv] = useState<SrsOverview>({});
  const [recs, setRecs] = useState<Record<string, SrsRecs>>({});
  const [daily, setDaily] = useState<SrsDaily>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  /** `puzzle/slug` → 过完了几个范围(LSLL:494 轮里走完几轮)。 */
  const [sweptRounds, setSweptRounds] = useState<Record<string, number>>({});
  /** 正在重置的对象:set 的 `puzzle/slug`,或 'all'。 */
  const [resetting, setResetting] = useState<string | null>(null);
  const loggedIn = !!useAuthUser();

  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++revision.current;
    const session = getSessionToken();
    const now = Date.now();
    await flushSweep();   // 刚从训练页过来:防抖队列里那一笔还没上去
    if (session !== getSessionToken() || revision.current !== request) return;
    const [mk, srs, ct, sw] = await Promise.all([
      loadMarkOverview(),
      loadSrsDashboard(now),
      fetchSetCounts().catch((): Record<string, number> => ({})),
      // 「过完几轮」只有虚拟集用得上,而虚拟集统共一个 —— 直接按注册表逐个读
      Promise.all(VIRTUAL_ALG_SET_PARAMS.map(async v => {
        const vs = virtualAlgSet(v.puzzle as AlgPuzzle, v.set);
        const s = await readSweep(v.puzzle, v.set).catch(() => null);
        // 大类范围(`ap` / `ap-eo2`)也会记 sweep,但它们不是轮 —— `roundLabel` 认得出来
        const done = s ? sweptScopes(s, k => vs?.roundLabel?.(k) != null) : 0;
        return [`${v.puzzle}/${v.set}`, done] as const;
      })).then(Object.fromEntries),
    ]);
    if (session !== getSessionToken() || revision.current !== request) return;
    await reconcileProgress(mk, srs, ct, now);
    if (session !== getSessionToken() || revision.current !== request) return;
    setCounts(ct);
    setSweptRounds(sw);
    setSrsOv(srs.overview);
    setRecs(srs.recs);
    setDaily(srs.daily);
    setMarks(mk);
  }, []);

  useEffect(() => {
    void refresh();
    return () => { ++revision.current; };
  }, [refresh]);

  const byPuzzle = useMemo<Map<AlgPuzzle, SetRow[]>>(
    () => (marks ? buildRows(marks, srsOv, counts, sweptRounds) : new Map()),
    [marks, srsOv, counts, sweptRounds],
  );

  const totals = useMemo(() => progressTotals(byPuzzle), [byPuzzle]);

  // 未学 = 分母已知的套里,一个状态都没标过的。虚拟集(LSLL)不进分母,否则 57 万把这个数写死
  const untouched = Math.max(0, totals.known - totals.knownMarked);
  const todayKey = dayKey(Date.now());
  const now = useMemo(() => Date.now(), [todayKey]);
  const streak = useMemo(() => streakDays(daily, now), [daily, now]);
  const today = daily[todayKey]?.[0] ?? 0;
  const ret = useMemo(() => {
    // 全部 set 合起来算保持率
    const all: SrsRecs = {};
    for (const ps in recs) Object.assign(all, Object.fromEntries(
      Object.entries(recs[ps]).map(([k, v]) => [`${ps}|${k}`, v]),
    ));
    return retention(all);
  }, [recs]);

  // 每套都重置完了、只剩复习日历时也不能落回空态 —— 否则日历还在,却没有入口清它
  const hasAny = totals.sets > 0 || Object.keys(daily).length > 0;

  /** 清一套:标记 + 记忆排期。云端先删,失败就整个中止(不留「本地清了云端还在」的半态)。 */
  const resetProgress = async (selected?: SetRow) => {
    if (resetting !== null) return;
    const session = getSessionToken();
    const rows = selected ? [selected] : [...byPuzzle.values()].flat();
    const ok = await confirm({
      title: selected ? tr({
        zh: `重置「${selected.name}」的学习进度？`,
        en: `Reset your progress on ${selected.name}?`,
      }) : tr({ zh: '重置全部学习进度？', en: 'Reset all learning progress?' }),
      message: selected ? tr({
        zh: '这套公式的掌握标记和记忆排期会清空，无法撤销。复习日历会保留。',
        en: 'This permanently clears the marks and memory schedule for this set. Your review calendar will be kept.',
      }) : tr({
        zh: `将清空 ${rows.length} 套公式的掌握标记和记忆排期，以及复习日历和连续天数，无法撤销。`,
        en: `This permanently clears marks and schedules for ${rows.length} sets, your review calendar and your streak.`,
      }),
      confirmLabel: tr({ zh: '重置', en: 'Reset' }),
      destructive: true,
    });
    if (!ok || session !== getSessionToken()) return;
    setResetting(selected?.key ?? 'all');
    try {
      for (const row of rows) {
        await resetSetMarks(row.puzzle, row.slug);
        if (session !== getSessionToken()) return;
        await resetSetSrs(row.puzzle, row.slug);
        if (session !== getSessionToken()) return;
      }
      if (!selected) await resetSrsDaily();
    } catch (e) {
      console.warn('[alg/progress] reset failed', e);
      if (session === getSessionToken()) void confirm({
        alertOnly: true,
        message: tr({
          zh: '重置未完成。部分进度可能已清空，请检查网络后重试。',
          en: 'Reset did not finish. Some progress may already be cleared. Check your connection and try again.',
        }),
      });
    } finally {
      if (session === getSessionToken()) await refresh();
      setResetting(null);
    }
  };

  return (
    <div className="alg-progress-page">
      {dialog}
      <ProgressHeading backHref="/alg" title={tr({ zh: '学习进度', en: 'Learning Progress' })} />

      <div className="alg-prog-body">
        {marks == null ? (
          <ClientLoadStatus />
        ) : !hasAny ? (
          <div className="alg-prog-empty">
            <p>{tr({ zh: '还没有任何学习记录。', en: 'Nothing tracked yet.' })}</p>
            <p className="alg-prog-empty-hint">
              {tr({
                zh: '选择一套公式开始练习，或标记「不熟」「已掌握」。这里会汇总学习进度和复习记录。',
                en: 'Practice a set or mark cases as shaky or mastered. Your progress and review history will appear here.',
              })}
            </p>
            <Link href="/alg" className="alg-prog-cta" prefetch={false}>
              {tr({ zh: '去公式库', en: 'Browse algorithms' })}
            </Link>
          </div>
        ) : (
          <>
            <div className="alg-prog-summary">
              {(totals.known > 0 || totals.marked > 0) && (
                <div className="alg-prog-breakdown">
                  <MasteryRing large mastered={totals.mastered} learning={totals.learning}
                    total={totals.complete ? totals.known : null} />
                  <div className="alg-prog-counts">
                    <SummaryCount mark="mastered" n={totals.mastered} label={MARK_STATUS_LABEL.mastered()}
                      total={totals.complete ? totals.known : null} />
                    <SummaryCount mark="learning" n={totals.learning} label={MARK_STATUS_LABEL.learning()} />
                    {totals.complete && <SummaryCount mark="none" n={untouched} label={tr({ zh: '未学', en: 'New' })} />}
                  </div>
                </div>
              )}
              <div className="alg-prog-tiles">
                <ReviewStat icon={<Clock3 size={17} />} label={tr({ zh: '待复习', en: 'Due now' })} value={totals.due} />
                <ReviewStat icon={<CalendarCheck size={17} />} label={tr({ zh: '今日复习', en: 'Reviewed today' })} value={today} />
                <ReviewStat icon={<Flame size={17} />} label={tr({ zh: '连续天数', en: 'Day streak' })} value={streak} />
                {ret.samples >= 10 && (
                  <ReviewStat icon={<Target size={17} />} label={tr({ zh: '记忆保持率', en: 'Retention' })}
                    value={`${Math.round(ret.rate * 100)}%`} sub={tr({ zh: `${ret.samples} 次复习`, en: `${ret.samples} reviews` })} />
                )}
              </div>
            </div>

            {!loggedIn && (
              <p className="alg-prog-note">
                {tr({
                  zh: '当前记录只存在本机。登录后可跨设备同步。',
                  en: 'Everything is stored on this device only. Log in to sync across devices.',
                })}
              </p>
            )}

            {byPuzzle.size > 0 && (
              <section className="alg-prog-section">
                <h2 className="alg-prog-h2 alg-prog-heading">
                  {tr({ zh: '公式集进度', en: 'Progress by set' })}
                  <small>{tr({ zh: `${totals.sets} 套`, en: `${totals.sets} active` })}</small>
                </h2>
                {ALG_PUZZLES.filter(p => byPuzzle.has(p)).map(p => (
                  <div key={p} className="alg-prog-group">
                    <h3 className="alg-prog-group-title">
                      <EventIcon event={p} className="alg-prog-group-icon" />
                      <span>{eventDisplayName(p, isZh)}</span>
                    </h3>
                    <div className="alg-prog-sets">
                      {byPuzzle.get(p)!.map(row => (
                        <SetProgressRow
                          key={row.slug}
                          row={row}
                          onReset={resetProgress}
                          busy={resetting === row.key || resetting === 'all'}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {totals.tracked > 0 && (
              <section className="alg-prog-section">
                <h2 className="alg-prog-h2">{tr({ zh: '记忆强度', en: 'Memory strength' })}</h2>
                <MaturityBar
                  neverStudied={Math.max(0, totals.known - totals.knownTracked)}
                  relearn={totals.relearn}
                  young={totals.young}
                  mature={totals.mature}
                />
                <p className="alg-prog-sub">
                  {tr({
                    zh: `累计复习 ${totals.reviews} 次，遗忘 ${totals.lapses} 次。`,
                    en: `${totals.reviews} reviews and ${totals.lapses} lapses.`,
                  })}
                </p>
              </section>
            )}

            <section className="alg-prog-section">
              <h2 className="alg-prog-h2 alg-prog-heading">
                {tr({ zh: '复习日历', en: 'Review calendar' })}
                <Tooltip openOnClick content={tr({
                  zh: '复习间隔根据自评调整：回忆越熟练，间隔越长；选择「忘了」后会重新安排练习。',
                  en: 'Review intervals follow your grade: stronger recall means longer gaps; forgotten cases return for practice.',
                })}>
                  {tip => (
                    <button {...tip} type="button" className="alg-prog-help touch-target"
                      aria-label={tr({ zh: '复习间隔说明', en: 'About review intervals' })}>
                      <CircleHelp size={16} aria-hidden />
                    </button>
                  )}
                </Tooltip>
              </h2>
              <Heatmap daily={daily} />
            </section>

            <DueForecast recs={recs} />
            <WeakCards recs={recs} />

            {/* 重置全部:放在最底下,离日常操作最远的地方 */}
            <section className="alg-prog-section">
              <button
                type="button"
                className="alg-prog-reset-all"
                onClick={() => void resetProgress()}
                disabled={resetting !== null}
              >
                {resetting === 'all'
                  ? tr({ zh: '重置中…', en: 'Resetting…' })
                  : tr({ zh: '重置全部学习进度', en: 'Reset all progress' })}
              </button>
              <p className="alg-prog-sub">
                {tr({
                  zh: loggedIn
                    ? '清空全部标记、记忆排期与复习日历,所有设备一起生效,不能撤销。'
                    : '清空本机的全部标记、记忆排期与复习日历,不能撤销。',
                  en: loggedIn
                    ? 'Clears every mark, memory schedule and the review calendar, on all your devices. Cannot be undone.'
                    : 'Clears every mark, memory schedule and the review calendar stored on this device. Cannot be undone.',
                })}
              </p>
            </section>

          </>
        )}
      </div>
    </div>
  );
}
