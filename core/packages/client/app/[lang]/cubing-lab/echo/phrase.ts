import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { detectCfopStage } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { bounds, gripAfter, MAX_MOVES, phrase, type Phrase } from '@/lib/echo-phrase';
import type { Cue } from '../audio';
import { median } from '../median';

export const EVEN = 480;
export const DEFAULT_GRIP = 'z2';
export type Sheet = Phrase & { gaps: number[]; hidden: number[]; orientation?: string };
// Keep the active sheet at the top level so older local exercises still open.
export type Practice = Sheet & { recent?: Sheet[] };
export const PRACTICE_LIMIT = 5;
export const defaultGaps = (n: number) => Array<number>(n - 1).fill(EVEN);

export function validSheet(v: unknown): v is Sheet {
  if (!v || typeof v !== 'object') return false;
  const { moves, cuts, gaps, hidden, orientation } = v as Sheet;
  if (orientation !== undefined && !CUBE_ORIENTATIONS.some(({ value }) => value === orientation)) return false;
  if (!Array.isArray(moves) || moves.length > MAX_MOVES || !moves.every(m => typeof m === 'string' && m.length <= 4)) return false;
  const parsed = phrase(moves.join(' '));
  return !!parsed && parsed.moves.length === moves.length && parsed.moves.every((m, i) => m === moves[i])
    && Array.isArray(cuts) && cuts[0] === 0 && cuts.every((c, i) => Number.isInteger(c) && (!i || c > cuts[i-1]) && c < moves.length)
    && Array.isArray(gaps) && gaps.length === moves.length - 1 && gaps.every(g => Number.isInteger(g) && g >= 90 && g <= 3000)
    && Array.isArray(hidden) && hidden.length <= cuts.length && new Set(hidden).size === hidden.length
    && hidden.every(i => Number.isInteger(i) && i >= 0 && i < cuts.length);
}

// Keep only the data belonging to this algorithm, never a nested history.
export function singleSheet({ moves, cuts, gaps, hidden, orientation }: Sheet): Sheet {
  return { moves, cuts, gaps, hidden, orientation };
}

// A single picture drill depends on the exercise, not on which other
// exercises are saved or which chunks are hidden on the rhythm screen.
export function sameRehearsal(a: Sheet, b: Sheet) {
  return a.moves.join(' ') === b.moves.join(' ') && a.cuts.join() === b.cuts.join()
    && a.gaps.join() === b.gaps.join()
    && (a.orientation ?? DEFAULT_GRIP) === (b.orientation ?? DEFAULT_GRIP);
}

export function previousSheets(current: Practice) {
  const seen = new Set([current.moves.join(' ')]);
  const recent: Sheet[] = [];
  if (Array.isArray(current.recent)) {
    for (const item of current.recent.slice(0, PRACTICE_LIMIT - 1)) {
      if (!validSheet(item) || seen.has(item.moves.join(' '))) continue;
      seen.add(item.moves.join(' '));
      recent.push(singleSheet(item));
    }
  }
  return recent;
}

export function switchSheet(current: Practice | null, next: Sheet): Practice {
  if (!current) return singleSheet(next);
  const recent = [singleSheet(current), ...previousSheets(current)]
    .filter(item => item.moves.join(' ') !== next.moves.join(' '))
    .slice(0, PRACTICE_LIMIT - 1);
  return recent.length ? { ...singleSheet(next), recent } : singleSheet(next);
}

export function fromTaps(taps: number[]) {
  return taps.slice(1).map((at, i) => Math.min(3000, Math.max(90, Math.round(at - taps[i]))));
}

// Suggest boundaries, never apply them automatically. Prefer the clearest
// pause in a cluster and keep at least two moves on both sides.
export function pauseCuts(gaps: number[]) {
  if (gaps.length < 3) return null;
  const typical = median(gaps)!;
  const spread = median(gaps.map(gap => Math.abs(gap - typical)))!;
  const threshold = typical + Math.max(110, typical * 0.6, spread * 3);
  const cuts = [0];
  const candidates = gaps.map((gap, i) => ({ gap, cut: i + 1 }))
    .filter(({ gap, cut }) => gap >= threshold && cut < gaps.length)
    .sort((a, b) => b.gap - a.gap);
  for (const { cut } of candidates) {
    if (cuts.every(at => Math.abs(at - cut) >= 2)) cuts.push(cut);
  }
  return cuts.length > 1 ? cuts.sort((a, b) => a - b) : null;
}

// Measure adjacent intervals without clamping the player's attempt. The time
// before their first tap includes reading the prompt and is not part of it.
export function compareTaps(sheet: Sheet, taps: number[], speed: number) {
  const goal = sheet.gaps.map(gap => Math.round(gap / speed));
  const actual = goal.map((_, i) => Math.round(taps[i+1] - taps[i]));
  const deltas = goal.map((gap, i) => actual[i] - gap);
  const worst = deltas.reduce((at, ms, i) => Math.abs(ms) > Math.abs(deltas[at]) ? i : at, 0);
  const mean = Math.round(deltas.reduce((sum, ms) => sum + Math.abs(ms), 0) / deltas.length);
  // Avoid blaming a naturally long transition when the player simply
  // reproduced the entire rhythm at a different speed.
  if (goal.length >= 2 && mean > 0) {
    const ratio = median(actual.map((ms, i) => ms / goal[i]))!;
    const consistent = ratio > 0 && actual.every((ms, i) => ms > 0 &&
      Math.abs(ms - goal[i] * ratio) <= Math.max(25, goal[i] * ratio * 0.12));
    if (consistent) return { mean, worst, delta: deltas[worst], tempo: speed / ratio };
  }
  return { mean, worst, delta: deltas[worst] };
}

// Undo only the moves left to play. This recreates the exact state at a
// chunk boundary without forcing the player to repeat the earlier chunks.
export function rehearsal(sheet: Phrase & { orientation?: string }, group: number) {
  const remaining = sheet.moves.slice(sheet.cuts[group]);
  // Set up from the grip at the END of the whole algorithm. Inverting a
  // suffix must reproduce the centers at the selected chunk, even after
  // rotations, wide turns and slice moves. An empty prefix means white up.
  const start = sheet.orientation ?? DEFAULT_GRIP;
  const grip = gripAfter(start, sheet.moves.join(' '));
  const setup = invertMoveString(remaining.join(' '));
  const state = applyScramble(3, setup);
  const stage = detectCfopStage(state);
  // OLL has many valid algorithms and last-layer permutations. The single
  // color mask follows the initial U even if a final rotation changes it.
  const picture = {
    grip: start,
    setup: grip === start ? setup : [invertMoveString(start), grip, setup].filter(Boolean).join(' '),
  };
  const oll = group === 0 && stage === 'f2l' ? picture : null;
  const open = group === 0 && stage === 'cross'
    ? (['FR', 'FL', 'BR', 'BL'] as const).filter(slot => !isSlotSolved(state, slot)) : [];
  const pair = open.length === 1 ? { ...picture, slot: open[0] } : null;
  return { remaining, setup, grip, oll, pair, startsSolved: stage === 'pll' };
}

// Training checks the exact sequence. Either direction of a half turn counts.
export function miss(expected: string[], answer: string[]) {
  const normalize = (move: string) => move.replace(/2'$/, '2').replace(/^([URFDLB])w/, (_, face: string) => face.toLowerCase());
  for (let i = 0; i < Math.max(expected.length, answer.length); i++) {
    if (!expected[i] || !answer[i] || normalize(expected[i]) !== normalize(answer[i])) return i;
  }
  return -1;
}

// Memorising a particular sequence and solving the pictured case are
// different goals. Judge the latter in the starting frame, even after a
// rotation, a slice, or a wide turn moved the centers.
export function checkRecall(sheet: Phrase & { orientation?: string }, answer: string[], group = 0) {
  const offset = sheet.cuts[group];
  const difference = miss(sheet.moves.slice(offset), answer);
  if (difference < 0) return { at: -1, kind: 'exact' } as const;
  const at = difference + offset;
  const { grip, setup, pair, oll } = rehearsal(sheet, group);
  // Return to the grip shown in the picture. Earlier chunks may have
  // moved its centers even if the remaining moves contain no rotations.
  const start = gripAfter(sheet.orientation ?? DEFAULT_GRIP, sheet.moves.slice(0, offset).join(' '));
  const turns = answer.join(' ');
  const end = gripAfter(start, turns);
  const aligned = [grip, setup, turns, invertMoveString(end), start].filter(Boolean).join(' ');
  const stage = detectCfopStage(applyScramble(3, aligned));
  if (stage === 'pll') return { at, kind: end === grip ? 'solved' : 'rotated' } as const;
  if (oll && stage === 'oll') return { at, kind: 'oll' } as const;
  if (pair && (stage === 'f2l' || stage === 'oll')) return { at, kind: 'f2l' } as const;
  if (stage === 'oll') {
    for (const turn of ['U', "U'", 'U2']) {
      if (detectCfopStage(applyScramble(3, aligned + ' ' + turn)) === 'pll') {
        return { at, kind: 'auf', turn } as const;
      }
    }
  }
  return { at, kind: 'incomplete' } as const;
}

export function score(sheet: Sheet, speed: number, group: number | null, startAt = 0) {
  const [start, end] = group === null ? [0, sheet.moves.length] : bounds(sheet, group);
  // Include the transitions into and out of a hard chunk.
  const from = group === null ? startAt : Math.max(0, start - 1);
  const to = Math.min(sheet.moves.length, end + 1);
  const events: (Cue & { index: number; pass: number; until: number })[] = [];
  let ms = 0;
  const passes = group === null ? 1 : 3;
  const hold = Math.round(EVEN / speed);
  const reset = 650;
  for (let pass = 0; pass < passes; pass++) {
    for (let i = from; i < to; i++) {
      const move = sheet.moves[i];
      const accent = sheet.cuts.includes(i);
      // Hidden turns get a neutral tick. Pitch must not give away the direction.
      const covered = sheet.hidden.includes(sheet.cuts.findLastIndex(cut => cut <= i));
      const freq = covered ? 550 : move.includes('2') ? 880 : move.endsWith("'") ? 440 : 660;
      const last = i === to - 1;
      const until = ms + (last ? hold : Math.round(sheet.gaps[i] / speed));
      events.push({ index: i, pass: pass + 1, ms, until, tone: { freq, ms: 48 }, volume: accent ? .56 : .32 });
      ms = until + (last ? reset : 0);
    }
  }
  return { events, duration: ms - reset };
}

// An interval includes any pause before the next move. Hold the completed
// turn through that pause instead of stretching the rotation across it.
export function turnFraction(event: { ms: number; until: number }, now: number, speed: number) {
  const duration = Math.min(event.until - event.ms, Math.round(EVEN / speed));
  return Math.min(1, Math.max(0, (now - event.ms) / duration));
}
