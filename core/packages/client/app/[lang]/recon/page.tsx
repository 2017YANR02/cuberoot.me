'use client';
import { ownerKey } from '@cuberoot/shared/account';

import { reconLocation, reconMethod } from '@/lib/recon-labels';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import ReconRankings from './ReconRankings';
import { useVideoChecks } from './VideoChecks';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { currentEntryHref } from '@/lib/entry-navigation';
/**
 * /recon — list page. Full port of packages/client-vite/src/pages/recon/ReconListPage.tsx
 * (per-column filters, record badges, WCA auth, comp localize/links).
 */
import { Tooltip } from '@/components/Tooltip';
import { WcaPersonIdentity } from '@/components/WcaPersonIdentity';
import {
  cloneElement, useEffect, useMemo, useState, useRef, useCallback, useContext,
} from 'react';
import Link from '@/components/AppLink';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useTranslation } from 'react-i18next';
import { useQueryState, parseAsBoolean, parseAsStringEnum } from 'nuqs';
import { Plus, BarChart3, HelpCircle, TriangleAlert, LayoutGrid, List, TestTube2, Check, Bookmark } from '@app-foundation/icons/lucide';
import type { ReconSolve } from '@cuberoot/shared';
import { useReconViewerRevision } from '@/lib/recon-cache';
import { useReconStore, type SortKey, type SortDir } from '@/lib/recon-store';
import {
  formatResult, formatAvg, formatAoXR, formatRound, localizeRound,
  formatReconSingle,
} from '@/lib/recon-utils';
import { compLinkProps } from '@/lib/comp-link';
import { displayCuberName } from '@/lib/cuber-name-display';
import { useFlagData } from '@/hooks/useFlagData';
import { personFlagIso2 } from '@/lib/country-flags';
import { CompCell } from '@/components/CompCell/CompCell';
import { Flag } from '@/components/Flag';
import { localizeCompName } from '@/lib/comp-localize';
import { reconPathSeg } from '@/lib/recon-seo';
import { RecordBadge } from '@/components/RecordBadge';
import { CuratedReconCard } from '@/components/ReconCard/CuratedReconCard';
import { getPinnedRecons, setReconHomePin, getFeaturedRecons, setReconFeatured, getReconFavorites, setReconFavorite } from '@/lib/recon-api';
import WcaAuth from '@/components/WcaAuth';
import PageHeading from '@/components/PageHeading';
import { EventSelect } from '@/components/EventSelect';
import { ListSelect, type ListSelectItem } from '@/components/ListSelect';
import { RecordSelect } from '@/components/RecordSelect';
import { EventIcon } from '@/components/EventIcon';
import { ColFilter, ColFilterCloseContext } from '@/components/ColFilter/ColFilter';
import { DateRangeInput } from '@/components/DateRangeInput';
import { SearchInput } from '@/components/SearchInput';
import { isWcaEvent, eventDisplayName } from '@/lib/wca-events';
import './recon.css';
import { tr } from '@/i18n/tr';
import { useIsAdmin, useAuthUser, authActions } from '@/lib/auth-store';
import { CompactSelect } from '@/components/CompactSelect';
import { ReconCompletionBadge } from '@/components/recon/ReconCompletionBadge';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadMoreSentinel } from '@/components/LoadMoreSentinel';

// ── 视图模式 ──
type ViewMode = 'list' | 'grid';
const VIEW_MODES: ViewMode[] = ['list', 'grid'];

// ── 卡片视图排序选项 (key:dir 编码) ──
const GRID_SORTS: { key: SortKey; dir: SortDir; zh: string; en: string }[] = [
  { key: 'id', dir: 'desc', zh: '最新收录', en: 'Recently added' },
  { key: 'date', dir: 'desc', zh: '比赛最新', en: 'Newest comp' },
  { key: 'rawTime', dir: 'asc', zh: '单次最快', en: 'Fastest single' },
  { key: 'stm', dir: 'asc', zh: '步数最少', en: 'Fewest moves' },
  { key: 'tps', dir: 'desc', zh: 'TPS 最高', en: 'Highest TPS' },
  { key: 'average', dir: 'asc', zh: '平均最快', en: 'Fastest average' },
];

// ── 列配置——原版顺序 ──

interface Column {
  key: SortKey | '';
  labelKey: string;
  className?: string;
  sortable: boolean;
}

// NOTE: 列顺序：Single→Solver→Date→Comp→Rnd#→Avg→AoXR→Result→STM→TPS→Event→Method→Reconer→#
const COLUMNS: Column[] = [
  { key: 'rawTime', labelKey: '', className: 'col-dsingle', sortable: true },
  { key: 'person', labelKey: 'recon.col.solver', className: 'col-solver', sortable: true },
  { key: 'date', labelKey: 'recon.date', className: 'col-date', sortable: true },
  { key: 'comp', labelKey: 'recon.competition', className: 'col-comp', sortable: true },
  { key: 'round', labelKey: '', className: 'col-round', sortable: true },
  { key: 'average', labelKey: '', className: 'col-avg', sortable: true },
  { key: 'aoType', labelKey: '', className: 'col-aoxr', sortable: true },
  { key: 'result', labelKey: '', className: 'col-single mono', sortable: true },
  { key: 'stm', labelKey: '', className: 'col-stm mono', sortable: true },
  { key: 'tps', labelKey: '', className: 'col-tps mono', sortable: true },
  { key: 'event', labelKey: 'recon.event', className: 'col-event', sortable: true },
  { key: 'method', labelKey: 'recon.method', className: 'col-method', sortable: true },
  { key: 'reconer', labelKey: 'recon.reconstructor', className: 'col-reconer', sortable: true },
  { key: 'id', labelKey: '', className: 'col-idx', sortable: true },
];

// NOTE: 需要 i18n 的列标签——按 col.key 映射到 recon.col.* i18n key
const COL_I18N_KEY: Record<string, string> = {
  rawTime: 'recon.col.single', round: 'recon.col.round', average: 'recon.col.average', aoType: 'recon.col.aoxr',
  result: 'recon.col.result', stm: 'recon.col.stm', tps: 'recon.col.tps', id: 'recon.col.id',
};

// ── 数值区间过滤器（用于 单次/成绩 列 popover）──

interface RangeFilterProps {
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}

function RangeFilter({ min, max, onChange }: RangeFilterProps) {
  // 单输入框 + 智能解析:
  //   `12.71`  → 精确 (min=max=12.71)
  //   `12~13`  → 范围
  //   `12~`    → ≥ 12
  //   `~13`    → ≤ 13
  //   空       → 无过滤
  const placeholder = tr({ zh: '12.71 或 12~13', en: '12.71 or 12~13' });
  const closePopover = useContext(ColFilterCloseContext);
  const display = (() => {
    if (min == null && max == null) return '';
    if (min != null && max != null && min === max) return String(min);
    return `${min ?? ''}~${max ?? ''}`;
  })();
  const [text, setText] = useState(display);
  const inputRef = useRef<HTMLInputElement>(null);
  // min/max 从外部变(清除按钮),同步回 text
  useEffect(() => { setText(display); }, [display]);

  const commit = (v: string) => {
    const s = v.trim();
    if (!s) { onChange(null, null); return; }
    const parseNum = (x: string): number | null => {
      const tx = x.trim();
      if (!tx) return null;
      const n = parseFloat(tx);
      return isNaN(n) ? null : n;
    };
    if (s.includes('~')) {
      const [lo, hi] = s.split('~');
      onChange(parseNum(lo), parseNum(hi));
    } else {
      const n = parseNum(s);
      onChange(n, n);
    }
  };

  const insertTilde = () => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const next = text.slice(0, start) + '~' + text.slice(end);
    setText(next);
    // 下一帧把光标放在 ~ 之后,保持 input focus 不让软键盘消失
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1);
    });
  };

  return (
    <div className="recon-range-filter">
      <input
        autoComplete="off"
        ref={inputRef}
        className="recon-range-input"
        type="text"
        inputMode="decimal"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit((e.target as HTMLInputElement).value);
            (e.target as HTMLInputElement).blur();
            closePopover?.();
          }
        }}
      />
      {/* 数字键盘没 ~,提供按钮入口;onMouseDown preventDefault 防止 input 失焦关 popover */}
      <button
        type="button"
        className="recon-range-tilde-btn"
        onMouseDown={(e) => e.preventDefault()}
        onClick={insertTilde}
        aria-label="insert tilde"
      >~</button>
    </div>
  );
}

interface DateRangeFilterProps {
  min: string;
  max: string;
  onChange: (min: string, max: string) => void;
}

function DateRangeFilter({ min, max, onChange }: DateRangeFilterProps) {
  return (
    <DateRangeInput
      className="recon-range-filter"
      from={min}
      to={max}
      onChange={onChange}
      size="compact"
    />
  );
}

// ── 主组件 ──

export default function ReconListPage() {
  // Remount to discard the old viewer's favorites, selections and admin state.
  return <ViewerList key={useReconViewerRevision()} />;
}

function ViewerList() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const isAdmin = useIsAdmin();
  const [pinnedRecons, setPinnedRecons] = useState<ReconSolve[] | null>(null);
  const [featuredRecons, setFeaturedRecons] = useState<ReconSolve[] | null>(null);
  const [curationError, setCurationError] = useState<string | null>(null);
  const [savingCuration, setSavingCuration] = useState<Set<string>>(new Set());
  const pendingCuration = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    const failed = () => { if (active) setCurationError(tr({ zh: '精选或置顶状态加载失败，请刷新重试。', en: 'Could not load featured or pinned solves. Please refresh to retry.' })); };
    getFeaturedRecons().then(rows => { if (active) setFeaturedRecons(rows); }).catch(failed);
    if (isAdmin) getPinnedRecons().then(rows => { if (active) setPinnedRecons(rows); }).catch(failed);
    return () => { active = false; };
  }, [isAdmin]);
  const pinnedIds = useMemo(() => new Set(pinnedRecons?.map(s => s.id)), [pinnedRecons]);
  const featuredIds = useMemo(() => new Set(featuredRecons?.map(s => s.id)), [featuredRecons]);
  const toggleCuration = async (solve: ReconSolve, kind: 'pin' | 'featured', selected: boolean) => {
    const key = kind === 'pin' ? 'pin' : kind + ':' + solve.id;
    if (!isAdmin || pendingCuration.current.has(key)) return;
    pendingCuration.current.add(key);
    setSavingCuration(new Set(pendingCuration.current));
    setCurationError(null);
    try {
      await (kind === 'pin' ? setReconHomePin(solve.id, selected) : setReconFeatured(solve.id, selected));
      const update = kind === 'pin' ? setPinnedRecons : setFeaturedRecons;
      update(prev => {
        const others = (prev ?? []).filter(s => s.id !== solve.id);
        if (!selected) return others;
        return kind === 'pin' ? [solve] : [solve, ...others];
      });
    } catch {
      setCurationError(tr({ zh: '设置未保存，请重试。', en: 'Could not save this change. Please try again.' }));
    } finally {
      pendingCuration.current.delete(key);
      setSavingCuration(new Set(pendingCuration.current));
    }
  };
  const user = useAuthUser();
  const myKey = ownerKey(user?.uid, user?.wcaId);
  const owner = String(user?.uid ?? '');
  const ownerRef = useRef(owner);
  ownerRef.current = owner;
  const [favoritesOnly] = useQueryState('favorites', parseAsBoolean.withDefault(false));
  const [favoriteState, setFavoriteState] = useState<{ owner: string; rows: ReconSolve[] } | null>(null);
  const [favoriteRevision, setFavoriteRevision] = useState(0);
  const favorites = favoriteState?.owner === owner ? favoriteState.rows : null;
  const favoriteIds = useMemo(() => new Set(favorites?.map(solve => solve.id)), [favorites]);
  useEffect(() => {
    let active = true;
    setFavoriteState(null);
    if (owner) void getReconFavorites().then(rows => {
      if (active) setFavoriteState({ owner, rows });
    }).catch(() => {
      if (active) setCurationError(tr({ zh: '收藏夹加载失败，请重试。', en: 'Could not load favorites. Please retry.' }));
    });
    return () => { active = false; };
  }, [owner, favoriteRevision]);
  const toggleFavorite = async (solve: ReconSolve) => {
    if (!user) { authActions.login(); return; }
    const key = `favorite:${owner}:${solve.id}`;
    if (!favorites || pendingCuration.current.has(key)) return;
    const selected = !favoriteIds.has(solve.id);
    pendingCuration.current.add(key);
    setSavingCuration(new Set(pendingCuration.current));
    setCurationError(null);
    try {
      await setReconFavorite(solve.id, selected);
      if (ownerRef.current === owner) setFavoriteState(previous => previous?.owner === owner ? {
        owner, rows: selected ? [solve, ...previous.rows.filter(row => row.id !== solve.id)] : previous.rows.filter(row => row.id !== solve.id),
      } : previous);
    } catch {
      if (ownerRef.current === owner) setCurationError(tr({ zh: '收藏未保存，请重试。', en: 'Could not save your favorite. Please retry.' }));
    } finally {
      pendingCuration.current.delete(key);
      setSavingCuration(new Set(pendingCuration.current));
    }
  };
  const curationActions = (solve: ReconSolve) => {
    const personal = { favorite: { active: favoriteIds.has(solve.id), disabled: Boolean(user) && favorites === null || savingCuration.has(`favorite:${owner}:${solve.id}`), onToggle: () => void toggleFavorite(solve) } };
    if (!isAdmin || (solve.visibility && solve.visibility !== 'public') || solve.recordType === 'timing') return personal;
    return {
      ...personal,
      pin: { active: pinnedIds.has(solve.id), disabled: pinnedRecons === null || savingCuration.has('pin'), onToggle: () => void toggleCuration(solve, 'pin', !pinnedIds.has(solve.id)) },
      featured: { active: featuredIds.has(solve.id), disabled: featuredRecons === null || savingCuration.has('featured:' + solve.id), onToggle: () => void toggleCuration(solve, 'featured', !featuredIds.has(solve.id)) },
    };
  };

  // ── 列表 / 卡片布局切换（替换 URL，不堆积返回记录）──
  // 显式写视图：grid / list 都挂 ?view=（clearOnDefault:false 关掉默认省略），
  // 这样卡片视图也显示 ?view=grid。
  const [viewMode, setViewMode] = useQueryState(
    'view',
    parseAsStringEnum<ViewMode>(VIEW_MODES).withDefault('grid').withOptions({ history: 'replace', clearOnDefault: false }),
  );
  const [rankings, setRankings] = useQueryState('rankings', parseAsBoolean.withDefault(false));
  const [unsolvedOnly, setUnsolvedOnly] = useQueryState(
    'unsolved',
    parseAsBoolean.withDefault(false),
  );
  const [recordKind, setRecordKind] = useQueryState(
    'content',
    parseAsStringEnum(['reconstruction', 'timing', 'all']).withDefault('reconstruction'),
  );
  const recordKindItems = [
    { value: 'reconstruction', label: tr({ zh: '复盘', en: 'Reconstructions' }) },
    { value: 'timing', label: tr({ zh: '仅起拍表', en: 'Timing only' }) },
  ] as const;
  const {
    allSolves, loading, error, filters,
    sortKey, sortDir,
    displayCount,
    loadAll, setFilter, setSort, resetSort,
    getFilteredSolves, getAvailableEvents, getAvailableMethods, getAvailableSolvers,
    getAvailableReconers,
    getAvailableComps, getAvailableRecords, getAvailableSingleRecords, getAvailableAverageRecords,
    getAvailableRounds, getAvailableAoTypes,
  } = useReconStore();

  // NOTE: 页面加载时获取数据
  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setFilter('unsolvedOnly', unsolvedOnly);
  }, [setFilter, unsolvedOnly]);

  // 裸 /recon 强制写显式 ?view=grid（默认视图也进 URL）。用 replace 不污染后退历史。
  useEffect(() => {
    if (typeof window !== 'undefined' && !new URLSearchParams(window.location.search).has('view')) {
      void setViewMode('grid', { history: 'replace' });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cards already carry the solver's country. Only the list has a reconstructor column.
  const flagVer = useFlagData(viewMode === 'list' ? 'all' : 'names');

  const waitingForContent = loading || (favoritesOnly && !!user && favorites === null && !curationError);

  const candidates = useMemo(() => getFilteredSolves(favoritesOnly ? (favorites ?? []) : undefined).filter(s =>
    recordKind === 'all' || (recordKind === 'timing' ? s.recordType === 'timing' : s.recordType !== 'timing')
  ), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
    filters, sortKey, sortDir, recordKind, favoritesOnly, favorites,
  ]);
  const checks = useVideoChecks(candidates, recordKind !== 'timing');
  const filtered = checks.visible;

  // NOTE: 同一轮里 avg / aoxr 在每把都重复——按 (person, comp, event, round) 分组，
  //       只有 solveNum 最小的那把保留正常显示，其他变淡。
  const roundFirstIds = useMemo(() => {
    const minByRound = new Map<string, { id: number; n: number }>();
    for (const s of filtered) {
      const key = `${s.person ?? ''}|${s.comp ?? ''}|${s.event ?? ''}|${s.round ?? ''}`;
      const n = s.solveNum ?? Number.POSITIVE_INFINITY;
      const cur = minByRound.get(key);
      if (!cur || n < cur.n) minByRound.set(key, { id: s.id, n });
    }
    return new Set(Array.from(minByRound.values()).map(v => v.id));
  }, [filtered]);

  // NOTE: 依赖 allSolves 而非 store action 函数（action 引用稳定，永远不会触发重算）
  const events = useMemo(() => getAvailableEvents(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const methods = useMemo(() => getAvailableMethods(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const solvers = useMemo(() => getAvailableSolvers(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const reconers = useMemo(() => getAvailableReconers(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const comps = useMemo(() => getAvailableComps(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const records = useMemo(() => getAvailableRecords(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const singleRecords = useMemo(() => getAvailableSingleRecords(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const averageRecords = useMemo(() => getAvailableAverageRecords(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const rounds = useMemo(() => getAvailableRounds(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);
  const aoTypes = useMemo(() => getAvailableAoTypes(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useReconStore.getState().allSolves,
  ]);

  // ── ListSelect items: caller 端预格式化 (label / hint / searchTerms) ──
  const blankLabel = tr({ zh: '(空)', en: '(Blank)' });
  const solverItems = useMemo<ListSelectItem[]>(() => solvers.map(s => ({
    value: s.name,
    label: s.name === '__NO_PERSON__' ? blankLabel : displayCuberName(s.name, isZh),
    hint: `(${s.count})`,
    country: s.country,
    // NOTE: 中文模式下也能用英文名 / WCA ID 命中
    searchTerms: s.name === '__NO_PERSON__' ? '空' : `${s.name} ${s.wcaId}`.trim(),
  })), [solvers, isZh, blankLabel]);

  const reconerItems = useMemo<ListSelectItem[]>(() => reconers.map(r => ({
    value: r.name,
    label: r.name === '__NO_RECONER__' ? blankLabel : displayCuberName(r.name, isZh),
    hint: `(${r.count})`,
    searchTerms: r.name === '__NO_RECONER__' ? '空' : `${r.name} ${r.wcaId}`.trim(),
  })), [reconers, isZh, blankLabel]);

  const compItems = useMemo<ListSelectItem[]>(() => comps.map(c => ({
    value: c.name,
    label: c.name === '__NO_COMP__' ? blankLabel : localizeCompName('', c.name, isZh),
    hint: `(${c.count})`,
    country: c.country,
    searchTerms: c.name === '__NO_COMP__' ? '空' : reconLocation({ comp: c.name }, isZh),
  })), [comps, isZh, flagVer, blankLabel]);

  const methodItems = useMemo<ListSelectItem[]>(() => methods.map(m => ({
    value: m.name,
    label: m.name === '__NO_METHOD__' ? blankLabel : reconMethod(m.name, isZh),
    searchTerms: m.name === '__NO_METHOD__' ? '空' : reconMethod(m.name, !isZh),
    hint: `(${m.count})`,
  })), [methods, isZh, blankLabel]);

  const roundItems = useMemo<ListSelectItem[]>(() => rounds.map(r => ({
    value: r.name,
    label: localizeRound(r.name, t),
    hint: `(${r.count})`,
  })), [rounds, t]);

  const aoTypeItems = useMemo<ListSelectItem[]>(() => aoTypes.map(a => ({
    value: a.name,
    label: a.name,
    hint: `(${a.count})`,
  })), [aoTypes]);

  // ── 卡片视图排序下拉（无表头时的排序入口）──
  const sortItems = useMemo<ListSelectItem[]>(() => GRID_SORTS.map(s => ({
    value: `${s.key}:${s.dir}`,
    label: tr({ zh: s.zh, en: s.en }),
  })), []);
  const sortValue = `${sortKey}:${sortDir}`;
  const handleSortChange = useCallback((v: string) => {
    const [key, dir] = v.split(':') as [SortKey, SortDir];
    setSort(key, dir);
  }, [setSort]);

  const displayed = filtered.slice(0, displayCount);
  const hasMore = filtered.length > displayCount;

  // ── 行点击（支持 Ctrl/Meta + 中键） ──

  // Keyword-rich slugged path (`/recon/<id>-<slug>`); falls back to bare id when
  // no slug is derivable. AppLink adds the lang prefix for <Link>; the imperative
  // router.push / window.open paths below keep the existing (unprefixed) behavior.
  const getDetailUrl = useCallback((solve: ReconSolve) => `/recon/${reconPathSeg(solve)}`, []);

  const handleRowClick = useCallback((e: React.MouseEvent, solve: ReconSolve) => {
    if ((e.target as HTMLElement).closest('a')) return;
    const url = getDetailUrl(solve);
    if (e.ctrlKey || e.metaKey) {
      window.open(currentEntryHref(url), '_blank');
    } else {
      router.push(url);
    }
  }, [router, getDetailUrl]);

  // NOTE: 中键点击 → 新标签打开
  const handleRowMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 && !(e.target as HTMLElement).closest('a')) {
      e.preventDefault();
    }
  }, []);

  const handleRowMouseUp = useCallback((e: React.MouseEvent, solve: ReconSolve) => {
    if (e.button === 1) {
      if ((e.target as HTMLElement).closest('a')) return;
      e.preventDefault();
      window.open(currentEntryHref(getDetailUrl(solve)), '_blank');
    }
  }, [getDetailUrl]);

  // ── 表头排序 ──

  const handleSort = useCallback((col: Column) => {
    if (col.sortable && col.key) {
      setSort(col.key as SortKey);
    }
  }, [setSort]);

  // ── 受控 popup ── 哪一列的统一菜单是打开的(同时只能开一个)
  const [openColKey, setOpenColKey] = useState<string | null>(null);

  // ── 表头列过滤器（漏斗 popover）──
  const renderColFilter = (col: Column) => {
    switch (col.key) {
      case 'comp': {
        const active = !!filters.comp;
        return (
          <ColFilter active={active} onClear={() => setFilter('comp', '')} align="left">
            <ListSelect
              items={compItems}
              value={filters.comp}
              onChange={(v) => setFilter('comp', v)}
              allLabel={t('recon.allComps')}
              searchable
            />
          </ColFilter>
        );
      }
      case 'person': {
        const active = !!filters.solver;
        return (
          <ColFilter active={active} onClear={() => setFilter('solver', '')} align="left">
            <ListSelect
              items={solverItems}
              value={filters.solver}
              onChange={(v) => setFilter('solver', v)}
              allLabel={t('recon.allSolvers')}
              searchable
            />
          </ColFilter>
        );
      }
      case 'reconer': {
        const active = !!filters.reconer;
        return (
          <ColFilter active={active} onClear={() => setFilter('reconer', '')} align="left">
            <ListSelect
              items={reconerItems}
              value={filters.reconer}
              onChange={(v) => setFilter('reconer', v)}
              allLabel={t('recon.allReconers')}
              searchable
            />
          </ColFilter>
        );
      }
      case 'event': {
        const active = !!filters.event;
        return (
          <ColFilter active={active} onClear={() => setFilter('event', '')}>
            <EventSelect
              events={events}
              value={filters.event}
              onChange={(v) => setFilter('event', v)}
              allLabel={t('recon.allEvents')}
            />
          </ColFilter>
        );
      }
      case 'method': {
        const active = !!filters.method;
        return (
          <ColFilter active={active} onClear={() => setFilter('method', '')}>
            <ListSelect
              items={methodItems}
              value={filters.method}
              onChange={(v) => setFilter('method', v)}
              allLabel={t('recon.allMethods')}
            />
          </ColFilter>
        );
      }
      case 'rawTime': {
        // NOTE: 单次列：range + record 两组合并入一个 popover；record 只匹配 regionalSingleRecord
        const active = filters.rawTimeMin != null || filters.rawTimeMax != null || !!filters.singleRecord;
        const onClear = () => {
          setFilter('rawTimeMin', null);
          setFilter('rawTimeMax', null);
          setFilter('singleRecord', '');
        };
        return (
          <ColFilter active={active} onClear={onClear} align="left">
            <RangeFilter
              min={filters.rawTimeMin}
              max={filters.rawTimeMax}
              onChange={(mn, mx) => { setFilter('rawTimeMin', mn); setFilter('rawTimeMax', mx); }}
            />
            <RecordSelect
              records={singleRecords}
              value={filters.singleRecord}
              onChange={(v) => setFilter('singleRecord', v)}
              placeholder={t('recon.allRecords')}
            />
          </ColFilter>
        );
      }
      case 'result': {
        // NOTE: 成绩列与单次同源；只暴露 range
        const active = filters.rawTimeMin != null || filters.rawTimeMax != null;
        const onClear = () => { setFilter('rawTimeMin', null); setFilter('rawTimeMax', null); };
        return (
          <ColFilter active={active} onClear={onClear}>
            <RangeFilter
              min={filters.rawTimeMin}
              max={filters.rawTimeMax}
              onChange={(mn, mx) => { setFilter('rawTimeMin', mn); setFilter('rawTimeMax', mx); }}
            />
          </ColFilter>
        );
      }
      case 'date': {
        const active = !!filters.dateMin || !!filters.dateMax;
        const onClear = () => { setFilter('dateMin', ''); setFilter('dateMax', ''); };
        return (
          <ColFilter active={active} onClear={onClear} align="left">
            <DateRangeFilter
              min={filters.dateMin}
              max={filters.dateMax}
              onChange={(mn, mx) => { setFilter('dateMin', mn); setFilter('dateMax', mx); }}
            />
          </ColFilter>
        );
      }
      case 'round': {
        const active = !!filters.round;
        return (
          <ColFilter active={active} onClear={() => setFilter('round', '')}>
            <ListSelect
              items={roundItems}
              value={filters.round}
              onChange={(v) => setFilter('round', v)}
              allLabel={t('recon.allRounds') ?? '全部'}
            />
          </ColFilter>
        );
      }
      case 'average': {
        // NOTE: 平均列 range + record 两组合并入一个 popover；record 只匹配 regionalAverageRecord
        const active = filters.averageMin != null || filters.averageMax != null || !!filters.averageRecord;
        const onClear = () => {
          setFilter('averageMin', null);
          setFilter('averageMax', null);
          setFilter('averageRecord', '');
        };
        return (
          <ColFilter active={active} onClear={onClear}>
            <RangeFilter
              min={filters.averageMin}
              max={filters.averageMax}
              onChange={(mn, mx) => { setFilter('averageMin', mn); setFilter('averageMax', mx); }}
            />
            <RecordSelect
              records={averageRecords}
              value={filters.averageRecord}
              onChange={(v) => setFilter('averageRecord', v)}
              placeholder={t('recon.allRecords')}
            />
          </ColFilter>
        );
      }
      case 'aoType': {
        const active = !!filters.aoType;
        return (
          <ColFilter active={active} onClear={() => setFilter('aoType', '')}>
            <ListSelect
              items={aoTypeItems}
              value={filters.aoType}
              onChange={(v) => setFilter('aoType', v)}
              allLabel={t('recon.allAoTypes') ?? '全部'}
            />
          </ColFilter>
        );
      }
      case 'stm': {
        const active = filters.stmMin != null || filters.stmMax != null;
        const onClear = () => { setFilter('stmMin', null); setFilter('stmMax', null); };
        return (
          <ColFilter active={active} onClear={onClear}>
            <RangeFilter
              min={filters.stmMin}
              max={filters.stmMax}
              onChange={(mn, mx) => { setFilter('stmMin', mn); setFilter('stmMax', mx); }}
            />
          </ColFilter>
        );
      }
      case 'tps': {
        const active = filters.tpsMin != null || filters.tpsMax != null;
        const onClear = () => { setFilter('tpsMin', null); setFilter('tpsMax', null); };
        return (
          <ColFilter active={active} onClear={onClear}>
            <RangeFilter
              min={filters.tpsMin}
              max={filters.tpsMax}
              onChange={(mn, mx) => { setFilter('tpsMin', mn); setFilter('tpsMax', mx); }}
            />
          </ColFilter>
        );
      }
      case 'id': {
        const active = filters.idMin != null || filters.idMax != null;
        const onClear = () => { setFilter('idMin', null); setFilter('idMax', null); };
        return (
          <ColFilter active={active} onClear={onClear}>
            <RangeFilter
              min={filters.idMin}
              max={filters.idMax}
              onChange={(mn, mx) => { setFilter('idMin', mn); setFilter('idMax', mx); }}
            />
          </ColFilter>
        );
      }
      default:
        return null;
    }
  };

  const selectedOfficialValues = filters.official ? [filters.official] : ['1', '0'];
  const officialItems = [
    { value: '1', label: 'WCA' },
    { value: '0', label: 'non-WCA' },
  ];

  const selectedRecordKinds = recordKind === 'all'
    ? recordKindItems.map(item => item.value)
    : [recordKind];
  const isDefaultFilter = !filters.official && recordKind === 'reconstruction' && !unsolvedOnly;
  const filterLabel = isDefaultFilter
    ? tr({ zh: '筛选', en: 'Filter' })
    : [
      filters.official ? officialItems.find(item => item.value === filters.official)?.label : '',
      recordKind === 'all'
        ? tr({ zh: '全部内容', en: 'All types' })
        : recordKind !== 'reconstruction'
          ? recordKindItems.find(item => item.value === recordKind)?.label
          : '',
      unsolvedOnly ? tr({ zh: '未还原', en: 'Unsolved' }) : '',
    ].filter(Boolean).join(' ');
  const filterGroups = [
    {
      label: tr({ zh: '比赛类型', en: 'Competition type' }),
      items: officialItems.map(item => ({
        ...item,
        selected: selectedOfficialValues.includes(item.value),
        toggle: () => {
          if (!selectedOfficialValues.includes(item.value)) setFilter('official', '');
          else if (selectedOfficialValues.length > 1) {
            setFilter('official', selectedOfficialValues.find(value => value !== item.value)!);
          }
        },
      })),
    },
    {
      label: tr({ zh: '记录内容', en: 'Record content' }),
      items: [...recordKindItems.map(item => ({
        ...item,
        selected: selectedRecordKinds.includes(item.value),
        toggle: () => {
          if (!selectedRecordKinds.includes(item.value)) void setRecordKind('all');
          else if (selectedRecordKinds.length > 1) {
            void setRecordKind(selectedRecordKinds.find(value => value !== item.value)!);
          }
        },
      })), {
        value: 'unsolved',
        label: tr({ zh: '仅看未还原', en: 'Unsolved only' }),
        selected: unsolvedOnly,
        toggle: () => {
          const value = !unsolvedOnly;
          setFilter('unsolvedOnly', value);
          void setUnsolvedOnly(value);
        },
      }],
    },
  ];

  // ── 列标签（需要响应语言切换） ──

  const getColumnLabel = useCallback((col: Column) => {
    if (col.labelKey) return t(col.labelKey);
    const i18nKey = COL_I18N_KEY[col.key];
    return i18nKey ? t(i18nKey) : col.key;
  }, [t]);

  // ── 渲染单元格内容 ──

  const renderCell = useCallback((col: Column, solve: ReconSolve) => {
    switch (col.key) {
      case 'rawTime':
        // NOTE: Single 列——优先 value 字段（含 DNF/(5.09) 括号格式），缺失时回退 rawTime 格式化
        return (
          <span className="recon-result-status">
            <span className="record-num-cell">
              {formatReconSingle(solve.event, solve.value, solve.rawTime)}
              {solve.regionalSingleRecord && (
                <RecordBadge record={solve.regionalSingleRecord} variant="inline" iso2={solve.personCountry} />
              )}
            </span>
            <ReconCompletionBadge recordType={solve.recordType} status={solve.completionStatus} iconOnly />
          </span>
        );
      case 'person': {
        // NOTE: 主选手(成绩归属)+ 共同完成者,与详情页一致用 & 串联
        const cubers = [
          { name: solve.person || '', id: solve.personId, country: solve.personCountry },
          ...(solve.coPersons ?? []),
        ].filter(c => c.name);
        if (cubers.length === 0) return '';
        return (
          <>
            {cubers.map((c, i) => (
              <span key={i}>
                {i > 0 ? <span className="recon-cuber-sep"> &amp; </span> : null}
                <WcaPersonIdentity wcaId={c.id} flag={c.country ? <Flag iso2={c.country} className="recon-inline-flag" /> : null}>
                {c.id ? (
                  <><Link href={`/recon/person/${c.id}`} onClick={(e) => e.stopPropagation()}>
                    {displayCuberName(c.name, isZh)}
                  </Link></>
                ) : displayCuberName(c.name, isZh)}
                </WcaPersonIdentity>
              </span>
            ))}
          </>
        );
      }
      case 'reconer': {
        // NOTE: 复盘者 country 通过 reconerId 反查 person_countries.json
        if (!solve.reconer) return '';
        const name = displayCuberName(solve.reconer, isZh);
        const iso2 = solve.reconerId ? personFlagIso2(solve.reconerId) : '';
        const flag = iso2 ? <Flag iso2={iso2} className="recon-inline-flag" /> : null;
        if (solve.reconerId) {
          return (
            <>
              {flag}
              <Link
                href={`/recon/person/${solve.reconerId}`}
                onClick={(e) => e.stopPropagation()}
              >
                {name}
              </Link>
            </>
          );
        }
        return <>{flag}{name}</>;
      }
      case 'date':
        return solve.date ? solve.date.slice(0, 10) : '';
      case 'comp': {
        const displayName = <CompCell compId={solve.compWcaId ?? ''} compName={solve.comp} country={solve.country} isZh={isZh} date={solve.date ?? null} />;
        if (solve.compWcaId) {
          return (
            <>
              <Link
                {...compLinkProps(solve.compWcaId)}
                onClick={(e) => e.stopPropagation()}
              >
                {displayName}
              </Link>
            </>
          );
        }
        return displayName;
      }
      case 'round':
        return formatRound(solve.round, solve.solveNum);
      case 'average': {
        const dim = !roundFirstIds.has(solve.id) ? ' recon-cell-dim' : '';
        return (
          <span className={`record-num-cell${dim}`}>
            {formatAvg(solve.average)}
            {solve.regionalAverageRecord && (
              <RecordBadge record={solve.regionalAverageRecord} variant="inline" iso2={solve.personCountry} />
            )}
          </span>
        );
      }
      case 'aoType': {
        const dim = !roundFirstIds.has(solve.id) ? ' recon-cell-dim' : '';
        return (
          <span className={`record-num-cell${dim}`}>
            {formatAoXR(solve.aoType)}
            {solve.regionalAoxrRecord && (
              <RecordBadge record={solve.regionalAoxrRecord} variant="inline" iso2={solve.personCountry} />
            )}
          </span>
        );
      }
      case 'result':
        return formatResult(solve.rawTime);
      case 'stm':
        return solve.stm || '';
      case 'tps':
        return solve.tps && typeof solve.tps === 'number' ? solve.tps.toFixed(2) : '';
      case 'event':
        if (!solve.event) return '';
        return isWcaEvent(solve.event)
          ? <EventIcon event={solve.event} title={eventDisplayName(solve.event, isZh)} />
          : solve.event;
      case 'method':
        return reconMethod(solve.method, isZh);
      case 'id':
        return (
          <Link href={getDetailUrl(solve)} onClick={(e) => e.stopPropagation()}>
            {solve.id}
          </Link>
        );
      default:
        return '';
    }
  }, [getDetailUrl, isZh, roundFirstIds]);

  return (
    <div className="recon-page">
      <div className="recon-page-header">
        <div>
          <PageHeading>
            <span>{tr({ zh: '复盘', en: 'Reconstructions' })}</span>
            <Link
              href="/recon-about"
              className="recon-title-help touch-target"
              title={tr({ zh: '这页是干啥的?', en: 'What is this page?'
            })}
              aria-label={tr({ zh: '查看说明', en: 'About this page'
            })}
            >
              <HelpCircle size={18} strokeWidth={1.75} />
            </Link>
            <Link href="/frame-count?mode=detector">{tr({ zh: '视频复盘', en: 'Video reconstruction' })}</Link>
          </PageHeading>
        </div>
        <CompactSelect
          triggerClassName="recon-filter-trigger"
          showArrow
          popupClassName="recon-filter-popup"
          label={filterLabel}
          items={[]}
          onChange={() => {}}
          ariaLabel={tr({ zh: '筛选', en: 'Filters' })}
          valueText={filterLabel}
          panelContent={<div className="recon-filter-groups">
            {filterGroups.map(group => (
              <div key={group.label} role="group" aria-label={group.label}>
                <div className="recon-filter-heading">{group.label}</div>
                <div className="compact-select-options">
                  {group.items.map(item => (
                    <button
                      key={item.value}
                      type="button"
                      className={'compact-select-option' + (item.selected ? ' active' : '')}
                      aria-pressed={item.selected}
                      onClick={item.toggle}
                    >
                      <span className="recon-filter-option">
                        {item.label}
                        {item.selected && <Check size={16} aria-hidden="true" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>}
        />
        <LiquidGlassChips
          ariaLabel={tr({ zh: '复盘视图', en: 'Reconstruction view' })}
          items={[
            { value: 'list', label: <List size={16} />, title: tr({ zh: '列表视图', en: 'List view' }), iconOnly: true },
            { value: 'grid', label: <LayoutGrid size={16} />, title: tr({ zh: '卡片视图', en: 'Gallery view' }), iconOnly: true },
          ] as const}
          value={viewMode}
          onChange={setViewMode}
        />
        <div className="recon-actions">
          <span className="recon-stats-count">
            {t('recon.count', { count: filtered.length })}
          </span>
          <MoreToggle className="recon-ranking-toggle" expanded={rankings} onClick={() => setRankings(!rankings)}>
            <BarChart3 size={16} aria-hidden="true" />{tr({ zh: '排行榜', en: 'Rankings' })}
          </MoreToggle>
          {isAdmin ? (
            <Link
              href="/recon/ground-truth"
              className="recon-add-btn"
              title={tr({ zh: '复盘测试样本', en: 'Reconstruction test corpus' })}
              aria-label={tr({ zh: '复盘测试样本', en: 'Reconstruction test corpus' })}
            >
              <TestTube2 size={17} />
            </Link>
          ) : null}
          <WcaAuth href={myKey ? `/recon/person/${myKey}` : '/account'} />
        </div>
        <Link href="/recon/submit" className="btn-primary recon-submit-link">
          <Plus size={16} aria-hidden="true" />
          {t('recon.addRecon')}
        </Link>
      </div>

      {!loading && !error && <MoreTogglePanel expanded={rankings}><ReconRankings solves={allSolves} isZh={isZh} /></MoreTogglePanel>}
      {curationError && <p role="alert">{curationError}</p>}
      {/* 列表的项目列在窄屏上需要横向滚动，两个视图共用搜索框旁的选择器。 */}
      <div className="recon-toolbar">
        <EventSelect
          className="recon-toolbar-event"
          events={events}
          value={filters.event}
          onChange={(v) => setFilter('event', v)}
          allLabel={t('recon.allEvents')}
        />
        {/* 卡片视图：表头没了，提供一条紧凑筛选 + 排序栏（与表头共用同一份 store filter） */}
        {!loading && !error && viewMode !== 'list' && (
          <div className="recon-grid-filters">
            <ListSelect
              items={solverItems}
              value={filters.solver}
              onChange={(v) => setFilter('solver', v)}
              allLabel={t('recon.allSolvers')}
              searchable
            />
            <ListSelect
              items={methodItems}
              value={filters.method}
              onChange={(v) => setFilter('method', v)}
              allLabel={t('recon.allMethods')}
            />
            <RecordSelect
              records={records}
              value={filters.record}
              onChange={(v) => setFilter('record', v)}
              placeholder={t('recon.allRecords')}
            />
            <ListSelect
              items={sortItems}
              value={sortValue}
              onChange={handleSortChange}
              allLabel={tr({ zh: '排序', en: 'Sort' })}
              clearable={false}
            />
          </div>
        )}

        <SearchInput
          value={filters.search}
          onChange={(v) => setFilter('search', v)}
          withSearchIcon
          ariaLabel={tr({ zh: '搜索', en: 'Search' })}
          className="recon-search"
          inputClassName="recon-search-input"
        />
      </div>

      {!loading && !error && checks.control}
      {!checks.filtering && !favoritesOnly && !filters.search.trim() && (isAdmin || !!featuredRecons?.length) && (
        <section className="recon-featured" aria-label={tr({ zh: '复盘', en: 'Reconstructions' })}>
          <div className="recon-grid">
            {featuredRecons?.map(solve => <CuratedReconCard key={solve.id} solve={solve} isZh={isZh}
              href={getDetailUrl(solve)} statusAction={checks.badge(solve, 'card')} {...curationActions(solve)} />)}
          </div>
          {featuredRecons?.length === 0 && isAdmin && <p>{tr({ zh: '点击复盘卡片上的星标，将精彩复盘加入精选。', en: 'Use the star on a solve card to add it to featured solves.' })}</p>}
        </section>
      )}

      {favoritesOnly && !user && <button type="button" className="btn-secondary" onClick={() => authActions.login()}>{tr({ zh: '登录后查看收藏夹', en: 'Sign in to view favorites' })}</button>}
      {user && favorites === null && curationError && <button type="button" className="btn-secondary" onClick={() => { setCurationError(null); setFavoriteRevision(value => value + 1); }}>{tr({ zh: '重试加载收藏夹', en: 'Retry loading favorites' })}</button>}
      {waitingForContent && <ContentSkeleton variant={viewMode === 'list' ? 'table' : 'cards'} media />}
      {error && <div className="recon-error"><TriangleAlert size={16} /> {error}</div>}

      {!waitingForContent && !checks.waiting && !error && (
        <>
          {viewMode === 'list' && (
          <div className="recon-table-wrap sticky-scroll-mobile">
            <table className="recon-table sticky-thead">
              <thead>
                <tr>
                  {checks.ready && <th className="recon-check-column">{tr({ zh: '视频识别', en: 'Video status' })}</th>}
                  {COLUMNS.map((col) => {
                    const filterEl = renderColFilter(col);
                    // 统一菜单: th 任意位置点击都打开此列的 popup;
                    // ColFilter 受控,内部状态由 openColKey 决定;sort 按钮也合到 popup 里
                    const ctrlFilterEl = filterEl ? cloneElement(filterEl, {
                      open: openColKey === col.key,
                      onOpenChange: (o: boolean) => setOpenColKey(o ? (col.key ?? null) : null),
                      sortable: col.sortable,
                      sortDir: col.sortable && col.key === sortKey ? sortDir : undefined,
                      onSort: col.sortable && col.key
                        ? (dir: 'asc' | 'desc') => setSort(col.key as SortKey, dir)
                        : undefined,
                      onSortReset: col.sortable ? resetSort : undefined,
                    }) : null;
                    const onThClick = () => {
                      // 有 filter → 整列点击开 popup;无 filter 但 sortable → 老的 click-cycle 排序
                      if (ctrlFilterEl) setOpenColKey(col.key ?? null);
                      else if (col.sortable) handleSort(col);
                    };
                    return (
                      <th
                        key={col.key || col.labelKey}
                        className={`${col.className || ''} ${col.key === 'person' ? 'wca-person-column' : ''} ${
                          col.sortable && col.key === sortKey
                            ? `sort-${sortDir}`
                            : ''
                        }`}
                        onClick={onThClick}
                      >
                        <span className="col-label">{getColumnLabel(col)}</span>
                        {ctrlFilterEl}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {displayed.map((solve) => (
                  <tr
                    key={solve.id}
                    className={solve.personId ? 'community-row' : ''}
                    onClick={(e) => handleRowClick(e, solve)}
                    onMouseDown={handleRowMouseDown}
                    onMouseUp={(e) => handleRowMouseUp(e, solve)}
                  >
                    {checks.ready && <td className="recon-check-column">{checks.badge(solve, 'row')}</td>}
                    {COLUMNS.map((col) => {
                      // NOTE: col-solver 和 col-comp 需要溢出 tooltip
                      const needsTip = col.className?.includes('col-solver') || col.className?.includes('col-comp');
                      const tipText = col.key === 'person'
                        ? [solve.person, ...(solve.coPersons?.map(c => c.name) ?? [])].filter(Boolean).join(' & ')
                        : col.key === 'comp' ? localizeCompName(solve.compWcaId ?? '', solve.comp || '', isZh, { date: solve.date }) : '';
                      return (
                        <Tooltip key={col.key || col.labelKey} content={tipText} disabled={!needsTip} onlyWhenOverflow>{(tip) => <td {...tip}
                          className={col.className || ''}
                        >
                          {renderCell(col, solve)}
                          {col.key === 'id' && <button type="button" className="recon-add-btn"
                            aria-label={tr({ zh: favoriteIds.has(solve.id) ? '取消收藏' : '收藏复盘', en: favoriteIds.has(solve.id) ? 'Remove from favorites' : 'Save reconstruction' })}
                            aria-pressed={favoriteIds.has(solve.id)} disabled={curationActions(solve).favorite.disabled}
                            onMouseDown={event => event.stopPropagation()} onMouseUp={event => event.stopPropagation()}
                            onClick={event => { event.stopPropagation(); void toggleFavorite(solve); }}>
                            <Bookmark size={16} fill={favoriteIds.has(solve.id) ? 'currentColor' : 'none'} />
                          </button>}
                        </td>}</Tooltip>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}

          {viewMode === 'grid' && (
            <div className="recon-grid">
              {displayed.map((solve) => (
                <CuratedReconCard
                  key={solve.id}
                  solve={solve}
                  isZh={isZh}
                  href={getDetailUrl(solve)}
                  statusAction={checks.badge(solve, 'card')}
                  {...curationActions(solve)}
                />
              ))}
            </div>
          )}

          {/* 空状态 */}
          {filtered.length === 0 && (
            <div className="recon-empty">
              <div>{t('recon.noResults')}</div>
            </div>
          )}

          {/* 无限滚动 sentinel + 分页信息 */}
          <div className="recon-pagination">
            {hasMore ? (
              <span className="recon-showing">
                {t('recon.showing', { shown: displayed.length, total: filtered.length })}
              </span>
            ) : (
              <span className="recon-showing">
                {t('recon.total', { count: filtered.length })}
              </span>
            )}
          </div>
          {hasMore && <LoadMoreSentinel onLoadMore={() => useReconStore.getState().loadMore()} />}
        </>
      )}
    </div>
  );
}
