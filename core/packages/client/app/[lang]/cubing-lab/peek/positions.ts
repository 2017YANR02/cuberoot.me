import { invertAlg } from '@cuberoot/shared/alg-transform';
import pll from '@cuberoot/shared/data/pll.json';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { allPllKeys, D_TURN_OPTIONS, randomElement as pick } from '@/lib/pll-helpers';
import { scrambleForCase } from '@/lib/scramble-generator';

export type Pll = keyof typeof pll;
export const names = Object.keys(pll) as Pll[];
export const faces = ['F', 'R', 'B', 'L'] as const;
export type Side = typeof faces[number];
export type Position = { name: Pll; stickers: Side[]; setup: string };
export type Comparison = { target: Position; other: Position };

// Each triplet runs left-to-right as viewed from outside its face. Both
// AUFs are necessary. The symmetric cases produce fewer distinct states.
function variants(name: Pll): Position[] {
  // The recognition trainer and the timer both start from the inverse solution.
  const setup = invertAlg(pll[name].noAuf);
  const turns = ['', 'U', 'U2', "U'"];
  const unique = new Map<string, Position>();
  for (const pre of turns) {
    for (const post of turns) {
      const sequence = [pre, setup, post].filter(Boolean).join(' ');
      const state = applyScramble(3, sequence);
      const stickers = faces.flatMap(face => state[face].slice(0, 3)) as Side[];
      const key = stickers.join('');
      if (!unique.has(key)) unique.set(key, { name, stickers, setup: sequence });
    }
  }
  return [...unique.values()];
}

export const positions = names.flatMap(variants);
export const slots = Array.from({ length: 12 }, (_, i) => i);
// F3 and R1 belong to one corner. The other four stickers plus either
// of those two distinguish all 284 non-skip positions without rotating.
export const frontRightSlots = slots.slice(0, 6);

// Store the two exact sticker patterns so the repeated exercise keeps the same
// diagnostic differences. A new version may change setup algorithms or ordering.
export type Confusion = [string, string];
export function findPosition(key: string) {
  return positions.find(p => p.stickers.join('') === key);
}

export function validConfusions(value: unknown): value is Confusion[] {
  const seen = new Set<string>();
  return Array.isArray(value) && value.length <= 5 && value.every(pair => {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(key => typeof key === 'string' && key.length === 12)) return false;
    const a = findPosition(pair[0]), b = findPosition(pair[1]);
    if (!a || !b || a.name === b.name) return false;
    const key = [a.name, b.name].sort().join('-');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function remember(confusions: Confusion[], a: Position, b: Position): Confusion[] {
  const entry: Confusion = [a.stickers.join(''), b.stickers.join('')];
  const sameCases = new Set([a.name, b.name]);
  return [entry, ...confusions.filter(pair => !pair.every(key => sameCases.has(findPosition(key)!.name)))].slice(0, 5);
}

export function draw(previous?: Position) {
  const name = pick(names);
  return pick(positions.filter(p => p.name === name && p !== previous));
}

// Recreate the trainer image relative to its centers. Whole-cube rotations
// and the player's chosen color scheme don't affect this pattern.
function originalPosition(pair: string[], angle: string) {
  if (!angle || angle.length > 8) return;
  const [name, rotation, dTurn, extra] = angle.split('/');
  if (extra !== undefined || !pair.includes(name) || !allPllKeys(pll).includes(name + '/' + rotation)
    || !D_TURN_OPTIONS.includes(dTurn)) return;
  const setup = scrambleForCase({ name, rotation, dTurn, crossColor: 'w', colorShift: 0 }, pll);
  const state = applyScramble(3, setup);
  const stickers = faces.flatMap(face => state[face].slice(0, 3).map(color =>
    faces.find(side => state[side][4] === color)));
  const original = findPosition(stickers.join(''));
  return original?.name === name ? original : undefined;
}

// A single difference on F or R outweighs all six hidden stickers. The
// secondary distance chooses the closest four-face view among ties.
function distance(a: Position, b: Position, preferFront: boolean) {
  return slots.reduce((sum, i) => sum + (a.stickers[i] === b.stickers[i] ? 0
    : preferFront && frontRightSlots.includes(i) ? 7 : 1), 0);
}

// For a self-picked pair neither angle is fixed. Break ties consistently
// so reversing the selection swaps the diagrams without changing the view.
export function closestPair(first: Pll, second: Pll): Comparison {
  const [a, b] = [first, second].sort();
  const left = positions.filter(p => p.name === a);
  const right = positions.filter(p => p.name === b);
  let target = left[0], other = right[0], best = Infinity;
  for (const x of left) for (const y of right) {
    const score = distance(x, y, true);
    if (score < best) {
      best = score;
      target = x;
      other = y;
    }
  }
  return target.name === first ? { target, other } : { target: other, other: target };
}

export function drillForCases(value: string, angle = '') {
  if (!value || value.length > 5) return null;
  const pair = value.split('-');
  if (pair.length > 2 || pair[0] === pair[1] || !pair.every(name => names.some(key => key === name))) return null;
  const source = originalPosition(pair, angle);
  const target = source ?? pick(positions.filter(p => p.name === pair[0]));
  const rival = pair.find(name => name !== target.name);
  const others = positions.filter(p => rival ? p.name === rival : p.name !== target.name);
  const gap = (p: Position) => distance(target, p, !!source);
  const closest = Math.min(...others.map(gap));
  const nearest = others.filter(p => gap(p) === closest);
  const other = source ? nearest[0] : pick(nearest);
  return { ...retry(target, other), original: source ? { target, other } : undefined };
}

// Rotate the same confusing pair together. This preserves the exact visual
// difference under a new U alignment and a cyclic shift of the side colors.
export function retry(a: Position, b: Position) {
  const shift = pick([3, 6, 9]);
  const shifted = (p: Position, i: number, delta: number) => {
    const side = p.stickers[(i + shift) % 12];
    return faces[(faces.indexOf(side) + delta) % 4];
  };
  const recolor = pick([0, 1, 2, 3].filter(delta =>
    [a, b].every(p => slots.some(i => shifted(p, i, delta) !== p.stickers[i]))));
  const rotate = (p: Position) => {
    const stickers = slots.map(i => shifted(p, i, recolor));
    return positions.find(other => other.name === p.name && stickers.every((c, i) => other.stickers[i] === c))!;
  };
  const pair = [rotate(a), rotate(b)];
  const target = pick(pair);
  return { target, other: pair[0] === target ? pair[1] : pair[0] };
}

export function repeatedCorner(shown: number[]) {
  const last = shown.at(-1);
  if (last === undefined || last % 3 === 1) return null;
  const adjacent = (last + (last % 3 === 0 ? 11 : 1)) % 12;
  return shown.includes(adjacent) ? [adjacent, last] : null;
}

export type SideRelation = 'same' | 'opposite' | 'adjacent';
export function sideRelation(a: Side, b: Side): SideRelation {
  const distance = Math.abs(faces.indexOf(a) - faces.indexOf(b));
  return distance === 0 ? 'same' : distance === 2 ? 'opposite' : 'adjacent';
}

// Find a second sticker that makes the difference recognizable without
// memorizing absolute colors. A rule only transfers if the other PLL
// cannot show that relation at these coordinates in any orientation.
export function compareSticker(a: Position, b: Position, i: number, available: number[]) {
  if (!available.includes(i) || a.stickers[i] === b.stickers[i]) return;
  const candidates = available.flatMap(j => {
    if (i === j || repeatedCorner([i, j])) return [];
    const relation = (p: Position) => sideRelation(p.stickers[i], p.stickers[j]);
    const left = relation(a), right = relation(b);
    if (left === right) return [];
    const onlyLeft = !positions.some(p => p.name === b.name && relation(p) === left);
    const onlyRight = !positions.some(p => p.name === a.name && relation(p) === right);
    return [{
      j, left, right, onlyLeft, onlyRight,
      unique: Number(onlyLeft) + Number(onlyRight),
      sameFace: Math.floor(j / 3) === Math.floor(i / 3),
      unchanged: a.stickers[j] === b.stickers[j],
    }];
  });
  const best = candidates.sort((x, y) => y.unique - x.unique || Number(y.sameFace) - Number(x.sameFace)
    || Number(y.unchanged) - Number(x.unchanged) || Math.abs(x.j - i) - Math.abs(y.j - i))[0];
  if (!best) return;
  // Even when the two pictured relations are decisive, both cases may
  // share the third relation at other angles. Report all three explicitly.
  const patterns = positions.filter(p => p.name === a.name || p.name === b.name);
  const outcomes = (['same', 'opposite', 'adjacent'] as const).map(relation => ({
    relation,
    cases: [...possible(patterns.filter(p => sideRelation(p.stickers[i], p.stickers[best.j]) === relation))],
  }));
  return { ...best, outcomes };
}

export function matching(target: Position, shown: number[]) {
  return positions.filter(p => shown.every(i => p.stickers[i] === target.stickers[i]));
}

export function possible(states: Position[]) {
  return new Set(states.map(p => p.name));
}

// Minimise the worst number of surviving *cases*, then the expected count
// if each remaining position is equally likely. Never read the hidden target.
export function recommend(states: Position[], shown: number[], available = slots) {
  const scores = available.filter(i => !shown.includes(i)).map(i => {
    const buckets = faces.map(face => states.filter(p => p.stickers[i] === face));
    const counts = buckets.map(b => possible(b).size);
    return {
      i, worst: Math.max(...counts),
      cost: counts.reduce((sum, count, j) => sum + count * buckets[j].length, 0),
      collisions: buckets.reduce((sum, b) => sum + b.length ** 2, 0),
    };
  });
  return scores.sort((a, b) => a.worst - b.worst || a.cost - b.cost || a.collisions - b.collisions)[0];
}

// Hide a single clue and look for actual rival positions, including all AUFs.
// Other colors of the same PLL cannot explain why this clue was necessary.
export function withoutClue(target: Position, proof: number[], hidden: number, compare?: Position) {
  const alternatives = matching(target, proof.filter(i => i !== hidden))
    .filter(p => p.name !== target.name && (!compare || p.name === compare.name));
  return {
    names: [...possible(alternatives)],
    colors: [...new Set(alternatives.map(p => p.stickers[hidden]))],
  };
}

// Distinguish the target from every orientation of each competing case.
// Prefer the player's own reveals when several shortest proofs tie.
export function review(target: Position, shown: number[], guess: Pll, compare?: Position, available = slots) {
  const mask = (indices: number[]) => indices.reduce((bits, i) => bits | (1 << i), 0);
  const others = positions.filter(p => p.name !== target.name).map(p => {
    const changes = available.filter(i => p.stickers[i] !== target.stickers[i]);
    return { p, changes, bits: mask(changes), seen: changes.filter(i => shown.includes(i)).length };
  });
  const seen = shown.filter(i => available.includes(i));
  const ordered = [...seen, ...available.filter(i => !seen.includes(i))];
  function proof(bits: number, start: number, left: number, rivals: typeof others): number | null {
    if (!left) return rivals.every(other => other.bits & bits) ? bits : null;
    for (let i = start; i <= ordered.length - left; i++) {
      const result = proof(bits | (1 << ordered[i]), i + 1, left - 1, rivals);
      if (result !== null) return result;
    }
    return null;
  }
  function shortest(known: number[], rivals: typeof others) {
    const start = mask(known);
    for (let size = 0; size <= ordered.length - known.length; size++) {
      const bits = proof(start, known.length, size, rivals);
      if (bits !== null) return available.filter(i => (bits & (1 << i)) && !(start & (1 << i)));
    }
    return [];
  }
  // Given the actual case after the reveal, complete the player's own clues.
  // In a two-case drill all orientations of the other case are still possible.
  const rivals = compare ? others.filter(other => other.p.name === compare.name) : others;
  // The learner is choosing a case, not an exact angle. Show a rival that
  // fits the clues whenever one exists, preferring the original angle on ties.
  const near = rivals.filter(({ p }) => guess === target.name || p.name === guess)
    .sort((a, b) => a.seen - b.seen || Number(b.p === compare) - Number(a.p === compare)
      || a.changes.length - b.changes.length)[0];
  return { proof: shortest([], rivals), extra: shortest(seen, rivals), near };
}
