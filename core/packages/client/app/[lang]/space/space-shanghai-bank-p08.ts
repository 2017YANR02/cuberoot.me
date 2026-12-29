import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Dongfang Huili, Qiantan 10-01. West slab of the inner residential row.
// https://www.openstreetmap.org/way/1332567951 (estate way 1458740648)
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// The 11-01 notice labels this neighbour across Wenle Road 15F / H=49.9 m.
// https://sh.focus.cn/zixun/e00bae4c58d6c342.html (roof plan and approach)
// https://www.sohu.com/a/376720173_124720 (3#, west 5 flats, east 4)
// https://www.fang.com/xiaoqu/sh-1210190070/ (west galleries, south loggias)
// https://news.lianjia.com/sh/xiaoqu/50000000036390.html (balcony section)
// https://oss.wellingtoncollege.cn/wellington/20260107/1767764510713_019224500158963442.jpg
// North wall colours follow the completed estate behind the school.
// Bay spacing, setbacks, service gear and evening occupancy are inferred.
const way = 1332567951;
const street = .21, lobby = street + .95, first = lobby + 4;
const deck = street + 48.35, crown = street + 49.9;
const levels = 14, pitch = (deck - first) / levels;
const signs = [-1, 1] as const;

function huili(lots: Lot, material: MaterialFactory) {
  const [sw, nw, ne, se] = lots.get('way/' + way)!.points;
  const middle = between(between(sw, ne, .5), between(nw, se, .5), .5);
  const { g, outline, finish, group } = block('Dongfang Huili 3', middle, lots, material);
  const half = length(nw, ne) / 2, depth = length(sw, nw) / 2;
  const axis = localFace(0, 0, Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
  const garden: Face = (u, y, d = 0) => axis(u, y, d + depth);
  const court: Face = (u, y, d = 0) => axis(-u, y, -d - depth);
  const flank = (s: number): Face => (u, y, d = 0) => axis(s * (half + d), y, -s * u);
  const m = {
    white: new Members(g, exteriorFinish(finish('pale porcelain', 0xe5e4df, .082, .513, .08), 'cladding')),
    joint: new Members(g, finish('anodised reveals', 0x99a5ad, .436, .36, .043)),
    ink: new Members(g, finish('graphite casements', 0x243342, .29, .41, .03)),
    taupe: new Members(g, finish('warm stone returns', 0xbeb1a5, .076, .544, .058)),
    blue: new Members(g, curtain(finish('smoked bedroom windows', 0x486176, .344, .201), 'apartment')),
    glass: new Members(g, architecturalGlass(finish('balcony safety glass', 0x9aafb8, .234, .153))),
    amber: new Members(g, finish('occupied living rooms', 0xffcf99, .05, .51, .59)),
    opal: new Members(g, finish('stairwell diffusers', 0xe6edf7, .11, .481, .41)),
    muslin: new Members(g, finish('linen sheers', 0xc6bcaa, .02, .86, .134)),
    sedum: new Members(g, finish('roof planting', 0x597148, .01, .91, .045)),
  };
  // block() offsets the mesh by -0.65 m. Carry the plinth below both
  // the map's -1 m ground and the higher flush paving at the entrances.
  g.extrude({ points: outline(way) }, -.49, lobby + .49, m.taupe.material);
  box(m.ink, axis, 0, (first + deck) / 2, 0, 2 * half - 4.53, deck - first, 2 * depth - 4.61);
  return { axis, half, depth, garden, court, flank, m, group };
}
type Huili = ReturnType<typeof huili>;
type Finishes = Huili['m'];

// A flat shares an evening colour across its panes. The separate kitchen,
// stair and bedroom settings keep the service front quieter than the garden.
function windowBay(m: Finishes, f: Face, l: number, r: number, low: number, high: number,
  setback: number, level: number, flat: number, panes: number, service = false) {
  const state = (level * 37 + flat * 79 + level * flat * 13 + level * level * 5 + 47) % 101;
  const d = -setback;
  if (state < (service ? 25 : 36)) {
    const back = d - .61, width = r - l;
    reveal(m.ink, f, l, r, low, high, back, d);
    pane(state % 4 === 0 ? m.opal : m.amber, f, l, r, low, high, back);
    const hem = low + .23 + (state % 4) * .114;
    pane(m.ink, f, l + .24 * width, r - .165 * width, low, hem, back + .187);
    const drawn = width * (.13 + .047 * (state % 5));
    const start = state % 2 ? l : r - drawn;
    pane(m.muslin, f, start, start + drawn, low, high, d - .109);
    if (state % 3 === 0)
      pane(m.taupe, f, l, r, high - .32 - .17 * (state % 4), high, d - .084);
    pane(m.glass, f, l, r, low, high, d);
  } else {
    const u = 750 + flat * 5, v = level + 41;
    m.blue.quad(f(r, low, d), f(r, high, d), f(l, high, d), f(l, low, d),
      u, v, u + panes, v + 1);
  }
  for (let j = 1; j < panes; j++) {
    const x = l + (r - l) * j / panes;
    pane(m.ink, f, x - .039, x + .039, low, high, d + .031);
  }
}

function rail(m: Finishes, f: Face, l: number, r: number, y: number, d: number) {
  pane(m.glass, f, l, r, y, y + 1.136, d);
  m.joint.strut(f(l, y + 1.136, d), f(r, y + 1.136, d), .071);
  const segments = Math.ceil((r - l) / 1.65);
  for (let j = 1; j < segments; j++) {
    const x = l + (r - l) * j / segments;
    pane(m.ink, f, x - .023, x + .023, y, y + 1.12, d + .023);
  }
}

// White transverse walls intermittently stop at the inner sliding doors.
// This joins two single bays into the wider, unbroken balcony openings.
function loggias({ garden: f, half, m }: Huili) {
  const cuts = [-half, -21.11, -17.86, -14.52, -11.34, -5.01, -.21,
    3.26, 6.72, 12.73, 16.17, 19.89, half];
  const households = [0, 0, 1, 2, 3, 4, 5, 5, 6, 7, 7, 8];
  const nose = (index: number) => index < 6 ? .065 : -.23;
  for (let i = 0; i < cuts.length; i++) {
    const pier = i === 6 ? .57 : i === 0 || i === cuts.length - 1 ? .36 : .29;
    const x = i === 0 ? -half + pier / 2 : i === cuts.length - 1 ? half - pier / 2 : cuts[i];
    const face = nose(Math.max(0, i - 1)) - .01;
    box(i === 6 ? m.joint : m.white, f, x, (deck + first) / 2, face - .934, pier, deck - first, 1.868);
  }
  for (let row = 0; row <= levels; row++) {
    const y = first + pitch * row;
    for (const wing of [0, 6]) {
      const a = cuts[wing], b = cuts[wing + 6], edge = nose(wing);
      box(m.white, f, (a + b) / 2, y - .04, edge - .925, b - a, .52, 1.93);
      pane(m.joint, f, a, b, y + .149, y + .215, edge + .054);
    }
    if (row === levels) break;
    for (let i = 0; i < households.length; i++) {
      const a = cuts[i] + (i === 0 ? .36 : i === 6 ? .285 : .145);
      const b = cuts[i + 1] - (i === households.length - 1 ? .36 : i === 5 ? .285 : .145);
      const edge = nose(i);
      const wide = b - a > 5;
      const recess = (wide ? 1.33 : 1.12) - edge;
      windowBay(m, f, a + .009, b - .009, y + .248, y + pitch - .323, recess, row,
        households[i], wide ? 5 : 3);
      rail(m, f, a, b, y + .22, edge - .166);
      if (wide) {
        const x = (a + b) / 2;
        pane(m.white, f, x - .117, x + .117, y + .22, y + pitch - .3, -.96);
      }
      if ((row * 13 + i * 5 + 3) % 19 === 0) {
        const x = row % 2 ? a + .64 : b - .64;
        box(m.taupe, f, x, y + .389, edge - .63, .93, .346, .39);
        box(m.sedum, f, x, y + .634, edge - .63, 1.04, .237, .43);
      }
    }
  }
}

// The public view from the Xuhui bank catches the short west end and
// the service wall together. Retain the deep shadow behind the end rails
// and continue each projecting white fascia around the corner.
function endGalleries({ flank, depth, m }: Huili) {
  for (const sign of signs) {
    const f = flank(sign);
    const cut = sign < 0 ? -.48 : .82;
    const left = sign < 0 ? -depth + .74 : cut;
    const right = sign < 0 ? cut : depth - .74;
    const solidL = sign < 0 ? right + .91 : -depth + .26;
    const solidR = sign < 0 ? depth : left - .91;
    const mid = (left + right) / 2;
    box(m.white, f, (solidL + solidR) / 2, (crown + lobby) / 2, -.43,
      solidR - solidL, crown - lobby, .94);
    for (let j = 1; j < 5; j++) {
      const x = solidL + j * (solidR - solidL) / 5;
      pane(m.joint, f, x - .018, x + .018, lobby, crown - .157, .053);
    }
    box(m.white, f, sign * (depth - .37), (crown + lobby) / 2, -.447, .74, crown - lobby, 1.01);
    box(m.taupe, f, mid, (crown + lobby) / 2, -2.087, right - left, crown - lobby, .17);
    for (let row = 0; row < levels; row++) {
      const y = first + row * pitch;
      const narrow = sign < 0 ? right + .455 : left - .455;
      pane(m.white, f, narrow - .455, narrow + .455, y - .29, y + .98, -.064);
      pane(m.ink, f, narrow - .455, narrow + .455, y + .98, y + 2.81, -.154);
      pane(m.joint, f, solidL, solidR, y + .174, y + .209, .055);
      box(m.white, f, mid, y - .041, -.694, right - left, .51, 2.62);
      pane(m.joint, f, left, right, y + .13, y + .214, .625);
      windowBay(m, f, left + .078, right - .078, y + .241, y + 2.779,
        1.17, row, sign < 0 ? 0 : 8, 4, true);
      rail(m, f, left, right, y + .214, .486);
      for (const side of signs) {
        const x = side < 0 ? left : right;
        const s = side < 0 ? -.052 : .052;
        box(m.joint, f, x + s, y + .793, .25, .104, 1.161, .515);
        const rear = f(x, y + 1.35, -.965);
        m.joint.strut(f(x, y + 1.35, .49), rear, .069);
        m.ink.strut(f(x, y + .214, -.31), f(x, y + 1.35, -.31), .049);
      }
    }
    box(m.white, f, mid, deck - .037, -.656, right - left, .498, 2.539);
    rail(m, f, left, right, deck + .214, .486);
    box(m.joint, f, (solidL + solidR) / 2, crown - .077, -.073, solidR - solidL, .155, .33);
    const slit = (sign < 0 ? right : left) - sign * .455;
    box(m.white, f, slit, deck + .626, -.574, .91, crown - deck + .29, 1.02);
    // Retain the patch of blank porcelain that separates the low entrance
    // from the stack of service balconies above.
    box(m.white, f, mid - sign * .456, (lobby + first) / 2, -.64,
      right - left + .912, first - lobby, 1.13);
  }
}

function northWall({ court: f, half, m }: Huili) {
  const h = deck - first;
  // Broad recesses lie north of the lifts, alternating with narrow utility
  // windows on the projecting wall. The western core serves one extra flat.
  for (const side of signs) {
    const centre = side * half / 2;
    const core = centre + (side > 0 ? .714 : -.525);
    const coreHalf = side > 0 ? 3.14 : 2.89;
    const start = centre - half / 2, stop = centre + half / 2;
    box(m.ink, f, core, first + h / 2, -1.837, coreHalf * 2, h, .33);
    for (const border of signs) {
      const x = core + border * (coreHalf + .21);
      box(m.taupe, f, x, first + h / 2, -.643, .42, h, 1.723);
    }
    for (let row = 0; row < levels; row++) {
      const y = first + row * pitch;
      box(m.ink, f, core, y + .063, -.487, coreHalf * 2, .375, 1.55);
      const a = core - coreHalf + .02, b = core + coreHalf - .02;
      windowBay(m, f, a, b, y + .266, y + 2.956, .904, row, side < 0 ? 12 : 13, 5, true);
      pane(m.joint, f, a, b, y + .167, y + .241, .303);
      pane(m.ink, f, a, b, y + 1.201, y + 1.316, -.132);
      for (let j = 1; j < 5; j++) {
        const x = a + (b - a) * j / 5;
        pane(m.joint, f, x - .036, x + .036, y + .25, y + 1.248, -.174);
      }
    }
    for (const s of signs) {
      const a = s < 0 ? start + .263 : core + coreHalf + .423;
      const b = s < 0 ? core - coreHalf - .423 : stop - .263;
      const count = side > 0 && s < 0 ? 4 : 3;
      const step = (b - a) / count;
      box(m.taupe, f, (a + b) / 2, first + h / 2, -1.072, b - a, h, .205);
      for (let row = 0; row < levels; row++) {
        const y = first + row * pitch;
        pane(m.taupe, f, a, b, y - .246, y + .869, .066);
        pane(m.taupe, f, a, b, y + 2.572, y + pitch - .246, .066);
        pane(m.joint, f, a, b, y + .809, y + .869, .087);
        for (let j = 0; j < count; j++) {
          const x = a + step * (j + .5);
          const w = step * (j === 0 ? .32 : .278);
          const l = x - w, r = x + w;
          pane(m.taupe, f, x - step / 2, l, y + .869, y + 2.572, .066);
          pane(m.taupe, f, r, x + step / 2, y + .869, y + 2.572, .066);
          reveal(m.joint, f, l, r, y + .869, y + 2.572, -.164, .066);
          windowBay(m, f, l, r, y + .869, y + 2.572, .164, row, 17 + j + s * 2 + side * 4, 2, true);
        }
      }
    }
  }
  for (const x of [-half + .142, 0, half - .142])
    box(m.white, f, x, first + h / 2, -.38, x === 0 ? .53 : .284, h, .99);
}

function entry({ axis, half, depth, garden: f, court, m }: Huili) {
  box(m.ink, axis, 0, lobby + 2, 0, half * 2 - 1.91, 4, depth * 2 - 4.391);
  box(m.joint, axis, 0, first - .278, 0, half * 2 - .23, .26, depth * 2 - .124);
  for (const side of signs) {
    const centre = side * half / 2;
    const middle = centre + (side < 0 ? -.7 : .515);
    const a = middle - 2.69, b = middle + 2.69;
    for (const sign of signs) {
      const l = sign < 0 ? centre - half / 2 + .29 : b + .46;
      const r = sign < 0 ? a - .46 : centre + half / 2 - .29;
      const w = r - l, x = (l + r) / 2;
      box(m.taupe, f, middle + sign * 2.918, lobby + 1.935, -.612, .449, 3.87, 1.485);
      windowBay(m, f, l, r, lobby + .44, first - .73, .67, 17, 34 + sign + side * 3, 5);
      box(m.white, f, x, lobby + .21, -.538, w, .454, 1.26);
      box(m.ink, f, x, first - .516, -.463, w, .46, 1.18);
      windowBay(m, court, -r, -l, lobby + .42, first - .8, .618, 16, 53 + sign + side * 3, 5, true);
      const post = middle + sign * 2.41;
      box(m.joint, f, post, lobby + 1.655, 1.441, .168, 3.31, .182);
      box(m.white, f, post, lobby + .203, 1.441, .285, .424, .299);
      box(m.ink, f, middle + sign * 1.01, lobby + 1.423, -.32, .078, 2.85, .105);
      box(m.joint, f, middle + sign * .113, lobby + 1.21, -.208, .045, .763, .084);
    }
    reveal(m.taupe, f, a, b, lobby + .021, lobby + 3.3, -1.97, .034, false);
    pane(m.amber, f, a, b, lobby, lobby + 3.297, -1.94);
    pane(m.ink, f, a, b, lobby, lobby + .845, -1.189);
    pane(m.glass, f, a, b, lobby + .025, lobby + 3.243, -.35);
    box(m.ink, f, middle, lobby + 1.411, -.293, .07, 2.824, .093);
    box(m.joint, f, middle, lobby + 2.858, -.305, 5.37, .092, .113);
    box(m.white, f, middle, lobby + 3.37, .408, 7.211, .267, 3.421);
    box(m.ink, f, middle, lobby + 3.517, .408, 7.316, .091, 3.518);
    box(m.amber, f, middle, lobby + 3.226, 1.013, 5.502, .041, .181);
    box(m.taupe, f, middle, (street - .5) / 2, 2.11, 7.12, street + .5, 4.22);
    for (let i = 0; i < 6; i++) {
      const rise = (i + 1) * .95 / 6;
      box(i === 5 ? m.white : m.joint, f, middle, street + rise / 2,
        3.599 - i * .343, 6.343, rise, .343);
    }
    box(m.white, f, middle, (street + lobby) / 2, .85625, 6.343, .95, 1.7125);
    for (const s of signs) {
      const x = middle + s * 3.001;
      const low = f(x, street + 1.02, 3.66), high = f(x, lobby + .86, 1.826);
      m.joint.chain([f(x, street + .126, 3.66), low, high, f(x, lobby, 1.826)], .068);
    }
    box(m.ink, court, -middle, lobby + 1.9, -.497, 6.13, 3.86, 1.17);
    pane(m.glass, court, -middle - 1.63, -middle + 1.63, lobby, lobby + 2.727, .114);
    pane(m.opal, court, -middle - 1.41, -middle + 1.41, lobby + 2.757, lobby + 2.872, .131);
  }
}

function roof({ axis, half, depth, court, m }: Huili) {
  const h = crown - deck;
  box(m.joint, axis, 0, deck - .08, 0, half * 2 - .224, .251, depth * 2 - .26);
  for (const s of signs) {
    const x = half * s / 2;
    const z = s * (depth - .215);
    box(m.white, axis, 0, deck + h / 2, z, 2 * half - .21, h, .413);
    box(m.joint, axis, 0, crown - .042, z, 2 * half, .109, .489);
    // World Imagery shows planting between the heads of the two cores,
    // with clear paving and maintenance access at the outer ends.
    box(m.sedum, axis, x, deck + .098, 2.449, 10.63, .131, 4.449);
    box(m.white, axis, x, deck + .193, 3.278, 2.374, .23, 3.523);
    const centre = x + (s < 0 ? -.714 : .525);
    box(m.taupe, axis, centre, deck + 1.302, -3.174, 6.04, 2.604, 5.171);
    box(m.white, axis, centre, deck + 2.65, -3.174, 6.343, .21, 5.382);
    box(m.joint, axis, centre, deck + 2.781, -3.174, 5.983, .097, 5.015);
    const intake = 5.763 - depth;
    pane(m.ink, court, -centre - 2.541, -centre + 2.541, deck + 1.638, deck + 2.44, intake);
    for (let j = 0; j < 6; j++)
      box(m.joint, court, -centre, deck + 1.677 + .141 * j, intake + .065, 5.078, .063, .141);
    for (const dir of signs) {
      const u = centre + dir * 4.348;
      box(m.white, axis, u, deck + .708, -2.522, 1.681, 1.372, 3.28);
      m.joint.chain([axis(u, deck + .796, -.923), axis(u, deck + .796, .108),
        axis(u, deck + .297, .108), axis(centre + dir * .38, deck + .297, .108),
        axis(centre + dir * .38, deck + .297, -.624)], .172, 6);
      for (const dz of signs) {
        box(m.ink, axis, u, deck + 1.416, -2.522 + dz * .783, 1.326, .063, 1.31);
        for (let j = -2; j <= 2; j++)
          box(m.joint, axis, u + .241 * j, deck + 1.474, -2.522 + dz * .783, .068, .073, 1.31);
      }
    }
  }
}

export const bankP08: ShanghaiSite = {
  key: 'bankP08',
  ways: [way],
  build(lots, material) {
    const building = huili(lots, material);
    loggias(building);
    endGalleries(building);
    northWall(building);
    entry(building);
    roof(building);
    for (const batch of Object.values(building.m)) batch.flush();
    return building.group();
  },
};
