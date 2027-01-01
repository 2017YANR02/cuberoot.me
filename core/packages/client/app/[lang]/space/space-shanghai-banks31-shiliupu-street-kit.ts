import { localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { planting } from './space-shanghai-banks31-shiliupu-xinyuan-garden';
import { plaza, type Plaza } from './space-shanghai-banks31-shiliupu-xinyuan-kit';

export const foot = .149;

export type StreetDetail = ShanghaiSite & { baseSite: string; maxDistance: number };
export type Street = ReturnType<typeof streetKit>;

type Axis = [x: number, z: number, angle: number];
// u increases west along Baidu Road. d > 0 is its northern sidewalk.
const baidu: Axis = [146.5, 3308.5, Math.atan2(43.4, -89.7)];

function streetKit(k: Plaza, anchor: Point, [originX, originZ, angle]: Axis) {
  const { frame, roof, pier, dark, warm } = k;
  const { hedge, planeTree } = planting(k);
  const paving = k.add(exteriorFinish(k.finish('Fine paving', 0x99978f, .041, .78, .084), 'terrace'));
  // Adjacent plots can share a surveyed baseline across intersecting roads.
  const f = localFace(originX - anchor[0], originZ - anchor[1], angle);
  function island(ring: Plan, y = foot, m: Members = paving) {
    k.foundation(ring.map(([u, d]) => planPoint(f, u, d)), y, m);
  }
  function walk(from: number, to: number, d: number, width: number, side: number) {
    const w = to - from, x = (from + to) / 2;
    const n = Math.ceil(w / 1.558);
    k.pavingBlock(f, dark, x, .019, d - side * .114, w, .452);
    k.pavingBlock(f, roof, x, foot + .0185, d, w, .237);
    box(f, dark, x, foot + .018, d + side * .261, w, .023, .067);
    for (let i = 0; i < n; i++) {
      const u = from + i * w / n;
      box(f, roof, u, foot + .004, d + side * (width / 2 + .092), .024, .016, width);
      if (i % 9 === 4) {
        box(f, dark, u, foot + .026, d + side * .521, .694, .031, .298);
        for (let j = -4; j <= 4; j++) box(f, frame, u + j * .077, foot + .048, d + side * .521, .026, .026, .306);
      }
    }
  }
  function lamp(u: number, d: number, turn: number, height = 5.433) {
    const g = shift(f, u, d, turn);
    k.pavingBlock(g, dark, 0, .7015, 0, .534, .529);
    frame.strut(g(0, .638), g(0, height), .161, 8);
    frame.strut(g(0, height - .414), g(0, height + .015, 1.019), .089, 6);
    box(g, frame, 0, height, .662, .233, .137, 1.476);
    box(g, dark, 0, height + .044, 1.416, .424, .17, .918);
    box(g, warm, 0, height - .057, 1.436, .367, .087, .845);
  }
  function groveTree(u: number, d: number, height: number, turn = 0, radius = .372 * height) {
    planeTree(shift(f, u, d, turn), u * .174 + d, height, radius);
  }
  function tree(u: number, d: number, w: number, depth: number, height: number, turn = 0, radius?: number) {
    const g = shift(f, u, d, turn);
    k.pavingBlock(g, roof, 0, .3705, 0, w, depth);
    box(g, hedge, 0, .453, 0, w - .193, .263, depth - .193);
    groveTree(u, d, height, turn, radius);
  }
  function plinth(face: Face, w: number, h: number, depth: number) {
    k.pavingBlock(face, roof, 0, h, depth / 3, w + .063, depth + .336);
    box(face, pier, 0, h - .037, depth / 2, w + .106, .139, depth + .321);
    box(face, dark, 0, h + .048, depth / 2, w + .142, .053, depth + .354);
  }
  return { ...k, f, island, walk, lamp, tree, groveTree, plinth, hedge, paving };
}

export function street(baseSite: string, key: string, requires: number[], anchor: Point,
  draw: (k: Street) => void, axis: Axis = baidu): StreetDetail {
  return {
    key, baseSite, requires, ways: [], maxDistance: 690,
    build(lots, material, font) {
      const k = streetKit(plaza(key, anchor, lots, material, font), anchor, axis);
      draw(k);
      return k.complete();
    },
  };
}
