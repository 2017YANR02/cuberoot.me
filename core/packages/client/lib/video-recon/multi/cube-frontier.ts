import type { Turn } from './geometry';

type State = { state: Uint8Array };

/** Compare paths at the same observation, before selecting an end-to-end
 * winner. A key is only a lookup aid. Keep all paths with that key, then
 * compare the complete board (and the pose, if the caller encodes it). */
export function meetFrontiers<T extends State, K>(
  forward: readonly T[], backward: readonly T[], key: (node: T) => K,
  score: (f: T, b: T) => number, rotations?: readonly Turn[],
) {
  const reverse = new Map<K, T[]>();
  for (const b of backward) {
    const k = key(b), group = reverse.get(k);
    if (group) group.push(b);
    else reverse.set(k, [b]);
  }
  let best: { f: T; b: T; rotation: number; score: number } | undefined;
  let matches = 0;
  for (const f of forward) {
    const group = reverse.get(key(f));
    if (!group) continue;
    for (const b of group) {
      if (f.state.length !== b.state.length) continue;
      const rotation = rotations
        ? rotations.findIndex(g => b.state.every((value, j) => f.state[g.to[j]] === value))
        : f.state.every((value, j) => b.state[j] === value) ? 0 : -1;
      if (rotation < 0) continue;
      matches++;
      const value = score(f, b);
      if (!best || value > best.score) best = { f, b, rotation, score: value };
    }
  }
  return { best, matches };
}

/** Normalise the board by one uniquely coloured corner. The corner is
 * present on even cubes, too. This avoids 24 copies of every large board. */
export function orientedBoardKey(rotations: readonly Turn[], order: number) {
  const n = order, face = n * n;
  // URF in row-major URFDLB order. Locate the white/red/green corner.
  const up = face - 1, right = face, front = 2 * face + n - 1;
  const cache = new WeakMap<Uint8Array, string>();
  return ({ state }: State) => {
    let key = cache.get(state);
    if (key !== undefined) return key;
    const orientation = rotations.find(({ to }) =>
      state[to[up]] === 0 && state[to[right]] === 1 && state[to[front]] === 2);
    if (!orientation) throw new Error('Missing reference corner');
    const canonical = new Uint8Array(state.length);
    for (let i = 0; i < state.length; i++) canonical[i] = state[orientation.to[i]];
    key = String.fromCharCode(...canonical);
    cache.set(state, key);
    return key;
  };
}

