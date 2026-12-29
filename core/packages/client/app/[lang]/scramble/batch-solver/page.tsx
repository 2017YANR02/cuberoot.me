'use client';
import { startSearchWorker } from '../_search-worker';

/**
 * /scramble/batch-solver — trangium Batch Solver 移植(引擎见 lib/batch-solver.ts,
 * 与上游 worker.js golden 对拍锁定;在 Web Worker 里跑,主线程 250ms 合并一次结果,
 * 与上游节奏一致)。UI 按渐进披露组织:首屏只保留魔方、状态与搜索步组,
 * 目标/对齐与输出/高级设置折叠收起并展示生效摘要,使用指南独立到 /scramble/batch-solver-about。
 */
import { useCopy } from '@/hooks/useCopy';
import AppLink from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { ClearButton } from '@/components/ClearButton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, HelpCircle, Minus, Plus } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { ListSelect } from '@/components/ListSelect';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { eventIconClass } from '@/components/EventIcon/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import NumberCommitInput from '@/components/NumberCommitInput';
import { MCC_SLIDERS, ParamSliders } from '@/components/ParamSliders';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { algSpeed, MCC_DEFAULTS, type MccParams } from '@/lib/mcc';
import {
  BATCH_PUZZLE_NAMES,
  BATCH_PUZZLE_PRESETS,
  BATCH_RANK_ESQ_DEFAULT,
  BATCH_UOE_PRESETS,
  compareBufferElements,
  getMoveCount,
  moveEsq,
  moveSqtm,
  moveStm,
  parseESQ,
  removeParens,
  type BatchSolverInput,
  type BatchSolverMessage,
} from '@/lib/batch-solver';
import { createBatchSolverWorker } from '@/lib/batch-solver-client';
import CaseImage, { BATCH_IMAGE_KINDS, IMAGE_KIND_FOR_PUZZLE, type BatchImageKind } from './_CaseImage';
import './batch-solver.css';

type SortMetric = 'MCC' | 'STM' | 'SQTM' | 'ESQ';
const SORT_METRICS: SortMetric[] = ['MCC', 'STM', 'SQTM', 'ESQ'];
const DRAFT_KEY = 'cuberoot:batch-solver:draft:v1';

interface SubgroupRow {
  prune: string;
  search: string;
  subgroup: string;
}

interface SortingRow {
  type: string;
  pieces: string;
}

interface Sol {
  speed: number;
  text: string;
}

interface CaseResult {
  id: number;
  caseNum: number;
  setup: string;
  solutions: Sol[];
  done: boolean;
}

interface StatsView {
  done: number;
  failed: number[];
  rate: number;
  avgMcc: number;
  avgStm: number;
  avgSqtm: number;
  avgEsq: number;
}

interface PuzzleDefaults {
  pre: string;
  post: string;
  subgroup: SubgroupRow;
}

const PUZZLE_EVENT_ID: Record<string, string> = {
  '3x3x3': '333',
  '2x2x2': '222',
  '4x4x4': '444',
  Skewb: 'skewb',
  Pyraminx: 'pyram',
  Megaminx: 'minx',
  FTO: 'fto',
};

const PUZZLE_DEFAULTS: Record<string, PuzzleDefaults> = {
  '3x3x3': { pre: 'U', post: 'U', subgroup: { prune: '5', search: '+', subgroup: 'R U F' } },
  '2x2x2': { pre: 'U', post: 'U', subgroup: { prune: '5', search: '+', subgroup: 'R U F' } },
  '4x4x4': { pre: 'U', post: 'U', subgroup: { prune: '4', search: '4', subgroup: 'R U F' } },
  Skewb: { pre: '', post: '', subgroup: { prune: '4', search: '4', subgroup: 'R L U B' } },
  Pyraminx: { pre: '', post: '', subgroup: { prune: '4', search: '4', subgroup: 'U R L B' } },
  Megaminx: { pre: 'U', post: 'U', subgroup: { prune: '4', search: '4', subgroup: 'R U F' } },
  FTO: { pre: '', post: '', subgroup: { prune: '4', search: '4', subgroup: 'U R F L' } },
  Custom: { pre: '', post: '', subgroup: { prune: '4', search: '4', subgroup: '' } },
};

const SORTING_TYPES = [
  { value: 'priority', zh: '设定优先级', en: 'Set priority' },
  { value: 'ori-of', zh: '朝向（按块）', en: 'Orientation of' },
  { value: 'ori-at', zh: '朝向（按位置）', en: 'Orientation at' },
  { value: 'perm-of', zh: '排列（按块）', en: 'Permutation of' },
  { value: 'perm-at', zh: '排列（按位置）', en: 'Permutation at' },
];

interface ExamplePreset {
  zh: string;
  en: string;
  puzzle: string;
  uoe: string;
  scramble: string;
  subgroups: SubgroupRow[];
  pre: string;
  post: string;
  sorting: SortingRow[];
  imgKind: BatchImageKind;
}

const EXAMPLES: ExamplePreset[] = [
  {
    zh: 'Sune 与反 Sune',
    en: 'Sune & Antisune',
    puzzle: '3x3x3',
    uoe: '',
    scramble: "[R U R' U R U2 R', R U2 R' U' R U' R']",
    subgroups: [{ prune: '5', search: '+', subgroup: 'R U' }],
    pre: 'U',
    post: 'U',
    sorting: [],
    imgKind: '3x3x3-top',
  },
  {
    zh: 'OCLL（7 种）',
    en: 'OCLL (7 cases)',
    puzzle: '3x3x3',
    uoe: '{UF UR UB UL} {UFR UBR UBL UFL}\n1: UF UR UB UL',
    scramble: "<R U R' U R U2 R', U>",
    subgroups: [
      { prune: '6', search: '+', subgroup: 'R U' },
      { prune: '5', search: '=', subgroup: 'F R U' },
    ],
    pre: 'U',
    post: 'U',
    sorting: [{ type: 'ori-at', pieces: 'UFR UFL UBL UBR' }],
    imgKind: '3x3x3-top',
  },
  {
    zh: '金字塔顶棱',
    en: 'Pyraminx top edges',
    puzzle: 'Pyraminx',
    uoe: '1: TUU TRR TLL TBB',
    scramble: "[U R U' R', R U' R' U, L R L' R']",
    subgroups: [{ prune: '4', search: '4', subgroup: 'U R L B' }],
    pre: '',
    post: '',
    sorting: [],
    imgKind: 'pyraminx',
  },
];

interface DraftState {
  puzzle: string;
  puzzleDef: string;
  uoe: string;
  scramble: string;
  preAdjust: string;
  postAdjust: string;
  subgroups: SubgroupRow[];
  sorting: SortingRow[];
  sortBy: SortMetric;
  secondary: 'None' | SortMetric;
  maxSolutions: number;
  showPost: boolean;
  firstOnly: boolean;
  imgKind: BatchImageKind;
  imgSize: number;
  rankEsq: string;
  genEsqMode: 'default' | 'match' | 'custom';
  genEsq: string;
}

/** 上游 mergeBuffer 的语义:两个有序列表归并,按去括号文本连续去重,截断到上限 */
function mergeSolutions(existing: Sol[], incoming: Sol[], max: number): Sol[] {
  const sorted = [...incoming].sort((a, b) => compareBufferElements([a.speed, a.text], [b.speed, b.text]));
  const out: Sol[] = [];
  let prev = '';
  let i = 0;
  let j = 0;
  while (out.length < max && (i < existing.length || j < sorted.length)) {
    let pick: Sol;
    if (i >= existing.length) pick = sorted[j++];
    else if (j >= sorted.length) pick = existing[i++];
    else if (compareBufferElements([sorted[j].speed, sorted[j].text], [existing[i].speed, existing[i].text]) === -1) pick = sorted[j++];
    else pick = existing[i++];
    const key = removeParens(pick.text);
    if (key !== prev) {
      out.push(pick);
      prev = key;
    }
  }
  return out;
}

const fmtMetric = (n: number) => (Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : '–');
const fmtAvg = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '–');

export default function BatchSolverPage() {
  const t = useT();
  const lang = useLang();
  const isZh = lang === 'zh';

  // ---- 表单 ----
  const [puzzle, setPuzzle] = useState('3x3x3');
  const [puzzleDef, setPuzzleDef] = useState(BATCH_PUZZLE_PRESETS['3x3x3']);
  const [uoe, setUoe] = useState('');
  const [scramble, setScramble] = useState('');
  const [preAdjust, setPreAdjust] = useState(PUZZLE_DEFAULTS['3x3x3'].pre);
  const [postAdjust, setPostAdjust] = useState(PUZZLE_DEFAULTS['3x3x3'].post);
  const [subgroups, setSubgroups] = useState<SubgroupRow[]>([{ ...PUZZLE_DEFAULTS['3x3x3'].subgroup }]);
  const [sorting, setSorting] = useState<SortingRow[]>([{ type: 'priority', pieces: '' }]);
  const [sortBy, setSortBy] = useState<SortMetric>('MCC');
  const [secondary, setSecondary] = useState<'None' | SortMetric>('None');
  const [maxSolutions, setMaxSolutions] = useState(20);
  const [showPost, setShowPost] = useState(false);
  const [firstOnly, setFirstOnly] = useState(false);
  const [imgKind, setImgKind] = useState<BatchImageKind>('3x3x3-top');
  const [imgSize, setImgSize] = useState(96);
  const [mccParams, setMccParams] = useState<MccParams>(MCC_DEFAULTS);
  const [rankEsq, setRankEsq] = useState(BATCH_RANK_ESQ_DEFAULT);
  const [genEsqMode, setGenEsqMode] = useState<'default' | 'match' | 'custom'>('default');
  const [genEsq, setGenEsq] = useState('');
  const [activeExample, setActiveExample] = useState<string | null>(null);

  // ---- 折叠面板 ----
  const [showGoalSection, setShowGoalSection] = useState(false);
  const [showOutputSection, setShowOutputSection] = useState(false);
  const [showDef, setShowDef] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showEsqOpts, setShowEsqOpts] = useState(false);

  // ---- 运行态 ----
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cases, setCases] = useState<CaseResult[]>([]);
  const [total, setTotal] = useState<number | string>(0);
  const [depth, setDepth] = useState(0);
  const [stats, setStats] = useState<StatsView | null>(null);
  const { copied: copiedFails, copy, reset: resetCopy } = useCopy({ persist: 'all' });

  const workerRef = useRef<Worker | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const casesRef = useRef<CaseResult[]>([]);
  const bufRef = useRef<Sol[]>([]);
  const maxSolutionsRef = useRef(maxSolutions);
  maxSolutionsRef.current = maxSolutions;
  const [draftReady, setDraftReady] = useState(false);

  // 从使用指南返回时保留用户当前填好的草稿(挂载后恢复,不触碰 SSR 首帧)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<DraftState>;
        if (typeof d.puzzle === 'string' && BATCH_PUZZLE_NAMES.includes(d.puzzle as (typeof BATCH_PUZZLE_NAMES)[number])) {
          setPuzzle(d.puzzle);
        }
        if (typeof d.puzzleDef === 'string') setPuzzleDef(d.puzzleDef);
        if (typeof d.uoe === 'string') setUoe(d.uoe);
        if (typeof d.scramble === 'string') setScramble(d.scramble);
        if (typeof d.preAdjust === 'string') setPreAdjust(d.preAdjust);
        if (typeof d.postAdjust === 'string') setPostAdjust(d.postAdjust);
        if (Array.isArray(d.subgroups) && d.subgroups.length > 0) setSubgroups(d.subgroups);
        if (Array.isArray(d.sorting) && d.sorting.length > 0) setSorting(d.sorting);
        if (d.sortBy && SORT_METRICS.includes(d.sortBy)) setSortBy(d.sortBy);
        if (d.secondary && (d.secondary === 'None' || SORT_METRICS.includes(d.secondary))) setSecondary(d.secondary);
        if (typeof d.maxSolutions === 'number' && d.maxSolutions >= 1 && d.maxSolutions <= 500) setMaxSolutions(d.maxSolutions);
        if (typeof d.showPost === 'boolean') setShowPost(d.showPost);
        if (typeof d.firstOnly === 'boolean') setFirstOnly(d.firstOnly);
        if (d.imgKind && BATCH_IMAGE_KINDS.includes(d.imgKind)) setImgKind(d.imgKind);
        if (typeof d.imgSize === 'number' && d.imgSize >= 40 && d.imgSize <= 300) setImgSize(d.imgSize);
        if (typeof d.rankEsq === 'string') setRankEsq(d.rankEsq);
        if (d.genEsqMode === 'default' || d.genEsqMode === 'match' || d.genEsqMode === 'custom') setGenEsqMode(d.genEsqMode);
        if (typeof d.genEsq === 'string') setGenEsq(d.genEsq);
      }
    } catch {
      // sessionStorage 不可用或草稿损坏时静默忽略
    }
    setDraftReady(true);
  }, []);

  useEffect(() => {
    if (!draftReady) return;
    const draft: DraftState = {
      puzzle, puzzleDef, uoe, scramble, preAdjust, postAdjust, subgroups, sorting,
      sortBy, secondary, maxSolutions, showPost, firstOnly, imgKind, imgSize,
      rankEsq, genEsqMode, genEsq,
    };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [
    draftReady, puzzle, puzzleDef, uoe, scramble, preAdjust, postAdjust, subgroups, sorting,
    sortBy, secondary, maxSolutions, showPost, firstOnly, imgKind, imgSize,
    rankEsq, genEsqMode, genEsq,
  ]);

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (flushTimerRef.current !== null) clearInterval(flushTimerRef.current);
  }, []);

  const selectPuzzle = (name: string) => {
    resetSearch();
    const defaults = PUZZLE_DEFAULTS[name] ?? PUZZLE_DEFAULTS['3x3x3'];
    setPuzzle(name);
    setPuzzleDef(BATCH_PUZZLE_PRESETS[name] ?? '');
    setUoe(BATCH_UOE_PRESETS[name] ?? '');
    setPreAdjust(defaults.pre);
    setPostAdjust(defaults.post);
    setSubgroups([{ ...defaults.subgroup }]);
    setImgKind(IMAGE_KIND_FOR_PUZZLE[name] ?? 'none');
    setActiveExample(null);
  };

  const loadExample = (ex: ExamplePreset) => {
    resetSearch();
    setPuzzle(ex.puzzle);
    setPuzzleDef(BATCH_PUZZLE_PRESETS[ex.puzzle] ?? '');
    setUoe(ex.uoe);
    setScramble(ex.scramble);
    setPreAdjust(ex.pre);
    setPostAdjust(ex.post);
    setSubgroups(ex.subgroups.map((r) => ({ ...r })));
    setSorting(ex.sorting.length ? ex.sorting.map((r) => ({ ...r })) : [{ type: 'priority', pieces: '' }]);
    setImgKind(ex.imgKind);
    setActiveExample(ex.en);
  };

  const renderCases = () => setCases(casesRef.current.slice());

  const flushBuffer = () => {
    if (bufRef.current.length === 0) return;
    const current = casesRef.current[casesRef.current.length - 1];
    if (!current) {
      bufRef.current = [];
      return;
    }
    current.solutions = mergeSolutions(current.solutions, bufRef.current, maxSolutionsRef.current);
    bufRef.current = [];
    renderCases();
  };

  const stopSearch = () => {
    flushBuffer();
    if (flushTimerRef.current !== null) clearInterval(flushTimerRef.current);
    flushTimerRef.current = null;
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
    setDepth(0);
  };

  // A new input context owns neither the last result nor its pending buffer.
  const resetSearch = () => {
    bufRef.current = [];
    stopSearch();
    casesRef.current = [];
    renderCases();
    setError(null);
    setStats(null);
    setTotal(0);
    resetCopy();
  };

  const startSearch = () => {
    if (running) {
      stopSearch();
      return;
    }
    if (!scramble.trim()) {
      setError(t('请先填写要解的状态，或点上方示例快速试试。', 'Enter states to solve first, or pick an example above.'));
      return;
    }
    if (puzzle === 'Custom' && !puzzleDef.trim()) {
      setError(t('自定义魔方需要填写置换定义。', 'Custom puzzles require a permutation definition.'));
      return;
    }
    if (subgroups.some((r) => !r.prune.trim() || !r.search.trim())) {
      setError(t('请为每轮搜索填写建表深度和搜索深度（例如 5 和 +）。', 'Fill in prune and search depth for every search pass (for example, 5 and +).'));
      return;
    }

    resetSearch();
    setRunning(true);

    // 捕获本次运行的指标配置(上游是搜索中实时读滑杆;这里以开搜时为准)
    const params = { ...mccParams };
    const rankWeights = parseESQ(rankEsq);
    const mccOf = (alg: string) => parseFloat(String(algSpeed(removeParens(alg), false, false, params)));
    const countOf = (alg: string, m: SortMetric) => {
      if (m === 'MCC') return mccOf(alg);
      if (m === 'STM') return getMoveCount(alg, moveStm);
      if (m === 'SQTM') return getMoveCount(alg, moveSqtm);
      return getMoveCount(alg, (mv) => moveEsq(mv, rankWeights));
    };
    const primary = sortBy;
    const secondaryMetric = secondary;
    const startTime = Date.now();
    const bk = { done: 0, failed: [] as number[], mcc: 0, stm: 0, sqtm: 0, esq: 0 };

    const finalizeCase = () => {
      flushBuffer();
      const c = casesRef.current[casesRef.current.length - 1];
      if (!c || c.done) return;
      c.done = true;
      const top = c.solutions[0]?.text ?? '';
      if (top === '') bk.failed.push(c.caseNum);
      bk.done++;
      bk.mcc += mccOf(top);
      bk.stm += getMoveCount(top, moveStm);
      bk.sqtm += getMoveCount(top, moveSqtm);
      bk.esq += getMoveCount(top, (mv) => moveEsq(mv, rankWeights));
      const ok = bk.done - bk.failed.length;
      setStats({
        done: bk.done,
        failed: bk.failed.slice(),
        rate: (Date.now() - startTime) / bk.done / 1000,
        avgMcc: bk.mcc / ok,
        avgStm: bk.stm / ok,
        avgSqtm: bk.sqtm / ok,
        avgEsq: bk.esq / ok,
      });
      renderCases();
    };

    const input: BatchSolverInput = {
      puzzle: puzzleDef,
      ignore: uoe,
      solve: scramble,
      preAdjust,
      postAdjust,
      subgroups: subgroups.map((r) => ({ subgroup: r.subgroup, prune: r.prune, search: r.search })),
      sorting: sorting.map((r) => ({ type: r.type, pieces: r.pieces })),
      esq: genEsqMode === 'match' ? rankEsq : genEsqMode === 'default' ? '' : genEsq,
      rankesq: rankEsq,
      showPost,
      optimise: firstOnly,
    };
    const onMessage = (msg: BatchSolverMessage) => {
      if (msg.type === 'stop') {
        if (msg.value === null) finalizeCase();
        else setError(msg.value);
        stopSearch();
      } else if (msg.type === 'solution') {
        let text = msg.value;
        if (secondaryMetric !== 'None') {
          text += ` [${fmtMetric(countOf(text, secondaryMetric))} ${secondaryMetric}]`;
        }
        bufRef.current.push({ speed: countOf(msg.value, primary), text });
      } else if (msg.type === 'next-state') {
        if (msg.value.index > 1) finalizeCase();
        casesRef.current.push({ id: msg.value.index, caseNum: msg.value.num, setup: msg.value.setup, solutions: [], done: false });
        renderCases();
      } else if (msg.type === 'num-states') {
        setTotal(msg.value);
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
    flushTimerRef.current = setInterval(flushBuffer, 250);
  };

  const exportCsv = () => {
    const list = casesRef.current;
    if (list.length === 0) return;
    const height = Math.max(...list.map((c) => c.solutions.length));
    const rows: string[][] = [];
    rows.push(list.flatMap((c) => [`#${c.caseNum}`, c.setup]));
    rows.push(list.flatMap(() => [sortBy, 'Solutions']));
    for (let i = 0; i < height; i++) {
      rows.push(list.flatMap((c) => (c.solutions[i] ? [fmtMetric(c.solutions[i].speed), c.solutions[i].text] : ['', ''])));
    }
    const csv = rows.map((r) => r.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'batch-solver-algs.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copyFails = () => {
    if (!stats || stats.failed.length === 0) return;
    void copy('#' + stats.failed.join(', '));
  };

  const metricItems = useMemo(() => SORT_METRICS.map((m) => ({ value: m, label: m })), []);
  const secondaryItems = useMemo(
    () => [{ value: 'None', label: tr({ zh: '无', en: 'None' }) }, ...SORT_METRICS.map((m) => ({ value: m, label: m }))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );
  const puzzleItems = useMemo(
    () => BATCH_PUZZLE_NAMES.map((p) => {
      const eventId = PUZZLE_EVENT_ID[p];
      return {
        id: p,
        label: eventId ? eventDisplayName(eventId, isZh) : tr({ zh: '自定义', en: 'Custom' }),
        iconClass: eventId ? eventIconClass(eventId) : 'puzzle-custom',
      };
    }),
    [isZh],
  );
  const imgItems = useMemo(
    () => BATCH_IMAGE_KINDS.map((k) => ({
      value: k,
      label: k === 'none'
        ? tr({ zh: '无图像', en: 'No image' })
        : k === 'pyraminx'
          ? eventDisplayName('pyram', isZh)
          : k.replace('-top', tr({ zh: ' 顶视', en: ' top' })),
    })),
    [isZh],
  );
  const genEsqItems = useMemo(
    () => [
      { value: 'default', label: tr({ zh: '默认（按 STM）', en: 'Default (by STM)' }) },
      { value: 'match', label: tr({ zh: '与 Rank ESQ 相同', en: 'Match Rank ESQ' }) },
      { value: 'custom', label: tr({ zh: '自定义', en: 'Custom' }) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );
  const sortingTypeItems = useMemo(
    () => SORTING_TYPES.map((s) => ({ value: s.value, label: tr(s) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );

  // 折叠项的实时摘要(让用户不用展开也能知道当前生效的非默认条件)
  const goalSummary = useMemo(() => {
    const parts: string[] = [];
    if (uoe.trim()) parts.push(tr({ zh: '已设目标规则', en: 'Custom goal' }));
    const pre = preAdjust.trim();
    const post = postAdjust.trim();
    if (pre && pre === post) {
      parts.push(tr({ zh: `预/后转 ${pre}`, en: `Adjust ${pre}` }));
    } else {
      if (pre) parts.push(tr({ zh: `预转 ${pre}`, en: `Pre ${pre}` }));
      if (post) parts.push(tr({ zh: `后转 ${post}`, en: `Post ${post}` }));
    }
    if (sorting.some((r) => r.pieces.trim())) {
      parts.push(tr({ zh: '已设状态排序', en: 'Custom order' }));
    }
    if (parts.length === 0) parts.push(tr({ zh: '完全复原', en: 'Fully solved' }));
    return parts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uoe, preAdjust, postAdjust, sorting, lang]);

  const outputSummary = useMemo(() => {
    const parts: string[] = [
      secondary === 'None'
        ? tr({ zh: `按 ${sortBy}`, en: `By ${sortBy}` })
        : tr({ zh: `按 ${sortBy} / ${secondary}`, en: `By ${sortBy} / ${secondary}` }),
      tr({ zh: `保留 ${maxSolutions} 条`, en: `Top ${maxSolutions}` }),
    ];
    const imgLabel = imgItems.find((item) => item.value === imgKind)?.label;
    if (imgLabel && imgKind !== 'none') parts.push(imgLabel);
    if (firstOnly) parts.push(tr({ zh: '仅首解', en: 'First only' }));
    if (showPost) parts.push(tr({ zh: '显示收尾转', en: 'Show ending' }));
    return parts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, secondary, maxSolutions, imgKind, imgItems, firstOnly, showPost, lang]);

  const lastCase = cases[cases.length - 1];
  const preparing = running && cases.length === 0;

  return (
    <div className="bsv-page">
      <header className="bsv-header">
        <PageHeading backHref="/scramble">
          {t('批量求解器', 'Batch Solver')}
          <Tooltip content={t('使用指南', 'How to use')}>
            {(tip) => (
              <AppLink
                {...tip}
                href="/scramble/batch-solver-about"
                className="bsv-title-help touch-target"
                aria-label={t('查看使用指南', 'Open batch solver guide')}
              >
                <HelpCircle size={18} strokeWidth={1.75} />
              </AppLink>
            )}
          </Tooltip>
        </PageHeading>
        <p className="bsv-lead">
          {t(
            '一次为整套状态批量求解，并按手速（MCC）或步数排序。',
            'Solve a whole set of cases at once and rank solutions by MCC or move count.',
          )}
        </p>
      </header>

      <div className="bsv-examples">
        <span className="bsv-examples-label">{t('快速示例', 'Examples')}</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.en}
            type="button"
            className={`bsv-chip${activeExample === ex.en ? ' is-active' : ''}`}
            onClick={() => loadExample(ex)}
          >
            {tr(ex)}
          </button>
        ))}
      </div>

      <div className="bsv-form">
        <div className="bsv-field-row">
          <span className="bsv-label">{t('魔方', 'Puzzle')}</span>
          <PuzzlePicker
            isZh={isZh}
            selectedEvent={puzzle}
            onSelect={selectPuzzle}
            showTriggerLabel
            showArrow
            groups={[{
              id: 'puzzles',
              label: tr({ zh: '项目', en: 'Puzzles' }),
              items: puzzleItems,
            }]}
          />
        </div>

        {puzzle === 'Custom' && (
          <div className="bsv-field">
            <label className="bsv-label" htmlFor="bsv-custom-def">
              {t('自定义置换定义', 'Custom permutation definition')}
            </label>
            <textarea
              autoComplete="off"
              id="bsv-custom-def"
              className="bsv-textarea bsv-def"
              value={puzzleDef}
              onChange={(e) => { setPuzzleDef(e.target.value); setActiveExample(null); }}
              rows={Math.max(6, Math.min(18, puzzleDef.split('\n').length + 1))}
              spellCheck={false}
              placeholder={t('每行一步：U: (UF UL UB UR) (UFR UFL UBL UBR)', 'One move per line: U: (UF UL UB UR) (UFR UFL UBL UBR)')}
            />
          </div>
        )}

        <div className="bsv-field">
          <div className="bsv-label-row">
            <label className="bsv-label" htmlFor="bsv-scramble">{t('要解的状态', 'States to solve')}</label>
            {scramble !== '' && (
              <ClearButton
                variant="standalone"
                onClick={() => { setScramble(''); setActiveExample(null); }}
              />
            )}
          </div>
          <textarea
            autoComplete="off"
            id="bsv-scramble"
            className="bsv-textarea"
            value={scramble}
            onChange={(e) => { setScramble(e.target.value); setActiveExample(null); }}
            rows={3}
            spellCheck={false}
            placeholder={t(
              "例如 [R U R' U R U2 R', R U2 R' U' R U' R']，或用 <A, B, U> 展开整套公式集",
              "e.g. [R U R' U R U2 R', R U2 R' U' R U' R'] or <A, B, U> to expand a whole set",
            )}
          />
        </div>

        <div className="bsv-field">
          <span className="bsv-label">{t('搜索步组', 'Search passes')}</span>
          {subgroups.map((row, i) => (
            <div key={i} className={`bsv-subgroup-grid${i === 0 ? ' is-first' : ''}`}>
              <label className="bsv-subcol bsv-subcol-moves">
                <span className="bsv-subcol-label">{t('允许的步（留空为全部）', 'Allowed moves (empty = all)')}</span>
                <input
                  autoComplete="off"
                  className="bsv-input"
                  value={row.subgroup}
                  onChange={(e) => {
                    setSubgroups((rs) => rs.map((r, j) => (j === i ? { ...r, subgroup: e.target.value } : r)));
                    setActiveExample(null);
                  }}
                  placeholder={t('例如 R U F', 'e.g. R U F')}
                  spellCheck={false}
                />
              </label>
              <label className="bsv-subcol bsv-subcol-depth">
                <span className="bsv-subcol-label">{t('建表', 'Prune')}</span>
                <input
                  autoComplete="off"
                  className="bsv-input"
                  value={row.prune}
                  onChange={(e) => {
                    setSubgroups((rs) => rs.map((r, j) => (j === i ? { ...r, prune: e.target.value } : r)));
                    setActiveExample(null);
                  }}
                  placeholder="5"
                  spellCheck={false}
                />
              </label>
              <label className="bsv-subcol bsv-subcol-depth">
                <span className="bsv-subcol-label">{t('搜索', 'Search')}</span>
                <input
                  autoComplete="off"
                  className="bsv-input"
                  value={row.search}
                  onChange={(e) => {
                    setSubgroups((rs) => rs.map((r, j) => (j === i ? { ...r, search: e.target.value } : r)));
                    setActiveExample(null);
                  }}
                  placeholder="+"
                  spellCheck={false}
                />
              </label>
              <div className="bsv-subcol-actions">
                {subgroups.length > 1 && (
                  <button
                    type="button"
                    className="bsv-icon-btn"
                    aria-label={t('删除此步组', 'Remove search pass')}
                    onClick={() => { setSubgroups((rs) => rs.filter((_, j) => j !== i)); setActiveExample(null); }}
                  >
                    <Minus size={14} />
                  </button>
                )}
                {i === subgroups.length - 1 && (
                  <button
                    type="button"
                    className="bsv-icon-btn"
                    aria-label={t('添加步组', 'Add search pass')}
                    onClick={() => {
                      const last = subgroups[subgroups.length - 1];
                      setSubgroups((rs) => [...rs, { prune: last?.prune || '5', search: last?.search || '=', subgroup: '' }]);
                      setActiveExample(null);
                    }}
                  >
                    <Plus size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="bsv-disclosures">
          <div className="bsv-disclosure">
            <div className="bsv-disclosure-bar">
              <MoreToggle
                className="bsv-section-toggle"
                onClick={() => setShowGoalSection((v) => !v)}
                expanded={showGoalSection}
              >
                {t('目标与对齐', 'Goal & alignment')}
              </MoreToggle>
              {!showGoalSection && (
                <span className="bsv-section-summary">
                  {goalSummary.map((item) => <span key={item}>{item}</span>)}
                </span>
              )}
            </div>
            <MoreTogglePanel expanded={showGoalSection} contentClassName="bsv-section-body">
              <div className="bsv-field">
                <label className="bsv-label" htmlFor="bsv-uoe">
                  {t('目标规则（留空表示完全复原）', 'Goal rules (empty = fully solved)')}
                </label>
                <textarea
                  autoComplete="off"
                  id="bsv-uoe"
                  className="bsv-textarea"
                  value={uoe}
                  onChange={(e) => { setUoe(e.target.value); setActiveExample(null); }}
                  rows={2}
                  spellCheck={false}
                  placeholder={t(
                    '{UF UR UB UL} 块互换等价，行首 1: UF UR 忽略朝向',
                    '{UF UR UB UL} interchangeable, leading 1: UF UR ignores orientation',
                  )}
                />
              </div>

              <div className="bsv-field-row">
                <label className="bsv-label" htmlFor="bsv-pre">{t('整层预转', 'Pre-adjust')}</label>
                <input
                  autoComplete="off"
                  id="bsv-pre"
                  className="bsv-input bsv-input-short"
                  value={preAdjust}
                  onChange={(e) => { setPreAdjust(e.target.value); setActiveExample(null); }}
                  spellCheck={false}
                />
                <label className="bsv-label" htmlFor="bsv-post">{t('整层后转', 'Post-adjust')}</label>
                <input
                  autoComplete="off"
                  id="bsv-post"
                  className="bsv-input bsv-input-short"
                  value={postAdjust}
                  onChange={(e) => { setPostAdjust(e.target.value); setActiveExample(null); }}
                  spellCheck={false}
                />
              </div>

              <div className="bsv-field">
                <span className="bsv-label">{t('状态排序（可选）', 'Case sorting (optional)')}</span>
                {sorting.map((row, i) => (
                  <div key={i} className="bsv-subgroup-row">
                    <ListSelect
                      items={sortingTypeItems}
                      value={row.type}
                      onChange={(v) => { setSorting((rs) => rs.map((r, j) => (j === i ? { ...r, type: v } : r))); setActiveExample(null); }}
                      allLabel=""
                      clearable={false}
                    />
                    <input
                      autoComplete="off"
                      aria-label={t('排序涉及的块或位置', 'Pieces for sorting')}
                      className="bsv-input bsv-input-grow"
                      value={row.pieces}
                      onChange={(e) => { setSorting((rs) => rs.map((r, j) => (j === i ? { ...r, pieces: e.target.value } : r))); setActiveExample(null); }}
                      placeholder={t('例如 UFR UFL UBL UBR', 'e.g. UFR UFL UBL UBR')}
                      spellCheck={false}
                    />
                    {sorting.length > 1 && (
                      <>
                        <button type="button" className="bsv-icon-btn" aria-label={t('上移', 'Move up')} disabled={i === 0} onClick={() => setSorting((rs) => { const n = rs.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}>
                          <ArrowUp size={14} />
                        </button>
                        <button type="button" className="bsv-icon-btn" aria-label={t('下移', 'Move down')} disabled={i === sorting.length - 1} onClick={() => setSorting((rs) => { const n = rs.slice(); [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })}>
                          <ArrowDown size={14} />
                        </button>
                        <button type="button" className="bsv-icon-btn" aria-label={t('删除此排序', 'Remove sorting row')} onClick={() => setSorting((rs) => rs.filter((_, j) => j !== i))}>
                          <Minus size={14} />
                        </button>
                      </>
                    )}
                    {i === sorting.length - 1 && (
                      <button type="button" className="bsv-icon-btn" aria-label={t('添加排序', 'Add sorting row')} onClick={() => setSorting((rs) => [...rs, { type: 'priority', pieces: '' }])}>
                        <Plus size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {puzzle !== 'Custom' && (
                <div className="bsv-nested-group">
                  <MoreToggle
                    className="bsv-collapse-toggle"
                    onClick={() => setShowDef((v) => !v)}
                    expanded={showDef}
                  >
                    {t('查看魔方置换定义', 'Inspect puzzle definition')}
                  </MoreToggle>
                  <MoreTogglePanel expanded={showDef} contentClassName="bsv-nested-body">
                    <textarea
                      autoComplete="off"
                      aria-label={t('魔方置换定义', 'Puzzle definition')}
                      className="bsv-textarea bsv-def"
                      value={puzzleDef}
                      rows={Math.min(16, puzzleDef.split('\n').length + 1)}
                      readOnly
                      spellCheck={false}
                    />
                  </MoreTogglePanel>
                </div>
              )}
            </MoreTogglePanel>
          </div>

          <div className="bsv-disclosure">
            <div className="bsv-disclosure-bar">
              <MoreToggle
                className="bsv-section-toggle"
                onClick={() => setShowOutputSection((v) => !v)}
                expanded={showOutputSection}
              >
                {t('输出与高级设置', 'Output & advanced')}
              </MoreToggle>
              {!showOutputSection && (
                <span className="bsv-section-summary">
                  {outputSummary.map((item) => <span key={item}>{item}</span>)}
                </span>
              )}
            </div>
            <MoreTogglePanel expanded={showOutputSection} contentClassName="bsv-section-body">
              <div className="bsv-field-row bsv-options">
                <span className="bsv-label">{t('排序指标', 'Rank by')}</span>
                <ListSelect items={metricItems} value={sortBy} onChange={(v) => setSortBy(v as SortMetric)} allLabel="MCC" clearable={false} />
                <span className="bsv-label">{t('次指标', 'Secondary')}</span>
                <ListSelect items={secondaryItems} value={secondary} onChange={(v) => setSecondary(v as 'None' | SortMetric)} allLabel={tr({ zh: '无', en: 'None' })} clearable={false} />
                <label className="bsv-label" htmlFor="bsv-max">{t('每题保留', 'Top')}</label>
                <NumberCommitInput id="bsv-max" className="bsv-input bsv-input-num" value={maxSolutions} min={1} max={500} onCommit={setMaxSolutions} />
                <span className="bsv-label">{t('条', 'per case')}</span>
              </div>

              <div className="bsv-field-row bsv-options">
                <span className="bsv-label">{t('图像', 'Images')}</span>
                <ListSelect items={imgItems} value={imgKind} onChange={(v) => setImgKind(v as BatchImageKind)} allLabel={tr({ zh: '无图像', en: 'No image' })} clearable={false} />
                {imgKind !== 'none' && (
                  <>
                    <label className="bsv-label" htmlFor="bsv-imgsize">{t('尺寸', 'Size')}</label>
                    <NumberCommitInput id="bsv-imgsize" className="bsv-input bsv-input-num" value={imgSize} min={40} max={300} onCommit={setImgSize} />
                  </>
                )}
              </div>

              <div className="bsv-field-row bsv-options">
                <BoolToggle value={showPost} onChange={setShowPost} label={t('显示收尾整层转', 'Show ending adjustments')} />
                <BoolToggle value={firstOnly} onChange={setFirstOnly} label={t('每题只要最快出的一条', 'First solution per case only')} />
              </div>

              <div className="bsv-nested-group">
                <div className="bsv-field-row">
                  <MoreToggle
                    className="bsv-collapse-toggle"
                    onClick={() => setShowAdvanced((v) => !v)}
                    expanded={showAdvanced}
                  >
                    {t('MCC 权重参数', 'MCC parameters')}
                  </MoreToggle>
                  <MoreToggle
                    className="bsv-collapse-toggle"
                    onClick={() => setShowEsqOpts((v) => !v)}
                    expanded={showEsqOpts}
                  >
                    {t('ESQ 权重', 'ESQ weights')}
                  </MoreToggle>
                </div>
                <MoreTogglePanel expanded={showAdvanced} contentClassName="bsv-nested-body">
                  <ParamSliders className="bsv-advanced" specs={MCC_SLIDERS} values={mccParams} defaults={MCC_DEFAULTS} onChange={setMccParams} />
                </MoreTogglePanel>
                <MoreTogglePanel expanded={showEsqOpts} contentClassName="bsv-nested-body">
                  <div className="bsv-esq">
                    <div className="bsv-field">
                      <label className="bsv-label" htmlFor="bsv-rankesq">
                        {t('Rank ESQ（排序与统计用的每步权重）', 'Rank ESQ (per-move weights for ranking & stats)')}
                      </label>
                      <textarea autoComplete="off" id="bsv-rankesq" className="bsv-textarea" value={rankEsq} onChange={(e) => setRankEsq(e.target.value)} rows={4} spellCheck={false} />
                    </div>
                    <div className="bsv-field">
                      <div className="bsv-field-row">
                        <span className="bsv-label">{t('生成 ESQ（按加权深度生成）', 'Generation ESQ (weighted generation depth)')}</span>
                        <ListSelect items={genEsqItems} value={genEsqMode} onChange={(v) => setGenEsqMode(v as 'default' | 'match' | 'custom')} allLabel="" clearable={false} />
                      </div>
                      {genEsqMode === 'custom' && (
                        <textarea autoComplete="off" className="bsv-textarea" value={genEsq} onChange={(e) => setGenEsq(e.target.value)} rows={4} spellCheck={false} placeholder="_2: 2" />
                      )}
                    </div>
                  </div>
                </MoreTogglePanel>
              </div>
            </MoreTogglePanel>
          </div>
        </div>

        <div className="bsv-actions">
          <button
            type="button"
            className={running ? 'bsv-stop-btn' : 'btn-primary bsv-run'}
            onClick={startSearch}
          >
            {running ? t('停止搜索', 'Stop search') : t('开始搜索', 'Start search')}
          </button>
          {cases.length > 0 && !running && (
            <>
              <button type="button" className="btn-secondary bsv-secondary-btn" onClick={exportCsv}>
                {t('导出 CSV', 'Export CSV')}
              </button>
              <button
                type="button"
                className="bsv-destructive-btn"
                onClick={() => { casesRef.current = []; renderCases(); setStats(null); setError(null); }}
              >
                {t('清空结果', 'Clear output')}
              </button>
            </>
          )}
        </div>

        {error && <p className="bsv-error" role="alert">{error}</p>}
      </div>

      {(stats || running) && (
        <p className="bsv-stats">
          {t(`进度 ${stats?.done ?? 0}/${total}`, `Case ${stats?.done ?? 0}/${total}`)}
          {stats && stats.failed.length > 0 && (
            <button type="button" className="bsv-fails" onClick={copyFails}>
              {copiedFails ? t('已复制', 'Copied') : t(`${stats.failed.length} 个未解出（点击复制 # 列表）`, `${stats.failed.length} failed (click to copy #list)`)}
            </button>
          )}
          {stats && <span className="bsv-stats-sep" />}
          {stats && t(`${stats.rate.toFixed(2)} 秒/题`, `${stats.rate.toFixed(2)} sec/case`)}
          {stats && <span className="bsv-stats-sep" />}
          {stats && `MCC ${fmtAvg(stats.avgMcc)}`}
          {stats && <span className="bsv-stats-sep" />}
          {stats && `STM ${fmtAvg(stats.avgStm)}`}
          {stats && <span className="bsv-stats-sep" />}
          {stats && `SQTM ${fmtAvg(stats.avgSqtm)}`}
          {stats && <span className="bsv-stats-sep" />}
          {stats && `ESQ ${fmtAvg(stats.avgEsq)}`}
          {preparing && <span className="bsv-progress">{t(`建剪枝表中，深度 ${depth}`, `Building prune tables, depth ${depth}`)}</span>}
        </p>
      )}

      {cases.length > 0 && (
        <div className="bsv-output">
          {cases.map((c) => (
            <section key={c.id} className="bsv-case">
              <div className="bsv-case-head">
                {imgKind !== 'none'
                  ? <CaseImage kind={imgKind} setup={c.setup} size={imgSize} title={`#${c.caseNum}`} />
                  : <span className="bsv-case-num">#{c.caseNum}</span>}
                {!c.done && running && c.id === lastCase?.id && (
                  <span className="bsv-progress">{t(`搜索深度 ${depth}`, `depth ${depth}`)}</span>
                )}
              </div>
              {c.solutions.length > 0 && (
                <table className="bsv-sol-table">
                  <thead>
                    <tr>
                      <th className="bsv-sol-num">{sortBy}</th>
                      <th>{t('解', 'Solutions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.solutions.map((s, i) => (
                      <tr key={i}>
                        <td className="bsv-sol-num">{fmtMetric(s.speed)}</td>
                        <td className="bsv-sol-alg">{s.text}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {c.done && c.solutions.length === 0 && (
                <p className="bsv-case-empty">{t('无解（可加深或调整步组）', 'No solution — raise depths or change subgroup')}</p>
              )}
            </section>
          ))}
        </div>
      )}

      <p className="bsv-credit">
        {t('移植自 ', 'Ported from ')}
        <a href="https://github.com/trangium/trangium.github.io" target="_blank" rel="noreferrer">trangium/BatchSolver</a>
        {t('（MIT）', ' (MIT)')}
      </p>
    </div>
  );
}
