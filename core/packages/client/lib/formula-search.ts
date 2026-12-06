import type { AlgPuzzle } from '@cuberoot/shared/alg';
import { canonicalize3x3WideMoves, duplicateAlgKey, stripGripMarks, stripPushMarks, stripUpstreamMarks, timerHalfTurns, tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { algCaseDetailHref } from '@cuberoot/shared/recon/alg-case-link';

export interface FormulaSearchSet {
  puzzle: AlgPuzzle;
  set: string;
  cases: { slug: string; name: string; slot: string; formulas: string[] }[];
}

export interface FormulaHit {
  puzzle: AlgPuzzle;
  set: string;
  name: string;
  slot: string;
  formula: string;
  href: string;
}

function plainNotation(text: string) {
  return stripPushMarks(stripGripMarks(stripUpstreamMarks(text.replace(/[’′‘]/g, "'")))).trim();
}

export function isFormulaQuery(text: string): boolean {
  if (!text.trim() || text.length > 4096) return false;
  const plain = plainNotation(text);
  if (/^[\s()\d,+/\-]+$/.test(plain)) return plain === '/' || (plain.includes(',') && /\d/.test(plain));
  // Also recognize notation used in the FTO, Skewb and Megaminx libraries.
  // These substitutions only gate loading. Matching preserves the original moves.
  const candidate = plain.replace(/[RUFLDB](?:o|t|[+-]{1,2})|H/g, 'R');
  const { moves, junk } = tokenizeMoves(candidate.replace(/[()[\],:/]/g, ' '));
  return moves.length > 0 && junk.every(token => /^\d+$/.test(token));
}

function formulaKey(plain: string, puzzle: string) {
  if (/^[2-7]x[2-7]$/.test(puzzle)) {
    const moves = puzzle === '3x3' ? canonicalize3x3WideMoves(plain) : plain;
    return duplicateAlgKey(timerHalfTurns(moves));
  }
  // On FTO, Bl is a single face and B l is a sequence of two moves.
  return puzzle === 'fto' ? plain.replace(/\s+/g, ' ') : duplicateAlgKey(plain);
}

export function buildFormulaLookup(index: FormulaSearchSet[]) {
  const puzzles = new Map<AlgPuzzle, Map<string, FormulaHit[]>>();
  for (const { puzzle, set, cases } of index) {
    const byKey = puzzles.get(puzzle) ?? new Map<string, FormulaHit[]>();
    puzzles.set(puzzle, byKey);
    for (const { slug, name, slot, formulas } of cases) {
      const path = algCaseDetailHref(puzzle, set, slug);
      const href = slot && slot !== 'FR' ? path + '?slot=' + encodeURIComponent(slot) : path;
      const seen = new Set<string>();
      for (const formula of formulas) {
        const key = formulaKey(plainNotation(formula), puzzle);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const hits = byKey.get(key) ?? [];
        hits.push({ puzzle, set, name, slot, formula, href });
        byKey.set(key, hits);
      }
    }
  }
  return (query: string) => {
    const plain = plainNotation(query);
    return Array.from(puzzles).flatMap(([puzzle, byKey]) => byKey.get(formulaKey(plain, puzzle)) ?? []);
  };
}
