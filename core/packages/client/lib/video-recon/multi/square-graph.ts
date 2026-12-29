import { capDepth, keyOf, ringMask, shapeDepth, shift, shifts, solved } from './square-state';

interface Branch {
  state: Uint8Array;
  incoming: { prev: Branch; a: number; b: number }[];
  paths: number;
}
interface Bridge { left: Branch; right: Branch; a: number; b: number }
interface Match { cuts: number; oriented: number; bridges: Bridge[]; paths: number }
export interface Vertex {
  state: Uint8Array;
  incoming: Arc[];
}
export interface Arc {
  origin: Vertex;
  dest: Vertex;
  a: number;
  b: number;
  /** State after the layer turn and before the following slash. */
  after: Uint8Array;
}
export interface PathGraph {
  root: Vertex;
  sink: Vertex;
  layers: Arc[][];
  oriented: number;
  paths: number;
}

// Bounded specialist pass for shape-first solves. A recording outside
// this model goes back to the general pixel search.
const MAX_VERTICES = 16_000;
const MAX_LINKS = 150_000;
const MAX_ARCS = 6_000;

function advance(frontier: Branch[], reverse: boolean, remaining: number) {
  const next = new Map<string, Branch>();
  let links = 0;
  for (const node of frontier) {
    const state = node.state;
    const shape = reverse ? 0 : shapeDepth(state);
    const cap = shape ? Infinity : capDepth(state);
    if (!reverse && !cap) continue;
    const top = shifts[ringMask(state, 0)], bottom = shifts[ringMask(state, 12)];
    for (const a of top) for (const b of bottom) {
      const moved = shift(state, a, b, true);
      if (reverse) {
        if (capDepth(moved) > remaining) continue;
      } else if (shape ? shapeDepth(moved) !== shape - 1 : capDepth(moved) !== cap - 1) continue;
      const key = keyOf(moved);
      let target = next.get(key);
      if (!target) {
        if (next.size >= MAX_VERTICES) return;
        target = { state: moved, incoming: [], paths: 0 };
        next.set(key, target);
      }
      if (++links > MAX_LINKS) return;
      target.incoming.push({ prev: node, a: reverse ? (12 - a) % 12 : a, b: reverse ? (12 - b) % 12 : b });
      target.paths += node.paths;
    }
  }
  return Array.from(next.values());
}

function first(state: Uint8Array, base: number) {
  let best = 0;
  for (let j = 1; j < 12; j++) {
    for (let k = 0; k < 12; k++) {
      const diff = state[base + (j + k) % 12] - state[base + (best + k) % 12];
      if (diff < 0) best = j;
      if (diff) break;
    }
  }
  return best;
}

function canonical(node: Branch) {
  const a = first(node.state, 0), b = first(node.state, 12);
  return { node, key: keyOf(shift(node.state, 12 - a, 12 - b)), a, b };
}

function match(forward: Branch[], reverse: Branch[], cuts: number, oriented: number) {
  const right = new Map<string, ReturnType<typeof canonical>[]>();
  for (const node of reverse) {
    const q = canonical(node);
    const group = right.get(q.key) ?? [];
    group.push(q);
    right.set(q.key, group);
  }
  const bridges: Bridge[] = [];
  let paths = 0;
  for (const left of forward) {
    const c = canonical(left);
    for (const r of right.get(c.key) ?? []) {
      if (bridges.length >= MAX_ARCS) return;
      bridges.push({ left, right: r.node, a: (12 + r.a - c.a) % 12, b: (12 + r.b - c.b) % 12 });
      paths += left.paths * r.node.paths;
    }
  }
  return bridges.length ? { cuts, oriented, bridges, paths } : undefined;
}

/** Convert only links that can join into a chronological graph. Each
 * complete path has one layer-turn interval between successive slices.
 * Scores and timing will come exclusively from the observed frames. */
function graph(match: Match): PathGraph | undefined {
  const { cuts, oriented, bridges, paths } = match;
  const layers: Arc[][] = Array.from({ length: cuts + 1 }, () => []);
  const vertices = layers.map(() => new Map<string, Vertex>());
  const sink: Vertex = { state: solved, incoming: [] };
  let count = 0;
  function vertex(state: Uint8Array, step: number) {
    const index = vertices[step], key = keyOf(state);
    let v = index.get(key);
    if (!v) { v = { state, incoming: [] }; index.set(key, v); }
    return v;
  }
  function add(state: Uint8Array, step: number, a: number, b: number) {
    const origin = vertex(state, step);
    const after = shift(state, a, b);
    const dest = step < cuts ? vertex(shift(after, 0, 0, true), step + 1) : sink;
    const edge = { origin, dest, a, b, after };
    layers[step].push(edge);
    dest.incoming.push(edge);
    count++;
  }
  const expanded = new Set<Branch>();
  function visit(node: Branch, step: number, reverse: boolean) {
    if (expanded.has(node)) return;
    expanded.add(node);
    for (const { prev, a, b } of node.incoming) {
      if (count > MAX_ARCS) break;
      if (reverse) {
        add(shift(node.state, 0, 0, true), step + 1, a, b);
        visit(prev, step + 1, true);
      } else {
        visit(prev, step - 1, false);
        add(prev.state, step - 1, a, b);
      }
    }
  }
  for (const bridge of bridges) {
    visit(bridge.left, oriented, false);
    visit(bridge.right, oriented, true);
    add(bridge.left.state, oriented, bridge.a, bridge.b);
    if (count > MAX_ARCS) return;
  }
  if (layers.some(layer => !layer.length)) return;
  return { root: layers[0][0].origin, sink, layers, oriented, paths };
}

/** Competing shortest shape and orientation paths meet a bounded set of
 * square-preserving final permutations at a ring rotation. The setup text
 * is never passed to the search. A miss cannot produce a solved verdict. */
export function squareGraphs(opening: Uint8Array, minCuts: number, maxCuts: number) {
  const graphs: PathGraph[] = [];
  const start = (state: Uint8Array): Branch[] => [{ state, incoming: [], paths: 1 }];
  const suffixes = new Map<number, Branch[]>();
  let forward: Branch[] | undefined = start(opening);
  for (let h = 0; h <= maxCuts && forward?.length; h++) {
    const oriented = forward.filter(node => !capDepth(node.state));
    if (oriented.length) {
      for (let cuts = maxCuts; cuts >= Math.max(minCuts, h); cuts--) {
        const depth = cuts - h;
        if (depth > 5 || cuts % 2 !== opening[24]) continue;
        let reverse = suffixes.get(depth);
        if (!reverse) {
          reverse = start(solved);
          for (let j = 1; j <= depth && reverse; j++) reverse = advance(reverse, true, depth - j);
          if (!reverse) continue;
          suffixes.set(depth, reverse);
        }
        const joined = match(oriented, reverse, cuts, h);
        if (!joined) continue;
        const candidate = graph(joined);
        if (candidate) graphs.push(candidate);
      }
    }
    forward = advance(forward, false, 0);
  }
  return graphs;
}
