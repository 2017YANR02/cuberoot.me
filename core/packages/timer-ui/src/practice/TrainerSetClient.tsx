'use client';

// Ported from packages/client-vite/src/pages/trainer/TrainerSelectPage.tsx
import { useEffect, useMemo, useState } from 'react';
import Link from './PracticeHost';
import { parseAsStringEnum } from 'nuqs';
import { useTrainingRouter as useRouter, useTrainingParams as useParams, useTrainingQueryState as useQueryState, useTrainingHost } from './PracticeHost';
import { caseGroupView, toggleCaseKeys } from './alg-case-groups';
import { Eraser, MousePointer2 } from 'lucide-react';
import { virtualAlgSet } from './alg-virtual-sets';
import { virtualTrainingSessionId } from '@cuberoot/shared/timer/training-set-metadata';
import { getAlgSetMeta } from '@cuberoot/shared/alg';
import { loadTrainingAlg as loadAlg } from './practice-loader';
import { MIX_SLUG, MIX_MIN_SETS, parseMixSets, mixTitle, mixHref, loadMixCases, setLabel } from './alg-mix';
import { useTrainerStore, mixSessionId } from './trainer-store';
import {
  useTrainerMarks, markStatus, MARK_STATUS_LABEL,
  type TrainerMarkBrush,
} from './trainer-marks';
import { casesInGroup, caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { canonicalZbllSubgroupSlug } from '@cuberoot/shared/practice/alg_zbll_subgroups';
import { sortByCp } from './alg_cp_order';
import { displayZbllToken, primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { sortAlgItemsBySignedLabel } from './alg_group_order';
import { CaseTreePicker, TrainerLoadError, TrainerMarkBadge } from './trainer-components';
import MixSetPicker from './MixSetPicker';
import { CompactSelect } from '../CompactSelect';
import '../compact-select.css';
import { resolveAlgPuzzle } from '@cuberoot/shared/timer/training-events';
import './trainer.css';
import { tr } from './messages';
import { ClientLoadStatus } from './PracticeHost';

/** 显示过滤:按标记只看一类(大 set 里找 case 用)。 */
const MARK_FILTERS = ['all', 'none', 'learning', 'mastered'] as const;
type MarkFilter = (typeof MARK_FILTERS)[number];

export default function TrainerSetClient() {
  const trainingHost = useTrainingHost();
  const [modeParam] = useQueryState('mode');
  const [drawParam] = useQueryState('draw');
  const params = useParams<{ lang: string; puzzle: string; set: string }>();
  const puzzleParam = (Array.isArray(params?.puzzle) ? params.puzzle[0] : params?.puzzle) ?? '';
  const setSlug = (Array.isArray(params?.set) ? params.set[0] : params?.set) ?? '';
  const router = useRouter();
  // Pattern B:en 裸 URL、zh 带 /zh —— 非 Link 导航按路由参数手补前缀(同 AppLink 的判定源)
  const langPrefix = params?.lang === 'zh' ? '/zh' : '';

  // 从 subgroup 页训练按钮进来带 ?scope=<组slug>:只在该组内选 case(筛选/默认 replace)
  const [scopeParam] = useQueryState('scope');
  // 合练没有子组范围可言(?scope= 是某一套内部的分组),一律忽略
  const isMix = setSlug === MIX_SLUG;
  // 旧数字制子组 slug(u1 / pi 1 / as1 …)→ 新方向制(ur / pif / asf …),老 ?scope= 链接 / 书签不失效(migration 0081)
  const scopeSlug = isMix
    ? null
    : canonicalZbllSubgroupSlug(setSlug, scopeParam?.trim().toLowerCase() || null);
  // 按标记过滤显示(筛选 → 默认 replace)
  const [markFilter, setMarkFilter] = useQueryState(
    'mark',
    parseAsStringEnum<MarkFilter>([...MARK_FILTERS]).withDefault('all'),
  );

  const puzzle = resolveAlgPuzzle(puzzleParam);   // 接受 event code(333)或 legacy puzzle 名(3x3)

  // mix 是 SSG 哨兵页,静态 HTML 看不到 `?sets=`。客户端首帧必须继续渲染同一份
  // 加载壳,挂载后才能按 query 切到选题页,否则整棵子树会触发 hydration #418。
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // 合练:`/alg/<puzzle>/mix/select?sets=pll,zbll`
  const [setsParam] = useQueryState('sets');
  const mixSets = useMemo(
    () => (isMix ? parseMixSets(puzzle ?? null, setsParam) : []),
    [isMix, puzzle, setsParam],
  );
  const mixKey = mixSets.join(',');
  const virtual = useMemo(() => puzzle && virtualAlgSet(puzzle, setSlug), [puzzle, setSlug]);
  const sessionId = isMix ? mixSessionId(mixKey.split(',').filter(Boolean)) : virtualTrainingSessionId(puzzle ?? '', setSlug, scopeSlug, false);
  useEffect(() => useTrainerStore.getState().activateSessionScope(), [puzzle, sessionId]);
  const [sessionLoadError, setSessionLoadError] = useState(false);
  const [loadRetry, setLoadRetry] = useState(0);
  const mixReady = mounted && isMix && mixSets.length >= MIX_MIN_SETS;
  // 必须 memo:合练的 meta 是现造的字面量,身份每次 render 都变,而它进了装载 effect 的
  // 依赖 —— 不 memo 就是「effect → set state → 新 meta → effect」的死循环。
  const meta = useMemo(() => (
    puzzle
      ? (isMix
          ? (mixReady
              ? { zh: mixTitle(puzzle, mixSets), en: mixTitle(puzzle, mixSets) }
              : undefined)
          : (getAlgSetMeta(puzzle, setSlug) ?? virtual?.meta))
      : undefined
  ), [puzzle, isMix, mixReady, mixSets, setSlug]);

  const cases = useTrainerStore(s => s.cases);
  const selected = useTrainerStore(s => s.selected);
  const loadSession = useTrainerStore(s => s.loadSession);
  const loadMixSession = useTrainerStore(s => s.loadMixSession);
  const setSelected = useTrainerStore(s => s.setSelected);
  const storePuzzle = useTrainerStore(s => s.puzzle);
  const storeSet = useTrainerStore(s => s.set);

  const marks = useTrainerMarks(s => s.marks);
  const applyMarks = useTrainerMarks(s => s.applyMarks);
  const loadMarks = useTrainerMarks(s => s.loadMarks);
  const loadMarksMulti = useTrainerMarks(s => s.loadMarksMulti);
  /** 画笔:null = 普通选择;其余 = 点 cell / 组头 涂该标记(再涂同标记 = 清除)。会话内状态,不进 URL。 */
  const [brush, setBrush] = useState<TrainerMarkBrush | null>(null);

  useEffect(() => {
    if (!puzzle || !meta) return;
    if (isMix) {
      const sets = mixKey.split(',').filter(Boolean);
      loadMarksMulti(puzzle, sets);
      return;
    }
    loadMarks(puzzle, setSlug);
  }, [puzzle, setSlug, meta, isMix, mixKey, loadMarks, loadMarksMulti]);

  useEffect(() => {
    if (!puzzle || !meta) return;
    setSessionLoadError(false);
    if (storePuzzle === puzzle && storeSet === sessionId && cases.length > 0) return;
    let active = true;
    const failed = (error: unknown) => {
      if (active) { setSessionLoadError(true); console.error('[trainer] session load failed', error); }
    };
    if (isMix) {
      const sets = mixKey.split(',').filter(Boolean);
      loadMixCases(puzzle, sets)
        .then(all => { if (active) loadMixSession(puzzle, sets, all); })
        .catch(failed);
      return () => { active = false; };
    }
    if (virtual) {
      virtual.loadCases(scopeSlug).then(cs => {
        if (active) loadSession(puzzle, sessionId, cs, { defaultAll: true, caseResolver: virtual.resolveCase,
          noAufDefault: virtual.noAufDefault, roundEndPromptRequired: virtual.totalRounds != null });
      }).catch(failed);
      return () => { active = false; };
    }
    loadAlg(puzzle, setSlug)
      .then(d => { if (active) loadSession(puzzle, setSlug, d.cases, { defaultAll: !!trainingHost }); })
      .catch(failed);
    return () => { active = false; };
  }, [puzzle, setSlug, sessionId, meta, isMix, mixKey, storePuzzle, storeSet, cases.length, loadSession, loadMixSession, loadRetry, trainingHost, virtual, scopeSlug]);

  // scope 内的 case(与 run 页同一套 top/sub 两级 slug 匹配);无 scope 或 slug 落空 = 全部。
  // 顺序和公式库一致(ZBLL / COLL 把角块已成型和对角换提到组内最前),否则同一批 case
  // 在库里和选集页排得不一样。
  const scopedCases = useMemo(() => {
    const allByCp = sortByCp(setSlug, cases);
    const all = puzzle
      ? sortAlgItemsBySignedLabel(
          allByCp,
          c => primaryCaseName(puzzle, c.srcSet ?? setSlug, c),
        )
      : allByCp;
    if (!scopeSlug || all.length === 0) return all;
    const hit = casesInGroup(all, scopeSlug);
    return hit.length > 0 ? hit : all;
  }, [cases, puzzle, scopeSlug, setSlug]);

  // 过滤后的可见 case(过滤只影响显示,不动 selected)。
  const visibleCases = useMemo(() => {
    if (markFilter === 'all') return scopedCases;
    return scopedCases.filter((c) => {
      const k = caseKey(c);
      const st = markStatus(marks, k);
      return markFilter === 'none' ? !st : st === markFilter;
    });
  }, [scopedCases, marks, markFilter]);

  // 合练按成员集分别导航，避免不同公式集的同名分组互相影响。
  const [activeGroups, setActiveGroups] = useState<Record<string, string>>({});
  const sections = useMemo(() => (isMix ? mixSets : [setSlug]).flatMap(slug => {
    const own = isMix ? visibleCases.filter(c => c.srcSet === slug) : visibleCases;
    return own.length ? [{ slug, own, groups: caseGroupView(own, activeGroups[slug]) }] : [];
  }), [isMix, mixSets, setSlug, visibleCases, activeGroups]);

  if (!puzzle || !meta) {
    // 静态页挂载后才能读取合练成员。
    if (puzzle && isMix) {
      if (!mounted) return <ClientLoadStatus />;
      return (
        <div className="trainer-root">
          <MixSetPicker puzzle={puzzle} puzzleParam={puzzleParam} leaf="select" initial={mixSets} />
        </div>
      );
    }
    return (
      <div className="trainer-root">
        <div className="trainer-landing-empty">
          {tr({ zh: '未知公式集', en: 'Unknown set' })}: {puzzleParam}/{setSlug}
        </div>
      </div>
    );
  }

  if (sessionLoadError) return <TrainerLoadError onRetry={() => setLoadRetry(value => value + 1)} />;
  if (storePuzzle !== puzzle || storeSet !== sessionId || cases.length === 0) return <ClientLoadStatus />;

  const selectedSet = new Set(selected);
  const scopedSelectedCount = scopedCases.filter(c => selectedSet.has(caseKey(c))).length;
  const canStart = scopedSelectedCount > 0;
  const scopeQuery = scopeSlug ? `?scope=${encodeURIComponent(scopeSlug)}` : '';

  /** 画笔落地:整批已是目标态 → 清该维度(再涂一次 = 擦掉),否则涂上。 */
  const paintStatus = (keys: string[]) =>
    !brush || brush === 'clear' || keys.every(k => markStatus(marks, k) === brush) ? null : brush;
  const paintLabel = (keys: string[], label = tr({ zh: '本组', en: 'group' })) => {
    const status = paintStatus(keys);
    if (!status) return tr({ zh: `清除 ${label} 的标记`, en: `Clear marks for ${label}` });
    const text = MARK_STATUS_LABEL[status]();
    return tr({ zh: `标记 ${label} 为${text}`, en: `Mark ${label} as ${text}` });
  };
  const onPaint = (keys: string[]) => {
    if (brush && keys.length) applyMarks(keys, { s: paintStatus(keys) });
  };

  /** 按标记快选:scope 内选择集替换为该类 case(可预期,不与旧选择混叠);scope 外的选择保留。 */
  const quickSelect = (pred: (k: string) => boolean) => {
    setBrush(null);
    const inScope = new Set(scopedCases.map(caseKey));
    const kept = selected.filter(k => !inScope.has(k));
    setSelected([...kept, ...scopedCases.map(caseKey).filter(pred)]);
  };

  const originalRunBase = isMix
    ? mixHref(puzzleParam, mixSets, 'run')
    : `/alg/${puzzleParam}/${setSlug}/run${scopeQuery}`;
  const runUrl = new URL(originalRunBase, 'https://training.invalid');
  if (trainingHost) {
    if (modeParam) runUrl.searchParams.set('mode', modeParam);
    if (modeParam === 'memo' && drawParam) runUrl.searchParams.set('draw', drawParam);
  }
  const runBase = `${runUrl.pathname}${runUrl.search}`;
  const bulkItems: { value: string; label: string; keys: string[] }[] = [];
  const addBulk = (value: string, target: typeof cases, label: string) => {
    const keys = target.map(caseKey);
    const action = brush ? paintLabel(keys, label)
      : keys.every(key => selectedSet.has(key))
        ? tr({ zh: `取消全选 ${label}`, en: `Deselect ${label}` })
        : tr({ zh: `全选 ${label}`, en: `Select ${label}` });
    bulkItems.push({ value, keys, label: action });
  };
  for (const { slug, own, groups } of sections) {
    const { active } = groups;
    const prefix = isMix ? setLabel(puzzle, slug) : '';
    if (active.label && active.subs.size > 1 && groups.tops.length > 1) {
      const group = slug === 'zbll' ? displayZbllToken(active.label) : active.label;
      const name = prefix ? `${prefix} ${group}` : group;
      addBulk(`group-${slug}`, active.allCases, tr({ zh: `${name} 组`, en: `${name} group` }));
    }
    if (isMix && sections.length > 1) addBulk(`set-${slug}`, own, prefix);
  }
  if (visibleCases.length) {
    const n = visibleCases.length;
    addBulk('visible', visibleCases, tr({ zh: `${n} 题`, en: `${n} cases` }));
  }
  const brushItems = [
    {
      value: 'off',
      label: tr({ zh: '选情况', en: 'Pick cases' }),
      icon: <MousePointer2 size={16} strokeWidth={2.5} />,
    },
    {
      value: 'learning',
      label: tr({ zh: '标记不熟', en: 'Mark shaky' }),
      icon: <TrainerMarkBadge status="learning" inline />,
    },
    {
      value: 'mastered',
      label: tr({ zh: '标记已掌握', en: 'Mark mastered' }),
      icon: <TrainerMarkBadge status="mastered" inline />,
    },
    {
      value: 'clear',
      label: tr({ zh: '清除标记', en: 'Clear marks' }),
      icon: <Eraser size={16} strokeWidth={2.5} />,
    },
    ...bulkItems.map(({ value, label }) => ({
      value, label, icon: <MousePointer2 size={16} strokeWidth={2.5} />,
    })),
    {
      value: 'clear-selection',
      label: tr({ zh: '清空选择', en: 'Clear selection' }),
      icon: <Eraser size={16} strokeWidth={2.5} />,
    },
    {
      value: 'select-unmastered',
      label: tr({ zh: '选未掌握', en: 'Select not mastered' }),
      icon: <MousePointer2 size={16} strokeWidth={2.5} />,
      separatorBefore: true,
    },
    {
      value: 'select-learning',
      label: tr({ zh: '选不熟', en: 'Select shaky' }),
      icon: <MousePointer2 size={16} strokeWidth={2.5} />,
    },
  ];

  const filterLabel = tr({ zh: '筛选', en: 'Filter' });
  const actionLabel = tr({ zh: '操作', en: 'Actions' });
  const filters = [
    { value: 'all', label: tr({ zh: '全部情况', en: 'All cases' }) },
    { value: 'none', label: tr({ zh: '未学', en: 'Unlearned' }) },
    { value: 'learning', label: MARK_STATUS_LABEL.learning() },
    { value: 'mastered', label: MARK_STATUS_LABEL.mastered() },
  ];
  return (
    <div className="trainer-root trainer-select">
      <div className="trainer-topbar">
        {(!trainingHost || scopeSlug) && <span>
          {!trainingHost && `${puzzle} ${tr(meta)}`}
          {scopeSlug && `${trainingHost ? '' : ' '}${setSlug === 'zbll' ? displayZbllToken(scopeSlug) : scopeSlug.toUpperCase()}`}
        </span>}
        {/* 记忆模式按整套排期,不依赖勾选 —— 真 <a>,中键可新开标签页 */}
        {!trainingHost && <Link
          href={`${runBase}${runBase.includes('?') ? '&' : '?'}mode=memo`}
          className="trainer-memo-btn"
          prefetch={false}
          title={tr({ zh: '看图回忆公式,按记忆强度排期', en: 'Recall from the picture, scheduled by memory strength' })}
        >
          {tr({ zh: '记忆', en: 'Memory' })}
        </Link>}
        {trainingHost && <span className="trainer-selection-count" role="status">
          {tr({ zh: `已选 ${scopedSelectedCount}`, en: `${scopedSelectedCount} selected` })}
        </span>}
        <button
          className={`trainer-start-btn${!canStart ? ' is-disabled' : ''}`}
          onClick={() => router.push(`${langPrefix}${runBase}`) /* allow-button-nav: disabled 门控(canStart)的开始按钮,选 case 后才跳 /run */}
          disabled={!canStart}
        >
          {trainingHost
            ? tr({ zh: '开始', en: 'Start' })
            : `${tr({ zh: '训练', en: 'Train' })} (${scopedSelectedCount})`}
        </button>
      </div>

      <div className="trainer-marks-toolbar">
        <div className="trainer-marks-tool">
          <CompactSelect showArrow
            className={`trainer-filter-select${markFilter !== 'all' ? ' is-active' : ''}`}
            value={markFilter}
            onChange={next => setMarkFilter(next === 'all' ? null : next as MarkFilter)}
            items={filters}
            label={filterLabel}
            ariaLabel={filterLabel}
            valueText={filters.find(item => item.value === markFilter)?.label}
          />
        </div>
        <div className="trainer-marks-tool">
          <CompactSelect showArrow
            className={`trainer-brush-select${brush ? ' is-active' : ''}`}
            items={brushItems.map(item => ({ ...item, ariaLabel: item.label, nativeOption: { label: item.label },
              label: <span className="trainer-brush-option">{item.icon}{item.label}</span> }))}
            label={actionLabel}
            ariaLabel={actionLabel}
            valueText={brushItems.find(item => item.value === (brush ?? 'off'))?.label}
            value={brush ?? 'off'}
            onChange={next => {
              const bulk = bulkItems.find(item => item.value === next);
              if (bulk) {
                if (brush) onPaint(bulk.keys);
                else setSelected([...toggleCaseKeys(selectedSet, bulk.keys)]);
                return;
              }
              if (next === 'clear-selection') {
                quickSelect(() => false);
                return;
              }
              if (next === 'select-unmastered') {
                quickSelect(k => markStatus(marks, k) !== 'mastered');
                return;
              }
              if (next === 'select-learning') {
                quickSelect(k => markStatus(marks, k) === 'learning');
                return;
              }
              setBrush(next === 'off' ? null : next as TrainerMarkBrush);
            }}
          />
        </div>
      </div>
      {visibleCases.length === 0 && (
        <p className="trainer-selection-empty" role="status">
          {tr({ zh: '没有符合筛选的情况，可切换为全部情况。', en: 'No matching cases. Switch to all cases to see the full set.' })}
        </p>
      )}
      {sections.map(({ slug, own, groups }) => {
        const picker = (
          <CaseTreePicker key={slug} puzzle={puzzle} set={slug} groups={groups}
            onTopChange={label => setActiveGroups(prev => ({ ...prev, [slug]: label }))}
            selected={selectedSet} onChange={next => setSelected([...next])}
            marks={marks} brush={brush} onPaint={onPaint} paintLabel={paintLabel} />
        );
        return isMix ? (
          <section key={slug} className="trainer-mix-section">
            <h2 className="trainer-mix-section-title">
              {setLabel(puzzle, slug)}
              <span>{own.filter(c => selectedSet.has(caseKey(c))).length}/{own.length}</span>
            </h2>
            {picker}
          </section>
        ) : picker;
      })}
    </div>
  );
}
