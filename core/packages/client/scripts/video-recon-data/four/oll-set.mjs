import { readFileSync, writeFileSync } from 'node:fs';
import { cube, G, turns } from './turns.mjs';
const move = [null, ...cube.turns.filter((t) => !t.rotation && !t.setupOnly)];
const ids = new Map(move.slice(1).map((t, j) => [t.token, j + 1]));
const signatures = new Map(move.slice(1).map((t, j) => [t.to.join(','), j + 1]));
const opp = move.map((t) => (t ? ids.get(t.inverse.replace(/2'$/, '2')) : 0));
function conjugate(g, id) {
  const p = new Uint8Array(96),
    m = move[id];
  for (let j = 0; j < 96; j++) p[g[j]] = g[m.to[j]];
  return signatures.get(p.join(','));
}
function normalized(tokens) {
  let group = Uint8Array.from(cube.solved.keys()),
    vars = [];
  for (let word of cube.parse(tokens)) {
    let op = turns.get(word);
    if (op.rotation) {
      let q = group.slice();
      for (let i = 0; i < 96; i++) q[op.to[i]] = group[i];
      group = q;
    } else vars.push(conjugate(group, ids.get(word)));
  }
  return vars;
}
const mirrored = Uint8Array.from(
  cube.slots.map((s) =>
    cube.slots.findIndex((q) => q.center.every((v, j) => v === s.center[j] * (j === 0 ? -1 : 1))),
  ),
);
const maps = [...G.map((g) => g.to), ...G.map((g) => Uint8Array.from(g.to, (k) => mirrored[k]))];
const orient = maps.map((g) => move.map((m, i) => (m ? conjugate(g, i) : 0)));
const pattern = "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'";
const flip = normalized(pattern);
const inversed = (w) =>
  w
    .slice()
    .reverse()
    .map((k) => opp[k]);
const outerFaces = Array.from('URFDLB', (f) => [ids.get(f), ids.get(f + "'"), ids.get(f + '2')]);
const follow = (state, seq) => {
  let t = state;
  for (const k of seq) {
    const m = move[k],
      newState = new Uint8Array(96);
    for (let i = 0; i < 96; i++) newState[m.to[i]] = t[i];
    t = newState;
  }
  return t;
};
const below = outerFaces.map((_, f) => {
  const n = cube.slots[f * 16].normal;
  return cube.slots.flatMap(({ center }, i) => (center.reduce((s, v, k) => s + v * n[k], 0) < 1 ? [i] : []));
});
const f2l = (state, f) => below[f].every((i) => state[i] === state[(i >> 4) * 16 + 5]);
const done = (state, f) =>
  f2l(state, f) && state.slice(f * 16, f * 16 + 16).every((x) => x === state[f * 16 + 5]);
export const bottomLayerComplete = (s) => outerFaces.findIndex((_, f) => f2l(s, f));
export function makeOLL(initial, catalog, path) {
  const start = Uint8Array.from(initial, Number),
    face = bottomLayerComplete(start);
  if (face < 0) throw Error('Missing F2L');
  const rows = readFileSync(catalog, 'utf8')
    .trim()
    .split('\n')
    .map((l) => l.split(' '))
    .filter((r) => r[0] === 'oll')
    .map((r) => inversed(r.slice(2).map(Number)));
  const options = new Map();
  const save = (w) => {
    const k = w.join(' ');
    options.set(k, w.map((k) => move[k].token).join(' '));
  };
  const applyOLL = (s, prefix) => {
    const u = bottomLayerComplete(s);
    if (u < 0) return;
    if (done(s, u)) {
      save(prefix);
      return;
    }
    for (const a of [0, ...outerFaces[u]]) {
      const q = a ? follow(s, [a]) : s;
      for (const map of orient) {
        if (!outerFaces[u].includes(map[ids.get('U')])) continue;
        for (const r of rows) {
          const seq = r.map((k) => map[k]),
            v = follow(q, seq);
          let top = bottomLayerComplete(v);
          if (top >= 0 && done(v, top)) save([...prefix, ...(a ? [a] : []), ...seq]);
        }
      }
    }
  };
  applyOLL(start, []);
  for (const a of [0, ...outerFaces[face]])
    for (const map of orient) {
      if (!outerFaces[face].includes(map[ids.get('U')])) continue;
      for (const w of [flip, inversed(flip)]) {
        const seq = [...(a ? [a] : []), ...w.map((i) => map[i])];
        const s = follow(start, seq);
        applyOLL(s, seq);
      }
    }
  writeFileSync(path, [...options.keys()].join('\n') + '\n');
  writeFileSync(path + '.tokens', [...options.values()].join('\n') + '\n');
  return options.size;
}
