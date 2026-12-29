import { CORNER_STEP, EDGE_STEP } from '@cuberoot/puzzle-solvers/cross-trainer/model';
import { FACE_NAMES, INV_MOVE } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { coordinate, cross, home, locationAt, slots, type Slot, type State } from './geometry';
import { approaches, links, unmatched, type Link } from './contacts';
import { triggers } from './insertions';

type Path = { coords: number[]; moves: number[] };

// A small vocabulary of endings for the last three turns. The same six
// coordinates have to match, including the orientation of every piece.
function key(p: number[]) {
  return ((((p[0] * 24 + p[1]) * 24 + p[2]) * 24 + p[3]) * 24 + p[4]) * 24 + p[5];
}
const same = (a: number | undefined, b: number | undefined) => a !== undefined && b !== undefined && Math.floor(a / 3) === Math.floor(b / 3);
function move(p: number[], m: number) {
  const e = EDGE_STEP[m];
  return [e[p[0]], e[p[1]], e[p[2]], e[p[3]], e[p[4]], CORNER_STEP[m][p[5]]];
}
const endings = new Map<Slot, Map<number, number[]>>();
function shortFinish(slot: Slot) {
  const cached = endings.get(slot);
  if (cached) return cached;
  const patterns = new Map<number, number[]>();
  let layer: Path[] = [{ coords: [...cross, slot.edge, slot.corner].map(home), moves: [] }];
  patterns.set(key(layer[0].coords), []);
  for (let depth = 1; depth <= 3; depth++) {
    const next: Path[] = [];
    for (const path of layer) for (let m = 0; m < 18; m++) {
      if (same(m, path.moves[0])) continue;
      const coords = move(path.coords, m);
      const code = key(coords);
      if (patterns.has(code)) continue;
      const moves = [INV_MOVE[m], ...path.moves];
      patterns.set(code, moves);
      if (depth < 3) next.push({ coords, moves });
    }
    layer = next;
  }
  endings.set(slot, patterns);
  return patterns;
}

/** Project the student's chosen block onto the six relevant pieces.
 * Only the face carrying its unmatched sticker can break the block. */
function blockSearch(start: State, link: Link, moves: number[]) {
  const { slot } = link;
  const target = [...cross, slot.edge, slot.corner];
  const root = moves.reduce(move, target.map(id => coordinate(start, id)));
  const finish = shortFinish(slot);
  const extra = unmatched(link);
  const split = Array.from({ length: 24 }, (_, c) => FACE_NAMES.indexOf(locationAt(c, true)[extra]));
  function step(before: number[], m: number) {
    if (Math.floor(m / 3) === split[before[5]]) return;
    return move(before, m);
  }
  function ending(p: number[], prev: number | undefined, left: number) {
    const rest = finish.get(key(p));
    if (!rest || rest.length > left || same(prev, rest[0])) return;
    for (const m of rest) {
      const next = step(p, m);
      if (!next) return;
      p = next;
    }
    return rest;
  }
  return { root, step, ending };
}

/** A short alternative to a learner's own finish. Search at most four
 * turns from an already joined block, then look up the final three.
 * Full replay in the caller decides whether an edit may be taught. */
export function finishBlock(start: State, link: Link, prefix: number[], limit: number, offer: (moves: number[]) => void) {
  const { root, step, ending } = blockSearch(start, link, prefix);
  const max = Math.min(limit, prefix.length + 7);
  const path = prefix.slice();
  let found = 0;
  function visit(p: number[], depth: number) {
    const prev = path.at(-1);
    const left = depth - path.length;
    const rest = ending(p, prev, left);
    if (rest) {
      if (depth === first || rest.length === left) {
        found++;
        offer([...path, ...rest]);
      }
      return;
    }
    if (left <= 3) return;
    for (let m = 0; m < 18 && found < 32; m++) {
      if (same(prev, m)) continue;
      const next = step(p, m);
      if (!next) continue;
      path.push(m);
      visit(next, depth);
      path.pop();
    }
  }
  // Spend the sample cap on short finishes before expanding long
  // branches. Face enumeration order must not hide a four-turn finish.
  const first = Math.min(max, prefix.length + 3);
  for (let depth = first; depth <= max && found < 32; depth++) visit(root, depth);
}

const aligned = cross.map(id => {
  const d = new Int8Array(24).fill(-1);
  for (const m of [9, 10, 11]) d[EDGE_STEP[m][home(id)]] = m;
  d[home(id)] = 0;
  return d;
});

/** Build forwards from the piece the student spotted. No shortest
 * solution is used as input. Keep the connection through EVERY turn,
 * add one small goal at a time, and stop when a short finish fits. */
export function buildBlocks(start: State, limit: number, fixed: Slot[] | undefined,
  offer: (moves: number[], target: Slot[]) => void) {
  const candidates = links.filter(b => (fixed ?? slots).includes(b.slot))
    .flatMap(link => approaches(start, link).map(moves => ({ link, moves })));
  const easy = candidates.some(c => c.moves.length < 2);
  const perOpening = Math.min(480, Math.floor(1600 / Math.max(1, candidates.filter(c => !easy || c.moves.length < 2).length)));
  for (const { link, moves } of candidates) {
    if (moves.length > limit || (easy && moves.length === 2)) continue;
    const { slot } = link;
    const { root, step, ending } = blockSearch(start, link, moves);
    const seen = new Map<number, number>();
    let count = 0, visits = 0;
    const path = moves.slice();
    const middle = home(slot.edge), corner = home(slot.corner);
    function visit(p: number[]) {
      if (count >= 16 || visits >= perOpening) return;
      const code = key(p);
      if ((seen.get(code) ?? Infinity) <= path.length) return;
      seen.set(code, path.length);
      visits++;
      const rest = ending(p, path.at(-1), limit - path.length);
      if (rest) { offer([...path, ...rest], [slot]); count++; return; }
      if (path.length + 3 >= limit) return;
      const before = aligned.map((d, i) => d[p[i]]);
      const firstEdge = before.every(b => b < 0);
      // Choose a cross edge to drop, a second half to place, or a group
      // to line up. Keep any edges already in order, even before a final D.
      function progress(next: number[]) {
        if ((p[4] === middle && next[4] !== middle) || (p[5] === corner && next[5] !== corner)) return false;
        let gain = (p[4] !== middle && next[4] === middle) || (p[5] !== corner && next[5] === corner);
        for (let i = 0; i < 4; i++) {
          const d = aligned[i][next[i]], was = before[i];
          if (was === 0 && d !== 0) return false;
          if (was !== 0 && d === 0) gain = true;
          if (was < 0 && d >= 0 && firstEdge) gain = true;
          for (let j = 0; j < i; j++) {
            const paired = d >= 0 && aligned[j][next[j]] === d;
            if (was >= 0 && was === before[j]) { if (!paired) return false; }
            else if (paired) gain = true;
          }
        }
        return gain;
      }
      const earlier = path.at(-1);
      const first = EDGE_STEP.map((_, m) => same(earlier, m) ? undefined : step(p, m));
      for (const [m, a] of first.entries()) {
        if (!a || !progress(a)) continue;
        path.push(m); visit(a); path.pop();
      }
      for (const [m, a] of first.entries()) {
        if (!a || count >= 16 || visits >= perOpening) continue;
        for (let n = 0; n < 18; n++) {
          if (same(m, n)) continue;
          const b = step(a, n);
          if (!b || !progress(b)) continue;
          path.push(m, n); visit(b); path.length -= 2;
        }
      }
      for (const [x, u, y] of triggers) {
        const a = first[x], b = a && step(a, u), end = b && step(b, y);
        if (!end || !progress(end)) continue;
        path.push(x, u, y); visit(end); path.length -= 3;
      }
    }
    visit(root);
  }
}
