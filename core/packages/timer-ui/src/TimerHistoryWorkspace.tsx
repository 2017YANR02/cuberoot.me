'use client';
import './workspace/workspace.css';
import { browserClipboardTransport } from './browser-clipboard';
import { useTimerConfirm } from './TimerConfirmDialog';
import MoreToggle from './MoreToggle';
import type { TimerOverlayControlProps } from './timer-overlay-control';

import { Fragment, useId, useContext, useEffect, useMemo, useRef, useState, useLayoutEffect, useImperativeHandle, type ReactNode, type Ref } from 'react';
import LazyVisible from './recon/LazyVisible';
import { HistoryPositionContext } from './TimerResultsTabs';
import { X, CheckSquare, Trash2, MoreVertical, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { eventInfo, timerBulkDeleteConfirmation, type Solve, type Penalty } from '@cuberoot/shared/timer';
import { timerPracticeLabels } from '@cuberoot/shared/timer/practice-stats';
import {
  TIMER_HISTORY_PENALTIES,
  TIMER_HISTORY_QUICK_ACTION_COPY,
  TIMER_HISTORY_QUICK_ACTION_IDS,
  computeTimerHistoryTags,
  filterTimerHistorySolves,
  sortTimerHistory,
  type TimerHistorySort,
  pruneTimerHistoryCompareSelection,
  resolveTimerHistoryComparePair,
  formatSolveResult,
  timerHistoryCopyText,
  toggleTimerHistoryCompareSelection,
  toggleTimerHistoryTag,
  toggleTimerHistoryPenalty,
  type TimerHistoryTagId,
  type TimerHistoryQuickActionId,
} from '@cuberoot/shared/timer';
import {
  DEFAULT_ROLLING_STAT_COLUMNS,
  projectRollingStats,
  rollingStatColumnsForEvent,
  type RollingStatKey,
} from '@cuberoot/shared/timer';
import { TimerRollingStatsPicker } from './TimerRollingStatsPicker';
import type { TimerRollingStatsPickerLabels } from './TimerRollingStatsPicker';
import { usePanelClamp } from './usePanelClamp';
import { groupSolvesByLocalDay } from '@cuberoot/shared/timer';
import { ClearButton } from './ClearButton';
import { DateRangeInput, type DateRangeInputLabels } from './DateRangeInput';

import { TimerHistoryCompareActions, TimerHistoryCompareModal, TimerHistoryCompareStatus, type TimerHistoryCompareLabels } from './TimerHistoryCompare';
import { TimerHistoryColumnsHeader, TimerHistoryDayDivider, TimerHistoryRollingCells } from './TimerHistoryColumns';
import { TimerHistoryRow, type TimerHistoryQuickMenuLabels, type TimerHistoryRowQuickMenu } from './TimerHistoryRow';
import { TimerHistoryTagBadges, TimerHistoryTagFilter } from './TimerHistoryTags';

export interface TimerHistoryWorkspaceHandle { dismiss(): boolean; clearFilters(): void; selectSolves(): void; }
export interface TimerHistoryWorkspaceProps {
  onMigrate?(): void;
  /** A host toolbar owns search and settings in the compact results view. */
  minimal?: boolean;
  searchQuery?: string;
  onSearchQueryChange?(query: string): void;
  ref?: Ref<TimerHistoryWorkspaceHandle>;
  onBlockingChange?(open: boolean): void;
  quickMenuOpen?: boolean;
  onQuickMenuOpenChange?: TimerOverlayControlProps['onOpenChange'];
  dateRangeLabels: DateRangeInputLabels;
  rollingPickerLabels: TimerRollingStatsPickerLabels;
  onRollingColumnsChange(columns: RollingStatKey[]): void;
  onCopyText?(text: string): Promise<void>;
  desktopCommands?: boolean;
  viewportBottomInset?: number;

  historyContextKey: string;
  solves: Solve[];
  isZh: boolean;
  onRowClick: (solve: Solve, index: number) => void;
  /** Optional bulk-delete callback. When provided, a "select mode" toggle is
   *  shown that lets the user pick multiple solves and delete them in one go.
   *  Parent (TimerPage) is responsible for the actual db.deleteSolves call. */
  onBulkDelete?: (ids: string[]) => void | boolean | Promise<void | boolean>;
  /** Quick per-row actions (right-click on desktop / long-press on mobile).
   *  Wired to SoloView's existing penalty/delete handlers — no duplication.
   *  When omitted the quick-action menu is disabled (normal row tap only). */
  onQuickPenalty?: (id: string, penalty: Penalty) => void;
  onQuickDelete?: (id: string) => void;
  /** Open the full SolveModal at this solve (for the "Comment" action).
   *  Tapping the row does the same thing — the solve page now opens with the
   *  reconstruction already on it, so there is no separate «复盘» action. */
  onQuickComment?: (solve: Solve, index: number) => void;
  /** Per-row rolling-stat columns ending at each solve. */
  rollingStatColumns?: RollingStatKey[];
}

const MOBILE_QUERY = '(max-width: 480px)';
const HISTORY_BATCH = 40;
const HISTORY_BATCHES_PER_GROUP = 24;
const HISTORY_ROW_HEIGHT = 44;
const HISTORY_BATCH_HEIGHT = HISTORY_BATCH * HISTORY_ROW_HEIGHT;
const HISTORY_ROOT = '.timer-results-panel-body';
const HISTORY_MARGIN = '900px 0px';
const HIDDEN_ROW_TAGS = new Set<TimerHistoryTagId>(['pb-single', 'pb-ao5', 'pb-ao12']);

type RowListProps = { solves: Solve[]; children: (solve: Solve) => ReactNode };

function HistoryRows({ minimal, ...rows }: RowListProps & { minimal: boolean }) {
  const position = useContext(HistoryPositionContext);
  if (!minimal) return rows.solves.map(rows.children);
  if (position === null) return null;
  return <CompactHistoryRows key={position?.key} initialId={position?.bookmark.current?.row?.id} {...rows} />;
}

function RowBatch({ solves, start, children }: RowListProps & { start: number }) {
  return solves.slice(start, start + HISTORY_BATCH).map(children);
}

/** A long history needs only a few observed groups on open. When jumping a
 * long distance, mount the intersecting batches in the same frame as their
 * group. Keep measured batch heights after the rows themselves leave view. */
function HistoryGroup({ solves, children, first, last, initialBatch }: RowListProps & {
  first: number; last: number; initialBatch: number;
}) {
  // Include the preceding group when restoring its neighbour's first batch.
  const initial = first <= initialBatch && initialBatch <= last;
  const [range, setRange] = useState(initial ? [initialBatch - 1, initialBatch] : null);
  const height = (Math.min(solves.length, last * HISTORY_BATCH) - first * HISTORY_BATCH) * HISTORY_ROW_HEIGHT;
  function reveal(entry?: IntersectionObserverEntry) {
    if (!entry) { setRange([first, last - 1]); return; }
    const { top, bottom } = entry.intersectionRect;
    const start = entry.boundingClientRect.top;
    const batch = (y: number) => first + Math.floor((y - start) / HISTORY_BATCH_HEIGHT);
    setRange([Math.max(first, batch(top)), Math.min(last - 1, batch(bottom))]);
  }
  return <LazyVisible initiallyVisible={initial} minHeight={height}
    unwrapWhenVisible scrollRoot={HISTORY_ROOT} rootMargin={HISTORY_MARGIN} onVisible={reveal}>
    {range && Array.from({ length: last - first }, (_, offset) => {
      const index = first + offset;
      const start = index * HISTORY_BATCH;
      const count = Math.min(solves.length - start, HISTORY_BATCH);
      return <LazyVisible key={index} initiallyVisible={range[0] <= index && index <= range[1]}
        minHeight={count * HISTORY_ROW_HEIGHT} unmountWhenHidden scrollRoot={HISTORY_ROOT} rootMargin={HISTORY_MARGIN}>
        <RowBatch solves={solves} start={start}>{children}</RowBatch>
      </LazyVisible>;
    })}
  </LazyVisible>;
}

/** Mount the preceding batch with a restored row. Its wrapped lines can
 * otherwise push the row down after WebKit scrolls to the saved offset. */
function CompactHistoryRows({ solves, children, initialId }: RowListProps & { initialId?: string }) {
  const [initialBatch] = useState(() => {
    const index = initialId ? solves.findIndex(solve => solve.id === initialId) : 0;
    return Math.max(0, Math.floor(index / HISTORY_BATCH));
  });
  if (solves.length <= HISTORY_BATCH) return solves.map(children);
  const batches = Math.ceil(solves.length / HISTORY_BATCH);
  return Array.from({ length: Math.ceil(batches / HISTORY_BATCHES_PER_GROUP) }, (_, group) => {
    const first = group * HISTORY_BATCHES_PER_GROUP;
    const last = Math.min(first + HISTORY_BATCHES_PER_GROUP, batches);
    return <HistoryGroup key={first} solves={solves} first={first} last={last} initialBatch={initialBatch}>
      {children}
    </HistoryGroup>;
  });
}

export function TimerHistoryWorkspace({
  onMigrate, minimal = false, searchQuery, onSearchQueryChange,
  ref, onBlockingChange, quickMenuOpen, onQuickMenuOpenChange, dateRangeLabels, rollingPickerLabels, onRollingColumnsChange, onCopyText, viewportBottomInset, desktopCommands,
  historyContextKey, solves, isZh, onRowClick, onBulkDelete,
  onQuickPenalty, onQuickDelete, onQuickComment,
  rollingStatColumns = DEFAULT_ROLLING_STAT_COLUMNS,
}: TimerHistoryWorkspaceProps) {
  const tr = (copy: {en: string; zh: string}) => copy[isZh ? 'zh' : 'en'];
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [localQuery, setLocalQuery] = useState('');
  const query = searchQuery ?? localQuery;
  const setQuery = (value: string) => { setLocalQuery(value); onSearchQueryChange?.(value); };
  const [sortColumn, setSortColumn] = useState<TimerHistorySort | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareSelectionContext, setCompareSelectionContext] = useState(historyContextKey);
  useLayoutEffect(() => { onBlockingChange?.(compareOpen); return () => onBlockingChange?.(false); }, [compareOpen, onBlockingChange]);
  const liveContext = useRef(historyContextKey);
  const generation = useRef(0);
  if (liveContext.current !== historyContextKey) { liveContext.current = historyContextKey; generation.current++; }
  const compareContextMatches = compareSelectionContext === historyContextKey;
  const visibleCompareMode = compareMode && compareContextMatches;
  const visibleSelectedIds = compareContextMatches ? selectedIds : [];
  const compareContextRef = useRef(historyContextKey);
  useEffect(() => {
    if (compareContextRef.current === historyContextKey) return;
    compareContextRef.current = historyContextKey;
    setSortColumn(null);
    setCompareMode(false);
    setSelectedIds([]);
    setCompareOpen(false);
    setCompareSelectionContext(historyContextKey);
    setSelectMode(false); setBulkSelected(new Set()); setActionsOpen(false); setDeleteError(false); setDeleting(false);
  }, [historyContextKey]);
  useEffect(() => {
    setSelectedIds((current) => {
      const next = pruneTimerHistoryCompareSelection(solves, current);
      return next.length === current.length ? current : next;
    });
  }, [solves]);

  // Select mode (multi-select for bulk delete). Mutually exclusive with
  // compareMode. Selection is a Set keyed by solve id; persists across filter
  // changes (mirrors compare-mode semantics — a selected solve that becomes
  // hidden via filters stays selected).
  const [rawSelectMode, setSelectMode] = useState(false);
  const selectMode = rawSelectMode && compareContextMatches;
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set());

  // Mobile detection — used to compress header (overflow menu instead of two
  // standalone toggle buttons), shrink search placeholder, and cap per-row tag
  // chips. Tracked via matchMedia so it updates on resize / orientation.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(MOBILE_QUERY);
    setIsMobile(mql.matches);
    const onChange = () => setIsMobile(mql.matches);
    // Safari < 14 only supports addListener.
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  // Mobile-only overflow menu (Compare / Select).
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  usePanelClamp(actionsOpen, menuRef);
  useEffect(() => {
    if (!actionsOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!actionsRef.current) return;
      if (!actionsRef.current.contains(e.target as Node)) setActionsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [actionsOpen]);

  const quickMenuLabels = useMemo<TimerHistoryQuickMenuLabels>(() => ({
    actions: Object.fromEntries(TIMER_HISTORY_QUICK_ACTION_IDS.map(actionId => (
      [actionId, tr(desktopCommands && actionId === 'history.quick.comment'
        ? { zh: '编辑备注', en: 'Edit note' } : TIMER_HISTORY_QUICK_ACTION_COPY[actionId])]
    ))) as Record<TimerHistoryQuickActionId, string>,
    copyResult: tr({ zh: '复制成绩', en: 'Copy result' }),
    actionTitles: {
      'history.quick.penalty-dns': tr({ zh: '未开始（DNS）', en: 'Did Not Start' }),
    },
    menu: tr({ zh: '更多操作', en: 'More actions' }),
  }), [desktopCommands, isZh]);
  const compareLabels = useMemo<TimerHistoryCompareLabels>(() => ({
    bBetter: tr({ zh: 'B 更好', en: 'B better' }),
    bWorse: tr({ zh: 'B 更差', en: 'B worse' }),
    cancel: tr({ zh: '取消', en: 'Cancel' }),
    close: tr({ zh: '关闭', en: 'Close' }),
    compareSelected: tr({ zh: '对比这 2 个', en: 'Compare these 2' }),
    delta: tr({ zh: '差异', en: 'Delta' }),
    deltaDirection: tr({ zh: '差异 (B − A)', en: 'Delta (B − A)' }),
    eventName: (solve) => {
      const info = eventInfo(solve.event);
      return tr({ zh: info.nameZh, en: info.nameEn });
    },
    greenMeansBetter: tr({ zh: '绿色 = B 更好', en: 'Green = B better' }),
    htm: tr({ zh: '步数', en: 'HTM' }),
    locale: tr({ zh: 'zh-CN', en: 'en' }),
    moves: tr({ zh: '步', en: 'moves' }),
    noStageA: tr({ zh: 'A 没有阶段数据 — 可在设置中重新分析', en: 'A has no stage data — try Reanalyze in settings' }),
    noStageB: tr({ zh: 'B 没有阶段数据 — 可在设置中重新分析', en: 'B has no stage data — try Reanalyze in settings' }),
    noStageBoth: tr({ zh: '两次成绩都没有阶段数据 — 可在设置中重新分析', en: 'Neither solve has stage data — try Reanalyze in settings' }),
    selected: (count) => tr({
      zh: `选择 2 个成绩进行对比 (已选 ${count}/2)`,
      en: `Pick 2 solves to compare (${count}/2 selected)`,
    }),
    stage: {
      cross: tr({ zh: '十字', en: 'Cross' }),
      f2l: 'F2L',
      oll: 'OLL',
      pll: 'PLL',
    },
    tie: tr({ zh: '持平', en: 'tie' }),
    title: tr({ zh: '对比成绩', en: 'Compare solves' }),
    total: tr({ zh: '合计', en: 'Total' }),
    tps: 'TPS',
  }), [isZh]);

  // All persistence/clipboard/detail effects remain host injected. The shared
  // row owns only DOM, action ordering, focus, dismiss, and long-press behavior.
  const rowQuickMenu = useMemo<TimerHistoryRowQuickMenu | undefined>(() => {
    if (!onQuickPenalty && !onQuickDelete && !onQuickComment) return undefined;
    return {
      labels: quickMenuLabels,
      open: quickMenuOpen, onOpenChange: onQuickMenuOpenChange,
      onChangePenalty: onQuickPenalty
        ? (solve, penalty) => onQuickPenalty(solve.id, penalty)
        : undefined,
      onComment: onQuickComment,
      onCopyResult: desktopCommands && onCopyText ? solve => onCopyText(formatSolveResult(solve)) : undefined,
      onCopyScramble: async solve => {
        try { await (onCopyText ?? browserClipboardTransport)(timerHistoryCopyText(solve)); } catch { /* ignore */ }
      },
      onDelete: onQuickDelete ? solve => onQuickDelete(solve.id) : undefined,
      viewportBottomInset,
      variant: isMobile && !desktopCommands ? 'sheet' : 'popup',
    };
  }, [desktopCommands, isMobile, onQuickComment, onQuickDelete, onQuickPenalty, quickMenuLabels, onCopyText, viewportBottomInset, quickMenuOpen, onQuickMenuOpenChange]);

  // Structured filters
  const filterId = useId();
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [timeMin, setTimeMin] = useState('');
  const [timeMax, setTimeMax] = useState('');
  const [penaltySet, setPenaltySet] = useState<Set<Penalty>>(new Set(TIMER_HISTORY_PENALTIES));
  const [ollFilter, setOllFilter] = useState('');
  const [pllFilter, setPllFilter] = useState('');
  // Tag filter: only solves with at least one of these tags are kept.
  // Empty set => no tag filter applied.
  const [tagSet, setTagSet] = useState<Set<TimerHistoryTagId>>(new Set());

  const tagLanguage = tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh';
  const timestamp = useMemo(() => new Intl.DateTimeFormat(tagLanguage === 'zh' ? 'zh-CN' : 'en', {
    dateStyle: 'long', timeStyle: 'short',
  }), [tagLanguage]);

  // Map each solve's id back to its index in the original (un-reversed) solves
  // array, so PB highlight indices stay correct after filtering.
  const idToRealIdx = useMemo(() => {
    const m = new Map<string, number>();
    for (let i = 0; i < solves.length; i++) m.set(solves[i].id, i);
    return m;
  }, [solves]);

  // Prune against the session, not the filtered view. A restored solve must
  // not silently rejoin an earlier selection.
  useLayoutEffect(() => {
    setBulkSelected(current => {
      if (!current.size) return current;
      const live = [...current].filter(id => idToRealIdx.has(id));
      return live.length === current.size ? current : new Set(live);
    });
  }, [idToRealIdx]);

  // cstimer-style rolling columns: each value ends at the original-order solve
  // index. statPb flags the rows where that statistic set a new running best.
  // The panel only ever shows one event's history, so per-event decisions can
  // be made from the first solve.
  const panelEvent = solves.length > 0 ? solves[0].event : null;
  const isFmc = panelEvent === '333fm';
  // Match the recognition scope in CfopCaseStatsPanel, including when switching events.
  const showCases = panelEvent === '333';
  // MBLD ranks on points, not time — a rolling mean of its attempt durations is
  // a garbage number, so the columns are dropped rather than filled with one.
  const visibleStatColumns = rollingStatColumnsForEvent(panelEvent, rollingStatColumns);
  const statColumnKey = visibleStatColumns.join(',');
  const rollingProjection = useMemo(
    () => projectRollingStats(solves, visibleStatColumns),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [solves, statColumnKey],
  );
  // HIDDEN_ROW_TAGS suppresses both average badges. Only the tag filter
  // can require an average not already computed for the visible columns.
  const tagsById = useMemo(() => computeTimerHistoryTags(solves, rollingProjection, tagSet),
    [solves, rollingProjection, tagSet]);

  const historyFilterResult = useMemo(() => filterTimerHistorySolves(solves, {
    query,
    dateFrom,
    dateTo,
    timeMin,
    timeMax,
    penalties: penaltySet,
    ollCase: showCases ? ollFilter : '',
    pllCase: showCases ? pllFilter : '',
    tags: tagSet,
  }, tagsById), [
    solves, query, dateFrom, dateTo, timeMin, timeMax,
    penaltySet, showCases, ollFilter, pllFilter, tagSet, tagsById,
  ]);
  const activeSort = minimal && (sortColumn === 'result' || (sortColumn && rollingProjection.has(sortColumn)))
    ? sortColumn : null;
  const filteredReversed = useMemo(() => activeSort
    ? sortTimerHistory(historyFilterResult.solves, activeSort, rollingProjection, idToRealIdx)
    : historyFilterResult.solves, [activeSort, historyFilterResult.solves, rollingProjection, idToRealIdx]);

  const sortHeading = (column: TimerHistorySort, label: string) => {
    const active = column === activeSort;
    const Icon = active ? ArrowUp : ChevronsUpDown;
    const action = active ? tr({ zh: '恢复原顺序', en: 'Restore original order' })
      : tr({ zh: '从好到差排序', en: 'Sort best first' });
    return <button key={column} className="timer-history-sort" type="button"
      aria-pressed={active} aria-label={`${label} ${action}`} title={action}
      onClick={e => {
        const panel = e.currentTarget.closest(HISTORY_ROOT);
        if (panel) panel.scrollTop = 0;
        setSortColumn(active ? null : column);
      }}>
      <Icon size={12} aria-hidden />{label}
    </button>;
  };
  const resultLabel = isFmc ? tr({ zh: '步数', en: 'Moves' }) : panelEvent === '333mbld'
    ? tr({ zh: '成绩', en: 'Result' }) : tr({ zh: '时间', en: 'Time' });
  const activeFilterCount = historyFilterResult.activeStructuredFilterCount;
  const matchCount = filteredReversed.length;
  const allVisibleSelected = matchCount > 0 && bulkSelected.size >= matchCount
    && filteredReversed.every(solve => bulkSelected.has(solve.id));
  const hasAnyFilter = historyFilterResult.hasAnyFilter;

  const historyDayGroups = useMemo(
    () => minimal ? [{day: '', solves: filteredReversed}] : groupSolvesByLocalDay(filteredReversed),
    [filteredReversed, minimal],
  );

  const clearAllFilters = () => {
    setQuery('');
    setDateFrom('');
    setDateTo('');
    setTimeMin('');
    setTimeMax('');
    setPenaltySet(new Set(TIMER_HISTORY_PENALTIES));
    setOllFilter('');
    setPllFilter('');
    setTagSet(new Set());
  };

  const toggleTag = (tagId: TimerHistoryTagId) => {
    setTagSet(current => toggleTimerHistoryTag(current, tagId));
  };

  const togglePenalty = (p: Penalty) => {
    setPenaltySet(prev => toggleTimerHistoryPenalty(prev, p));
  };

  const exitCompareMode = () => {
    setCompareMode(false);
    setSelectedIds([]);
    setCompareOpen(false);
    setCompareSelectionContext(historyContextKey);
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setDeleteError(false);
    setBulkSelected(new Set());
  };

  const toggleCompareMode = () => {
    if (deleting) return;
    if (visibleCompareMode) {
      exitCompareMode();
    } else {
      // Compare and select are mutually exclusive.
      if (selectMode) exitSelectMode();
      setCompareMode(true);
      setSelectedIds([]);
      setCompareSelectionContext(historyContextKey);
    }
  };

  const toggleSelectMode = () => {
    if (deleting) return;
    if (selectMode) {
      exitSelectMode();
    } else {
      if (visibleCompareMode) exitCompareMode();
      setCompareSelectionContext(historyContextKey);
      setSelectMode(true);
      setBulkSelected(new Set());
    }
  };

  const toggleBulkSelect = (id: string) => {
    if (deleting) return;
    setBulkSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /** Select all solves currently visible after the active filter set. */
  const selectAllVisible = () => {
    setBulkSelected(prev => {
      const next = new Set(prev);
      for (const s of filteredReversed) next.add(s.id);
      return next;
    });
  };

  const selectNone = () => {
    setBulkSelected(new Set());
  };

  const confirmDialog = useTimerConfirm();
  const handleBulkDelete = async () => {
    if (!onBulkDelete) return;
    const ids = Array.from(bulkSelected).filter(id => idToRealIdx.has(id));
    if (ids.length === 0) return;
    const context = generation.current;
    const msg = tr(timerBulkDeleteConfirmation(ids.length));
    if (!await confirmDialog({ message: msg, destructive: true, confirmLabel: tr({ zh: '删除', en: 'Delete' }) })) return;
    if (generation.current !== context) return;
    const operation = ++generation.current; setDeleting(true); setDeleteError(false);
    try {
      const committed = await onBulkDelete(ids);
      if (generation.current !== operation) return;
      if (committed === false) setDeleteError(true); else exitSelectMode();
    } catch { if (generation.current === operation) setDeleteError(true); }
    finally { if (generation.current === operation) setDeleting(false); }
  };

  /** Compare-mode row click: select / deselect / swap-older. */
  const handleSelectInCompare = (s: Solve) => {
    setCompareSelectionContext(historyContextKey);
    setSelectedIds((current) => toggleTimerHistoryCompareSelection(current, s.id));
  };

  const comparePair = resolveTimerHistoryComparePair(solves, visibleSelectedIds);
  const compareReady = comparePair !== null;
  useEffect(() => {
    if (!compareReady) setCompareOpen(false);
  }, [compareReady]);
  const openCompareModal = () => { if (comparePair) setCompareOpen(true); };

  useImperativeHandle(ref, () => ({
    clearFilters: clearAllFilters,
    selectSolves() {
      if (onBulkDelete && !selectMode) toggleSelectMode();
    },
    dismiss() {
      if (compareOpen) { setCompareOpen(false); return true; }
      if (actionsOpen) { setActionsOpen(false); return true; }
      if (visibleCompareMode) { exitCompareMode(); return true; }
      if (selectMode) { exitSelectMode(); return true; }
      return false;
    },
  }));

  // Inline style helpers for the filters panel
  const chipBtn = (active: boolean): React.CSSProperties => ({
    background: active ? 'var(--accent-soft)' : 'transparent',
    border: '1px solid ' + (active ? 'var(--accent)' : 'var(--border-default)'),
    color: active ? 'var(--accent)' : 'var(--muted-foreground)',
    borderRadius: 4,
    padding: '2px 8px',
    cursor: 'pointer',
    fontSize: 11,
  });
  const inputStyle: React.CSSProperties = {
    background: 'var(--background)',
    border: '1px solid var(--border-default)',
    color: 'var(--foreground)',
    borderRadius: 4,
    padding: '2px 6px',
    fontSize: 11,
    width: '100%',
    boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    color: 'var(--muted-foreground)',
    marginBottom: 2,
    display: 'block',
  };

  return (
    <div className={`history-panel timer-history-workspace${minimal ? ' timer-history-workspace--minimal' : ''}`} data-rolling-count={visibleStatColumns.length} data-no-timer>
      {deleteError && <p role="alert">{tr({en:"Unable to delete solves. Try again.",zh:"删除成绩失败，请重试。"})}</p>}
      {!minimal && <><div className="history-header">
        <span>{tr({ zh: '历史', en: 'History'
        })}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isMobile && (
            <button
              type="button"
              onClick={toggleCompareMode}
              title={tr({ zh: '对比两次成绩', en: 'Compare two solves'
            })}
              aria-pressed={visibleCompareMode}
              style={{
                background: visibleCompareMode ? 'var(--accent-soft)' : 'transparent',
                border: '1px solid var(--border-default)',
                color: visibleCompareMode ? 'var(--accent)' : 'var(--muted-foreground)',
                borderColor: visibleCompareMode ? 'var(--accent)' : 'var(--border-default)',
                borderRadius: 4,
                padding: '2px 6px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
              }}
            >
              {tr({ zh: '对比', en: 'Compare'
            })}
            </button>
          )}
          {!isMobile && onBulkDelete && (
            <button
              type="button"
              onClick={toggleSelectMode}
              title={tr({ zh: '多选删除', en: 'Select multiple to delete'
            })}
              aria-pressed={selectMode}
              style={{
                background: selectMode ? 'color-mix(in srgb, var(--destructive) 14%, transparent)' : 'transparent',
                border: '1px solid ' + (selectMode ? 'var(--destructive)' : 'var(--border-default)'),
                color: selectMode ? 'var(--destructive)' : 'var(--muted-foreground)',
                borderRadius: 4,
                padding: '2px 6px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
              }}
            >
              <CheckSquare size={12} />
              {tr({ zh: '选择', en: 'Select'
            })}
            </button>
          )}
          {isMobile && (
            <div ref={actionsRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="touch-target"
                onClick={() => setActionsOpen(v => !v)}
                title={tr({ zh: '更多操作', en: 'More actions' })}
                aria-haspopup="menu"
                aria-expanded={actionsOpen}
                aria-label={tr({ zh: '更多操作', en: 'More actions' })}
                style={{
                  background: (visibleCompareMode || selectMode) ? 'var(--accent-soft)' : 'transparent',
                  border: '1px solid ' + ((visibleCompareMode || selectMode) ? 'var(--accent)' : 'var(--border-default)'),
                  color: (visibleCompareMode || selectMode) ? 'var(--accent)' : 'var(--muted-foreground)',
                  borderRadius: 4,
                  width: 44,
                  height: 44,
                  minWidth: 44,
                  minHeight: 44,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                }}
              >
                <MoreVertical size={16} />
              </button>
              {actionsOpen && (
                <div
                  role="menu"
                  ref={menuRef}
                  data-site-surface="popover"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 4,
                    width: 'max-content', // anchored-panel: clamped by usePanelClamp
                    maxWidth: 'calc(100vw - 24px)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 4,
                    padding: 4,
                    zIndex: 10,
                    boxShadow: 'var(--glass-shadow)',
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setActionsOpen(false); toggleCompareMode(); }}
                    aria-pressed={visibleCompareMode}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      minHeight: 44,
                      background: visibleCompareMode ? 'var(--accent-soft)' : 'transparent',
                      border: 'none',
                      color: visibleCompareMode ? 'var(--accent)' : 'var(--foreground)',
                      borderRadius: 3,
                      padding: '8px 10px',
                      cursor: 'pointer',
                      fontSize: 13,
                      textAlign: 'left',
                    }}
                  >
                    {tr({ zh: '对比', en: 'Compare'
                    })}
                  </button>
                  {onBulkDelete && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => { setActionsOpen(false); toggleSelectMode(); }}
                      aria-pressed={selectMode}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        width: '100%',
                        minHeight: 44,
                        background: selectMode ? 'color-mix(in srgb, var(--destructive) 14%, transparent)' : 'transparent',
                        border: 'none',
                        color: selectMode ? 'var(--destructive)' : 'var(--foreground)',
                        borderRadius: 3,
                        padding: '8px 10px',
                        cursor: 'pointer',
                        fontSize: 13,
                        textAlign: 'left',
                        marginTop: 2,
                      }}
                    >
                      <CheckSquare size={14} />
                      {tr({ zh: '选择', en: 'Select'
                    })}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </span>
      </div>
      <div className="history-search">
        <div className="history-search-input-wrap">
          <input
            autoComplete="off"
            className="history-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isMobile
                ? tr({ zh: '搜索…', en: 'Search…'
                                    })
                : tr({ zh: '搜索注释或打乱…', en: 'Search comment or scramble…'
                                    })
            }
            aria-label={tr({ zh: '搜索注释或打乱', en: 'Search comment or scramble'
            })}
          />
          {query && (
            <ClearButton
              onClick={() => setQuery('')}
              ariaLabel={tr({ zh: '清空搜索', en: 'Clear search'
            })}
            />
          )}
        </div>
        {hasAnyFilter && (
          <span aria-live="polite" className="history-search-count" role="status">
            {tr({ zh: `${matchCount} 条匹配`, en: matchCount === 1 ? '1 match' : `${matchCount} matches` })}
          </span>
        )}
      </div>
      <div
        data-site-surface="panel"
        style={{
          padding: '4px 14px 6px',
          borderBottom: filtersExpanded ? '1px solid var(--border-default)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MoreToggle
            type="button"
            onClick={() => setFiltersExpanded(v => !v)}
            expanded={filtersExpanded}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: isMobile ? 13 : 11,
              padding: isMobile ? '10px 4px' : '2px 0',
              minHeight: isMobile ? 44 : undefined,
              marginLeft: isMobile ? -4 : 0,
            }}
          >

            {tr({ zh: '筛选', en: 'Filters'
            })}
          </MoreToggle>
          {activeFilterCount > 0 && (
            <span style={{ fontSize: 11, color: 'var(--accent)' }}>
              {(tr({zh: `${activeFilterCount} 个筛选生效`, en: `${activeFilterCount} filter${activeFilterCount === 1 ? '' : 's'} active`}))}
            </span>
          )}
          {hasAnyFilter && (
            <button
              type="button"
              className="touch-target"
              onClick={clearAllFilters}
              style={{
                marginLeft: 'auto',
                background: 'transparent',
                border: '1px solid var(--border-default)',
                color: 'var(--muted-foreground)',
                borderRadius: 4,
                padding: isMobile ? '10px 10px' : '1px 6px',
                minHeight: isMobile ? 44 : undefined,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                fontSize: isMobile ? 12 : 10,
              }}
              title={tr({ zh: '清空所有筛选', en: 'Clear all filters'
            })}
            >
              <X size={10} />
              {tr({ zh: '清空', en: 'Clear filters' })}
            </button>
          )}
        </div>
        {filtersExpanded && (
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <DateRangeInput labels={dateRangeLabels}
              from={dateFrom}
              to={dateTo}
              onChange={(nextFrom, nextTo) => {
                setDateFrom(nextFrom);
                setDateTo(nextTo);
              }}
              fromLabel={tr({ zh: '日期 起', en: 'Date from' })}
              toLabel={tr({ zh: '日期 止', en: 'Date to' })}
              size="compact"
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <div>
                <label htmlFor={`${filterId}-min`} style={labelStyle}>
                  {isFmc ? tr({ zh: '最少步数', en: 'Min moves' }) : tr({ zh: '最短 (秒)', en: 'Min (s)' })}
                </label>
                <input
                  id={`${filterId}-min`}
                  autoComplete="off"
                  type="text"
                  inputMode={isFmc ? "numeric" : "decimal"}
                  value={timeMin}
                  onChange={(e) => setTimeMin(e.target.value)}
                  placeholder={isFmc ? "20" : "5.0"}
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor={`${filterId}-max`} style={labelStyle}>
                  {isFmc ? tr({ zh: '最多步数', en: 'Max moves' }) : tr({ zh: '最长 (秒)', en: 'Max (s)' })}
                </label>
                <input
                  id={`${filterId}-max`}
                  autoComplete="off"
                  type="text"
                  inputMode={isFmc ? "numeric" : "decimal"}
                  value={timeMax}
                  onChange={(e) => setTimeMax(e.target.value)}
                  placeholder={isFmc ? "40" : "20.0"}
                  style={inputStyle}
                />
              </div>
            </div>
            <div>
              <span id={`${filterId}-penalty`} style={labelStyle}>{tr({ zh: '罚时', en: 'Penalty' })}</span>
              <div role="group" aria-labelledby={`${filterId}-penalty`} style={{ display: 'flex', gap: 4 }}>
                {TIMER_HISTORY_PENALTIES.map(p => {
                  const label = p === 'ok' ? 'OK' : p;
                  const active = penaltySet.has(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      className="touch-target"
                      onClick={() => togglePenalty(p)}
                      aria-pressed={active}
                      style={{
                        ...chipBtn(active),
                        ...(isMobile ? { minHeight: 44, minWidth: 44 } : {}),
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            {showCases && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <div>
                <label htmlFor={`${filterId}-oll`} style={labelStyle}>{tr({ zh: 'OLL 公式', en: 'OLL case' })}</label>
                <input
                  id={`${filterId}-oll`}
                  autoComplete="off"
                  type="text"
                  value={ollFilter}
                  onChange={(e) => setOllFilter(e.target.value)}
                  placeholder={tr({ zh: '例如 OLL 21', en: 'e.g. OLL 21' })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor={`${filterId}-pll`} style={labelStyle}>{tr({ zh: 'PLL 公式', en: 'PLL case' })}</label>
                <input
                  id={`${filterId}-pll`}
                  autoComplete="off"
                  type="text"
                  value={pllFilter}
                  onChange={(e) => setPllFilter(e.target.value)}
                  placeholder={tr({ zh: '例如 Aa', en: 'e.g. Aa' })}
                  style={inputStyle}
                />
              </div>
            </div>}
            <TimerHistoryTagFilter
              language={tagLanguage}
              legend={tr({ zh: '标签', en: 'Tags' })}
              onToggle={toggleTag}
              selected={tagSet}
            />
          </div>
        )}
      </div>
      </>}
      {visibleCompareMode && (
        <TimerHistoryCompareStatus count={visibleSelectedIds.length} labels={compareLabels} />
      )}
      {selectMode && minimal && (
        <div className="timer-history-bulk" data-site-surface="heading">
          <button type="button" onClick={exitSelectMode} disabled={deleting}>{tr({ zh: '取消', en: 'Cancel' })}</button>
          <button type="button" onClick={selectAllVisible} disabled={deleting || !matchCount || allVisibleSelected}>
            {tr({ zh: `全选 (${matchCount})`, en: `Select all (${matchCount})` })}
          </button>
          <button type="button" className="timer-history-delete" onClick={handleBulkDelete} disabled={deleting || !bulkSelected.size}>
            {tr({ zh: `删除 (${bulkSelected.size})`, en: `Delete (${bulkSelected.size})` })}
          </button>
        </div>
      )}
      {selectMode && !minimal && (
        <div
          data-site-surface="panel"
          style={{
            padding: '6px 14px',
            fontSize: 11,
            color: 'var(--muted-foreground)',
            borderBottom: '1px solid var(--border-default)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>
            {(tr({zh: `已选 ${bulkSelected.size} 条`, en: `${bulkSelected.size} selected`}))}
          </span>
          <button
            type="button"
            className="touch-target"
            onClick={selectAllVisible}
            disabled={deleting || !matchCount || allVisibleSelected}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--accent)',
              borderRadius: 4,
              padding: isMobile ? '10px 12px' : '2px 8px',
              minHeight: isMobile ? 44 : undefined,
              cursor: 'pointer',
              fontSize: isMobile ? 12 : 11,
            }}
          >
            {(tr({zh: `全选可见 (${matchCount})`, en: `Select all visible (${matchCount})`}))}
          </button>
          <button
            type="button"
            className="touch-target"
            onClick={selectNone}
            disabled={deleting || bulkSelected.size === 0}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-strong)',
              color: bulkSelected.size === 0 ? 'var(--faint-foreground)' : 'var(--muted-foreground)',
              borderRadius: 4,
              padding: isMobile ? '10px 12px' : '2px 8px',
              minHeight: isMobile ? 44 : undefined,
              cursor: bulkSelected.size === 0 ? 'not-allowed' : 'pointer',
              fontSize: isMobile ? 12 : 11,
            }}
          >
            {tr({ zh: '清空选择', en: 'Select none'
            })}
          </button>
        </div>
      )}
      <div className="history-list">
        {solves.length === 0 && (
          <div className="history-empty">
            {timerPracticeLabels(tr).empty}
            {onMigrate && <button type="button" className="hint-btn" data-no-timer onClick={onMigrate}>
              {tr({ zh: '从 csTimer 或 DCTimer 迁移', en: 'Migrate from csTimer or DCTimer' })}
            </button>}
          </div>
        )}
        {solves.length > 0 && filteredReversed.length === 0 && (
          <div className="history-empty">
            <div>{tr({ zh: '没有匹配的成绩。', en: 'No solves match these filters'
            })}</div>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{
                  marginTop: 6,
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--signal-info)',
                  cursor: 'pointer',
                  fontSize: 12,
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                {tr({ zh: '清空筛选', en: 'Clear filters'
                })}
              </button>
            )}
          </div>
        )}
        {filteredReversed.length > 0 && !visibleCompareMode && !selectMode && (
          <TimerHistoryColumnsHeader
            picker={visibleStatColumns.length > 0
              ? minimal ? <div className="rolling-stats-column-pickers rolling-stats-column-pickers--header">{visibleStatColumns.map(key => sortHeading(key, key))}</div> : <TimerRollingStatsPicker columns={rollingStatColumns} triggerColumns={visibleStatColumns} labels={rollingPickerLabels} onColumnsChange={onRollingColumnsChange} viewportBottomInset={viewportBottomInset} />
              : undefined}
            resultLabel={minimal ? sortHeading('result', resultLabel) : resultLabel}
          />
        )}
        {historyDayGroups.map((group, groupIndex) => (
          <Fragment key={`${group.day}-${groupIndex}`}>
            {!minimal && <TimerHistoryDayDivider
              countLabel={tr({ zh: `${group.solves.length} 次`, en: `${group.solves.length}` })}
              day={group.day}
            />}
            <HistoryRows solves={group.solves} minimal={minimal}>{s => {
          const realIdx = idToRealIdx.get(s.id) ?? -1;
          const isSelected = visibleCompareMode && visibleSelectedIds.includes(s.id);
          const isBulkSelected = selectMode && bulkSelected.has(s.id);

          const handleRowClick = () => {
            if (visibleCompareMode) {
              handleSelectInCompare(s);
            } else if (selectMode) {
              toggleBulkSelect(s.id);
            } else {
              onRowClick(s, realIdx);
            }
          };

          // PBs use the result/rolling-column accent; keep only other badges.
          const rowTags = (
            <TimerHistoryTagBadges
              hiddenTagIds={HIDDEN_ROW_TAGS}
              language={tagLanguage}
              rollingColumns={visibleStatColumns}
              tagIds={tagsById.get(s.id) ?? []}
            />
          );

              return <TimerHistoryRow
              className={tagsById.get(s.id)?.includes('pb-single') ? 'is-pb' : undefined}
              accessibleTimestamp={timestamp.format(s.ts)}
              index={realIdx}
              onActivate={handleRowClick}
              quickMenu={rowQuickMenu}
              resultExtras={rowTags}
              selected={isSelected || isBulkSelected}
              selectionMode={visibleCompareMode ? 'compare' : selectMode ? 'select' : 'none'}
              solve={s}
              trailing={panelEvent && visibleStatColumns.length > 0 ? (
                <TimerHistoryRollingCells
                  columns={visibleStatColumns}
                  event={panelEvent}
                  index={realIdx}
                  projection={rollingProjection}
                />
              ) : undefined}
              key={s.id}
            />;
            }}</HistoryRows>
          </Fragment>
        ))}
      </div>
      {visibleCompareMode && (
        <TimerHistoryCompareActions
          canCompare={compareReady}
          labels={compareLabels}
          onCancel={exitCompareMode}
          onCompare={openCompareModal}
        />
      )}
      {selectMode && !minimal && (
        <div
          style={{
            padding: '8px 14px',
            borderTop: '1px solid var(--border-default)',
            display: 'flex',
            gap: 8,
            justifyContent: 'flex-end',
            }}
        >
          <button
            type="button"
            className="touch-target"
            onClick={exitSelectMode}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--muted-foreground)',
              borderRadius: 4,
              padding: isMobile ? '10px 14px' : '4px 10px',
              minHeight: isMobile ? 44 : undefined,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {tr({ zh: '取消', en: 'Cancel' })}
          </button>
          <button
            type="button"
            className="touch-target"
            onClick={handleBulkDelete}
            disabled={deleting || bulkSelected.size === 0}
            style={{
              background: bulkSelected.size > 0 ? 'color-mix(in srgb, var(--destructive) 14%, transparent)' : 'var(--muted)',
              border: '1px solid ' + (bulkSelected.size > 0 ? 'var(--destructive)' : 'var(--border-default)'),
              color: bulkSelected.size > 0 ? 'var(--destructive)' : 'var(--faint-foreground)',
              borderRadius: 4,
              padding: isMobile ? '10px 14px' : '4px 10px',
              minHeight: isMobile ? 44 : undefined,
              fontSize: 12,
              cursor: bulkSelected.size > 0 ? 'pointer' : 'not-allowed',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Trash2 size={12} />
            {(tr({zh: `删除选中 ${bulkSelected.size}`, en: `Delete ${bulkSelected.size} selected`}))}
          </button>
        </div>
      )}
      {compareOpen && comparePair && (
        <TimerHistoryCompareModal
          labels={compareLabels}
          onClose={() => setCompareOpen(false)}
          solveA={comparePair[0]}
          solveB={comparePair[1]}
        />
      )}
    </div>
  );
}
