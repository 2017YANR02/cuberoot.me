import { tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { forEachYielding } from '@cuberoot/shared/recon/build-yield';
import { cleanAlgText } from '@/lib/alg-autospace';
import {
  ALL_MOVES, applyMove, applyMoves, invertMoves, simplifyMoves, SOLVED_STATE, type FaceChar, type MoveId,
} from '@/lib/daily-cube-engine';

export const MOVE_LIMIT = 64;
export type TurnEdit = {
  at: number; // Number of intended moves before the error, including zero.
  kind: 'skip' | 'extra' | 'replace' | 'swap';
  move: MoveId;
};

export function normalizeTurns(text: string) {
  // Normalize keyboard variants, but never silently drop part of a scramble.
  if (text.length > 1024) return text;
  const { value } = cleanAlgText(text, text.length);
  return value.length === text.length ? value : text;
}

export function parseTurns(text: string): MoveId[] | 'invalid' | 'long' {
  if (text.length > 1024) return 'long';
  const { moves, junk } = tokenizeMoves(normalizeTurns(text));
  if (junk.length) return 'invalid';
  if (moves.length > MOVE_LIMIT) return 'long';
  const turns: MoveId[] = [];
  for (const { raw } of moves) {
    const turn = raw.replace(/2'$/, '2') as MoveId;
    if (!ALL_MOVES.includes(turn)) return 'invalid';
    turns.push(turn);
  }
  return turns;
}

export function editTurns(prefix: MoveId[], { at, kind, move }: TurnEdit): MoveId[] {
  const actual = prefix.slice();
  switch (kind) {
    case 'skip': actual.splice(at, 1); break;
    case 'extra': actual.splice(at, 0, move); break;
    case 'replace': actual.splice(at, 1, move); break;
    case 'swap': actual.splice(at, 2, prefix[at + 1], prefix[at]); break;
  }
  return actual;
}

// Inverse(actual) followed by target is always a valid continuation. Only
// commute opposite faces and cancel turns, with no shortest-path claim.
export function repairTurns(actual: MoveId[], target: MoveId[]): MoveId[] {
  if (applyMoves(SOLVED_STATE, actual) === applyMoves(SOLVED_STATE, target)) return [];
  return simplifyMoves([...invertMoves(actual), ...target]);
}

// Always replay the candidate from the actual state in the independent
// sticker engine before offering a shorter continuation.
export function verifiedShortcut(actual: MoveId[], target: MoveId[], candidate: unknown) {
  if (typeof candidate !== 'string') return null;
  const turns = parseTurns(candidate);
  if (!Array.isArray(turns) || !turns.length || turns.length >= repairTurns(actual, target).length) return null;
  const end = applyMoves(applyMoves(SOLVED_STATE, actual), turns);
  return end === applyMoves(SOLVED_STATE, target) ? turns : null;
}

interface Candidate {
  state: string;
  actual: MoveId[];
  edit: TurnEdit | null;
}

function prefixStates(target: MoveId[]) {
  const states = [SOLVED_STATE];
  target.forEach((move, i) => states.push(applyMove(states[i], move)));
  return states;
}

// Lost place, with no turn error. Include the untouched and completed cube.
// If two prefixes are identical, resuming after the later one is valid.
export function progressStates(target: MoveId[]): Candidate[] {
  const prefixes = new Map<string, number>();
  prefixStates(target).forEach((state, stop) => prefixes.set(state, stop));
  return Array.from(prefixes, ([state, length]) => ({ state, actual: target.slice(0, length), edit: null }));
}

function singleEdits(prefix: MoveId[]) {
  const edits: TurnEdit[] = [];
  prefix.forEach((turn, at) => {
    edits.push({ at, kind: 'skip', move: turn });
    if (at + 1 < prefix.length) edits.push({ at, kind: 'swap', move: turn });
    for (const move of ALL_MOVES) {
      if (move !== turn) edits.push({ at, kind: 'replace', move });
    }
  });
  for (let at = 0; at <= prefix.length; at++) {
    for (const move of ALL_MOVES) edits.push({ at, kind: 'extra', move });
  }
  return edits;
}

export function candidateStates(prefix: MoveId[]): Candidate[] {
  const states = prefixStates(prefix);
  const final = states[prefix.length];
  const possible = new Map<string, Candidate>([[final, { state: final, actual: prefix, edit: null }]]);
  for (const edit of singleEdits(prefix)) {
    const actual = editTurns(prefix, edit);
    const state = applyMoves(states[edit.at], actual.slice(edit.at));
    // Several mistakes can produce the exact same cube.
    if (!possible.has(state)) possible.set(state, { state, actual, edit });
  }
  return [...possible.values()];
}

export type Observation = { index: number; face: FaceChar };

// If every state is ruled out, a single mismatching sticker is a place
// worth checking. Never use the inferred color to change a user's answer.
function clues(answers: Observation[]) {
  const recheck = new Set<number>();
  const alternatives = new Map<string, number>();
  let sampled = false;
  function agrees(state: string) {
    let wrong = -1;
    for (const { index, face } of answers) {
      if (state[index] === face) continue;
      if (wrong >= 0) return false;
      wrong = index;
    }
    if (wrong < 0) return true;
    recheck.add(wrong);
    if (alternatives.size < SAMPLE_LIMIT) alternatives.set(state, wrong);
    else if (!alternatives.has(state)) sampled = true;
    return false;
  }
  // With no exact match, ask only if a fresh sticker separates *which*
  // answer was wrong across every one-mistap explanation. A sample is
  // insufficient here. The user still has to verify and change that answer.
  function distinguishMistaps() {
    if (sampled || recheck.size < 2 || recheck.size > 6) return -1;
    sticker: for (let i = 0; i < 54; i++) {
      if (i % 9 === 4 || answers.some(answer => answer.index === i)) continue;
      const byColor = new Map<string, number>();
      for (const [state, wrong] of alternatives) {
        const other = byColor.get(state[i]);
        if (other !== undefined && other !== wrong) continue sticker;
        byColor.set(state[i], wrong);
      }
      return i;
    }
    return -1;
  }
  // Ask for a fresh sticker that separates this match from as many one-tap
  // alternatives as possible. Sampled alternatives never decide a match.
  function extraSticker(match?: string) {
    if (!match) return distinguishMistaps();
    let best = 0;
    let index = -1;
    for (let i = 0; i < 54; i++) {
      if (i % 9 === 4 || answers.some(answer => answer.index === i)) continue;
      let count = 0;
      for (const state of alternatives.keys()) if (state[i] !== match[i]) count++;
      if (count > best) { best = count; index = i; }
    }
    return index;
  }
  return { agrees, recheck, extraSticker };
}

// With few colors there can be many matches. A sample can pick a useful
// sticker, but never give a count or a diagnosis. Rescan after the next pick.
const SAMPLE_LIMIT = 512;

export async function searchProgressStates(target: MoveId[], answers: Observation[], signal?: AbortSignal) {
  const states = prefixStates(target);
  const matches = new Map<string, Candidate>();
  const { agrees, recheck, extraSticker } = clues(answers);
  let partial = false;
  function consider(state: string, stop: number, edit: TurnEdit | null) {
    if (!agrees(state) || matches.has(state)) return;
    if (matches.size >= SAMPLE_LIMIT) {
      partial = true;
      return;
    }
    const prefix = target.slice(0, stop);
    matches.set(state, { state, actual: edit ? editTurns(prefix, edit) : prefix, edit });
  }
  // Prefer a valid unedited continuation, including the last repeated prefix.
  for (let stop = target.length; stop >= 0; stop--) consider(states[stop], stop, null);
  // Start each error once. Every later stopping point reuses that branch.
  // A mismatch rules out only that stop, never its later states.
  await forEachYielding(singleEdits(target), edit => {
    if (partial || signal?.aborted) return;
    const { at, kind, move } = edit;
    let stop = at;
    let state = states[at];
    if (kind === 'swap') {
      state = applyMove(applyMove(state, target[at + 1]), target[at]);
      stop += 2;
    } else {
      if (kind !== 'skip') state = applyMove(state, move);
      if (kind !== 'extra') stop++;
    }
    consider(state, stop, edit);
    while (stop < target.length && !partial) {
      state = applyMove(state, target[stop]);
      stop++;
      consider(state, stop, edit);
    }
  });
  const incomplete = partial || !!signal?.aborted;
  const candidates = [...matches.values()];
  return {
    candidates, partial: incomplete,
    check: !incomplete && candidates.length <= 1 ? extraSticker(candidates[0]?.state) : -1,
    recheck: !incomplete && !matches.size ? [...recheck] : [],
  };
}

export function narrowStates(candidates: Candidate[], answers: Observation[]) {
  const { agrees, recheck, extraSticker } = clues(answers);
  const remaining = candidates.filter(({ state }) => agrees(state));
  if (remaining.length <= 1) return {
    remaining, index: -1, recheck: remaining.length ? [] : [...recheck],
    check: extraSticker(remaining[0]?.state),
  };
  // Minimize expected remaining states under a uniform prior. Prefer U/R/F
  // unless they cannot disambiguate the remaining states.
  let best = remaining.length ** 2;
  let index = -1;
  for (let i = 0; i < 54; i++) {
    if (i === 27 && index >= 0) break;
    if (i % 9 === 4) continue;
    const counts: Record<string, number> = {};
    let score = 0;
    for (const { state } of remaining) {
      const count = counts[state[i]] ?? 0;
      score += 2 * count + 1;
      counts[state[i]] = count + 1;
    }
    if (score < best) {
      best = score;
      index = i;
    }
  }
  return { remaining, index, recheck: [], check: -1 };
}
