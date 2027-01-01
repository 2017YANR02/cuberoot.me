import { front, length, localFace, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { gate, gateKey, renminCorners, shops } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { wutongSign } from './space-shanghai-banks31-shiliupu-wutong-sign';

const anchor: Point = [-687.8, 2688.7];
const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
const height = .077;
const streetLine: Plan = [
  [-714.244, 2644.386], [-708.888, 2648.039], [-685.375, 2672.039],
  [-666.763, 2699.183], [-656.907, 2728.237],
];
const trees = [[], [.164, .764], [.296, .781], [.31]];

function planter(k: Street, f: Face, h: number, r: number) {
  k.pavingBlock(f, k.roof, 0, .373, 0, 1.389, 1.198);
  box(f, k.hedge, 0, .392, 0, 1.247, .081, 1.053);
  for (const s of [-1, 1]) {
    box(f, k.pier, 0, .399, s * .58, 1.431, .119, .153);
    box(f, k.pier, s * .632, .399, 0, .161, .119, 1.035);
  }
  const [x,,z] = f(0, 0);
  k.groveTree(x, z, h, x * .79, r);
}

function kerb(k: Street, f: Face, w: number, i: number) {
  const n = Math.ceil(w / 1.182);
  for (let j = 0; j < n; j++) {
    const x = w * ((j + .5) / n - .5);
    box(f, k.roof, x, .039, -.057, w / n - .021, .133, .161);
    if (j % 9 === 4) {
      const g = shift(f, x, -.367);
      box(g, k.dark, 0, height, 0, .761, .019, .33);
      for (let m = -4; m <= 4; m++) box(g, k.roof, m * .078, height + .013, 0, .041, .033, .31);
    }
    const d = i === 3 ? 1.836 : i === 2 ? 3.169 : 3.427;
    box(f, k.roof, x, height + .002, -d / 2 - .549, .022, .012, d);
  }
  for (const t of trees[i]) {
    const g = shift(f, (.5 - t) * w, i === 3 ? -1.519 : -1.874);
    planter(k, g, i === 3 ? 5.763 : 6.524 + .919 * t, i === 3 ? 1.227 : 1.467);
  }
  if (i < 1) return;
  const g = shift(f, (.5 - [.5, .512, .066, .459][i]) * w, -.682);
  k.pavingBlock(g, k.dark, 0, .744, 0, .253, .261);
  k.frame.strut(g(0, .726), g(0, 5.168), .103, 7);
  k.frame.strut(g(0, 4.674), g(0, 5.162, -.867), .095, 6);
  box(g, k.dark, 0, 5.208, -.776, .229, .113, 1.617);
  box(g, k.warm, 0, 5.139, -1.043, .197, .049, .751);
}

function apron(k: Street, lot: Plan, i: number) {
  const f = front(lot[i], lot[i + 1]);
  const w = length(lot[i], lot[i + 1]);
  const depth = i === 17 ? 1.968 : 2.486;
  const m = Math.max(2, Math.round(w / 1.041));
  for (let j = 0; j < m; j++) {
    const x = ((j + .5) / m - .5) * w;
    box(f, k.roof, x, height + .012, depth / 2, w / m - .018, .046, depth);
    for (const s of [-1, 1]) box(f, k.paving, x, height + .026, (.5 + .25 * s) * depth,
      w / m - .039, .04, .5 * depth - .019);
  }
}

export const renminStreet = street(gateKey, 'shiliupuRenminVerge', [gate, ...shops], anchor, k => {
  const houses = shops.map(way => k.outline(way));
  const old = k.outline(gate).map(([x, z]): Point => [x + anchor[0], z + anchor[1]]);
  const row = renminCorners(gate, old).map(local);
  const wall = [...houses[0].slice(1, 4), ...houses.slice(1).map(p => p[1]),
    ...row.slice(16), ...row.slice(0, 12)];
  const edge = streetLine.map(local);
  const inside = edge.map((_, i) => offsetPoint(edge, i, .537));
  k.island([...edge, ...wall.slice().reverse()], height, k.paving);
  k.slab([...edge, ...inside.reverse()], height - .02, .039, k.roof);
  edge.slice(1).forEach((p, i) => kerb(k, front(edge[i], p), length(edge[i], p), i));
  for (const i of [2, 6, 10, 17]) apron(k, row, i);
  wutongSign(k, localFace(...local([-658.833, 2727.342]), Math.atan2(-4.9, 20.4)));
}, [anchor[0], anchor[1], 0]);
