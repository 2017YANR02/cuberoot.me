import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  avenue, blockWest, directory, fountain, fountainRadius, frontage, groveNorth, lamps, lawns,
  plaza, promenadeKey, rampEnd, rampLevel, rampPlan, rampStart, rise, terrace, terraceSteps,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { ground, northWay, southWay } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { metro } from './space-shanghai-banks31-dongjiadu-sino-station';
import { landing } from './space-shanghai-banks31-dongjiadu-sino-station-well';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { verge } from './space-shanghai-banks31-dongjiadu-yuelai-court';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { front, localFace, sides, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import type { Vec3 } from './space-state';

function walk(k: Landscape) {
  const edge = blockWest.map(k.project);
  k.pad(k.granite, verge(k, edge, .582), -.055);
  k.pad(k.granite, edge, ground - .031);
  k.fill(k.paving, verge(k, edge, -.782), ground);
  sides(edge, (a, b, i, span) => {
    if (i === 2) return;
    const f = front(a, b), n = Math.floor(span / 4.246);
    for (let j = 0; j < n; j++) {
      const x = span * ((j + .5) / n - .5);
      top(k.steel, x - .015, x + .015, -.743, -.031, ground - .024, f);
      if (j % 3 !== 0) continue;
      for (let t = 0; t < 8; t++)
        top(k.steel, x + .115 + t * .093, x + .167 + t * .093, -.564, -.234, ground - .019, f);
    }
  });
  for (let n = 1; n <= terraceSteps; n++) {
    const y = ground + n * rise;
    const lip = terrace(n).map(k.project);
    landing(k, lip, y);
    sides(lip, (a, b, i, w) => {
      const f = front(a, b);
      top(k.steel, -w / 2 + .109, w / 2 - .109, -.109, -.066, y + .004, f);
      if (n === terraceSteps) {
        top(k.steel, -w / 2 + .913, w / 2 - .913, -.864, -.731, y + .006, f);
        const count = Math.floor(w / 3.024);
        for (let j = 0; j < count; j++) {
          const x = ((j + .5) / count - .5) * w;
          top(k.paving, x - .027, x + .027, -3.264, -.156, y + .009, f);
        }
      }
      if (i === 1 || i === 2) return;
      const count = Math.floor(w / 4.684);
      for (let j = 0; j < count; j++) {
        const x = ((j + .5) / count - .5) * w;
        panel(k.light, x, y - .069, .013, .616, .029, f);
      }
    });
  }
  landing(k, verge(k, terrace(terraceSteps).map(k.project), -1.036), plaza + .007, true);
}

function ramp(k: Landscape) {
  const points = rampPlan.map(k.project);
  const xyz = ([x, z]: Point, h: number): Vec3 => [x, h, z];
  const point = (i: number) => xyz(points[i], rampLevel(rampPlan[i][0]) + .013);
  k.granite.quad(point(0), point(3), point(2), point(1));
  for (const [a, b] of [[0, 1], [2, 3]]) {
    k.granite.quad(point(a), point(b), xyz(points[b], ground - .04), xyz(points[a], ground - .04));
    const s = a === 0 ? 1 : -1;
    const rail = (t: number, y: number): Vec3 => {
      const x = rampStart + t * (rampEnd - rampStart);
      const [u, v] = k.project([x, rampPlan[a][1] + s * .157]);
      return [u, rampLevel(x) + y, v];
    };
    for (const h of [.11, .579, .973])
      k.steel.strut(rail(.013, h), rail(.987, h), h < .2 ? .113 : .068, 6);
    for (let i = 0; i <= 5; i++) {
      const t = .016 + .968 * i / 5;
      k.steel.strut(rail(t, 0), rail(t, .982), .077, 6);
    }
  }
}

// The low shell sculpture and jets are independent of the large basin.
// The jets are stationary. The single reflective face meets the plinth.
function basin(k: Landscape) {
  const { steel, paving, granite } = k;
  const water = k.paint('Fountain water', 0x46625a, .398, .182, .002);
  reflectivePool(water.material);
  const [x, z] = k.project(fountain), f = localFace(x, z, 0);
  const diameter = 2 * fountainRadius;
  const form = ellipse(diameter, diameter, 48);
  const y = ground;
  loft(granite, f, 0, 0, form, [[y - .181, .976], [y + .162, 1], [y + .464, .987]]);
  loft(steel, f, 0, 0, form, [[y + .449, 1], [y + .537, 1], [y + .547, .952]]);
  k.fill(water, form.map(([u, v]) => [x + u * .924, z + v * .924]), y + .629);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
    const point = (t: number, r: number, h: number) => f(r * Math.cos(t), h, r * Math.sin(t));
    const r = fountainRadius * .916;
    granite.quad(point(a, r, y + .501), point(b, r, y + .501), point(b, r, y + .743), point(a, r, y + .743));
    granite.quad(point(b, r, y + .743), point(a, r, y + .743), point(a, r + .277, y + .743), point(b, r + .277, y + .743));
    steel.quad(point(a, r + .277, y + .746), point(b, r + .277, y + .746),
      point(b, r + .277, y + .518), point(a, r + .277, y + .518));
    const angle = a + .062;
    if (Math.abs(Math.sin(2 * (angle - .253))) > .337 && Math.sin(angle) > -.391) {
      const [u, v, w] = point(angle, fountainRadius + .511, y + .288);
      k.crown(k.hedge, u, v, w, .679, .424);
      if (i % 5 === 1) {
        post(steel, u, y + .218, w, .056, .491, 6);
        post(k.light, u, y + .527, w, .074, .206, 6);
      }
    }
    if (i % 4) continue;
    const jet: Vec3[] = [];
    for (let j = 0; j < 7; j++) {
      const t = j / 6;
      jet.push(point(a, .966 + 1.777 * t, 1.833 - 1.146 * t * t));
    }
    paving.chain(jet, .031, 4);
  }
  loft(paving, f, 0, 0, ellipse(2.754, 2.754, 24), [
    [y + .439, .952], [y + .86, 1], [y + .979, .736], [y + 1.306, .543], [y + 1.574, .798],
    [y + 1.603, 1], [y + 1.721, 1], [y + 1.768, .768], [y + 1.823, .668],
  ]);
  post(steel, 0, y + 1.841, 0, .954, .107, 28, .982, f);
  for (let i = 0; i < 4; i++) {
    const g = turn(f, 0, 0, Math.PI * .5 * i + .253);
    box(steel, 0, y + .642, fountainRadius - .218, 1.129, .435, .753, g);
    for (let j = -3; j <= 3; j++) {
      const a = j * .238, c = Math.cos(a), s = Math.sin(a);
      const u = .697 * s, h = y + .917 + c * .537;
      paving.strut(g(s * .106, y + .839, fountainRadius - .363), g(u, h, fountainRadius - .142), .104, 6);
      post(paving, u, h + .008, fountainRadius - .142, .104, .113, 6, .056, g);
    }
  }
}

function guide(k: Landscape, font: Font) {
  const { w, d, h } = directory;
  const f = localFace(...k.project(directory.centre), directory.angle);
  const umber = k.paint('Vermilion enamel', 0xaa343b, .397, .383, .159);
  const blue = k.paint('Sign face', 0x23303c, .144, .347, .149);
  metro(k, font, blue, umber);
  box(k.steel, 0, h * .5, 0, w, h, d, f);
  box(k.granite, 0, .392, 0, w + .334, .797, d + .313, f);
  box(umber, 0, h - .072, 0, w + .184, .173, d + .132, f);
  for (const s of both) {
    const g = turn(f, 0, s * d / 2, s > 0 ? 0 : Math.PI);
    for (const t of both) box(umber, t * (w / 2 - .043), h * .523, .012, .102, h * .871, .156, g);
    panel(umber, 0, 6.441, .016, w - .349, 1.653, g);
    inscription(k, g, font, '外滩壹号汇', [0, 6.442, .047], w - .652, .464, k.light, '外滩');
    for (const [i, label] of ['KAWA', '930', 'MANNER', '小南门'].entries()) {
      const y = 4.879 - i * 1.074;
      panel(i % 2 ? blue : k.paving, 0, y, .026, w - .34, .943, g);
      if (i === 3) {
        inscription(k, g, font, '9', [-.917, y, .074], .341, .419, k.light);
        inscription(k, g, font, '小南门', [.277, y, .074], 1.571, .409, k.light);
      } else inscription(k, g, font, label, [0, y, .074], 1.985, .449, i % 2 ? k.light : k.steel);
    }
  }
}

function planting(k: Landscape) {
  for (const bed of lawns) {
    const p = bed.map(k.project);
    k.fill(k.lawn, p, ground + .067);
    sides(p, (a, b, _i, span) =>
      box(k.granite, 0, ground + .046, 0, span + .042, .164, .13, front(a, b)));
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.572) {
      for (let z = Math.min(...zs); z < Math.max(...zs); z += 2.425) {
        const u = x + Math.sin(z * 2.907) * .51, v = z + Math.cos(x) * .437;
        if (clears([u, v], p, 0)) continue;
        k.crown(k.hedge, u, .352, v, 1.384 + .216 * Math.sin(z), .571 + .196 * Math.sin(v * u));
      }
    }
  }
  for (const p of groveNorth) k.tree(k.project(p), 8.711, ground);
  for (const p of lamps) k.lamp(k.project(p), 3.915);
  for (const [j, p] of avenue.entries()) {
    const [x, z] = k.project(p);
    k.tree([x, z], j % 3 === 2 ? 6.642 : 7.312, ground);
    const f = localFace(x, z, j > 15 ? .163 : -.006);
    const d = j === 10 || j === 9 || j === 0 ? 1.611 : 2.061;
    box(k.granite, 0, ground + .16, 0, 1.742, .404, 2 * d, f);
    top(k.lawn, -.714, .714, -d + .154, d - .154, ground + .373, f);
    for (const s of both) {
      const [a, , b] = f(0, 0, d * s * .597);
      k.crown(k.hedge, a, .716, b, .926, .571);
    }
  }
}

export const sinoPromenade: ShanghaiSite = {
  key: promenadeKey, ways: [], requires: [southWay, northWay],
  build(lots, material, font, roads) {
    const k = landscape('Sino Plaza street', frontage, 0, lots, material, roads);
    walk(k);
    ramp(k);
    basin(k);
    guide(k, font);
    planting(k);
    return k.build();
  },
};
