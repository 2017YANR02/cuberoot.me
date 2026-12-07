import { loadAlg, type AlgFile } from '@cuberoot/shared/alg';
import { invertMoveString, toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { matchesReconCaseName } from '@cuberoot/shared/timer/reconstruct/library-correction';
import type { ReconTextLine, ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';

function stageFormula(line: ReconTextLine) {
  const label = line.label?.match(/^(?:[WYGBOR]{2}\/?\s*)?(OLL\(CP\)|OLLCP|ZBLL|COLL|CMLL|1LLL|EPLL|PLL|OLL|ELL|ZBLS|VLS|WV|SV)(?:(?:-| )(.+?))?(?:\/PLL Skip)?$/i);
  if (label) return {set: label[1].toLowerCase().replace('oll(cp)', 'ollcp').replace('epll', 'pll'), name: label[2]};
  if (line.key === 'cmll' || line.key === 'oll' || line.key === 'pll') return {set: line.key, name: undefined};
  return undefined;
}

// AUF and setup/release rotations at a formula boundary do not identify a grip.
// Keep internal turns, regrips, and their order; endpoint equivalence is insufficient.
function bodyKey(tokens: string[]) {
  const boundary = (t: string) => /^[Uxyz](?:2'?|')?$/.test(t);
  let from = 0, to = tokens.length;
  while (from < to && boundary(tokens[from])) from++;
  while (to > from && boundary(tokens[to - 1])) to--;
  return to - from >= 3 ? tokens.slice(from, to).map(t =>
    t.replace(/^([urfdlb])/, f => f.toUpperCase() + 'w').replace(/2'$/, '2')).join(' ') : '';
}

function matchingKeys(file: AlgFile, name: string | undefined, candidates: Set<string>) {
  const keys = new Set<string>();
  for (const item of file.cases) {
    if (!matchesReconCaseName(item, file.set, name)) continue;
    for (const entry of item.algs.flat()) {
      try {
        const key = bodyKey(toMoveStringStrict(entry.alg).split(' '));
        if (candidates.has(key)) keys.add(key);
        if (keys.size === candidates.size) return keys;
      } catch { /* Unsupported notation cannot identify the opening. */ }
    }
  }
  return keys;
}

// buildReconText has already woven measured regrips (including earlier stages)
// and reconstructed slice/wide gestures. Use its original timed lines before
// video display rewrites can move an internal rotation into inspection.
export async function formulaOpeningGrips(
  grips: readonly {rotation: string}[], observed: Pick<ReconTextResult, 'inspection' | 'lines'>,
  moves: readonly {ts: number}[], uncertainFromMs: number,
): Promise<string[] | undefined> {
  const stages = observed.lines.flatMap(line => {
    const formula = stageFormula(line);
    const last = moves[line.toIdx];
    if (!formula || line.key === 'tail' || !last || last.ts >= uncertainFromMs || line.moves.length < 3) return [];
    try {
      const moves = toMoveStringStrict(line.moves.join(' ')).replace(/\b([urfdlb])/g, f => f.toUpperCase() + 'w');
      return [{...formula, moves}];
    } catch { return []; }
  });
  if (!stages.length) return;
  const sets = [...new Set(stages.map(s => s.set))];
  const signal = globalThis.AbortSignal?.timeout?.(4000);
  const libraries = new Map(await Promise.all(sets.map(async set =>
    [set, await loadAlg('3x3', set, {signal}).catch(() => undefined)] as const)));
  const undoView = invertMoveString(observed.inspection);
  const orientations = grips.map(({rotation}) => ({rotation, perm: facePermFor(`${undoView} ${rotation}`)}));
  let remaining: string[] | undefined;
  for (const stage of stages) {
    const file = libraries.get(stage.set);
    if (!file) continue;
    const candidates = orientations.flatMap(({rotation, perm}) => {
      const named = conjugateSequence(stage.moves, perm);
      const key = named && bodyKey(named.split(' '));
      return key ? [{rotation, key}] : [];
    });
    if (!candidates.length) continue;
    const keys = matchingKeys(file, stage.name, new Set(candidates.map(c => c.key)));
    const matches = candidates.filter(c => keys.has(c.key)).map(c => c.rotation);
    if (matches.length) remaining = remaining?.filter(g => matches.includes(g)) ?? matches;
  }
  return remaining;
}
