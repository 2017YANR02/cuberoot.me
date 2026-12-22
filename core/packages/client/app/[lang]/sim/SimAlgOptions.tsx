'use client';

import { useEffect, useState } from 'react';
import { userErrorMessage } from '@/lib/user-error';
import type { AlgCase, AlgEntry, AlgFile, AlgPuzzle } from '@cuberoot/shared/alg';
import { useSimText as useT } from './useSimText';
import { algLibraryKey, loadLibrarySource, subscribeAlgLibrary } from '@/lib/alg-library-cache';
import { alignAlgFile, alignAlgSelection, loadTrainingAlg, caseAlgIssue, caseCoepEntry } from '@/lib/alg_case_alignment';
import { displayCaseAlg, displayCaseAlgHtml, orderedAlgOrientations, shortOriName } from '@/lib/alg_display';
import { sanitizeAlgHtml } from '@/lib/alg_html';
import { refreshSimAlgSet, simVariantRef, type SimVariant } from './formulaLibrary';

export type PickSimAlg = (setup: string, alg: string, caseName: string, html?: string, ref?: string) => void;

export function useSimAlgSet(puzzle: AlgPuzzle | undefined, set: string, open: boolean, caseId?: string | number) {
  const [result, setResult] = useState<{ file: AlgFile; caseId?: string | number }>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!open || !puzzle || !set) return;
    const kind = puzzle;
    let latest = 0;
    async function refresh() {
      const request = ++latest;
      setError('');
      try {
        const source = await loadLibrarySource(kind, set, true).catch(() => loadLibrarySource(kind, set));
        if (request !== latest) return;
        const aligned = caseId === undefined ? await alignAlgFile(source)
          : await alignAlgSelection(source, source.cases.filter(c => (c.id ?? c.name) === caseId));
        if (request !== latest) return;
        setResult({ file: aligned, caseId });
        refreshSimAlgSet(source);
      } catch (err) {
        if (request !== latest) return;
        if (kind === '3x3' && set === 'zbll') {
          const cached = await loadTrainingAlg(kind, set).catch(() => undefined);
          if (request !== latest) return;
          if (cached) {
            setResult({ file: cached, caseId });
            return;
          }
        }
        setError(userErrorMessage(err, { zh: '公式生成失败，请重试。', en: 'Could not generate algorithm options.' }));
      }
    }
    void refresh();
    const unsubscribe = subscribeAlgLibrary(algLibraryKey(puzzle, set), refresh);
    return () => { latest++; unsubscribe(); };
  }, [puzzle, set, open, caseId, attempt]);
  const data = result && result.caseId === caseId && result.file.puzzle === puzzle && result.file.set === set ? result.file : undefined;
  return { data, error, retry: () => retry(n => n + 1) };
}

export function caseAlgRows(puzzle: string, set: string, c: AlgCase, frontRightOnly = false): SimVariant[] {
  const orientations = orderedAlgOrientations(puzzle, set, c);
  const isF2l = puzzle === '3x3' && (set === 'f2l' || set === 'adv-f2l');
  const isFrontRight = (oi: number) => shortOriName(c.oriNames?.[oi] ?? '') === 'FR';
  if (isF2l) orientations.sort((a, b) => Number(isFrontRight(b.oi)) - Number(isFrontRight(a.oi)));
  const slots = isF2l && frontRightOnly && c.oriNames?.length
    ? orientations.filter(({ oi }) => isFrontRight(oi)) : orientations;
  const rows: SimVariant[] = slots.flatMap(({ oriAlgs, oi }) => oriAlgs.map((entry, i) => ({
    ref: simVariantRef(set, c, oi, entry), set, c, orientation: oi, number: i + 1, entry,
  })));
  if (isF2l && frontRightOnly && c.oriNames?.length) return rows;
  for (const [kind, entry] of [['standard', c.standard && { alg: c.standard }], ['coep', caseCoepEntry(c) ?? (c.meta?.coep?.alg && { alg: c.meta.coep.alg, setup: c.meta.coep.scramble })]] as const) {
    if (entry && entry.alg && !rows.some(row => row.entry.alg === entry.alg && !row.entry.algHtml)) {
      rows.push({ kind, ref: [set, c.id ?? c.name, kind].join('/'), set, c, entry, orientation: 0, number: 1 });
    }
  }
  return rows;
}

export function AlgNotation({ puzzle, set, entry }: { puzzle: string; set: string; entry: AlgEntry }) {
  return entry.algHtml
    ? <span dangerouslySetInnerHTML={{ __html: sanitizeAlgHtml(displayCaseAlgHtml(puzzle, set, entry.algHtml)) }} />
    : <span>{displayCaseAlg(puzzle, set, entry.alg)}</span>;
}

export function CaseAlgOptions({ puzzle, set, c, selected, onPick, frontRightOnly = false }: {
  puzzle: string; set: string; c: AlgCase; selected?: string; frontRightOnly?: boolean; onPick: (row: SimVariant) => void;
}) {
  const t = useT();
  return <div className="sim-alg-options">{caseAlgRows(puzzle, set, c, frontRightOnly).map(row => {
    const orientation = c.oriNames?.[row.orientation];
    const label = row.kind === 'standard' ? t('标准公式', 'Standard algorithm') : row.kind === 'coep' ? 'COEP'
      : [orientation && shortOriName(orientation), t(`变体 ${row.number}`, `Variant ${row.number}`, `バリエーション ${row.number}`)].filter(Boolean).join(' ');
    return <button type="button" key={row.ref} aria-pressed={row.ref === selected} disabled={!!caseAlgIssue(row.entry)}
      onClick={() => onPick(row)}>
      <span>{row.ref === selected && '✓ '}{label}</span>
      <code><AlgNotation puzzle={puzzle} set={set} entry={row.entry} /></code>
    </button>;
  })}</div>;
}
