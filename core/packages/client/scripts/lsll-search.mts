// Last-slot meet-in-the-middle enumeration. Uses the site's Kociemba-indexed
// cubie model. All search data lives in one small, transient prefix index.
import { createRequire } from 'node:module';
import type { LsllState } from '../lib/lsll/cube333';
const require = createRequire(import.meta.url);
const { applyAlg, solvedCube, extractLsll } =
  require('../lib/lsll/cube333.ts') as typeof import('../lib/lsll/cube333');
const moves = [...'URFDLB'].flatMap(f => [f, f + '2', f + "'"]);
const inverse = (i: number) => i + 2 - 2 * (i % 3);
const face = (i: number) => Math.floor(i / 3);

export function enumerateSlotWords(
  record: (state: LsllState, alg: string, depth: number) => void,
  done: (depth: number) => boolean,
) {
  // Both halves must move the three solved corners and seven solved edges
  // to identical positions AND orientations. Each piece has 24 possibilities.
  const next = moves.map(move => {
    const s = applyAlg(solvedCube(), move);
    return [3, 2].map(n => Array.from({length: 24}, (_, code) => {
      const p = (n === 3 ? s.cp : s.ep).indexOf(Math.floor(code / n));
      return n * p + (code + (n === 3 ? s.co : s.eo)[p]) % n;
    }));
  });
  const home = [15, 18, 21, 8, 10, 12, 14, 18, 20, 22];
  const keyOf = (a: number[]) => a.reduce((key, x) => key * 24 + x, 0); // 24^10 < 2^53
  const solvedKey = keyOf(home);
  const split = 5;
  // A packed base-19 path uses digits 1..18. Never collapse equal keys:
  // distinct paths to the same fixed pieces can act differently on the slot.
  const heads = new Uint32Array(1 << 20);
  const keys = new Float64Array(600000);
  const words = new Uint32Array(keys.length);
  const links = new Uint32Array(keys.length);
  let count = 0;
  function bucket(k: number) {
    return Math.imul(k ^ Math.floor(k / 2 ** 32), 0x9e3779b1) >>> 12;
  }
  function decode(word: number) {
    const path: number[] = [];
    while (word) { path.push(word % 19 - 1); word = Math.floor(word / 19); }
    return path.reverse();
  }

  function emit(left: number, right: number, depth: number) {
    // setup = left followed by inverse(right). Apply it to each goal.
    const a = decode(left), b = decode(right);
    const setup = [...a, ...b.slice().reverse().map(inverse)].map(i => moves[i]).join(' ');
    const result = extractLsll(applyAlg(solvedCube(), setup));
    if (!('state' in result)) throw Error(setup);
    const s = result.state;
    const alg = [...b, ...a.reverse().map(inverse)].map(i => moves[i]).join(' ');
    record(s, alg, depth);
  }

  function visit(depth: number, build: boolean) {
    const stack = [home, ...Array.from({length: depth}, () => Array<number>(10))];
    function walk(level: number, last: number, word: number) {
      const pos = stack[level];
      if (level === depth) {
        const key = keyOf(pos), hash = bucket(key);
        if (build) {
          if (key === solvedKey) emit(word, 0, depth);
          if (depth === split) {
            if (++count >= keys.length) throw Error('Prefix capacity exceeded');
            keys[count] = key; words[count] = word;
            links[count] = heads[hash]; heads[hash] = count;
          }
        } else {
          for (let i = heads[hash]; i; i = links[i]) {
            if (keys[i] === key && face(words[i] % 19 - 1) !== last) emit(words[i], word, split + depth);
          }
        }
        return;
      }
      // Consecutive equal faces reduce. Opposite faces commute. Outer U
      // turns are free at the start and preserve every target at the end.
      for (let i = level ? 0 : 3; i < 18; i++) {
        const f = face(i);
        if (f === last || last === f + 3) continue;
        const out = stack[level + 1], [corner, edge] = next[i];
        for (let j = 0; j < 10; j++) out[j] = (j < 3 ? corner : edge)[pos[j]];
        walk(level + 1, f, word * 19 + i + 1);
      }
    }
    walk(0, -1, 0);
  }
  // Every shortest word longer than five splits as A B^-1 at turn five.
  // Both halves can be normalized internally without changing the product.
  // A same-face join would shorten the word. Since we visit complete depths
  // in increasing order, the first hit for each (case, goal) is minimal.
  for (let d = 0; d <= split; d++) visit(d, true);
  for (let d = 1; d <= 7; d++) {
    visit(d, false);
    if (done(split + d)) break;
  }
}
