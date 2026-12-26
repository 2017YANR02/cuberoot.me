'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { getAlgSetMeta } from '@cuberoot/shared/alg';
import { useT } from '@/hooks/useT';
import { CaseThumb } from '@/components/CaseThumb';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { commonCaseSetup } from '@/lib/alg_case_alignment';
import { algCaseHref } from '@/lib/alg_case_link';
import { CaseAlgOptions, useSimAlgSet, type PickSimAlg } from './SimAlgOptions';
import { shortOriName } from '@/lib/alg_display';
import SimMenuSelect from './SimMenuSelect';
import { simAlgRevision, subscribeSimAlgs, formulaSearchKey, loadSimFormulaIndex, matchSimFormula, type SimFormulaIndex, type SimVariant } from './formulaLibrary';
import type { NxnPlayItem } from './nxnPlayItems';

export function useSimFormulaMatch(enabled: boolean, text: string, items: NxnPlayItem[], ref?: string) {
  const revision = useSyncExternalStore(subscribeSimAlgs, simAlgRevision, () => 0);
  const key = enabled && items.length ? formulaSearchKey(items) : undefined;
  const [result, setResult] = useState<{ key: string; index?: SimFormulaIndex }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (key === undefined) return;
    let current = true;
    loadSimFormulaIndex(key).then(index => { if (current) setResult({ key, index }); },
      () => { if (current) setResult({ key }); });
    return () => { current = false; };
  }, [key, attempt, revision]);
  const index = result?.key === key ? result?.index : undefined;
  const match = useMemo(() => enabled && index ? matchSimFormula(index, text, items, ref) : undefined,
    [enabled, index, text, items, ref]);
  return { match, ready: key === undefined || !!index, failed: !!result && result.key === key && !index, retry: () => { setResult(undefined); setAttempt(n => n + 1); } };
}

export function SimFormulaMatch({ state, onSelect, onPick, dedicated, syncingDraft }: {
  state: ReturnType<typeof useSimFormulaMatch>; dedicated: boolean; syncingDraft: boolean; onPick: PickSimAlg; onSelect: (ref: string) => void;
}) {
  const t = useT();
  // Keep the disclosure and focused option mounted while the next sequence is indexed.
  // The player still uses only the match for its current sequence.
  const [previous, setPrevious] = useState(state.match);
  const settled = state.ready && !syncingDraft;
  useEffect(() => {
    if (settled) setPrevious(state.match);
  }, [settled, state.match]);
  const match = settled || state.failed ? state.match : previous;
  const [expanded, setExpanded] = useState(false);
  const cases = [...new Map(match?.candidates.map(row => [JSON.stringify([row.set, row.c.id ?? row.c.name]), row])).values()];
  const v = match?.selected ?? (cases.length === 1 ? cases[0] : undefined);
  const { data, error, retry } = useSimAlgSet('3x3', v?.set ?? '', expanded && !!v, v?.c.id ?? v?.c.name);
  const current = data?.cases.find(c => (c.id ?? c.name) === (v?.c.id ?? v?.c.name)) ?? v?.alignedCase;
  const setup = useMemo(() => v && commonCaseSetup('3x3', v.set, v.c, v.orientation), [v]);
  function label(row: SimVariant, withVariant = true) {
    const ori = row.c.oriNames?.[row.orientation];
    const meta = getAlgSetMeta('3x3', row.set);
    const setName = meta ? t(meta.zh, meta.en) : row.set === 'comm-corner' ? t('三盲角换位子', '3BLD corner commutators')
      : row.set === 'comm-edge' ? t('三盲棱换位子', '3BLD edge commutators') : row.set.toUpperCase();
    const caseName = row.c.name.trim();
    // Keep the library spelling, including attached family numbers such as OLLCP41.
    const includesSet = caseName.toLowerCase().startsWith(setName.toLowerCase())
      && /^(?:$|[\s\d(_:-])/.test(caseName.slice(setName.length));
    // ZBLS reuses names such as EO and Line across slot cases.
    const group = row.set === 'zbls' ? row.c.subgroup : undefined;
    const name = [!includesSet && setName, group, caseName].filter(Boolean).join(' ');
    if (!withVariant) return name;
    return [name, ori && shortOriName(ori),
      row.kind === 'standard' ? t('标准公式', 'Standard algorithm') : row.kind === 'coep' ? 'COEP' : t(`变体 ${row.number}`, `Variant ${row.number}`)].filter(Boolean).join(' ');
  }
  if (!state.ready && !match) return <div className="sim-formula-match">{state.failed
    ? <button type="button" onClick={state.retry}>{t('重新加载公式库', 'Retry algorithm library')}</button>
    : t('正在查询公式库…', 'Looking up algorithm…')}</div>;
  if (!match) return <div className="sim-formula-match">{t('三阶公式库中没有匹配的公式', 'No match in the 3×3 algorithm library')}</div>;
  const status = dedicated ? t('专用指法', 'Dedicated finger tricks') : match.custom
    ? t('自定指法', 'Custom finger tricks') : t('通用指法', 'General finger tricks');
  const chooser = cases.length > 1 && v && <SimMenuSelect
      ariaLabel={t('选择公式库中的情况', 'Choose a library case')}
      value={cases.find(row => row.c === v?.c && row.set === v?.set)?.ref ?? ''} onChange={onSelect}
      items={cases.map(row => ({ value: row.ref, label: label(row, false) }))} />;
  return <div className="sim-formula-match">
    {v ? <details open={expanded} onToggle={e => setExpanded(e.currentTarget.open)}>
      <MoreToggle as="summary">
        {setup && <CaseThumb local puzzle="3x3" set={v.set} sticker={v.c.sticker} alg={v.entry.alg} setup={setup} size={52} alt={v.c.name} />}
        <span>{label(v, !!match.selected)} {status}{match.tail && t(` 追加 ${match.tail}`, ` Added ${match.tail}`)}</span>
      </MoreToggle>
      {chooser}
      {current && <CaseAlgOptions puzzle="3x3" set={v.set} c={current} selected={match.selected?.ref}
        onPick={row => onPick(row.entry.setup ?? current.setup, row.entry.alg, current.name, row.entry.algHtml, row.ref)} />}
      {expanded && !current && !error && <span>{t('正在加载解法…', 'Loading algorithms…')}</span>}
      {expanded && error && <button type="button" onClick={retry}>{t('重新加载解法', 'Reload algorithms')}</button>}
      <div><AppLink href={v.set === 'comm-corner' || v.set === 'comm-edge' ? `/alg/3bld/comm?kind=${v.set === 'comm-edge' ? 'edge' : 'corner'}&pair=${encodeURIComponent(v.c.name)}` : algCaseHref('3x3', v.set, v.c)}>{t('查看库内原式', 'View in library')}</AppLink>
      </div>
    </details> : <details>
      <MoreToggle as="summary">{t(`匹配到 ${cases.length} 种情况`, `${cases.length} matching cases`)}</MoreToggle>
      {cases.map(row => <button key={row.ref} type="button" className="sim-algs-item" onClick={() => onSelect(row.ref)}>
        <CaseThumb local puzzle="3x3" set={row.set} sticker={row.c.sticker} alg={row.entry.alg}
          setup={commonCaseSetup('3x3', row.set, row.c, row.orientation)} size={40} alt="" />
        {label(row, false)}
      </button>)}
    </details>}
  </div>;
}
