import { block, localFace, type Lot, type Point } from './space-shanghai-block';
import { box, quay } from './space-shanghai-bund-marina-kit';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// West Basin, raised grass courts in https://www.openstreetmap.org/way/870436405
// ESRI World Imagery. The two planted edges flank a very open strip with
// pyramid rooflights, grilles and crossing paths. Keep those gaps intact.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439099
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439098
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439099
// MYP / ECADI, Huishan. Photos 21 and 14 show tied saplings, white square
// lawn fittings and the warm light tucked beneath the rounded stone edge.
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// Hongkou describes front and upward washes, blue and yellow-green.
// The groups, heights, light intensity and fixture spacing are estimated.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
const origin: Point = [617, 211];
const garden = localFace(524.27 - origin[0], 201.39 - origin[1], Math.atan2(-3.8, 40.7));
const lawn = quay + .034;
const tau = 2 * Math.PI;

function planting(lots: Lot, material: MaterialFactory) {
  const { g, group, finish } = block('Huishan grass courts', origin, lots, material);
  const leaves = (name: string, color: number, glow: number) =>
    new Members(g, bedding(finish(name, color, .015, .89, glow)));
  const m = {
    trunk: new Members(g, finish('Forked trunks', 0x594839, .035, .86, .153)),
    deep: leaves('Shadowed interior', 0x36523b, .486),
    blue: leaves('Blue green understory', 0x39786c, .804),
    fern: leaves('Seaward branches', 0x4f754b, .541),
    lime: leaves('Yellow green highlights', 0x819942, .67),
    spray: new Members(g, plantMaterial(finish('Leaf tips', 0xb8d48a, .013, .831, .137))),
    stone: new Members(g, finish('Pale granite edges', 0xc0beb3, .061, .704, .142)),
    bronze: new Members(g, finish('Recessed reflectors', 0xb09362, .352, .562, .672)),
    warm: new Members(g, finish('Warm path lenses', 0xffe1a4, .093, .386, 2.713)),
  };
  const complete = () => {
    for (const part of Object.values(m)) part.flush();
    return group();
  };
  return { m, complete };
}
type Palette = ReturnType<typeof planting>['m'];

// Branches carry irregular overlapping tufts. Their shaded backs are
// darker than their lower faces and the leaves turned towards the river.
function tuft(m: Palette, u: number, v: number, y: number, r: number, phase: number, cool: boolean) {
  const h = r * (.91 + .11 * Math.sin(phase));
  const ring = (top: boolean) => Array.from({ length: 7 }, (_, i) => {
    const a = phase + i * tau / 7 + (top ? .437 : 0);
    const d = r * ((top ? .793 : .888) + .146 * Math.cos(4.12 * a + phase));
    return garden(u + d * Math.cos(a), y + h * ((top ? .488 : -.327) + .118 * Math.sin(a * 3)),
      v + .913 * d * Math.sin(a));
  });
  const low = ring(false), high = ring(true);
  const root = garden(u - .173 * r, y - .84 * h, v), peak = garden(u + .12 * r, y + h, v - .091 * r);
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7, a = phase + (i + .5) * tau / 7;
    const light = cool ? m.blue : m.lime;
    (Math.sin(a) < .024 ? m.deep : m.fern).triangle(peak, high[j], high[i]);
    const side = Math.sin(a) < -.37 ? m.deep : Math.sin(a) > .581 ? light : m.fern;
    side.quad(low[i], high[i], high[j], low[j]);
    (Math.sin(a) < -.54 ? m.fern : light).triangle(root, low[i], low[j]);
    // The sprays use the shared packed branch silhouette. Start
    // in the tuft and emerge through its rim to soften the distant profile.
    const tip = (s: number, t: number) => {
      const d = r * (.57 + (.731 + .123 * Math.cos(phase + i)) * t), w = s * r * .257;
      return garden(u + d * Math.cos(a) - w * Math.sin(a), y + r * (t * (.956 + .271 * Math.sin(a)) - .115),
        v + d * Math.sin(a) + w * Math.cos(a));
    };
    m.spray.quad(tip(-1, 0), tip(-1, 1), tip(1, 1), tip(1, 0), .002, .995, .445, .005);
  }
}

function tree(m: Palette, u: number, v: number, height: number, radius: number) {
  const seed = u * .618 + v;
  const dx = .164 * Math.cos(seed), dz = .121 * Math.sin(seed);
  const section = (t: number, r: number) => Array.from({ length: 7 }, (_, i) => {
    const a = seed + i * tau / 7 + .072 * t;
    return garden(u + dx * t + r * Math.cos(a), lawn + t * height, v + dz * t + r * Math.sin(a));
  });
  let ring = section(-.012, .022 * height);
  for (const [t, d] of [[.173, .016], [.375, .011], [.597, .007]]) {
    const next = section(t, d * height);
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      m.trunk.quad(ring[i], next[i], next[j], ring[j]);
    }
    ring = next;
  }
  if (v < 10) for (let i = 0; i < 3; i++) {
    const a = seed + i * tau / 3;
    const foot = garden(u + .736 * Math.cos(a), lawn - .045, v + .736 * Math.sin(a));
    m.trunk.strut(foot, garden(u + .231 * dx, lawn + .231 * height, v + .231 * dz), .064);
  }
  for (let i = 0; i < 8; i++) {
    const a = seed + i * 2.39996, d = radius * (.608 - .071 * i);
    const r = radius * (.516 + .083 * Math.sin(2.12 * a));
    const x = u + Math.cos(a) * d, z = v + Math.sin(a) * d;
    const y = lawn + Math.max(2.49 + r, height * (.478 + .054 * i));
    const t = .279 + .021 * i;
    const fork = garden(u + dx * t, lawn + height * t, v + dz * t);
    const bud = garden(x, y, z);
    if (i < 4) {
      const elbow = garden(u + (x - u) * .54, y - .127 * height, v + (z - v) * .42);
      // Sweep through a shared elbow ring so the tapered upper branch
      // cannot detach inside the wider lower one.
      const limb = ([x, y, z]: Vec3, d: number) => Array.from({ length: 5 }, (_, j): Vec3 => {
        const angle = a + tau * j / 5;
        return [x + d * height * Math.cos(angle), y, z + d * height * Math.sin(angle)];
      });
      const first = limb(fork, .007), mid = limb(elbow, .0054), last = limb(bud, .0036);
      for (let j = 0; j < 5; j++) {
        const k = (j + 1) % 5;
        m.trunk.quad(first[j], mid[j], mid[k], first[k]);
        m.trunk.quad(mid[j], last[j], last[k], mid[k]);
      }
    } else m.trunk.strut(fork, bud, .009 * height, 5);
    tuft(m, x, z, y, r, a, Math.cos(seed * .42) + .541 * Math.sin(a) < .03);
  }
}

// Section around the existing turf. Return only along the outside of
// each island, well inside both cross paths and behind the existing seats.
function kerb(m: Palette, left: number, right: number, start: number, openWest = false) {
  const profile = (u: number, v: number, a: number) => {
    const at = (d: number, h: number) => garden(u + d * Math.cos(a), lawn + h, v + d * Math.sin(a));
    return [at(-.024, -.047), at(-.021, .008), at(.021, .061), at(.042, .081),
      at(.042, .137), at(-.115, .137), at(-.115, -.047)];
  };
  const edge: Vec3[][] = [];
  const l = left + .099, r = right - .099, z = 31.21, bend = .473;
  if (openWest) edge.push(profile(l, z, .25 * tau));
  else {
    edge.push(profile(l, start, .5 * tau));
    for (let i = 0; i <= 4; i++) {
      const a = tau * (.5 - i / 16);
      edge.push(profile(l + bend + bend * Math.cos(a), z - bend + bend * Math.sin(a), a));
    }
  }
  for (let i = 0; i <= 4; i++) {
    const a = tau * (.25 - i / 16);
    edge.push(profile(r - bend + bend * Math.cos(a), z - bend + bend * Math.sin(a), a));
  }
  edge.push(profile(r, start, 0));
  const strip = [m.bronze, m.warm, m.bronze, m.stone, m.stone, m.stone];
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i];
    for (let j = 0; j < strip.length; j++) strip[j].quad(a[j], b[j], b[j + 1], a[j + 1]);
  }
  // A fan from the inner top corner closes each exposed return.
  for (let j = 0; j < 5; j++) {
    const a = (6 + j) % 7, b = (7 + j) % 7;
    const first = edge[0], last = edge[edge.length - 1];
    m.stone.triangle(first[5], first[a], first[b]);
    m.stone.triangle(last[5], last[b], last[a]);
  }
}

export const bankAB08: ShanghaiSite = {
  // As with bundMarina, the planting belongs to public space. The green
  // polygon is not one of the building lots tested by requires.
  key: 'bankAB08', ways: [],
  build(lots, material) {
    const { m, complete } = planting(lots, material);
    // u, v, height and spread in the existing West Basin survey frame.
    // The hedge at v=29.481 already has bankN03's river-facing trees.
    const groups = [
      [56.19, 8.64, 8.82, 3.14], [63.57, 8.06, 7.34, 2.854], [70.87, 8.99, 8.23, 3.07],
      [80.61, 8.12, 9.52, 3.541], [89.99, 8.44, 8.46, 3.313], [96.89, 8.91, 7.39, 2.845],
      [107.48, 8.8, 9.34, 3.463], [115.47, 8.34, 8.84, 3.245], [122.22, 8.37, 7.53, 2.82],
      [57.56, 26.96, 6.93, 2.465], [64.76, 25.23, 7.96, 2.763], [70.68, 24.38, 6.08, 2.187],
      [76.15, 25.64, 7.11, 2.635], [89.53, 24.67, 7.95, 2.996], [97.32, 24.51, 6.32, 2.237],
      [109.15, 25.13, 7.13, 2.612], [115.53, 24.89, 7.95, 2.788], [121.7, 24.32, 6.445, 2.14],
      [64.23, 17.31, 5.39, 1.84], [77.04, 21.58, 6.18, 2.324], [102.86, 22.11, 6.46, 2.47],
    ];
    for (const [u, v, h, r] of groups) tree(m, u, v, h, r);
    kerb(m, 52.19, 66.657, 22.47, true);
    kerb(m, 68.764, 93.354, 19.48);
    kerb(m, 95.5945, 117.6695, 22.13);
    kerb(m, 119.9405, 130.0995, 24.79);
    // The short square housings mark the ends of the paths. Clear all
    // nineteen existing stepping stones across each of the three lawns.
    for (const [u, v] of [
      [58.33, 24.61], [61.09, 11.84], [65.68, 27.48], [69.61, 26.43],
      [84.53, 26.88], [87.37, 12.12], [92.45, 26.42], [96.54, 27.39],
      [110.05, 24.08], [112.91, 12.74], [116.78, 27.43], [120.88, 27.23],
    ]) {
      box(m.stone, [.218, .661, .231], [u, lawn + .285, v], garden);
      box(m.bronze, [.234, .074, .246], [u, lawn + .604, v], garden);
      box(m.warm, [.217, .154, .227], [u, lawn + .696, v], garden);
      box(m.stone, [.264, .055, .272], [u, lawn + .791, v], garden);
    }
    return complete();
  },
};
