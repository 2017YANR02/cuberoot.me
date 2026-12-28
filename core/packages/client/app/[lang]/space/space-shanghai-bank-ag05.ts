import { IcosahedronGeometry } from 'three';
import { block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiyang First Estate, second row from the canal in the southwest court.
// https://www.openstreetmap.org/way/862247302
// https://m.fang.com/xiaoqu/sh/1210764776.html (cream, apricot, white sash)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// The six-storey section and 2.8 m pitch come from another building in
// the same estate. The roof here is darker than its immediate neighbours.
const way = 862247302, first = .26, pitch = 2.8, count = 6;
const eave = first + pitch * count, ridge = eave + 2.54;
type Site = ReturnType<typeof block>;

function palette({ g, finish }: Site) {
  return {
    cream: new Members(g, exteriorFinish(finish('Sand render', 0xe6d8b9, .02, .85, .027), 'dash')),
    peach: new Members(g, exteriorFinish(finish('Apricot infill', 0xbf825f, .03, .79, .018), 'dash')),
    red: new Members(g, exteriorFinish(finish('Dark pantiles', 0x793a31, .05, .76, .015), 'tile')),
    metal: new Members(g, finish('Aluminium', 0xd3d3c9, .35, .45, .032)),
    shadow: new Members(g, finish('Recesses', 0x423d36, .13, .67, .015)),
    glass: new Members(g, curtain(finish('Home windows', 0x475a6b, .26, .24, .003), 'apartment')),
    gold: new Members(g, finish('Home lights', 0xffd397, .03, .52, .52)),
    blue: new Members(g, finish('Stair lights', 0xcadfeb, .03, .53, .34)),
    leaf: new Members(g, finish('Courtyard foliage', 0x48633c, .01, .88, .019)),
  };
}
type Palette = ReturnType<typeof palette>;

const patch = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number) =>
  m.quad(f(x - w/2, y, d), f(x + w/2, y, d), f(x + w/2, y + h, d), f(x - w/2, y + h, d));

// The sash, head and cheeks sit in front of the glazing. A single home
// can light several adjacent panes behind the higher transom.
function windowBay(m: Palette, f: Face, x: number, y: number, z: number, w: number, h: number,
  panes: number, level: number, id: number) {
  const a = x - w/2, b = x + w/2, top = y + h, frontZ = z + .124;
  const seed = Math.sin(id * 48.23 + level * 9.13) * 39819;
  const hash = Math.floor((seed - Math.floor(seed)) * 97), s = id * 5;
  patch(m.shadow, f, x, y - .051, z, w + .108, h + .104);
  m.glass.quad(f(b, y, z + .023), f(b, top, z + .023), f(a, top, z + .023), f(a, y, z + .023),
    s + panes, level, s, level + 1);
  if (hash < 39) {
    const n = hash % 3 === 0 ? 2 : 1, j = hash % (panes - n + 1);
    const height = h * (.47 + .11 * (hash % 5));
    patch(hash < 24 ? m.gold : hash < 33 ? m.blue : m.metal, f,
      a + (j + n/2) * w / panes, top - height, z + .041, n * w / panes - .067, height);
  }
  if (panes > 2) {
    m.metal.quad(f(a, y, z), f(a, top, z), f(a, top, frontZ), f(a, y, frontZ));
    m.metal.quad(f(b, y, frontZ), f(b, top, frontZ), f(b, top, z), f(b, y, z));
    m.shadow.quad(f(a, top, z), f(b, top, z), f(b, top, frontZ), f(a, top, frontZ));
  }
  const frame = hash % 7 === 1 ? m.shadow : m.metal;
  for (let j = 0; j <= panes; j++) {
    patch(frame, f, a + j * w / panes, y, frontZ, j && j < panes ? .046 : .078, h);
  }
  patch(frame, f, x, top - .019, frontZ + .008, w + .09, .064);
  if (panes > 2) patch(frame, f, x, top - .36, frontZ + .006, w + .036, .038);
  m.metal.quad(f(a - .09, y, frontZ + .065), f(b + .09, y, frontZ + .065),
    f(b + .09, y, z), f(a - .09, y, z));
  patch(m.metal, f, x, y - .07, frontZ + .065, w + .18, .07);
}

function fan(site: Site, m: Palette, f: Face, x: number, y: number) {
  panel(site.g, f, [.74, .554, .32], [x, y, .23], m.metal.material);
  const point = (j: number) => f(x - .069 + .217 * Math.cos(j * Math.PI/4), y + .217 * Math.sin(j * Math.PI/4), .409);
  for (let j = 1; j <= 8; j++) m.shadow.triangle(f(x - .069, y, .41), point(j - 1), point(j));
  for (let i = -1; i <= 1; i++) patch(m.metal, f, x - .069, y + .084 * i, .415, .37, .019);
  patch(m.shadow, f, x, y - .327, .419, .79, .056);
}

function sunnySide(site: Site, m: Palette, f: Face, centre: number, unit: number) {
  for (const sign of [-1, 1]) {
    const bay = centre + sign * 4.81, room = centre + sign * 1.53;
    const index = unit * 2 + (sign + 1)/2;
    // Projecting end walls flank long windows. Some households retained
    // their shallow outer rail and moved the glass behind it.
    for (const side of [-1, 1]) {
      panel(site.g, f, [.216, eave - .18, 1.17], [bay + side * 1.827, (eave + .115)/2, .491], m.cream.material);
    }
    for (let k = 0; k < count; k++) {
      const y = first + k * pitch, open = (k * 5 + index) % 8 === 1;
      const band = k === 0 || index === 4 ? m.peach : m.cream;
      panel(site.g, f, [3.49, .894, 1.033], [bay, y + .424, .494], band.material);
      panel(site.g, f, [3.49, .355, 1.042], [bay, y + 2.592, .485], band.material);
      windowBay(m, f, bay, y + .89, open ? .111 : .921, 3.365, 1.49,
        (index + k * 3) % 5 === 0 ? 5 : 4, k, index + 3);
      windowBay(m, f, room, y + 1.01, .021, 1.884, 1.39, 3, k, index + 14);
      patch(m.metal, f, bay, y - .036, 1.115, 3.864, .114);
      if (open || k === 0) {
        const h = open ? .345 : 1.43;
        for (let j = -6; j <= 6; j++) patch(m.shadow, f, bay + j * .257, y + .887, 1.13, .024, h);
        patch(m.shadow, f, bay, y + .864 + h, 1.136, 3.38, .047);
      } else if ((unit + k + sign) % 3 !== 0) {
        for (const u of [bay - 1.47, bay + 1.47]) {
          m.shadow.strut(f(u, y + 2.49, 1.02), f(u, y + 2.31, 1.91), .042);
        }
        m.metal.strut(f(bay - 1.57, y + 2.33, 1.815), f(bay + 1.57, y + 2.33, 1.815), .05);
      }
      if ((index + k * 3) % 5 < 3) fan(site, m, f, room + sign * .64, y + .55);
    }
  }
  m.metal.chain([f(centre, eave - .08, 1.27), f(centre, eave - .48, .095),
    f(centre, .53, .095), f(centre, .26, .41)], .11, 6);
}

function entry(site: Site, m: Palette, f: Face, x: number, index: number) {
  // Three narrow stairs face the lane. The plan for a proposed lift is
  // for a different stair, so these entries keep their short hoods.
  panel(site.g, f, [3.14, eave - .13, .57], [x, eave / 2, .215], m.cream.material);
  patch(m.peach, f, x, .22, .508, 2.342, eave - .33);
  for (let k = 0; k < count; k++) {
    const y = first + k * pitch;
    if (k) windowBay(m, f, x, y + .141, .525, 1.662, 1.41, 3, k, index + 25);
    for (const side of [-1, 1]) {
      const seed = 30 + index * 4 + side;
      windowBay(m, f, x + side * 2.79, y + 1.18, .026, 1.293, 1.22, 2, k, seed);
      windowBay(m, f, x + side * 5.25, y + .946, .022, 1.906, 1.44, 3, k, seed + 15);
      if ((k + seed) % 4 === 0) fan(site, m, f, x + side * 4.48, y + .539);
    }
  }
  patch(m.shadow, f, x, .25, .531, 2.126, 2.47);
  for (const sign of [-1, 1]) {
    patch(m.metal, f, x + sign * .443, .324, .566, .848, 2.223);
    patch(m.shadow, f, x + sign * .443, .416, .583, .743, .66);
    patch(index === 1 ? m.blue : m.gold, f, x + sign * .443, 1.205, .587, .74, 1.208);
    patch(m.shadow, f, x + sign * .167, 1.13, .604, .043, .69);
    m.shadow.strut(f(x + sign * 1.39, 3.82, .48), f(x + sign * 1.39, 2.89, 1.88), .069);
  }
  panel(site.g, f, [3.29, .209, 1.664], [x, 2.775, 1.23], m.cream.material);
  panel(site.g, f, [3.327, .08, 1.706], [x, 2.904, 1.23], m.shadow.material);
  for (let j = 0; j < 3; j++) {
    panel(site.g, f, [2.64, .32, .597], [x, .11 - j * .138, .75 + .54 * j], m.metal.material);
  }
}

// Small slate-coloured vents sit low in the south pitch. The taller pale
// gables on the north side line up with the stair landings.
function vent(m: Palette, edge: Face, x: number, north: boolean) {
  const a = north ? 1.081 : .762, sill = north ? .93 : .633;
  const peak = sill + a * .634, back = north ? -4.22 : -2.92;
  const f: Face = (u, y, d = 0) => edge(x + u, y + eave, d - .16);
  const finish = north ? m.cream : m.peach;
  patch(finish, f, 0, .026, 0, 2 * a, sill - .026);
  finish.triangle(f(-a, sill), f(a, sill), f(0, peak));
  patch(m.shadow, f, 0, .166, .029, 1.36 * a, sill * .646);
  for (let n = 1; n <= 3; n++) patch(m.metal, f, 0, .177 + n * .143 * sill, .038, a * 1.38, .046);
  for (const side of [-1, 1]) {
    const base = f(side * a, .03), low = f(side * a, sill), high = f(side * a, sill, back);
    const p = f(side * (a + .121), sill, .15), q = f(side * (a + .121), sill, back);
    const r = f(0, peak + .1, back), s = f(0, peak + .1, .15);
    if (side > 0) {
      finish.triangle(base, high, low);
      m.red.quad(p, q, r, s);
    } else {
      finish.triangle(base, low, high);
      m.red.quad(s, r, q, p);
    }
    m.metal.strut(p, s, .098);
  }
}

function tiles(site: Site, m: Palette, f: Face, half: number, depth: number) {
  const width = half + .363, run = (depth + 2.196) / 2;
  const at: Face = (x, y, d = 0) => f(x, y, 1.337 - run + d);
  const left = at(-width, ridge), right = at(width, ridge);
  panel(site.g, at, [2 * width, .261, run * 2], [0, eave - .131, 0], m.cream.material);
  m.red.strut(left, right, .23, 8);
  for (const side of [-1, 1]) {
    const edge: Face = (u, y, d = 0) => at(u * side, y, (run + d) * side);
    const a = edge(-width, eave), b = edge(width, eave);
    m.red.quad(a, b, at(side * width, ridge), at(-side * width, ridge));
    m.metal.strut(a, b, .131, 6);
    // The baked export also retains a shadow at each overlapping course.
    for (let i = 1; i < 17; i++) {
      const t = i/17;
      patch(m.red, edge, 0, eave + (ridge - eave) * t - .004, -run * t, 2 * width, .03);
    }
    for (const x of [-1, 0, 1]) vent(m, edge, x * 2 * half/3, side < 0);
    const x = side * (half - .002);
    const p = at(x, eave, run * side), q = at(x, eave, -run * side);
    m.cream.triangle(p, q, at(x, ridge));
    m.cream.chain([b, at(side * width, ridge), at(side * width, eave, -run * side)], .155);
    m.metal.chain([at(side * width, eave, 1.42), at(side * (half + .101), eave - .47, 1.42),
      at(side * (half + .101), .4, 1.42), at(side * (half + .398), .09, 1.42)], .121, 6);
  }
}

// The narrow planted strip on the courtyard side follows the building
// angle. Keep the three communal entrance landings and the lane clear.
function planting(site: Site, m: Palette, f: Face) {
  const crown = (x: number, y: number, z: number, r: number, scale: number, spin: number) => {
    const leaf = new IcosahedronGeometry(1, 0).rotateX(spin * .72).scale(1.08 * r, scale * r, .84 * r);
    site.g.add(leaf.rotateY(spin), m.leaf.material, f(x, y, z));
  };
  for (const [x, w, z, h] of [[-15.8, 6.7, 3.71, 4.46], [-1.4, 5.03, 4.14, 3.82], [13.8, 7.29, 3.57, 5.11]]) {
    panel(site.g, f, [w, .751, 1.495], [x, -.164, z], m.cream.material);
    panel(site.g, f, [w - .204, .106, 1.287], [x, .213, z], m.shadow.material);
    m.shadow.strut(f(x, .16, z), f(x + .134, h, z), .208, 6);
    for (let j = 0; j < 6; j++) {
      const a = x + j * Math.PI/3;
      const u = x + Math.cos(a) * .951, v = z + Math.sin(a) * .744, top = h + (j % 3) * .453;
      m.shadow.strut(f(x + .094, h * .53, z), f(u, top, v), .089);
      crown(u, top, v, 1.056 + (j % 2) * .28, .94, a);
      crown(x + w * (j - 2.5) / 6, .559, z + Math.cos(a) * .129, .672, .64, a);
    }
    crown(x, h + 1.31, z, 1.26, 1.07, x);
  }
}

export const bankAG05: ShanghaiSite = {
  key: 'bankAG05', ways: [way],
  build(lots, material) {
    const site = block('Jiyang canal second row', [-2036, 9718], lots, material);
    const plan = site.outline(way), m = palette(site);
    const edge = front(plan[3], plan[0]), half = length(plan[3], plan[0]) / 2;
    const depth = length(plan[0], plan[1]) - 1.65;
    const south: Face = (u, y, d = 0) => edge(u, y, d - 1.08);
    const north: Face = (u, y, d = 0) => south(-u, y, -depth - d);
    site.g.extrude({ points: plan }, -.53, .785, m.shadow.material);
    const skirt = first + 2 * pitch;
    panel(site.g, south, [half * 2, skirt - .19, depth], [0, (skirt + .19)/2, -depth/2], m.peach.material);
    panel(site.g, south, [half * 2, eave - skirt, depth], [0, (skirt + eave)/2, -depth/2], m.cream.material);
    for (let index = 0; index < 3; index++) {
      const centre = (index - 1) * 2 * half / 3;
      sunnySide(site, m, south, centre, index);
      entry(site, m, north, centre, index);
    }
    for (const sign of [-1, 1]) {
      const end: Face = (u, y, d = 0) => south(sign * (half + d), y, -depth/2 - sign * u);
      patch(m.peach, end, sign * 1.61, .207, .021, 2.846, eave - .31);
      for (let k = 0; k < count; k++) {
        const y = first + k * pitch;
        windowBay(m, end, sign * 1.61, y + 1.1, .046, 1.94, 1.263, 3, k, 61 + sign);
        patch(m.metal, end, 0, y, .057, depth, .039);
      }
    }
    tiles(site, m, south, half, depth);
    planting(site, m, south);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
