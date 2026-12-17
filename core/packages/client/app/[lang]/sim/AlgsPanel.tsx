'use client';

import { CaseThumb } from '@/components/CaseThumb';
import SimMenuSelect from './SimMenuSelect';
import { useEffect, useMemo, useState } from 'react';
import { ALG_CATALOG, type AlgPuzzle } from '@cuberoot/shared/alg';
import { caseAlgIssue } from '@/lib/alg_case_alignment';
import { AlgNotation, caseAlgRows, CaseAlgOptions, useSimAlgSet, type PickSimAlg } from './SimAlgOptions';
import './algs-panel.css';
import { type SimVariant } from './formulaLibrary';
import { shortOriName } from '@/lib/alg_display';
import { useSimText as useT } from './useSimText';
import { Search } from 'lucide-react';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  onSelect: PickSimAlg;
  open?: boolean;
  insert?: boolean;
  selectedRef?: string;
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

export default function AlgsPanel({ onSelect, activePuzzle, open = true, insert = false, selectedRef }: Props) {
  const t = useT();

  // The alg set follows the main 类型/阶数; puzzles without sets → placeholder.
  const puzzle = resolveAlgPuzzle(activePuzzle);
  const sets = puzzle ? (ALG_CATALOG[puzzle] ?? []) : [];
  const [setSlug, setSetSlug] = useState<string>(sets[0]?.slug ?? '');
  const { data, error, retry } = useSimAlgSet(puzzle, setSlug, open && sets.some(s => s.slug === setSlug));
  const [expanded, setExpanded] = useState<string | number>();
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (sets[0] && !sets.find((s) => s.slug === setSlug)) {
      setSetSlug(sets[0].slug);
    }
  }, [puzzle, sets, setSlug]);

  const sourceSet = puzzle === '3x3';
  const rows = useMemo(() => {
    if (!data || !puzzle) return [];
    const needle = query.trim().toLowerCase();
    return data.cases.flatMap(c => {
      const entries = caseAlgRows(puzzle, setSlug, c, true);
      if (needle) {
        if (sourceSet && c.name.toLowerCase().includes(needle)) return entries;
        const matches = entries.filter(({ entry }) => entry.alg.toLowerCase().includes(needle));
        if (matches.length) return matches;
      }
      return c.name.toLowerCase().includes(needle) ? entries.slice(0, 1) : [];
    });
  }, [data, puzzle, setSlug, query, sourceSet]);

  function pick(row: SimVariant) {
    setActiveKey(row.ref);
    const { entry, c } = row;
    onSelect(entry.setup ?? c.setup, entry.alg, c.name, entry.algHtml, sourceSet ? row.ref : undefined);
  }
  const expandedCase = insert && data?.cases.find(c => (c.id ?? c.name) === expanded);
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
          items={sets.map(set => ({ value: set.slug, label: t(set.zh, set.en) }))}
          onChange={slug => { setExpanded(undefined); setSetSlug(slug); }}
        />
        <label className="sim-algs-search">
          <Search size={14} aria-hidden="true" />
          <input autoComplete="off" type="search" value={query} onChange={event => { setExpanded(undefined); setQuery(event.target.value); }}
            aria-label={t('搜索公式', 'Search algorithms')} placeholder={t('搜索公式', 'Search algorithms')} />
        </label>
      </div>
      {expandedCase && <><button type="button" onClick={() => setExpanded(undefined)}>{t('返回公式列表', 'Back to algorithms')}</button>
        <CaseAlgOptions frontRightOnly puzzle={puzzle} set={setSlug} c={expandedCase} onPick={pick} /></>}
      <div className="sim-algs-list" hidden={!!expandedCase}>
        {!data && !error ? <div className="sim-algs-msg"><LoadingIndicator>{t('加载中…', 'Loading…')}</LoadingIndicator></div> : null}
        {error ? <div className="sim-algs-msg error">{error} <button type="button" onClick={retry}>{t('重试', 'Retry')}</button></div> : null}
        {data && !error && rows.length === 0 ? (
          <div className="sim-algs-msg">{query.trim() ? t('没有匹配的公式', 'No matching algorithms') : t('暂无数据', 'No data')}</div>
        ) : null}
        {rows.map(row => {
          const { ref: key, c, entry, orientation: ori, number } = row;
          return (
          <button
            key={key}
            className={'sim-algs-item' + (key === (selectedRef ?? activeKey) ? ' active' : '')}
            onClick={() => {
              if (insert && !query.trim() && caseAlgRows(puzzle, setSlug, c, true).length > 1) setExpanded(c.id ?? c.name);
              else pick(row);
            }}
            disabled={!entry.alg || !!caseAlgIssue(entry) && !(insert && !query.trim())}
          >
            <span className="sim-algs-thumb" aria-hidden="true">
              <CaseThumb local loading="lazy" puzzle={puzzle} set={setSlug} sticker={c.sticker}
                alg={entry.alg} setup={entry.setup ?? c.setup} size={48} />
            </span>
            <span className="sim-algs-copy">
              <span className="sim-algs-name">{c.name}{sourceSet && query.trim() && ' ' + [c.oriNames?.[ori] && shortOriName(c.oriNames[ori]), t(`变体 ${number}`, `Variant ${number}`, `バリエーション ${number}`)].filter(Boolean).join(' ')}</span>
              <span className="sim-algs-alg"><AlgNotation puzzle={puzzle} set={setSlug} entry={entry} /></span>
            </span>
          </button>
        ); })}
      </div>
    </div>
  );
}
