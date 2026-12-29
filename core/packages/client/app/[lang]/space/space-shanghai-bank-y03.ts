import { between, block, front, length, panel, scaled, sides, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The northernmost short slab along the park, within Jiyang No. 2 Village.
// https://www.openstreetmap.org/way/862247233
// https://www.openstreetmap.org/way/1431116174
// https://news.xinmin.cn/2024/01/16/32568471.html (aerial of the estate)
// https://news.xinmin.cn/2022/09/24/32236750.html (eaves and enclosed balconies)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// The section for No. 35 provides the six-storey datum, 2.8 m floor
// spacing and 19.47 m roof height. It does not establish a door number
// or an external lift for this block. Room and service layouts are inferred.
const way = 862247233;
const storeys = 6, floor = .26, pitch = 2.8;
const top = floor + storeys * pitch, eave = top + .156, ridge = floor + 19.47;

function site(lots: Lot, material: MaterialFactory) {
  const corners = lots.get('way/' + way)!.points;
  const centre = between(corners[0], corners[2], .5);
  const { g, outline, finish, group } = block('Jiyang No. 2 north park house', centre, lots, material);
  const plan = outline(way);
  const [nw, ne, se, sw] = plan;
  // Work on the actual four sides. Their lengths differ slightly, and
  // keeping the survey directions here leaves only translation on the root.
  const north = front(nw, ne), south = front(se, sw), west = front(sw, nw), east = front(ne, se);
  const plaster = new Members(g, exteriorFinish(finish('cream render', 0xe4dfd0, .03, .79, .023), 'dash'));
  const red = new Members(g, exteriorFinish(finish('red ochre render', 0xa65945, .02, .81, .022), 'dash'));
  const tile = new Members(g, exteriorFinish(finish('red pantiles', 0x963d2d, .045, .7, .016), 'tile'));
  const glass = new Members(g, curtain(finish('sliding windows', 0x526374, .3, .24, .001), 'apartment'));
  const alloy = new Members(g, finish('window aluminium', 0xc7c7bd, .41, .36, .021));
  const dark = new Members(g, finish('charcoal hardware', 0x374045, .35, .52, .011));
  const white = new Members(g, finish('enamel trim', 0xf1ede1, .08, .55, .022));
  const warm = new Members(g, finish('warm room shades', 0xffd59c, .03, .52, .57));
  const cool = new Members(g, finish('cool room shades', 0xcfdee9, .03, .52, .48));
  function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [x, y, z], m.material);
  }
  function build() {
    for (const m of [plaster, red, tile, glass, alloy, dark, white, warm, cool]) m.flush();
    return group();
  }
  return { g, plan, north, south, east, west, plaster, red, tile, glass, alloy, dark, white, warm, cool, box, build };
}
type Site = ReturnType<typeof site>;

// A sliding sash with a solid upper reveal and a projecting bottom sill.
// A lit shade sits behind the sash. The shader maps one UV unit per pane.
function sash(k: Site, f: Face, x: number, bottom: number, z: number, w: number, h: number,
  panes: number, row: number, bay: number) {
  const { box, alloy, white, dark } = k;
  const a = x - w / 2, b = x + w / 2, hi = bottom + h;
  // The quadratic term keeps adjacent floors from repeating a diagonal
  // sequence, including in exports that only show the physical shades.
  const pattern = (33 * row * row + 47 * row + bay * (23 + 19 * row) + 5) % 101;
  sheet(dark, f, bottom, hi, a, b, z + .016);
  const dx = (w - .132) / panes, left = a + .066, right = b - .066;
  const glazing = (start: number, end: number) =>
    sheet(k.glass, f, bottom + .064, hi - .072, left + start * dx, left + end * dx,
      z + .055, bay + start, row, bay + end, row + 1);
  if (pattern < 33) {
    const start = pattern % panes, end = Math.min(panes, start + (pattern < 11 ? 2 : 1));
    glazing(0, start);
    glazing(end, panes);
    const l = left + start * dx, r = left + end * dx;
    sheet(pattern % 4 ? k.warm : k.cool, f, bottom + .073, hi - .071, l, r, z + .039);
    sheet(dark, f, bottom + .06, bottom + h * (.18 + .04 * (pattern % 5)), l, r, z + .051);
  } else {
    glazing(0, panes);
    if (pattern >= 76) {
      const edge = left + (pattern % panes) * dx;
      const hem = hi - h * (.29 + .069 * (pattern % 7));
      sheet(alloy, f, hem, hi - .074, edge, edge + dx, z + .07);
      sheet(dark, f, hem, hem + .034, edge, edge + dx, z + .08);
    }
  }
  box(white, f, x, bottom - .02, z + .095, w + .136, .098, .222);
  box(alloy, f, x, hi - .031, z + .077, w + .07, .081, .168);
  for (const u of [a + .028, b - .028]) alloy.strut(f(u, bottom, z + .102), f(u, hi, z + .102), .073);
  for (let j = 1; j < panes; j++) {
    const u = left + j * dx;
    sheet(alloy, f, bottom, hi, u - .029, u + .029, z + .094);
  }
  const crossbar = hi - .31 * h;
  sheet(alloy, f, crossbar, crossbar + .046, left, right, z + .105);
  if (row === 0 && f !== k.south) {
    const n = Math.ceil(w / .17);
    for (let j = 1; j < n; j++) {
      const t = a + w * j / n;
      sheet(dark, f, bottom, hi, t - .014, t + .014, z + .173);
    }
    for (const y of [bottom + .046, hi - .082]) dark.strut(f(a, y, z + .151), f(b, y, z + .151), .045);
  }
}

function condenser(k: Site, f: Face, x: number, y: number, z: number, side: number) {
  const { box, alloy, white, dark } = k;
  for (const dx of [-.286, .286]) {
    dark.strut(f(x + dx, y - .313, z), f(x + dx, y - .313, z + .485), .049);
    dark.strut(f(x + dx, y - .59, z), f(x + dx, y - .313, z + .364), .046);
  }
  box(white, f, x, y, z + .235, .864, .566, .351);
  // Radial grille and the curved run back to the adjacent window.
  const fan = x - .118 * side;
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI / 5, b = (j + 1) * Math.PI / 5;
    dark.triangle(f(fan, y, z + .42), f(fan + .212 * Math.cos(a), y + .212 * Math.sin(a), z + .42),
      f(fan + .212 * Math.cos(b), y + .212 * Math.sin(b), z + .42));
  }
  for (let j = -2; j <= 2; j++) {
    const h = y + j * .078;
    sheet(alloy, f, h, h + .023, fan - .211, fan + .211, z + .435);
  }
  alloy.chain([f(x + side * .39, y, z + .177), f(x + side * .54, y, z + .177),
    f(x + side * .63, y + .147, z + .082), f(x + side * .63, y + .59, z)], .053);
}

function balconies(k: Site) {
  const { box, south: f, dark, alloy, red, plaster, white } = k;
  const bays = [
    { x: -6.53, w: 3.37, condensers: [1, 3, 5] },
    { x: .09, w: 3.62, condensers: [1, 4] },
    { x: 6.52, w: 3.42, condensers: [2, 3, 4] },
  ];
  for (let row = 0; row < storeys; row++) {
    const y = floor + row * pitch, face = row < 2 ? red : plaster;
    bays.forEach(({ x, w, condensers }, j) => {
      const a = x - w / 2, b = x + w / 2, out = j === 1 ? .165 : .041;
      box(face, f, x, y + .428, -.562, w, .856, 1.24 + out * 2);
      box(dark, f, x, y + 1.79, -.947, w - .075, 1.983, .51);
      box(white, f, x, y + 2.728, -.448, w + .114, .153, 1.472);
      for (const u of [a + .064, b - .064]) box(face, f, u, y + 1.766, -.54, .132, 1.9, 1.18 + out * 2);
      sash(k, f, x, y + .873, out, w - .222, 1.768, 5, row, 9 + j * 7);
      // Differing generations of cages, rain hoods and drying rails
      // break the repetition along the tree-facing balconies.
      if (row === 0 || (row === 1 && j !== 1)) {
        const bottom = y + .83, hi = y + 2.61;
        for (let n = 0; n <= 15; n++) {
          const t = a + .11 + n * (w - .22) / 15;
          sheet(dark, f, bottom, hi, t - .016, t + .016, out + .266);
        }
        for (const h of [bottom, bottom + .77, hi]) {
          alloy.chain([f(a + .11, h, out), f(a + .11, h, out + .253),
            f(b - .11, h, out + .253), f(b - .11, h, out)], .049);
        }
      } else if ((j + 2 * row) % 3) {
        for (const u of [x - 1.07, x + 1.07]) {
          dark.strut(f(u, y + .719, out), f(u, y + 1.23, out + 1.088), .04);
          alloy.strut(f(u, y + 1.23, out), f(u, y + 1.23, out + 1.22), .043);
        }
        for (const d of [.51, .811, 1.11]) alloy.strut(f(a + .11, y + 1.267, out + d), f(b - .11, y + 1.267, out + d), .036);
      }
      if ((j + row) % 4 === 1) {
        const h = y + 2.698;
        alloy.quad(f(a, h - .194, .748), f(b, h - .194, .748), f(b, h, -.02), f(a, h, -.02));
        dark.strut(f(a, h - .194, .748), f(b, h - .194, .748), .061);
      }
      if (condensers.includes(row)) {
        condenser(k, f, x + (j === 2 ? .651 : -.694), y + .451, out + .049, j === 2 ? -1 : 1);
      }
    });
    for (const side of [-1, 1]) sash(k, f, side * 3.3, y + .907, -1.091, 1.818, 1.458, 3, row, side < 0 ? 31 : 37);
  }
}

function street(k: Site) {
  const { box, north: f, dark, white, red, alloy } = k;
  box(red, f, 0, (top + floor) / 2, -.043, 2.89, top - floor, .413);
  for (const s of [-1, 1]) {
    box(white, f, s * 1.51, (top + floor) / 2, -.065, .136, top - floor, .51);
    for (let row = 0; row < storeys; row++) {
      const y = floor + row * pitch, bay = s > 0 ? 43 : 63;
      sash(k, f, s * 2.66, y + 1.236, -.17, 1.069, 1.168, 2, row, bay);
      sash(k, f, s * 4.91, y + .968, -.17, 1.638, 1.423, 3, row, bay + 5);
      sash(k, f, s * 7.314, y + .968, -.17, 1.811, 1.423, 3, row, bay + 11);
    }
  }
  for (let row = 1; row < storeys; row++) {
    const y = floor + row * pitch;
    sash(k, f, 0, y + .203, .16, 1.684, 1.257, 3, row, 79);
    sheet(white, f, y + .176, y + .272, -1.244, 1.244, .281);
  }
  // Recessed double leaf under a small metal canopy; no attached lift.
  box(dark, f, 0, floor + 1.187, .206, 1.972, 2.375, .141);
  for (const s of [-1, 1]) {
    const x = s * .429;
    box(alloy, f, x, floor + 1.087, .294, .811, 2.17, .071);
    sheet(k.glass, f, floor + .54, floor + 2.042, x - .348, x + .348, .341, 91 + s, 0, 92 + s, 1);
    for (let j = 0; j < 4; j++) {
      const t = x - .276 + j * .184;
      dark.strut(f(t, floor + .51, .367), f(t, floor + 2.043, .367), .026);
    }
    alloy.strut(f(s * .136, 1.064, .412), f(s * .136, 1.632, .412), .041);
    dark.strut(f(s * 1.065, 3.254, .098), f(s * 1.065, 2.842, 1.022), .047);
  }
  box(white, f, 0, 2.717, .616, 2.871, .16, 1.341);
  box(dark, f, 0, 2.82, .623, 2.924, .075, 1.409);
  box(k.warm, f, 0, 2.61, .889, 1.255, .044, .097);
  box(alloy, f, 0, .062, .986, 2.784, .124, 1.951);
  box(white, f, 0, .178, .665, 2.446, .164, 1.496);
  // Low letter boxes and a flush service panel on the outer landing.
  box(dark, f, -2.372, 1.048, -.029, 1.302, .685, .318);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const u = -2.884 + .205 * i, h = .839 + .21 * j;
    sheet(alloy, f, h - .093, h + .093, u - .093, u + .093, .147);
    sheet(dark, f, h + .026, h + .051, u - .078, u + .078, .153);
  }
  box(alloy, f, 1.966, 1.036, -.05, .561, .807, .259);
  for (let j = 0; j < 4; j++) {
    const y = .696 + j * .061;
    sheet(dark, f, y, y + .027, 1.769, 2.17, .088);
  }
}

function gables(k: Site) {
  const { west, east, dark, alloy, box, plaster } = k;
  for (const f of [west, east]) {
    const s = f === west ? 1 : -1, bay = f === west ? 103 : 131;
    for (let row = 0; row < storeys; row++) {
      const y = floor + row * pitch;
      sash(k, f, -s * 3.503, y + 1.047, .011, 1.322, 1.347, 2, row, bay);
      sash(k, f, s * 2.924, y + .966, .011, 1.593, 1.427, 3, row, bay + 8);
      if (row > 1 && row !== (f === west ? 3 : 4)) condenser(k, f, s * 1.581, y + .714, .025, s);
      if (row && row !== 2) sheet(alloy, f, y, y + .038, -5.07, 5.07, .022);
      if (row === 1 || row === (f === west ? 4 : 3)) {
        const x = 2.924 * s, h = y + 2.51;
        const a = f(x - .886, h - .122, .489), b = f(x + .886, h - .122, .489);
        alloy.quad(a, b, f(x + .886, h), f(x - .886, h));
        dark.chain([f(x - .886, h - .322), a, b, f(x + .886, h - .322)], .036);
      }
    }
    for (const u of [-4.991, -.716, 4.347]) {
      const x = u * s;
      const joint = floor + 2 * pitch;
      box(plaster, f, x, (top + joint) / 2, .024, .162, top - joint, .078);
    }
    for (const u of [-5.68, 4.816]) {
      const x = u * s;
      alloy.chain([f(x, .266, .283), f(x, .533, .156), f(x, top - .284, .156),
        f(x, top, .34), f(x, top + .076, .593)], .123, 6);
      for (let j = 0; j < storeys; j++) {
        const h = floor + .621 + j * pitch;
        dark.strut(f(x - .116, h, .171), f(x + .116, h, .171), .046);
      }
    }
  }
}

function roof(k: Site) {
  const { g, plan, white, tile, red, dark, alloy, north, south } = k;
  const fascia = scaled(plan, 1.042);
  g.extrude({ points: fascia }, top - .093, .149, white.material);
  const hip = scaled(plan, 1.061);
  g.extrude({ points: hip }, top + .056, eave - top - .056, red.material);
  const [nw, ne, se, sw] = hip;
  const a = front(nw, ne)(length(nw, ne) / 2, eave);
  const b = front(nw, ne)(-length(nw, ne) / 2, eave);
  const c = front(se, sw)(length(se, sw) / 2, eave);
  const d = front(se, sw)(-length(se, sw) / 2, eave);
  const inset = length(nw, sw) * .418;
  const x = length(nw, ne) * .5 - inset;
  const mid = length(nw, sw) * .5;
  const p = front(nw, ne)(x, ridge, -mid), q = front(nw, ne)(-x, ridge, -mid);
  // Keep a narrow lip on each course when the tile shader is unavailable.
  // The end slopes taper to one point, using a triangular top course.
  const edges = [a, b, c, d], peaks = [p, q, q, p], courses = 19;
  function at(i: number, n: number, rise = 0): Vec3 {
    const t = n / courses, [u, , v] = edges[i], [r, , s] = peaks[i];
    return [u + t * (r - u), eave + t * (ridge - eave) + rise, v + t * (s - v)];
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    for (let n = 0; n < courses; n++) {
      const l = at(i, n, .026), r = at(j, n, .026);
      red.quad(at(i, n), l, r, at(j, n));
      if (n === courses - 1 && peaks[i] === peaks[j]) tile.triangle(l, peaks[i], r);
      else tile.quad(l, at(i, n + 1), at(j, n + 1), r);
    }
  }
  red.chain([a, p, q, b], .151, 6);
  red.strut(c, q, .151, 6);
  red.strut(d, p, .151, 6);
  sides(hip, (start, end, _, span) => {
    const f = front(start, end), n = Math.ceil(span / 1.6);
    k.box(alloy, f, 0, top + .028, .035, span, .111, .147);
    for (let i = 0; i < n; i++) {
      const u = span * ((i + .5) / n - .5);
      dark.strut(f(u, top - .074, -.208), f(u, top - .028, .098), .034);
    }
  });
  // White stair dormer on the north pitch. Its sides run below the
  // main roof, so the intersection stays closed from elevated views.
  const left = north(-1.394, eave + 1.179, .262);
  const right = north(1.394, eave + 1.179, .262);
  const peak = north(0, eave + 1.633, .262);
  const rear = north(0, eave + 1.633, -4.43);
  k.box(white, north, 0, eave + .538, -1.912, 2.788, 1.282, 4.348);
  white.triangle(left, right, peak);
  tile.quad(left, peak, rear, north(-1.394, eave + 1.179, -4.43));
  tile.quad(peak, right, north(1.394, eave + 1.179, -4.43), rear);
  red.chain([left, peak, right], .124);
  sheet(dark, north, eave + .208, eave + .881, -.441, .441, .281);
  for (let i = 0; i < 5; i++) {
    const y = eave + .249 + i * .124;
    sheet(alloy, north, y, y + .047, -.409, .409, .305);
  }
  const u = south(-1.453, eave, .392), v = south(1.453, eave, .392), apex = south(0, eave + 1.023, .392);
  white.triangle(u, v, apex);
  tile.triangle(u, apex, south(0, eave + 1.024, -2.45));
  tile.triangle(apex, v, south(0, eave + 1.024, -2.45));
  white.chain([u, apex, v], .127);
}

export const bankY03: ShanghaiSite = {
  key: 'bankY03',
  ways: [way],
  build(lots, material) {
    const k = site(lots, material);
    const { g, plan, dark, plaster, red } = k;
    const [nw, ne, se, sw] = plan;
    const walls = [between(nw, sw, .014), between(ne, se, .014), between(se, ne, .088), between(sw, nw, .088)];
    g.extrude({ points: plan }, -.594, floor + .594, dark.material);
    g.extrude({ points: walls }, floor, 2 * pitch, red.material);
    g.extrude({ points: walls }, floor + 2 * pitch, top - floor - 2 * pitch, plaster.material);
    balconies(k);
    street(k);
    gables(k);
    roof(k);
    return k.build();
  },
};
