/**
 * AlgsPanel — 公式库浏览面板。
 * puzzle 跟随主设置「类型/阶数」(2x2~5x5) → 选 set (OLL/PLL/F2L/...) → case → setup + auto-play。
 * 数据走 shared loadAlg → /api/alg/sets/:p/:s。
 */
'use client';

import { CaseThumb } from '@/components/CaseThumb';
import SimMenuSelect from './SimMenuSelect';
import { useEffect, useMemo, useState } from 'react';
import { ALG_CATALOG, type AlgPuzzle, type AlgFile } from '@cuberoot/shared/alg';
import { loadTrainingAlg as loadAlg, sourceAlgCase, sourceCaseEntry } from '@/lib/alg_case_alignment';
import './algs-panel.css';
import { simVariantRef } from './formulaLibrary';
import { displayAlg, shortOriName } from '@/lib/alg_display';
import { useT } from "@/hooks/useT";
import { tr } from '@/i18n/tr';
import { Search } from 'lucide-react';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  onSelect: (setup: string, alg: string, caseName: string, html?: string, ref?: string) => void;
  /** Active puzzle from the main 类型/阶数 (SimPuzzle: an NxN order number, or a puzzle id
   *  string like 'skewb'). Resolved to an AlgPuzzle; puzzles without sets show a placeholder. */
  activePuzzle: number | string;
}

const ORDER_TO_PUZZLE: Record<number, AlgPuzzle> = {
  2: '2x2',
  3: '3x3',
  4: '4x4',
  5: '5x5',
};

/** SimPuzzle (NxN order, or puzzle id) → AlgPuzzle in ALG_CATALOG, else undefined (no sets).
 *  Non-NxN ids ('skewb'/'pyraminx'/'megaminx'/'sq1') match their AlgPuzzle key 1:1. */
function resolveAlgPuzzle(p: number | string): AlgPuzzle | undefined {
  if (typeof p === 'number') return ORDER_TO_PUZZLE[p];
  return p in ALG_CATALOG ? (p as AlgPuzzle) : undefined;
}

export default function AlgsPanel({ onSelect, activePuzzle }: Props) {
  const t = useT();

  // The alg set follows the main 类型/阶数; puzzles without sets → placeholder.
  const puzzle = resolveAlgPuzzle(activePuzzle);
  const sets = puzzle ? (ALG_CATALOG[puzzle] ?? []) : [];
  const [setSlug, setSetSlug] = useState<string>(sets[0]?.slug ?? '');
  const [data, setData] = useState<AlgFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (sets[0] && !sets.find((s) => s.slug === setSlug)) {
      setSetSlug(sets[0].slug);
    }
  }, [puzzle, sets, setSlug]);

  const sourceSet = puzzle === '3x3';
  useEffect(() => {
    if (!puzzle || !setSlug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);
    setActiveKey(null);
    loadAlg(puzzle, setSlug)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'load failed');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [puzzle, setSlug]);

  const rows = useMemo(() => {
    if (!data || data.puzzle !== puzzle || data.set !== setSlug) return [];
    const needle = query.trim().toLowerCase();
    return data.cases.flatMap((c, caseIndex) => {
      const entries = c.algs.flatMap((group, ori) => group.map((entry, index) => ({
        key: `${caseIndex}-${ori}-${index}`, c, entry, ori,
        number: sourceSet ? sourceAlgCase(c).algs[ori].indexOf(sourceCaseEntry(entry)) + 1 : index + 1,
      })));
      if (needle) {
        if (sourceSet && c.name.toLowerCase().includes(needle)) return entries;
        const matches = entries.filter(({ entry }) => entry.alg.toLowerCase().includes(needle));
        if (matches.length) return matches;
      }
      return c.name.toLowerCase().includes(needle) ? entries.slice(0, 1) : [];
    });
  }, [data, puzzle, setSlug, query, sourceSet]);

  if (!puzzle) {
    return (
      <div className="sim-algs">
        <div className="sim-algs-msg">{t('该魔方暂无公式集', 'No algs for this puzzle yet')}</div>
      </div>
    );
  }

  return (
    <div className="sim-algs">
      <div className="sim-algs-sets">
        <SimMenuSelect
          ariaLabel={t('公式集', 'Algorithm set')}
          value={setSlug}
          items={sets.map(set => ({ value: set.slug, label: tr(set) }))}
          onChange={setSetSlug}
        />
        <label className="sim-algs-search">
          <Search size={14} aria-hidden="true" />
          <input autoComplete="off" type="search" value={query} onChange={event => setQuery(event.target.value)}
            aria-label={t('搜索公式', 'Search algorithms')} placeholder={t('搜索公式', 'Search algorithms')} />
        </label>
      </div>
      <div className="sim-algs-list">
        {loading ? <div className="sim-algs-msg"><LoadingIndicator>{t('加载中…', 'Loading…')}</LoadingIndicator></div> : null}
        {error ? <div className="sim-algs-msg error">{error}</div> : null}
        {!loading && !error && rows.length === 0 ? (
          <div className="sim-algs-msg">{query.trim() ? t('没有匹配的公式', 'No matching algorithms') : t('暂无数据', 'No data')}</div>
        ) : null}
        {rows.map(({ key, c, entry, ori, number }) => (
          <button
            key={key}
            className={'sim-algs-item' + (key === activeKey ? ' active' : '')}
            onClick={() => {
              setActiveKey(key);
              onSelect(entry.setup ?? c.setup, entry.alg, c.name, entry.algHtml,
                sourceSet ? simVariantRef(setSlug, c, ori, entry) : undefined);
            }}
            disabled={!entry.alg}
          >
            <span className="sim-algs-thumb" aria-hidden="true">
              <CaseThumb local loading="lazy" puzzle={puzzle} set={setSlug} sticker={c.sticker}
                alg={entry.alg} setup={entry.setup ?? c.setup} size={48} />
            </span>
            <span className="sim-algs-copy">
              <span className="sim-algs-name">{c.name}{sourceSet && query.trim() && ' ' + [c.oriNames?.[ori] && shortOriName(c.oriNames[ori]), t(`变体 ${number}`, `Variant ${number}`)].filter(Boolean).join(' ')}</span>
              <span className="sim-algs-alg">{query.trim() ? entry.alg : displayAlg(entry.alg)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
