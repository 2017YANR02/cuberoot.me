import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { topStoreys } from './space-shanghai-banks31-dongjiadu-yizhong-crown';
import { campus, doors, stair, windows, type Campus, type Palette } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import { grade, levels, lintel, northWay, primaryKey, southPlan, southWay } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { foldedFacade } from './space-shanghai-banks31-dongjiadu-yizhong-terra';
import { front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box } from './space-shanghai-raffles-one-kit';

function plinth(m: Palette, a: Point, b: Point, russet: boolean) {
  const f = front(a, b), w = length(a, b);
  const tile = russet ? m.terra : m.grey;
  const n = Math.max(1, Math.round(w / 5.456)), module = (w - .548) / n;
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * module;
    windows(m, f, x, .737, 3.447, module - .762, Math.ceil(module / 1.23));
  }
  for (let j = 0; j <= n; j++) jamb(tile, f, (j - n / 2) * module, -.193, lintel, .586, .41);
  box(m.concrete, 0, .227, .157, w, .623, .468, f);
  box(tile, 0, lintel - .233, .149, w + .163, .564, .479, f);
}

function entry(m: Palette, f: Face, w: number, y: number) {
  doors(m, f, 0, 8.248, y, y + 2.68, 4);
  for (const s of both) {
    const u = 4.23 + (w / 2 - 4.23) / 2;
    jamb(m.grey, f, s * 4.417, -.148, lintel, .586, .653);
    windows(m, f, s * u, y + .275, y + 2.676, w / 2 - 5.714, Math.round((w / 2 - 5.714) / 1.31));
    box(m.case, 4.416 * s, y + 1.589, .682, .264, .634, .114, f);
    box(m.light, 4.416 * s, y + 1.59, .725, .201, .513, .102, f);
  }
  box(m.concrete, 0, lintel - .133, .216, w + .083, .339, .974, f);
}

function northFloor({ m, g }: Campus, p: Plan) {
  g.extrude({ points: p }, -.393, lintel + .401, m.grey.material);
  plinth(m, p[1], p[2], false);
  plinth(m, p[3], p[0], true);
  const f = front(p[0], p[1]);
  entry(m, f, length(p[0], p[1]), grade);
  box(m.case, 0, 3.433, 1.222, 9.954, .226, 2.568, f);
  box(m.rail, 0, 3.435, 2.502, 9.977, .191, .105, f);
  box(m.light, 0, 3.319, 1.949, 7.525, .066, .13, f);
  for (const s of both)
    m.rail.strut(f(3.914 * s, 3.533, 2.222), f(3.914 * s, 4.202, .177), .057, 6);
}

// The undercroft along the full width of the south building is open
// to the playing field. Keep every pier off the path beside the steps.
// https://img.mp.sohu.com/upload/20170608/5589971b99634a44b926c7d479b18206_th.png
function southFloor({ m, g }: Campus, p: Plan) {
  const { rear, covered, frame, entrance, stairs, piers } = southPlan(p);
  g.extrude({ points: rear }, -.393, lintel + .401, m.grey.material);
  g.extrude({ points: covered }, -.367, grade + .367, m.tile.material);
  plinth(m, rear[1], rear[2], false);
  plinth(m, rear[3], rear[0], true);
  stair(m, stairs);
  const w = frame.w;
  const f = localFace(...frame.centre, frame.angle);
  const e = localFace(...entrance.centre, entrance.angle);
  entry(m, e, entrance.w, stairs.treads[stairs.treads.length - 1].height);
  for (const [i, points] of piers.entries()) {
    const pillar = i === piers.length - 1 ? m.grey : m.terra;
    g.extrude({ points }, -.316, .697, m.concrete.material);
    g.extrude({ points }, .381, lintel - .345, pillar.material);
  }
  for (let j = 0; j < 2; j++) {
    const z = -1.201 - j * 4.477;
    box(m.concrete, 0, lintel - .159, z, w - (j ? 2.963 : 1.099), .33, .415, f);
    for (let i = -3; i <= 3; i++) {
      const u = i * 5.596;
      box(m.case, u, lintel - .318, z, 2.029, .103, .233, f);
      box(m.light, u, lintel - .395, z, 1.896, .063, .157, f);
    }
  }
}

export const primarySchool: ShanghaiSite = {
  key: primaryKey, ways: [northWay, southWay],
  build(lots, material) {
    const k = campus('Huangpu Primary', lots, material);
    for (const south of [false, true]) {
      const p = k.outline(south ? southWay : northWay);
      if (south) southFloor(k, p);
      else northFloor(k, p);
      const tile = south ? k.m.terra : k.m.grey;
      k.g.extrude({ points: p }, lintel, levels[4] - lintel + .063, tile.material);
      k.g.extrude({ points: p }, levels[4] + .041, .227, k.m.tile.material);
      foldedFacade(k.m, p, south);
      topStoreys(k, p, south);
    }
    return k.complete();
  },
};
