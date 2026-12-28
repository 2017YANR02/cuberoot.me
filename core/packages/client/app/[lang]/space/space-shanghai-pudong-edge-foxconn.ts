import { block, type Point } from './space-shanghai-block';
import { blend, levelEdge, type Edge, type Lift } from './space-shanghai-loft';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import folds from './space-shanghai-north-folds.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Permasteelisa describes external ventilation at the window sills of the
// folded double skin. The projecting weather hood and throat are estimates.
// https://www.permasteelisagroup.com/project/shanghai-foxconn-plaza/
function sill(edge: Edge, hood: Members, throat: Members) {
  const { a, b, c, d, out } = edge;
  // Follow both inclined mullions. Reset at each storey because the V
  // reverses there. Leave the end cheeks clear of the aluminium uprights.
  const section = (u: number) => {
    const foot = blend(a, b, u), head = blend(c, d, u);
    const point = (h: number, depth: number) =>
      out(blend(foot, head, h / (head[1] - foot[1])), depth);
    return [point(.043, -.009), point(.142, .092), point(.193, -.009)];
  };
  const [lo, lip, hi] = section(.072);
  const [end, nose, top] = section(.928);
  throat.quad(lo, end, nose, lip);
  hood.quad(lip, nose, top, hi);
  throat.quad(hi, top, end, lo);
  hood.triangle(lo, lip, hi);
  hood.triangle(end, top, nose);
}

export const foxconnEdge: ShanghaiSite = {
  key: 'foxconnEdge',
  ways: [],
  requires: folds.foxconn.ways,
  build(lots, material) {
    const { anchor, parts } = folds.foxconn;
    const { g, finish, group } = block('Foxconn ventilated sills', anchor as Point, lots, material);
    const hood = new Members(g, finish('anodised hoods', 0xaebfc6, .58, .31, .048));
    const throat = new Members(g, finish('recessed air intakes', 0x364550, .31, .48, .014));
    for (const floor of parts as unknown as Lift[]) {
      if (floor.kind !== 'tower' && floor.kind !== 'podium') continue;
      // The two street elevations above the terrace and all three folded
      // podium faces. Exclude single-skin slots and tapered end panels.
      for (const [i, [, nz, count, , skin]] of floor.front.entries()) {
        if (!skin.startsWith('fxFold') || count !== 1) continue;
        if (floor.kind === 'tower' && nz < 0) continue;
        sill(levelEdge(floor, i), hood, throat);
      }
    }
    hood.flush();
    throat.flush();
    return group();
  },
};

// The completed tower has projecting V crests and deep, straight reveals.
// https://www.krisyaoartech.com/en/projects/corporate/Foxconn-Headquarters-Shanghai
// https://www.xrksf.com/community/tiezi/0c25ccd8-8a4d-43f5-a8ee-a58d098bad7f/419eeafe-501f-4b92-ab89-c69cc48ac56b.pdf#page=51
// Estimated folded cover sections. The original mullions, sill ventilators
// and the inset window wall all remain in the Blender tile.
export const foxconnFacadeDetail: ShanghaiSite = {
  key: 'foxconnFacadeDetail',
  ways: [],
  requires: folds.foxconn.ways,
  build(lots, material) {
    const { anchor, parts, trim } = folds.foxconn;
    const { g, finish, group } = block('Foxconn folded caps', anchor as Point, lots, material);
    const rails = trim.find(t => t.id === 'fox-v-rails')!;
    const jambs = trim.find(t => t.id === 'fox-recess-rails')!;
    const face = new Members(g, finish('satin crests', rails.color, .44, .4, .112));
    const edge = new Members(g, finish('graphite returns', jambs.color, .37, .46, .068));
    const tower = parts.find(p => p.kind === 'tower')! as unknown as Lift;
    const lower = tower.y[0];
    // The four-pane central slot provides a normal for each full elevation.
    // Measure from the outer lip, not from the glass 950 mm behind it.
    const sides = tower.front.flatMap(([nx, nz, count, , skin], i) => {
      if (skin !== 'fxInner' || count !== 4) return [];
      const [x, z] = tower.base[i - 1];
      return [{ nx, nz, depth: ([u, , v]: Vec3) => nx * (u - x) + nz * (v - z) }];
    });
    function wrap(rail: Vec3[], crest: boolean) {
      const side = sides.find(s => rail.every(p => Math.abs(s.depth(p)) < .21));
      if (!side || rail[rail.length - 1][1] <= lower) return;
      // Keep the negative folds open. The oblique strips reach the corner
      // posts through a short tapered pane at either end of the V.
      if (crest && !rail.some(p => side.depth(p) > .15)) return;
      const { nx, nz } = side;
      const profile: Point[] = crest
        ? [[-.04, .028], [-.06, .059], [0, .104], [.06, .059], [.04, .028]]
        : [[-.064, .014], [-.111, .093], [0, .175], [.111, .093], [.064, .014]];
      // Stop at the terrace. Below it the original podium steel supports
      // the inclined canopy cables and keeps the glass entrances clear.
      const path = rail.filter(p => p[1] >= lower);
      if (path[0][1] > lower && rail[0][1] < lower) {
        const start = rail[rail.length - path.length - 1], end = path[0];
        path.unshift(blend(start, end, (lower - start[1]) / (end[1] - start[1])));
      }
      const sections = path.map(([x, y, z]) => profile.map(([u, v]): Vec3 =>
        [x + u * nz + v * nx, y, z - u * nx + v * nz]));
      for (let i = 1; i < sections.length; i++) {
        const a = sections[i - 1], b = sections[i];
        for (let j = 0; j < a.length - 1; j++) {
          const layer = j === 1 || j === 2 ? face : edge;
          layer.quad(a[j], a[j + 1], b[j + 1], b[j]);
        }
      }
      const foot = sections[0], head = sections[sections.length - 1];
      for (let j = 2; j < foot.length; j++) {
        edge.triangle(foot[0], foot[j], foot[j - 1]);
        face.triangle(head[0], head[j - 1], head[j]);
      }
    }
    for (const rail of rails.lines) wrap(rail as Vec3[], true);
    for (const rail of jambs.lines) wrap(rail as Vec3[], false);
    face.flush();
    edge.flush();
    return group();
  },
};
