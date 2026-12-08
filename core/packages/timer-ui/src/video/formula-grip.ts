import { loadAlg, type AlgFile } from '@cuberoot/shared/alg';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { conjugateToken, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { correctLibraryLine, expandLibraryGestures, matchesReconCaseName, reconLineFormula } from '@cuberoot/shared/timer/reconstruct/library-correction';
import type { ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';

// One request per set per reconstruction, shared by orientation and notation.
// Native hosts load packaged files; only the HTTP loader needs an abort signal.
export function videoFormulaLibraries() {
  const files = new Map<string, Promise<AlgFile | null>>();
  return (set: string) => {
    let file = files.get(set);
    if (!file) {
      file = loadAlg('3x3', set, {signal: globalThis.AbortSignal?.timeout?.(4000)}).catch(() => null);
      files.set(set, file);
    }
    return file;
  };
}

export async function formulaOpeningGrips(
  grips: readonly {rotation: string}[], observed: Pick<ReconTextResult, 'inspection' | 'lines'>,
  moves: readonly {ts: number}[], uncertainFromMs: number, load: ReturnType<typeof videoFormulaLibraries>,
): Promise<string[] | undefined> {
  const stages = observed.lines.flatMap(line => {
    const formula = reconLineFormula(line);
    const last = moves[line.toIdx];
    return formula && last && last.ts < uncertainFromMs && line.moves.length >= 3
      ? [{line: expandLibraryGestures(line), formula, file: load(formula.set)}] : [];
  });
  const undoView = invertMoveString(observed.inspection);
  const orientations = grips.map(({rotation}) => ({rotation, perm: facePermFor(`${undoView} ${rotation}`)}));
  let remaining: string[] | undefined;
  for (const {line, formula, file} of stages) {
    const library = await file;
    if (!library || !line.moveRanges) continue;
    const candidates = library.cases.filter(item => matchesReconCaseName(item, formula.set, formula.name))
      .flatMap(item => item.algs.flat());
    if (!candidates.length) continue;
    const matches: string[] = [];
    for (const {rotation, perm} of orientations) {
      const tokens = line.moves.map(token => conjugateToken(token.replace(/^([urfdlb])/, f => f.toUpperCase() + 'w'), perm));
      if (!tokens.every((token): token is string => token !== null)) continue;
      const framed = {...line, moves: tokens, moveRanges: line.moveRanges.map((range, i) => ({...range, token: tokens[i]}))};
      // The input already includes the measured regrips. Trying another
      // holding frame inside the matcher would make every opening look valid.
      const corrected = await correctLibraryLine(framed, candidates, formula.preserveMoves, true);
      if (corrected.libraryCorrection) matches.push(rotation);
    }
    if (matches.length) remaining = remaining?.filter(rotation => matches.includes(rotation)) ?? matches;
    if (remaining?.length === 0) break;
  }
  return remaining;
}
