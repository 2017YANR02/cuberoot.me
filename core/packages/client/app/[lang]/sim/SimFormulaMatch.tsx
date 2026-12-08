'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAlgSetMeta } from '@cuberoot/shared/alg';
import { useT } from '@/hooks/useT';
import { CaseThumb } from '@/components/CaseThumb';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { commonCaseSetup } from '@/lib/alg_case_alignment';
import { algCaseHref } from '@/lib/alg_case_link';
import { sanitizeAlgHtml } from '@/lib/alg_html';
import { shortOriName } from '@/lib/alg_display';
import SimMenuSelect from './SimMenuSelect';
import { formulaSearchKey, loadSimFormulaIndex, matchSimFormula, type SimFormulaIndex, type SimVariant } from './formulaLibrary';
import type { NxnPlayItem } from './nxnPlayItems';

export function useSimFormulaMatch(enabled: boolean, text: string, items: NxnPlayItem[], ref?: string) {
  const key = enabled && items.length ? formulaSearchKey(items) : undefined;
  const [result, setResult] = useState<{ key: string; index?: SimFormulaIndex }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (key === undefined) return;
    let current = true;
    loadSimFormulaIndex(key).then(index => { if (current) setResult({ key, index }); },
      () => { if (current) setResult({ key }); });
    return () => { current = false; };
  }, [key, attempt]);
  const index = result?.key === key ? result?.index : undefined;
  const match = useMemo(() => enabled && index ? matchSimFormula(index, text, items, ref) : undefined,
    [enabled, index, text, items, ref]);
  return { match, ready: key === undefined || !!index, failed: !!result && result.key === key && !index, retry: () => { setResult(undefined); setAttempt(n => n + 1); } };
}

export function SimFormulaMatch({ state, onSelect, dedicated }: {
  state: ReturnType<typeof useSimFormulaMatch>; dedicated: boolean; onSelect: (ref: string) => void;
}) {
  const t = useT();
  const { match } = state;
  const v = match?.selected;
  const setup = useMemo(() => v && commonCaseSetup('3x3', v.set, v.c, v.orientation), [v]);
  function label(row: SimVariant) {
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
    return [!includesSet && setName, group, caseName, ori && shortOriName(ori),
      row.kind === 'standard' ? t('标准公式', 'Standard algorithm') : row.kind === 'coep' ? 'COEP' : t(`变体 ${row.number}`, `Variant ${row.number}`)].filter(Boolean).join(' ');
  }
  if (!state.ready) return <div className="sim-formula-match">{state.failed
    ? <button type="button" onClick={state.retry}>{t('重新加载公式库', 'Retry algorithm library')}</button>
    : t('正在查询公式库…', 'Looking up algorithm…')}</div>;
  if (!match) return <div className="sim-formula-match">{t('三阶公式库中没有匹配的公式', 'No match in the 3×3 algorithm library')}</div>;
  const status = dedicated ? t('专用手法', 'Dedicated fingertricks') : match.custom
    ? t('自定指法', 'Custom fingertricks') : t('通用手法', 'General fingertricks');
  const chooser = match.candidates.length > 1 && <SimMenuSelect
      ariaLabel={t('选择公式库变体', 'Select library variant')}
      value={v?.ref ?? ''} onChange={onSelect}
      items={[...(!v ? [{ value: '', label: t(`匹配到 ${match.candidates.length} 条，选择变体`, `${match.candidates.length} matches, choose a variant`), disabled: true }] : []),
        ...match.candidates.map(row => ({ value: row.ref, label: label(row) }))]} />;
  return <div className="sim-formula-match">
    {v ? <details>
      <MoreToggle as="summary">
        {setup && <CaseThumb local puzzle="3x3" set={v.set} sticker={v.c.sticker} alg={v.entry.alg} setup={setup} size={52} alt={v.c.name} />}
        <span>{label(v)} {status}{match.tail && t(` 追加 ${match.tail}`, ` Added ${match.tail}`)}</span>
      </MoreToggle>
      {chooser}
      <div>{v.entry.algHtml
        ? <code dangerouslySetInnerHTML={{ __html: sanitizeAlgHtml(v.entry.algHtml) }} />
        : <code>{v.entry.alg}</code>}
        {' '}<AppLink href={v.set === 'comm-corner' || v.set === 'comm-edge' ? `/alg/3bld/comm?kind=${v.set === 'comm-edge' ? 'edge' : 'corner'}&pair=${encodeURIComponent(v.c.name)}` : algCaseHref('3x3', v.set, v.c)}>{t('查看库内原式', 'View in library')}</AppLink>
      </div>
    </details> : chooser}
  </div>;
}
