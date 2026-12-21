import { cubeOnly, expandGroups, renderMove, tokenizeMoves, toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { cleanAlgText } from '@/lib/alg-autospace';

export const MAX_MOVES = 48;
export const MAX_LENGTH = 320;

export type Phrase = { moves: string[]; cuts: number[] };

export function phrase(raw: string, size = 4): Phrase | null {
  const parsed = parseMoves(raw, size);
  return parsed && parsed.moves.length > 1 ? parsed : null;
}

// A saved exercise needs at least one gap for tapping. Its answer may
// take a single turn, especially when recalling only the last chunk.
export function recallMoves(raw: string) {
  return parseMoves(raw, MAX_MOVES)?.moves ?? null;
}

// Check the small input grammar before expanding repetitions. In particular,
// an untrusted paste cannot ask the general notation parser to expand nested powers.
function parseMoves(raw: string, size: number): Phrase | null {
  if (!raw.trim() || raw.length > MAX_LENGTH || !Number.isInteger(size) || size < 1) return null;
  const segments = raw.normalize('NFKC').split('|');
  const moves: string[] = [];
  const cuts: number[] = [];
  for (const segment of segments) {
    const text = cleanAlgText(segment, segment.length).value.trim();
    if (!text || text.length !== segment.trim().length || /\([^)]*\(|\)(?:0|\d{2,})|\(\s*\)/.test(text)) return null;
    try {
      const tokens = tokenizeMoves(expandGroups(text));
      if (tokens.junk.length || !tokens.moves.length) return null;
      cuts.push(moves.length);
      for (const move of tokens.moves) {
        if (!/^(?:[URFDLB]w?|[urfdlbMESxyz])[23]?'?$/.test(move.raw)) return null;
        moves.push(renderMove(move));
        if (moves.length > MAX_MOVES) return null;
      }
    } catch { return null; }
  }
  if (segments.length === 1) for (let i = size; i < moves.length; i += size) cuts.push(i);
  return { moves, cuts };
}

export function bounds(sheet: Phrase, group: number) {
  return [sheet.cuts[group], sheet.cuts[group + 1] ?? sheet.moves.length] as const;
}

export function toText(sheet: Phrase) {
  return sheet.cuts.map((_, i) => sheet.moves.slice(...bounds(sheet, i)).join(' ')).join(' | ');
}

// A library row may have finger annotations and optional grouping. Never
// pass rich text, notes, or raw URL input through to a practice sheet.
export function libraryPracticeText(algorithm: string) {
  if (algorithm.length > 1024 || /[\[\]]/.test(algorithm)) return null;
  const plain = cubeOnly(algorithm);
  const parsed = phrase(plain);
  if (!parsed) return null;
  const groups = plain.match(/\([^()]*\)\d?'?|[^()]+/g)?.map(part => part.trim()).filter(Boolean);
  if (groups && groups.length > 1) {
    const grouped = phrase(groups.join(' | '));
    if (grouped && grouped.moves.join(' ') === parsed.moves.join(' ')) return toText(grouped);
  }
  return parsed.moves.join(' ');
}

export function practiceTextFromLink(raw: string) {
  const parsed = phrase(raw);
  if (!parsed) return '';
  return raw.includes('|') ? toText(parsed) : parsed.moves.join(' ');
}

// A setup can move centers (e.g. d' in the V case). Read the resulting
// grip from the shared state engine instead of counting only x/y/z turns.
export function gripAfter(orientation: string, moves: string) {
  if (!moves) return orientation;
  const final = applyScramble(3, orientation + ' ' + moves);
  return CUBE_ORIENTATIONS.find(({ value }) => {
    const colors = orientedFaceColors(value);
    return colors.U === final.U[4] && colors.F === final.F[4];
  })!.value;
}

export function libraryPracticeLink(fullAlg: string, setup: string, orientation: string) {
  const alg = libraryPracticeText(fullAlg);
  if (!alg) return null;
  try {
    const grip = gripAfter(orientation, toMoveStringStrict(setup));
    return `/cubing-lab/echo?${new URLSearchParams({ alg, orientation: grip })}`;
  } catch { return null; }
}
