import type { Material } from 'three';
import { tangqiaoDock, tangqiaoPierHouse } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { block, localFace, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const { west, east, north, south, key, bay, porch } = tangqiaoPierHouse;
const { anchor, bearing } = tangqiaoDock;
const axis = localFace(0, 0, bearing);
const x = (east + west) / 2, z = (north + south) / 2, w = east - west, d = south - north;
const face = (u: number, v: number, angle = 0) => localFace(...planPoint(axis, u, v), angle + bearing);
const river = face(west, z, Math.PI / 2), street = face(east, z, -Math.PI / 2);
const longWalls = [face(x, north, Math.PI), face(x, south)];
const levels = [3.826, 7.028, 10.23], cornice = 13.556;
const sides = [-1, 1] as const;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const make = (m: Material) => new Members(g, m);
  const surfaces = {
    brick: make(exteriorFinish(finish('Brick', 0x9b4936, .034, .776, .073), 'brick')),
    white: make(exteriorFinish(finish('Stone plinth', 0xded4c6, .063, .668, .059), 'cladding')),
    lintel: make(finish('Ivory surrounds', 0xf4edde, .063, .576, .116)),
    metal: make(finish('Bay mullions', 0x7d827e, .374, .311, .026)),
    frame: make(finish('Iron casements', 0x211e20, .332, .391, .031)),
    glass: make(curtain(finish('Windows', 0x313b43, .198, .341, .023), 'entrance')),
    slate: make(exteriorFinish(finish('Mansard roof', 0x444849, .093, .646, .036), 'tile')),
    pavers: make(exteriorFinish(finish('Courtyard stone', 0xa59e95, .038, .778, .048), 'cladding')),
    green: make(bedding(finish('Flower beds', 0x4c5734, .014, .891, .014))),
    lamp: make(finish('Entry lights', 0xffe9c5, .103, .346, 1.903)),
  };
  const addTree = courtyardTrees(site, 'Embankment trees', 0x6a568f, .016, .581);
  function tree(u: number, v: number, h: number, spread: number, kind = 2) {
    addTree([...axis(u, -.035, v), .387 * h, .613 * h, spread, spread * .934, u * v, kind]);
  }
  function box(m: Members, f: Face, u: number, out: number, y: number, width: number, thick: number, height: number) {
    panel(g, f, [width, height, thick], [u, y + height / 2, out], m.material);
  }
  function done() {
    for (const m of Object.values(surfaces)) m.flush();
    return site.group();
  }
  return { ...surfaces, g, box, tree, done };
}
type Kit = ReturnType<typeof kit>;

// The three single lights at each floor of the eastern gable look
// straight down the bus lane. The west end has a projecting glazed bay.
function casement(k: Kit, f: Face, u: number, y: number, w: number, h: number, ornate: boolean) {
  const { box, frame, glass, lintel, white, metal } = k;
  box(frame, f, u, .027, y, w + .112, .113, h + .073);
  sheet(glass, f, y + .067, y + h - .042, u - w / 2, u + w / 2, .097, 0, 0, 2, 1);
  for (const s of sides) {
    const a = u + s * (w / 2 + .067);
    box(lintel, f, a, .071, y - .074, .136, .173, h + .169);
    if (ornate) box(white, f, a, .149, y - .254, .196, .21, .239);
  }
  metal.strut(f(u, y, .12), f(u, y + h + .041, .12), .047);
  box(metal, f, u, .107, y + h * .697, w + .041, .071, .044);
  box(lintel, f, u, .091, y - .087, w + .478, .357, .134);
  box(lintel, f, u, .076, y + h + .022, w + .327, .196, .108);
  if (ornate) box(lintel, f, u, .09, y + h + .133, w + .396, .271, .082);
}

function bayWindows(k: Kit) {
  const { box, brick, frame, glass, lintel, white } = k;
  const f = river, u = bay.start - z + bay.width / 2;
  const left = u - bay.width / 2, right = u + bay.width / 2;
  box(white, f, u, bay.depth / 2, -.439, bay.width, bay.depth, levels[0] + .443);
  box(brick, f, u, bay.depth / 2, levels[0], bay.width, bay.depth, 8.439);
  box(lintel, f, u, bay.depth / 2, 12.221, bay.width + .129, bay.depth + .216, .201);
  for (const a of [left + .12, right - .12]) {
    box(brick, f, a, bay.depth, levels[0], .322, .235, 8.567);
    box(lintel, f, a, bay.depth, 12.34, .54, .412, .143);
  }
  sheet(frame, f, levels[0], 12.231, left + .262, right - .262, bay.depth + .022);
  for (const y of levels) {
    const out = bay.depth + .061;
    sheet(glass, f, y + .773, y + 1.963, left + .271, right - .271, out, 0, 0, 5, 1);
    for (let j = 1; j < 5; j++) {
      const a = left + .27 + j * (bay.width - .54) / 5;
      box(frame, f, a, out, y + .702, .089, .131, 1.34);
    }
    box(brick, f, u, out, y + .009, bay.width - .437, .129, .707);
    box(lintel, f, u, out + .073, y + .667, bay.width - .443, .145, .074);
  }
  for (const s of sides) box(lintel, f, u + 1.332 * s, bay.depth + .217, levels[0], .157, .202, 8.637);
  sheet(frame, f, .953, 2.712, left + .395, right - .395, bay.depth + .037);
  sheet(glass, f, .993, 2.651, left + .46, right - .46, bay.depth + .058, 0, 0, 4, 1);
  for (let j = 0; j < 3; j++) box(lintel, f, u + (j - 1) * 1.062, bay.depth + .051, .923, .113, .158, 1.813);
  box(lintel, f, u, bay.depth / 2, levels[0] - .404, bay.width + .156, bay.depth + .292, .39);
}

function outerWalls(k: Kit) {
  const { box, brick, white, lintel, metal, pavers } = k;
  box(white, axis, x, z, -.437, w, d, levels[0] + .44);
  box(brick, axis, x, z, levels[0], w, d, cornice - levels[0]);
  box(pavers, axis, x, z, -.414, w + .149, d + .16, .831);
  box(lintel, axis, x, z, levels[0] - .387, w + .283, d + .277, .372);
  box(lintel, axis, x, z, cornice - .204, w + .226, d + .233, .197);
  box(lintel, axis, x, z, cornice - .018, w + .443, d + .468, .127);
  for (const f of [river, street]) {
    const cols = f === river ? [-3.672, -.137] : [-3.579, -.065, 3.491];
    for (const u of cols) {
      for (const y of levels) casement(k, f, u, y + .388, 1.281, 1.724, true);
      if (u < 1) casement(k, f, u, 1.074, 1.143, 1.496, false);
    }
  }
  for (const [i, f] of longWalls.entries()) {
    for (let j = -3; j <= 3; j++) {
      const u = j * 3.467;
      for (const y of levels) casement(k, f, u, y + .407, 1.371, 1.706, true);
      if (j !== (i === 0 ? -2 : 1)) casement(k, f, u, 1.087, 1.246, 1.476, false);
    }
    for (const s of sides) {
      const u = s * (w / 2 - .31);
      metal.strut(f(u, .312, .134), f(u, cornice + .104, .134), .104, 6);
      for (let j = 0; j < 5; j++) box(metal, f, u, .113, .441 + j * 2.91, .151, .229, .053);
    }
  }
  bayWindows(k);
}

function entrance(k: Kit, f: Face, u: number) {
  const { box, frame, lintel, glass, metal, lamp, pavers } = k;
  box(frame, f, u, .077, .018, 2.201, .184, 2.869);
  sheet(glass, f, .179, 2.769, u - 1.024, u + 1.024, .185, 0, 0, 3, 1);
  box(metal, f, u, .168, .154, .056, .095, 2.121);
  box(metal, f, u, .169, 2.269, 2.092, .083, .081);
  for (const s of sides) {
    const r = u + s * 1.224;
    box(lintel, f, r, .144, .032, .266, .326, 2.836);
    box(lintel, f, r, .132, 2.714, .407, .483, .163);
    const a = u + s * .133;
    metal.strut(f(a, .843, .269), f(a, 1.491, .269), .042, 6);
    for (const h of [.87, 1.464]) metal.strut(f(a, h, .187), f(a, h, .277), .04);
    box(frame, f, r, .333, 1.696, .171, .136, .486);
    sheet(lamp, f, 1.769, 2.115, r - .057, r + .057, .417);
  }
  box(lintel, f, u, .177, 2.864, 2.866, .473, .246);
  box(pavers, f, u, .414, -.419, 2.981, 1.039, .509);
}

function dormer(k: Kit, f: Face) {
  const { box, white, frame, brick, lintel, slate } = k;
  const foot = cornice + .109, peak = foot + 2.181;
  box(brick, f, 0, -.628, foot - .013, 1.824, 1.294, 1.405);
  brick.triangle(f(-1.004, foot + 1.386, .019), f(1.004, foot + 1.386, .019), f(0, peak + .109, .019));
  sheet(frame, f, foot, foot + 1.308, -.594, .594, .062);
  box(white, f, 0, .069, foot + 1.269, 1.384, .16, .148);
  box(frame, f, 0, .052, foot + 1.481, .12, .088, .22);
  for (const s of sides) {
    box(lintel, f, s * .61, .054, foot, .109, .126, 1.324);
    const a = f(s * 1.124, foot + 1.265, .263), b = f(0, peak + .138, .263);
    const c = f(0, peak + .014, -2.24), e = f(s * 1.124, foot + 1.231, -2.232);
    if (s < 0) slate.quad(a, b, c, e);
    else slate.quad(a, e, c, b);
    slate.strut(a, b, .157);
    slate.strut(a, e, .132);
    const shoulder = (j: number, cap: boolean) => {
      const angle = j * Math.PI / 14;
      return f(s * (1.813 - .941 * Math.cos(angle)), cap ? foot + 1.281 - .906 * Math.sin(angle) : foot, .102);
    };
    for (let j = 0; j < 7; j++) {
      const a = shoulder(j, false), b = shoulder(j + 1, false), c = shoulder(j + 1, true), e = shoulder(j, true);
      if (s > 0) brick.quad(a, b, c, e);
      else brick.quad(b, a, e, c);
      lintel.strut(c, e, .111);
    }
    box(brick, f, s * 1.846, .016, foot, .402, .31, .612);
    box(lintel, f, s * 1.846, .021, foot + .608, .457, .386, .133);
  }
}

function mansard(k: Kit) {
  const { box, g, slate, metal, white } = k;
  const ring = (dx: number, dz: number): Plan =>
    [[west + dx, north + dz], [east - dx, north + dz], [east - dx, south - dz], [west + dx, south - dz]]
      .map(([x, z]) => planPoint(axis, x, z));
  const a = ring(.059, .062), b = ring(.731, .706), c = ring(4.827, 5.939);
  wall(g, a, cornice + .103, 15.234, slate.material, b);
  wall(g, b, 15.234, 16.423, slate.material, c);
  box(slate, axis, x, z, 16.311, w - 9.645, .831, .141);
  for (let i = 0; i < 4; i++) {
    const point = (plan: Plan, y: number, j = i) => [plan[j][0], y, plan[j][1]] as [number, number, number];
    metal.chain([point(a, cornice + .13), point(b, 15.256), point(c, 16.446)], .069);
    metal.strut(point(b, 15.256), point(b, 15.256, (i + 1) % 4), .064);
  }
  for (const f of [river, street]) dormer(k, f);
  for (const s of sides) for (const u of [-8.348, 8.348]) {
    box(white, axis, x + u, z + s * 4.271, 15.427, .822, .681, .556);
    box(slate, axis, x + u, z + s * 4.271, 15.967, .964, .845, .103);
  }
}

function lodge(k: Kit) {
  const { box, white, slate, lintel, g } = k;
  const u = east + porch.depth / 2, v = north + porch.width / 2;
  box(white, axis, u, v, -.433, porch.depth, porch.width, 3.685);
  box(lintel, axis, u, v, 3.216, porch.depth + .31, porch.width + .28, .183);
  const ring = (x: number, z: number): Plan =>
    [[u - x, v - z], [u + x, v - z], [u + x, v + z], [u - x, v + z]].map(([x, z]) => planPoint(axis, x, z));
  wall(g, ring(1.266, 1.863), 3.357, 4.177, slate.material, ring(.141, .696));
  box(slate, axis, u, v, 4.142, .313, 1.43, .089);
  entrance(k, face(east + porch.depth, v, -Math.PI / 2), 0);
  entrance(k, longWalls[0], -6.934);
  entrance(k, longWalls[1], 3.467);
}

function treesAndWalk(k: Kit) {
  const { box, green, pavers, frame, tree } = k;
  // A low paved yard on the landward side of the bend in footway
  // 914661634. The row at the water's edge is west of the path.
  box(pavers, axis, -6.224, 25.524, -.446, 16.98, 17.503, .485);
  for (const v of [32.768, 41.883, 50.246, 59.613]) {
    const u = -24.125 + (v - 32.7) * .052;
    box(pavers, axis, u, v, -.427, 1.929, 1.996, .57);
    box(green, axis, u, v, .132, 1.685, 1.734, .094);
    tree(u, v, 3.348 + .37 * Math.cos(v), 1.186, 8);
  }
  for (const [u, v] of [[34.121, 6.473], [36.967, 11.579], [34.167, 16.101],
    [36.798, 36.824], [29.831, 38.184], [22.63, 39.251], [15.32, 40.953], [4.551, 39.816]]) {
    box(green, axis, u, v, -.427, 3.681, 3.553, .551);
    tree(u, v, 7.768 + .833 * Math.cos(u), 2.716);
  }
  for (const [u, v] of [[-12.431, -13.546], [-17.63, -18.44], [-11.376, -23.558],
    [-5.415, -17.166], [-1.421, -24.162], [2.446, -12.637], [7.766, -19.976]]) {
    tree(u, v, 11.926 + 1.416 * Math.cos(v), 4.095);
  }
  for (const u of [-10.781, -4.51]) {
    box(pavers, axis, u, 32.149, -.418, 5.282, 1.326, .938);
    box(green, axis, u, 32.149, .492, 5.116, 1.164, .224);
    for (const s of sides) box(frame, axis, u + 1.767 * s, 31.126, .025, .125, .432, .45);
    for (let j = 0; j < 5; j++) box(k.metal, axis, u, 30.866 + .137 * j, .462, 4.301, .118, .058);
  }
}

export const pierHouse: ShanghaiSite = {
  key, ways: [], requires: [tangqiaoDock.way],
  build(lots, material) {
    const k = kit(block('Tangqiao Pier Brick House', anchor, lots, material));
    outerWalls(k);
    mansard(k);
    lodge(k);
    treesAndWalk(k);
    return k.done();
  },
};
