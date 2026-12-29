'use client';
import { startSearchWorker } from '../_search-worker';

/**
 * /scramble/sub-solver — trangium Subsolver 移植:在限定步组内枚举 3x3 一个状态的
 * 深度上限内的解,按 MCC 升序排列。复用 Batch Solver 引擎(lib/batch-solver.ts)。
 */
import PageHeading from '@/components/PageHeading';
import { ClearButton } from '@/components/ClearButton';
import { useEffect, useMemo, useRef, useState } from 'react';
import BoolToggle from '@/components/BoolToggle';
import { ParamSliders, type ParamSliderSpec } from '@/components/ParamSliders';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { algSpeed, MCC_DEFAULTS } from '@/lib/mcc';
import { BATCH_PUZZLE_PRESETS, type BatchSolverInput, type BatchSolverMessage } from '@/lib/batch-solver';
import { createBatchSolverWorker } from '@/lib/batch-solver-client';
import './sub-solver.css';

const MOVE_ROWS: string[][] = [
  ['U', 'R', 'F', 'D', 'L', 'B'],
  ['u', 'r', 'f', 'd', 'l', 'b'],
  ['M', 'S', 'E'],
];

type DepthKey = 'prune' | 'search';
const DEPTH_SLIDERS: ParamSliderSpec<DepthKey>[] = [
  { key: 'prune', zh: '建表深度', en: 'Prune depth', min: 0, max: 10, step: 1 },
  { key: 'search', zh: '搜索深度', en: 'Search depth', min: 0, max: 12, step: 1 },
];
const DEPTH_DEFAULTS: Record<DepthKey, number> = { prune: 5, search: 6 };

const EXAMPLE = "R U R' U R U2 R'";
const MAX_ROWS = 200;

export default function SubSolverPage() {
  const t = useT();

  const [moves, setMoves] = useState<Set<string>>(new Set(['U', 'R', 'F']));
  const [depths, setDepths] = useState<Record<DepthKey, number>>(DEPTH_DEFAULTS);
  const [ignoreAuf, setIgnoreAuf] = useState(true);
  const [scramble, setScramble] = useState('');

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [solutions, setSolutions] = useState<string[]>([]);
  const [depth, setDepth] = useState(0);
  const [finished, setFinished] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bufRef = useRef<string[]>([]);
  const seenRef = useRef<Set<string>>(new Set());

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (flushTimerRef.current !== null) clearInterval(flushTimerRef.current);
  }, []);

  const flush = () => {
    if (bufRef.current.length === 0) return;
    const fresh = bufRef.current;
    bufRef.current = [];
    setSolutions((prev) => [...prev, ...fresh]);
  };

  const stopSearch = () => {
    flush();
    if (flushTimerRef.current !== null) clearInterval(flushTimerRef.current);
    flushTimerRef.current = null;
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
  };

  const startSearch = () => {
    if (running) {
      stopSearch();
      return;
    }
    const alg = scramble.trim();
    if (!alg) {
      setError(t('请先填写要解的状态，或点「填入示例」试试。', 'Enter a state to solve first, or click "Load example".'));
      return;
    }
    if (/[[\]<>#,]/.test(alg)) {
      setError(t('这里只解单个状态；多分支、生成元或 # 语法请用批量求解。', 'Subsolver handles one state; for branches, generators or # syntax use Batch Solver.'));
      return;
    }
    if (moves.size === 0) {
      setError(t('请至少选择一个允许的步。', 'Select at least one allowed move.'));
      return;
    }
    setError(null);
    setSolutions([]);
    setFinished(false);
    setDepth(0);
    seenRef.current = new Set();
    bufRef.current = [];
    setRunning(true);

    const input: BatchSolverInput = {
      puzzle: BATCH_PUZZLE_PRESETS['3x3x3'],
      ignore: '',
      solve: alg,
      preAdjust: '',
      postAdjust: '',
      subgroups: [{ subgroup: Array.from(moves).join(' '), prune: String(depths.prune), search: String(depths.search) }],
      sorting: [],
      esq: '',
      rankesq: '',
      showPost: false,
    };
    const onMessage = (msg: BatchSolverMessage) => {
      if (msg.type === 'stop') {
        if (msg.value !== null) setError(msg.value);
        setFinished(true);
        stopSearch();
      } else if (msg.type === 'solution') {
        // 同一解可能按不同「搜索段 + 表段」拆分被枚举两次,按文本去重
        if (!seenRef.current.has(msg.value)) {
          seenRef.current.add(msg.value);
          bufRef.current.push(msg.value);
        }
      } else if (msg.type === 'depthUpdate') {
        setDepth((d) => d + 1);
      } else if (msg.type === 'set-depth') {
        setDepth(msg.value);
      }
    };
    const onFailure = () => {
      stopSearch();
      setError(t('搜索中断，请重试。', 'Search interrupted. Please try again.'));
    };
    if (!startSearchWorker(workerRef, createBatchSolverWorker, input, onMessage, onFailure)) return;
    flushTimerRef.current = setInterval(flush, 150);
  };

  const rows = useMemo(() => {
    const scored = solutions.map((text) => {
      const v = algSpeed(text, false, ignoreAuf, MCC_DEFAULTS);
      return { text, mcc: typeof v === 'number' ? v : Infinity };
    });
    scored.sort((a, b) => a.mcc - b.mcc || (a.text > b.text ? 1 : a.text < b.text ? -1 : 0));
    return scored;
  }, [solutions, ignoreAuf]);

  const toggleMove = (m: string) => {
    setMoves((prev) => {
      const next = new Set(prev);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });
  };

  return (
    <div className="ssv-page">
      <header className="ssv-header">
        <PageHeading backHref="/scramble">{t('子群求解', 'Subsolver')}</PageHeading>
        <p className="ssv-lead">
          {t(
            '按所选转动和深度上限查找单个三阶状态的解法，并按 MCC 排序。整套公式请用 ',
            'Find solutions for one 3×3 state using the allowed moves and depth limit. Results are ranked by MCC. For a full algorithm set, use ',
          )}
          <AppLink href="/scramble/batch-solver">{t('批量求解', 'Batch Solver')}</AppLink>
          {t('。', '.')}
        </p>
      </header>

      <div className="ssv-form">
        <div className="ssv-field">
          <div className="ssv-scramble-head">
            <label className="ssv-label" htmlFor="ssv-scramble">{t('要解的状态（打乱公式）', 'State to solve (scramble)')}</label>
            {scramble === '' ? (
              <button type="button" className="ssv-example" onClick={() => { setScramble(EXAMPLE); setError(null); }}>
                {t('填入示例', 'Load example')}
              </button>
            ) : (
              <ClearButton variant="standalone" onClick={() => setScramble('')} />
            )}
          </div>
          <input
            autoComplete="off"
            id="ssv-scramble"
            className="ssv-input"
            value={scramble}
            onChange={(e) => { setScramble(e.target.value); setError(null); }}
            placeholder={EXAMPLE}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </div>

        <div className="ssv-field">
          <span className="ssv-label">{t('允许的步', 'Allowed moves')}</span>
          <div className="ssv-moves">
            {MOVE_ROWS.map((row, i) => (
              <div key={i} className="ssv-move-row">
                {row.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`ssv-move${moves.has(m) ? ' is-on' : ''}`}
                    aria-pressed={moves.has(m)}
                    onClick={() => toggleMove(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <ParamSliders specs={DEPTH_SLIDERS} values={depths} defaults={DEPTH_DEFAULTS} onChange={setDepths} className="ssv-depths" />
        <p className="ssv-hint">
          {t(
            '深度上限 = 建表深度 + 搜索深度。允许的转动较多时，建议降低建表深度。',
            'Depth limit = prune depth + search depth. Keep the prune depth low when you allow many moves.',
          )}
        </p>

        <div className="ssv-actions">
          <button
            type="button"
            className={running ? 'ssv-stop-btn' : 'btn-primary ssv-run'}
            onClick={startSearch}
          >
            {running ? t('停止求解', 'Stop') : t('开始求解', 'Solve')}
          </button>
          <BoolToggle value={ignoreAuf} onChange={setIgnoreAuf} label={t('测速忽略首尾 U', 'Ignore AUF in MCC')} />
          {running && <span className="ssv-progress">{t(`搜索深度 ${depth}`, `depth ${depth}`)}</span>}
        </div>

        {error && <p className="ssv-error" role="alert">{error}</p>}
      </div>

      {(rows.length > 0 || finished) && !error && (
        <section className="ssv-results">
          <p className="ssv-count">
            {rows.length === 0
              ? t('未找到解法。请检查打乱，尝试提高深度上限或允许更多转动。', 'No solution found. Check the scramble, increase the depth limit or allow more moves.')
              : t(`${rows.length} 条解`, `${rows.length} ${rows.length === 1 ? 'solution' : 'solutions'}`)}
          </p>
          {rows.length > 0 && (
            <div className="ssv-table-wrap">
              <table className="ssv-table">
                <thead>
                  <tr>
                    <th className="ssv-td-num">MCC</th>
                    <th>{t('解', 'Solution')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, MAX_ROWS).map((r) => (
                    <tr key={r.text}>
                      <td className="ssv-td-num">{Number.isFinite(r.mcc) ? r.mcc : '–'}</td>
                      <td className="ssv-td-alg">{r.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > MAX_ROWS && (
                <p className="ssv-hint">{t(`仅显示最快 ${MAX_ROWS} 条（共 ${rows.length} 条）；导出全量请用批量求解。`, `Showing fastest ${MAX_ROWS} of ${rows.length}; use Batch Solver to export all.`)}</p>
              )}
            </div>
          )}
        </section>
      )}

      <p className="ssv-credit">
        {t('移植自 ', 'Ported from ')}
        <a href="https://github.com/trangium/trangium.github.io" target="_blank" rel="noreferrer">trangium/Subsolver</a>
        {t('（MIT）', ' (MIT)')}
      </p>
    </div>
  );
}
