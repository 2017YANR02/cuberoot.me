'use client';
import AppLink from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import '@cuberoot/timer-ui/compact-select.css';

/**
 * /scramble/mcc — Movecount Coefficient(MCC)公式测速。
 *
 * Port of trangium.github.io/MovecountCoefficient(MIT,算法引擎见 lib/mcc.ts,
 * 与上游 golden 对拍锁定)。长篇计分说明独立到 /scramble/mcc-about,
 * 选项与权重参数折叠收起并展示生效摘要。
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQueryState, parseAsBoolean, parseAsStringEnum } from 'nuqs';
import { HelpCircle } from '@app-foundation/icons/lucide';

import BoolToggle from '@/components/BoolToggle';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import SortArrow from '@/components/SortArrow';
import { ClearButton } from '@/components/ClearButton';
import { ESQ_SLIDERS, MCC_SLIDERS, ParamSliders } from '@/components/ParamSliders';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import {
  algSpeed, getESQ, getSTM, normalizeLine,
  MCC_DEFAULTS, ESQ_DEFAULTS, type EsqParams, type MccParams,
} from '@/lib/mcc';
import { pocketCost } from '@/lib/pocket-cost';
import './mcc.css';

// 支持转动手感评分的项目(以后扩展新项目 = 往这里加 id + 在 rows 里接对应模型)。
type Puzzle = '333' | '222';
const MCC_PUZZLE_SET = new Set<string>(['333', '222']);
const NO_NONWCA_PUZZLES = new Set<string>(); // 本页暂不列非 WCA 项目
type Metric = 'mcc' | 'esq';
type SortKey = 'input' | 'stm' | 'metric';
type SortDir = 'asc' | 'desc';

const DRAFT_KEY = 'cuberoot:mcc:draft:v1';

const EXAMPLE_333 = [
  "R U R' U' R' F R2 U' R' U' R U R' F'",
  "R U R' F' R U R' U' R' F R2 U' R'",
  "R' U L' U2 R U' R' U2 R L",
  'M2 U M2 U2 M2 U M2',
  "M2 U M U2 M' U M2",
  "x R' U R' D2 R U' R' D2 R2 x'",
  "R2 U R' U R' U' R U' R2 U' D R' U R D'",
].join('\n');

// 二阶只用 U R F(固定 DBL 角):几条常见 EG/CLL 手法 + 打乱段,展示代价差异。
const EXAMPLE_222 = [
  "R U R' U R U2 R'",
  "R U2 R' U' R U' R'",
  "F R U' R' U' R U R' F'",
  "R U R' U' R' F R F'",
  'R2 U2 R U2 R2',
  "R U' R F2 R' U R'",
  "F R U R' U' F'",
].join('\n');

interface Row {
  /** 输入里的行号(1 起,含空行,便于与左侧对照) */
  line: number;
  alg: string;
  stm: number;
  /** 数值 = 正常;字符串 = 未知步名 */
  value: number | string;
}

/** 显示用:去浮点尾巴,最多 2 位小数。 */
const fmt = (n: number) => String(Math.round(n * 100) / 100);

const UNKNOWN_PREFIX = 'Unknown move: ';

export default function MccPage() {
  const t = useT();
  const params = useParams();
  const isZh = params?.lang === 'zh';

  const [input, setInput] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const [puzzle, setPuzzle] = useQueryState('p', parseAsStringEnum<Puzzle>(['333', '222']).withDefault('333'));
  const [metric, setMetric] = useQueryState('metric', parseAsStringEnum<Metric>(['mcc', 'esq']).withDefault('mcc'));
  const [ignoreUnknown, setIgnoreUnknown] = useQueryState('skipUnknown', parseAsBoolean.withDefault(false));
  const [ignoreAuf, setIgnoreAuf] = useQueryState('noAuf', parseAsBoolean.withDefault(true));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mccParams, setMccParams] = useState<MccParams>(MCC_DEFAULTS);
  const [esqParams, setEsqParams] = useState<EsqParams>(ESQ_DEFAULTS);
  // 默认按当前指标升序 = 最快的公式排最前(对应上游的 Calculate & Sort)
  const [sortKey, setSortKey] = useState<SortKey>('metric');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  // 查看计分说明返回后保留当前输入的公式(挂载后恢复,不触碰 SSR 首帧)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) setInput(saved);
    } catch {
      // ignore storage errors
    }
    setDraftReady(true);
  }, []);

  useEffect(() => {
    if (!draftReady) return;
    try {
      if (input) sessionStorage.setItem(DRAFT_KEY, input);
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore storage errors
    }
  }, [draftReady, input]);

  // 二阶忽略 AUF 概念(那是三阶末层调整),STM 也按不忽略算。
  const effIgnoreAuf = puzzle === '333' && ignoreAuf;

  const rows = useMemo<Row[]>(() => {
    // 上游把 \t 当换行(方便从表格粘贴);这里解析时等价处理,不改写输入框
    const lines = input.split(/\r?\n|\t/);
    const out: Row[] = [];
    for (let i = 0; i < lines.length; i++) {
      const alg = lines[i].trim();
      if (!alg) continue;
      const norm = normalizeLine(alg);
      const value = puzzle === '222'
        ? pocketCost(norm, ignoreUnknown)
        : metric === 'mcc'
          ? algSpeed(norm, ignoreUnknown, effIgnoreAuf, mccParams)
          : getESQ(norm, effIgnoreAuf, esqParams);
      out.push({
        line: i + 1,
        alg,
        stm: getSTM(alg, effIgnoreAuf),
        value: typeof value === 'string' ? value.slice(UNKNOWN_PREFIX.length) : value,
      });
    }
    return out;
  }, [input, puzzle, metric, ignoreUnknown, effIgnoreAuf, mccParams, esqParams]);

  const sorted = useMemo(() => {
    if (sortKey === 'input') return rows;
    const num = (r: Row) => {
      if (sortKey === 'stm') return r.stm;
      return typeof r.value === 'number' ? r.value : Infinity; // 错误行沉底,同上游 customParseFloat
    };
    return [...rows].sort((a, b) => (sortDir === 'asc' ? num(a) - num(b) : num(b) - num(a)));
  }, [rows, sortKey, sortDir]);

  const stats = useMemo(() => {
    const vals = rows.filter((r): r is Row & { value: number } => typeof r.value === 'number');
    if (vals.length === 0) return null;
    return {
      n: rows.length,
      meanMetric: vals.reduce((s, r) => s + r.value, 0) / vals.length,
      meanStm: vals.reduce((s, r) => s + r.stm, 0) / vals.length,
    };
  }, [rows]);

  const toggleSort = (key: Exclude<SortKey, 'input'>) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc'); // 升序在前 = 最快的公式排最上,对应上游 Calculate & Sort
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortKey('input');
    }
  };

  const isPocket = puzzle === '222';
  const metricName = isPocket
    ? tr({ zh: '转动代价', en: 'Turn cost' })
    : metric === 'mcc' ? 'MCC' : tr({ zh: '增强 SQTM', en: 'Enhanced SQTM' });
  const showUnknownToggle = isPocket || metric === 'mcc';

  return (
    <div className="mcc-page">
      <header className="mcc-header">
        <PageHeading backHref="/scramble">
          MCC
          <Tooltip content={t('计分说明', 'Scoring guide')}>
            {(tip) => (
              <AppLink
                {...tip}
                href="/scramble/mcc-about"
                className="mcc-title-help touch-target"
                aria-label={t('查看计分说明', 'Open scoring guide')}
              >
                <HelpCircle size={18} strokeWidth={1.75} />
              </AppLink>
            )}
          </Tooltip>
        </PageHeading>
        <p className="mcc-lead">
          {isPocket
            ? t(
              '按 WCA 官方二阶握位代价模型评估公式顺手度，数值越低越顺手。',
              "Score 2x2 turn comfort with WCA's official grip-cost model — lower is smoother.",
            )
            : t(
              '评估三阶公式的手速潜力（Movecount Coefficient），数值越低越快。',
              'Estimate 3x3 execution speed (Movecount Coefficient) — lower is faster.',
            )}
        </p>
      </header>

      <div className="mcc-controls">
        <PuzzlePicker
          isZh={isZh}
          selectedEvent={puzzle}
          wcaEvents={MCC_PUZZLE_SET}
          availableEvents={NO_NONWCA_PUZZLES}
          showTriggerLabel
          showArrow
          onSelect={(id) => { void setPuzzle(id as Puzzle); }}
        />
        {!isPocket && (
          <select
            value={String(metric === 'esq')}
            onChange={event => { const v = event.currentTarget.value === 'true'; void setMetric(v ? 'esq' : 'mcc'); }}
            aria-label={tr({ zh: '输出指标', en: 'Output metric' })}
            className="native-select"
          >
            <option value="false">MCC</option>
            <option value="true">{tr({ zh: '增强 SQTM', en: 'Enhanced SQTM' })}</option>
          </select>
        )}
        {!isPocket && (
          <BoolToggle
            value={ignoreAuf}
            onChange={(v) => { void setIgnoreAuf(v); }}
            label={t('忽略首尾 U 步', 'Ignore leading & trailing U moves')}
          />
        )}
        {showUnknownToggle && (
          <BoolToggle
            value={ignoreUnknown}
            onChange={(v) => { void setIgnoreUnknown(v); }}
            label={t('跳过未知步', 'Skip unknown moves')}
          />
        )}
        {!isPocket && (
          <MoreToggle
            className="mcc-options-toggle"
            onClick={() => setShowAdvanced((v) => !v)}
            expanded={showAdvanced}
          >
            {t('权重参数', 'Weights')}
          </MoreToggle>
        )}
      </div>

      {!isPocket && (
        <MoreTogglePanel expanded={showAdvanced} contentClassName="mcc-options-panel">
          {metric === 'mcc'
            ? <ParamSliders className="mcc-advanced" specs={MCC_SLIDERS} values={mccParams} defaults={MCC_DEFAULTS} onChange={setMccParams} />
            : <ParamSliders className="mcc-advanced" specs={ESQ_SLIDERS} values={esqParams} defaults={ESQ_DEFAULTS} onChange={setEsqParams} />}
        </MoreTogglePanel>
      )}

      <div className="mcc-body">
        <section className="mcc-input-col">
          <div className="mcc-col-head">
            <h2>{t('公式（每行一条）', 'Algs (one per line)')}</h2>
            {input !== '' && <ClearButton variant="standalone" onClick={() => setInput('')} />}
            {input === '' && (
              <button type="button" className="mcc-example" onClick={() => setInput(isPocket ? EXAMPLE_222 : EXAMPLE_333)}>
                {t('填入示例', 'Load example')}
              </button>
            )}
          </div>
          <textarea
            autoComplete="off"
            className="mcc-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={Math.max(12, Math.min(36, input.split('\n').length + 2))}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={isPocket
              ? "R U R' U R U2 R'\nF R U' R' U' R U R' F'\n…"
              : "R U R' U' R' F R2 U' R' U' R U R' F'\nR U R' F' R U R' U' R' F R2 U' R'\n…"}
          />
          <p className="mcc-hint">
            {isPocket
              ? t('仅支持 U R F 三面。', 'U R F moves only.')
              : t('宽层转动请用小写（如 r）。支持中层转动 M E S 和转体 x y z。', 'Use lowercase for wide turns (e.g. r). Slice turns (M E S) and rotations (x y z) are also supported.')}
          </p>
        </section>

        <section className="mcc-result-col">
          {stats && (
            <p className="mcc-stats">
              {t(`${stats.n} 条`, `${stats.n} algs`)}
              <span className="mcc-stats-sep" />
              {t(`平均 ${metricName} ${stats.meanMetric.toFixed(2)}`, `mean ${metricName} ${stats.meanMetric.toFixed(2)}`)}
              <span className="mcc-stats-sep" />
              {t(`平均 STM ${stats.meanStm.toFixed(2)}`, `mean STM ${stats.meanStm.toFixed(2)}`)}
            </p>
          )}
          {rows.length === 0 ? (
            <p className="mcc-empty">{t('输入或粘贴公式后即时计算。', 'Results appear as you type or paste.')}</p>
          ) : (
            <div className="mcc-table-wrap">
              <table className="mcc-table">
                <thead>
                  <tr>
                    <th className="mcc-th-line">#</th>
                    <th className="mcc-th-alg">{t('公式', 'Alg')}</th>
                    <th className="mcc-th-num">
                      <button type="button" className="mcc-th-sort" onClick={() => toggleSort('stm')}>
                        STM<SortArrow active={sortKey === 'stm'} dir={sortDir} />
                      </button>
                    </th>
                    <th className="mcc-th-num">
                      <button type="button" className="mcc-th-sort" onClick={() => toggleSort('metric')}>
                        {metricName}<SortArrow active={sortKey === 'metric'} dir={sortDir} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => (
                    <tr key={r.line}>
                      <td className="mcc-td-line">{r.line}</td>
                      <td className="mcc-td-alg">{r.alg}</td>
                      <td className="mcc-td-num">{r.stm}</td>
                      <td className="mcc-td-num">
                        {typeof r.value === 'number'
                          ? fmt(r.value)
                          : <span className="mcc-unknown">{t(`未知步 ${r.value}`, `unknown move ${r.value}`)}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <p className="mcc-credit">
        {isPocket ? (
          <>
            {t('二阶模型移植自 ', '2x2 model ported from ')}
            <a href="https://github.com/thewca/tnoodle" target="_blank" rel="noreferrer">TNoodle</a>
          </>
        ) : (
          <>
            {t('算法移植自 ', 'Ported from ')}
            <a href="https://github.com/trangium/trangium.github.io" target="_blank" rel="noreferrer">trangium/MovecountCoefficient</a>
            {t('（MIT）', ' (MIT)')}
          </>
        )}
      </p>
    </div>
  );
}
